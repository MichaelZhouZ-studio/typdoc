use std::collections::hash_map::DefaultHasher;
use std::fs::{self, File};
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;
use zip::{write::SimpleFileOptions, CompressionMethod, ZipArchive, ZipWriter};

use crate::commands::drafts::{commit_document_as, create_draft, save_draft};
use crate::commands::settings::{
    config_dir, now_iso, read_settings, record_recent,
};
use crate::models::{DocumentFile, Settings};
use crate::state::AppState;

fn documents_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = match app.path().document_dir() {
        Ok(p) => p,
        Err(_) => config_dir(app)?.join("documents"),
    };
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建文档目录: {e}"))?;
    Ok(dir)
}

fn detect_format(path: &Path) -> Result<String, String> {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .as_deref()
    {
        Some("typ") => Ok("typ".into()),
        Some("typz") => Ok("typz".into()),
        _ => Err("仅支持 .typ 与 .typz 文件".into()),
    }
}

fn doc_name(path: &Path) -> String {
    path.file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "未命名文档".into())
}

pub(crate) fn work_dir_for(path: &Path, settings: &Settings) -> PathBuf {
    let mut hasher = DefaultHasher::new();
    path.to_string_lossy().hash(&mut hasher);
    let suffix = format!("{:016x}", hasher.finish());
    let root = if settings.typz_temp_dir.trim().is_empty() {
        std::env::temp_dir().join("typdoc-typz")
    } else {
        PathBuf::from(settings.typz_temp_dir.trim())
    };
    root.join(format!("typdoc_{suffix}"))
}

/// 解压 .typz 到临时目录；enclosed_name() 可防止 zip-slip 路径穿越。
pub(crate) fn extract_typz(archive_path: &Path, dest: &Path) -> Result<(), String> {
    if dest.exists() {
        fs::remove_dir_all(dest).map_err(|e| format!("清理临时目录失败: {e}"))?;
    }
    fs::create_dir_all(dest).map_err(|e| format!("创建临时目录失败: {e}"))?;
    let file = File::open(archive_path).map_err(|e| format!("打开 .typz 失败: {e}"))?;
    let mut archive = ZipArchive::new(file).map_err(|e| format!("读取 ZIP 失败: {e}"))?;
    // zip crate 已启用 deflate + zstd 特性，支持标准 ZIP 与 Zstandard 压缩方法。
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| format!("读取 ZIP 条目失败: {e}"))?;
        let Some(rel) = entry.enclosed_name() else {
            return Err("ZIP 包含非法路径，已拒绝解压".into());
        };
        let out = dest.join(rel);
        if entry.is_dir() {
            fs::create_dir_all(&out).map_err(|e| format!("创建解压目录失败: {e}"))?;
        } else {
            if let Some(parent) = out.parent() {
                fs::create_dir_all(parent).map_err(|e| format!("创建解压目录失败: {e}"))?;
            }
            let mut dst = File::create(&out).map_err(|e| format!("写入解压文件失败: {e}"))?;
            std::io::copy(&mut entry, &mut dst).map_err(|e| format!("解压文件失败: {e}"))?;
        }
    }
    Ok(())
}

pub(crate) fn ensure_typz_skeleton(dir: &Path) -> Result<(), String> {
    fs::create_dir_all(dir.join("assets")).map_err(|e| format!("创建 assets 目录失败: {e}"))?;
    let manifest = dir.join("typst.toml");
    if !manifest.exists() {
        fs::write(
            manifest,
            "[package]\nname = \"typdoc-document\"\nversion = \"0.1.0\"\nentrypoint = \"main.typ\"\n",
        )
        .map_err(|e| format!("写入 typst.toml 失败: {e}"))?;
    }
    let main = dir.join("main.typ");
    if !main.exists() {
        fs::write(&main, "").map_err(|e| format!("写入 main.typ 失败: {e}"))?;
    }
    Ok(())
}

fn collect_files(base: &Path, current: &Path, out: &mut Vec<(PathBuf, String)>) -> Result<(), String> {
    for entry in fs::read_dir(current).map_err(|e| format!("遍历目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("遍历目录失败: {e}"))?;
        let path = entry.path();
        if path.is_dir() {
            collect_files(base, &path, out)?;
        } else if path.is_file() {
            let rel = path
                .strip_prefix(base)
                .map_err(|e| format!("计算相对路径失败: {e}"))?
                .to_string_lossy()
                .replace('\\', "/");
            out.push((path, rel));
        }
    }
    Ok(())
}

/// 从临时目录重新打包为 .typz，保留 typst.toml、main.typ、assets/ 与 sidecar 预留文件。
/// 先写入同目录临时文件再原子替换，打包中途失败不会破坏原有 .typz。
pub(crate) fn pack_typz(dir: &Path, target: &Path) -> Result<(), String> {
    let mut files = Vec::new();
    collect_files(dir, dir, &mut files)?;
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建目标目录失败: {e}"))?;
    }
    let tmp = target.with_extension("typz.tmp");
    let result = (|| -> Result<(), String> {
        let file = File::create(&tmp).map_err(|e| format!("创建 .typz 失败: {e}"))?;
        let mut zip = ZipWriter::new(file);
        let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
        for (abs, rel) in &files {
            zip.start_file(rel.as_str(), options)
                .map_err(|e| format!("写入 ZIP 条目失败: {e}"))?;
            let mut src = File::open(abs).map_err(|e| format!("读取待打包文件失败: {e}"))?;
            std::io::copy(&mut src, &mut zip).map_err(|e| format!("打包文件失败: {e}"))?;
        }
        zip.finish().map_err(|e| format!("完成 ZIP 打包失败: {e}"))?;
        Ok(())
    })();
    if let Err(err) = result {
        let _ = fs::remove_file(&tmp);
        return Err(err);
    }
    fs::rename(&tmp, target).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("替换目标 .typz 失败: {e}")
    })
}

fn write_text_atomic(path: &Path, content: &str) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建目录失败: {e}"))?;
    }
    let tmp = path.with_extension("typ.tmp");
    fs::write(&tmp, content).map_err(|e| format!("写入临时文件失败: {e}"))?;
    fs::rename(&tmp, path).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("替换目标文件失败: {e}")
    })
}

/// 保存前编译校验：校验失败时返回错误，调用方必须保留原文件不动。
fn ensure_saveable(source: &str, assets_dir: Option<PathBuf>) -> Result<(), String> {
    crate::commands::typst_engine::validate_compile(source, assets_dir).map_err(|errors| {
        format!(
            "保存已取消：文档未通过 Typst 编译校验，原文件保持不变。{}",
            errors.join("；")
        )
    })
}

/// v0.1.6：.typz 内 main.typ 的 ZIP 条目时间晚于 state.json 时，说明正文被外部手工改过，
/// 与 state.json 里的模型快照可能冲突（前端据此提示用户，优先仍用模型恢复正文）。
fn typz_main_newer_than_state(archive_path: &Path) -> bool {
    let Ok(file) = File::open(archive_path) else {
        return false;
    };
    let Ok(mut archive) = ZipArchive::new(file) else {
        return false;
    };
    let stamp = |a: &mut ZipArchive<File>, name: &str| -> Option<(u16, u8, u8, u8, u8, u8)> {
        a.by_name(name).ok().and_then(|f| {
            f.last_modified()
                .map(|d| (d.year(), d.month(), d.day(), d.hour(), d.minute(), d.second()))
        })
    };
    match (stamp(&mut archive, "main.typ"), stamp(&mut archive, "state.json")) {
        (Some(m), Some(s)) => m > s,
        _ => false,
    }
}

fn open_document_at(
    app: &AppHandle,
    state: &State<'_, AppState>,
    path: PathBuf,
) -> Result<DocumentFile, String> {
    let format = detect_format(&path)?;
    if !path.exists() {
        return Err(format!("文件不存在：{}", path.display()));
    }
    let settings = read_settings(app)?;
    let content = if format == "typ" {
        fs::read_to_string(&path).map_err(|e| format!("读取 .typ 失败: {e}"))?
    } else {
        let dest = work_dir_for(&path, &settings);
        extract_typz(&path, &dest)?;
        state
            .typz_work_dirs
            .lock()
            .map_err(|_| "内部状态锁失败".to_string())?
            .insert(path.to_string_lossy().into_owned(), dest.clone());
        let main = dest.join("main.typ");
        if !main.exists() {
            return Err(".typz 缺少根目录 main.typ".into());
        }
        fs::read_to_string(&main).map_err(|e| format!("读取 main.typ 失败: {e}"))?
    };
    let mut sidecar = if format == "typz" {
        let sidecar_path = work_dir_for(&path, &settings).join("state.json");
        if sidecar_path.exists() {
            fs::read_to_string(&sidecar_path)
                .ok()
                .and_then(|s| serde_json::from_str::<serde_json::Value>(&s).ok())
        } else {
            None
        }
    } else {
        None
    };
    // v0.1.6：main.typ 与 state.json 冲突提示（仅在两者都存在且 main.typ 更新时间更晚时标记）
    if format == "typz" {
        if let Some(obj) = sidecar.as_mut().and_then(|v| v.as_object_mut()) {
            if typz_main_newer_than_state(&path) {
                obj.insert("mainTypNewer".into(), serde_json::Value::Bool(true));
            }
        }
    }
    let assets_dir = if format == "typz" {
        Some(work_dir_for(&path, &settings).to_string_lossy().into_owned())
    } else {
        path.parent().map(|p| p.to_string_lossy().into_owned())
    };
    Ok(DocumentFile {
        name: doc_name(&path),
        path: path.to_string_lossy().into_owned(),
        format,
        content,
        modified_at: now_iso(),
        sidecar,
        assets_dir,
        is_draft: false,
    })
}

fn save_document_at(
    app: &AppHandle,
    state: &State<'_, AppState>,
    doc: DocumentFile,
) -> Result<DocumentFile, String> {
    if doc.is_draft {
        return save_draft(app, state, &doc);
    }
    let path = PathBuf::from(&doc.path);
    let format = detect_format(&path)?;
    let settings = read_settings(app)?;
    if format == "typ" {
        // 先编译校验，失败绝不覆盖原文件
        ensure_saveable(&doc.content, path.parent().map(|p| p.to_path_buf()))?;
        write_text_atomic(&path, &doc.content)?;
    } else {
        let key = path.to_string_lossy().into_owned();
        let existing = state
            .typz_work_dirs
            .lock()
            .map_err(|_| "内部状态锁失败".to_string())?
            .get(&key)
            .cloned();
        let dest = match existing {
            Some(d) if d.exists() => d,
            _ => {
                let d = work_dir_for(&path, &settings);
                if path.exists() {
                    extract_typz(&path, &d)?;
                } else {
                    fs::create_dir_all(&d).map_err(|e| format!("创建临时目录失败: {e}"))?;
                }
                state
                    .typz_work_dirs
                    .lock()
                    .map_err(|_| "内部状态锁失败".to_string())?
                    .insert(key, d.clone());
                d
            }
        };
        ensure_typz_skeleton(&dest)?;
        // 编译校验通过后才写入工作目录并重新打包（打包自身也是临时文件+原子替换）
        ensure_saveable(&doc.content, Some(dest.clone()))?;
        fs::write(dest.join("main.typ"), &doc.content)
            .map_err(|e| format!("写入 main.typ 失败: {e}"))?;
        // 读回校验：确认 main.typ 与待保存内容完全一致
        let read_back = fs::read_to_string(dest.join("main.typ"))
            .map_err(|e| format!("保存后读回 main.typ 失败: {e}"))?;
        if read_back != doc.content {
            return Err("保存已取消：写回内容与编辑器内容不一致（原文件保持不变）".into());
        }
        match &doc.sidecar {
            Some(value) => {
                let text = serde_json::to_string_pretty(value)
                    .map_err(|e| format!("序列化 sidecar 失败: {e}"))?;
                fs::write(dest.join("state.json"), text)
                    .map_err(|e| format!("写入 state.json 失败: {e}"))?;
            }
            None => {
                // sidecar 为空时必须清掉旧的 state.json，否则重开会把已删除的批注/修订带回来
                let state_path = dest.join("state.json");
                if state_path.exists() {
                    let _ = fs::remove_file(state_path);
                }
            }
        }
        pack_typz(&dest, &path)?;
    }
    let mut updated = doc;
    updated.modified_at = now_iso();
    record_recent(app, &updated)?;
    Ok(updated)
}

/// 新建空白文档：默认格式为 .typz，且先写入应用缓存目录的暂存草稿，不直接落用户目录。
#[tauri::command]
pub fn create_blank_document(app: AppHandle) -> Result<DocumentFile, String> {
    let settings = read_settings(&app)?;
    let doc = create_draft(&app, &settings)?;
    let key = doc.path.clone();
    let dir = PathBuf::from(doc.assets_dir.clone().unwrap_or_default());
    if dir.exists() {
        app.state::<AppState>()
            .typz_work_dirs
            .lock()
            .map_err(|_| "内部状态锁失败".to_string())?
            .insert(key, dir);
    }
    Ok(doc)
}

#[tauri::command]
pub fn open_document(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
) -> Result<DocumentFile, String> {
    open_document_at(&app, &state, PathBuf::from(path))
}

// async 选项使该同步函数在异步运行时执行，避免阻塞主线程时调用 blocking_pick_file 死锁。
#[tauri::command(async)]
pub fn pick_document(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Option<DocumentFile>, String> {
    let picked = app
        .dialog()
        .file()
        .add_filter("TypDoc 文档", &["typ", "typz"])
        .blocking_pick_file();
    match picked {
        Some(path) => {
            let path = path.into_path().map_err(|e| format!("解析所选文件路径失败: {e}"))?;
            open_document_at(&app, &state, path).map(Some)
        }
        None => Ok(None),
    }
}

/// v0.1.12 P0-3：只选路径不打开（typ/typz/docx），由前端按扩展名路由
/// （.docx → 导入转换流程；typ/typz → 既有打开流程）。
#[tauri::command(async)]
pub fn pick_document_path(app: AppHandle) -> Result<Option<String>, String> {
    let picked = app
        .dialog()
        .file()
        .add_filter("TypDoc 文档 (*.typ / *.typz)", &["typ", "typz"])
        .add_filter("Word 文档 (*.docx)", &["docx"])
        .blocking_pick_file();
    Ok(picked
        .and_then(|p| p.into_path().ok())
        .map(|p| p.to_string_lossy().into_owned()))
}

#[tauri::command]
pub fn save_document(
    app: AppHandle,
    state: State<'_, AppState>,
    doc: DocumentFile,
) -> Result<DocumentFile, String> {
    save_document_at(&app, &state, doc)
}

/// Word 式另存为 / 草稿首次保存：目标格式 .typz（默认）或 .typ；成功后清理暂存草稿。
#[tauri::command]
pub fn save_document_as(
    app: AppHandle,
    state: State<'_, AppState>,
    target_path: String,
    doc: DocumentFile,
) -> Result<DocumentFile, String> {
    commit_document_as(&app, &state, Path::new(&target_path), &doc)
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageAsset {
    pub rel_path: String,
    pub data_url: String,
}

/// 原生保存对话框：默认 .typz 过滤器并同时允许另存 .typ；PDF 导出用 pdf 过滤器。
#[tauri::command(async)]
pub fn pick_save_path(
    app: AppHandle,
    default_name: String,
    extension: String,
) -> Result<Option<String>, String> {
    let ext = extension.to_ascii_lowercase();
    let dialog = app
        .dialog()
        .file()
        .set_file_name(default_name);
    let dialog = if let Ok(dir) = documents_dir(&app) {
        dialog.set_directory(dir)
    } else {
        dialog
    };
    let dialog = match ext.as_str() {
        "typz" => dialog
            .add_filter("TypDoc 文档 (*.typz)", &["typz"])
            .add_filter("Typst 纯文本 (*.typ)", &["typ"]),
        "typ" => dialog
            .add_filter("Typst 纯文本 (*.typ)", &["typ"])
            .add_filter("TypDoc 文档 (*.typz)", &["typz"]),
        // v0.1.12 P0-3：导出 .docx 必须弹出保存对话框且 filter 为「Word 文档 (*.docx)」
        "docx" => dialog.add_filter("Word 文档 (*.docx)", &["docx"]),
        _ => dialog.add_filter(&ext.to_uppercase(), &[ext.as_str()]),
    };
    let picked = dialog.blocking_save_file();
    Ok(picked
        .and_then(|p| p.into_path().ok())
        .map(|p| p.to_string_lossy().into_owned()))
}

/// 选择本地图片并复制到 .typz 的 assets/（纯 .typ 时放同级 assets/），返回 Typst 相对路径与 data URL。
#[tauri::command(async)]
pub fn pick_image_asset(
    app: AppHandle,
    assets_dir: String,
) -> Result<Option<ImageAsset>, String> {
    let picked = app
        .dialog()
        .file()
        .add_filter("图片", &["png", "jpg", "jpeg", "webp", "gif", "svg"])
        .blocking_pick_file();
    let Some(path) = picked else { return Ok(None) };
    let src = path
        .into_path()
        .map_err(|e| format!("解析图片路径失败: {e}"))?;
    let file_name = src
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "image.png".into());
    let root = PathBuf::from(&assets_dir);
    let assets = root.join("assets");
    fs::create_dir_all(&assets).map_err(|e| format!("创建 assets 目录失败: {e}"))?;
    let mut target = assets.join(&file_name);
    let mut counter = 1usize;
    while target.exists() {
        let stem = Path::new(&file_name)
            .file_stem()
            .map(|s| s.to_string_lossy().into_owned())
            .unwrap_or_else(|| "image".into());
        let ext = Path::new(&file_name)
            .extension()
            .map(|s| format!(".{}", s.to_string_lossy()))
            .unwrap_or_default();
        target = assets.join(format!("{stem}_{counter}{ext}"));
        counter += 1;
    }
    fs::copy(&src, &target).map_err(|e| format!("复制图片失败: {e}"))?;
    let rel = format!("assets/{}", target.file_name().unwrap().to_string_lossy());
    let mime = match target
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        _ => "application/octet-stream",
    };
    let bytes = fs::read(&target).map_err(|e| format!("读取图片失败: {e}"))?;
    let encoded = base64::Engine::encode(&base64::engine::general_purpose::STANDARD, &bytes);
    Ok(Some(ImageAsset {
        rel_path: rel,
        data_url: format!("data:{mime};base64,{encoded}"),
    }))
}

/// 粘贴图片（v0.1.5）：把剪贴板里的 base64 图片写入 assets/ 并返回相对路径与 data URL。
#[tauri::command]
pub fn save_image_data(
    assets_dir: String,
    data_base64: String,
    extension: String,
) -> Result<ImageAsset, String> {
    use base64::Engine;
    let ext = extension.trim_start_matches('.').to_ascii_lowercase();
    let ext = match ext.as_str() {
        "png" | "jpg" | "jpeg" | "webp" | "gif" | "svg" => ext,
        _ => return Err(format!("不支持的图片格式: {extension}")),
    };
    let raw = data_base64.split(',').last().unwrap_or(&data_base64).trim();
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(raw)
        .map_err(|e| format!("图片数据解码失败: {e}"))?;
    if bytes.is_empty() {
        return Err("粘贴的图片内容为空".into());
    }
    let root = PathBuf::from(&assets_dir);
    let assets = root.join("assets");
    fs::create_dir_all(&assets).map_err(|e| format!("创建 assets 目录失败: {e}"))?;
    let stamp = chrono::Local::now().format("%Y%m%d%H%M%S%3f");
    let target = assets.join(format!("pasted_{stamp}.{ext}"));
    fs::write(&target, &bytes).map_err(|e| format!("写入粘贴图片失败: {e}"))?;
    let rel = format!("assets/{}", target.file_name().unwrap().to_string_lossy());
    let mime = match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        _ => "application/octet-stream",
    };
    let encoded = base64::engine::general_purpose::STANDARD.encode(&bytes);
    Ok(ImageAsset {
        rel_path: rel,
        data_url: format!("data:{mime};base64,{encoded}"),
    })
}

/// 重开文档后按 relPath 从 assets/ 读取图片并还原为 data URL，供画布 image 节点显示。
#[tauri::command]
pub fn read_image_asset(
    assets_dir: Option<String>,
    rel_path: String,
) -> Result<Option<ImageAsset>, String> {
    let rel = Path::new(&rel_path);
    if rel.is_absolute()
        || rel
            .components()
            .any(|c| matches!(c, std::path::Component::ParentDir | std::path::Component::RootDir))
    {
        return Err(format!("非法图片相对路径: {rel_path}"));
    }
    let Some(root) = assets_dir.filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    let path = PathBuf::from(root).join(rel);
    if !path.is_file() {
        return Ok(None);
    }
    let mime = match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        _ => "application/octet-stream",
    };
    let bytes = fs::read(&path).map_err(|e| format!("读取图片失败: {e}"))?;
    let encoded = base64::Engine::encode(&base64::engine::general_purpose::STANDARD, &bytes);
    Ok(Some(ImageAsset {
        rel_path,
        data_url: format!("data:{mime};base64,{encoded}"),
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn save_image_data_writes_asset_and_rejects_bad_extension() {
        let dir = std::env::temp_dir().join(format!("typdoc-paste-image-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPjPAAACAwEAKOj8bQAAAABJRU5ErkJggg==";
        let asset = save_image_data(
            dir.to_string_lossy().into_owned(),
            format!("data:image/png;base64,{b64}"),
            "png".into(),
        )
        .unwrap();
        assert!(asset.rel_path.starts_with("assets/pasted_"), "粘贴图片应存入 assets/: {}", asset.rel_path);
        assert!(asset.rel_path.ends_with(".png"));
        assert!(dir.join(&asset.rel_path).is_file(), "粘贴图片文件应实际写入");
        assert!(asset.data_url.starts_with("data:image/png;base64,"));
        assert!(
            save_image_data(dir.to_string_lossy().into_owned(), b64.into(), "exe".into()).is_err(),
            "非图片扩展名必须拒绝"
        );
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn typz_roundtrip_keeps_main_typ_toml_assets_and_sidecar() {
        let root = std::env::temp_dir().join("typdoc_typz_roundtrip_test");
        let work = root.join("work");
        let out = root.join("out");
        let archive = root.join("roundtrip.typz");
        let _ = fs::remove_dir_all(&root);
        ensure_typz_skeleton(&work).unwrap();
        fs::write(work.join("main.typ"), "= 测试\n\n中文正文。").unwrap();
        fs::write(work.join("assets/note.txt"), "asset-data").unwrap();
        fs::write(work.join("state.json"), r#"{"version":1,"comments":[]}"#).unwrap();

        pack_typz(&work, &archive).unwrap();
        extract_typz(&archive, &out).unwrap();
        assert_eq!(fs::read_to_string(out.join("main.typ")).unwrap(), "= 测试\n\n中文正文。");
        assert!(out.join("typst.toml").exists());
        assert!(out.join("assets/note.txt").exists());
        assert!(out.join("state.json").exists());
        assert_eq!(fs::read_to_string(out.join("assets/note.txt")).unwrap(), "asset-data");
        fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn default_source_honors_font_change_and_chinese_defaults() {
        let mut settings = Settings::default();
        settings.default_font = "SimSun".into();
        let src = crate::commands::settings::default_typst_source("回归测试", &settings);
        assert!(src.contains("#import \"@preview/pointless-size:0.1.3\": zh, zihao"));
        assert!(src.contains("\"SimSun\""));
        assert!(src.contains("size: zh(5)"));
        assert!(src.contains("paper: \"a4\""));
        assert!(src.contains("first-line-indent"));
    }

    #[test]
    fn read_image_asset_roundtrip_and_path_guard() {
        let dir = std::env::temp_dir().join(format!("typdoc-asset-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(dir.join("assets")).unwrap();
        fs::write(dir.join("assets/pic.png"), b"fake-png-bytes").unwrap();
        let asset = super::read_image_asset(
            Some(dir.to_string_lossy().into_owned()),
            "assets/pic.png".into(),
        )
        .unwrap()
        .unwrap();
        assert_eq!(asset.rel_path, "assets/pic.png");
        assert!(asset.data_url.starts_with("data:image/png;base64,"));
        assert!(super::read_image_asset(
            Some(dir.to_string_lossy().into_owned()),
            "../escape.png".into(),
        )
        .is_err());
        let _ = fs::remove_dir_all(&dir);
    }
}
