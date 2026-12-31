use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

use chrono::Utc;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State};

use crate::commands::files::{ensure_typz_skeleton, pack_typz, work_dir_for};
use crate::commands::settings::{config_dir, default_typst_source, now_iso, read_settings, record_recent};
use crate::models::{DocumentFile, Settings};
use crate::state::AppState;

static DRAFT_SEQ: AtomicU64 = AtomicU64::new(0);

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DraftMeta {
    pub id: String,
    pub title: String,
    pub created_at: String,
    pub modified_at: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DraftInfo {
    pub id: String,
    pub title: String,
    pub modified_at: String,
    pub path: String,
    /// 用户点过「稍后处理」后被持久忽略：不再在启动时弹恢复框，但仍在草稿管理中可见。
    pub ignored: bool,
}

pub(crate) fn drafts_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let root = match app.path().app_cache_dir() {
        Ok(p) => p,
        Err(_) => config_dir(app)?.join("cache"),
    };
    let dir = root.join("drafts");
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建草稿目录: {e}"))?;
    Ok(dir)
}

fn validate_draft_id(id: &str) -> Result<(), String> {
    if id.is_empty()
        || id.len() > 80
        || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err("非法草稿 ID".into());
    }
    Ok(())
}

pub(crate) fn draft_dir(app: &AppHandle, id: &str) -> Result<PathBuf, String> {
    validate_draft_id(id)?;
    Ok(drafts_dir(app)?.join(id))
}

fn draft_archive_path(dir: &Path) -> PathBuf {
    dir.join("draft.typz")
}

/// 「稍后处理」持久忽略标记文件：dismissed 存在时启动不再提示该草稿。
fn draft_ignore_marker(dir: &Path) -> PathBuf {
    dir.join("dismissed")
}

pub(crate) fn is_draft_ignored(dir: &Path) -> bool {
    draft_ignore_marker(dir).exists()
}

fn set_draft_ignored(dir: &Path, ignored: bool) -> Result<(), String> {
    let marker = draft_ignore_marker(dir);
    if ignored {
        fs::write(&marker, b"ignored").map_err(|e| format!("标记忽略草稿失败: {e}"))
    } else if marker.exists() {
        fs::remove_file(&marker).map_err(|e| format!("清除草稿忽略标记失败: {e}"))
    } else {
        Ok(())
    }
}

pub(crate) fn read_draft_meta(dir: &Path) -> Option<DraftMeta> {
    let text = fs::read_to_string(dir.join("draft.json")).ok()?;
    serde_json::from_str::<DraftMeta>(&text).ok()
}

fn write_draft_meta(dir: &Path, meta: &DraftMeta) -> Result<(), String> {
    let text = serde_json::to_string_pretty(meta).map_err(|e| format!("序列化草稿元数据失败: {e}"))?;
    fs::write(dir.join("draft.json"), text).map_err(|e| format!("写入草稿元数据失败: {e}"))
}

fn next_draft_id() -> String {
    let seq = DRAFT_SEQ.fetch_add(1, Ordering::Relaxed);
    format!(
        "d{}_{}_{}",
        Utc::now().timestamp_millis(),
        std::process::id(),
        seq
    )
}

/// 按 Word 范式分配「未命名 1」「未命名 2」…；同时避开已有草稿与最近文件标题。
pub(crate) fn next_untitled_title(app: &AppHandle) -> String {
    let mut used = std::collections::HashSet::new();
    if let Ok(dir) = drafts_dir(app) {
        if let Ok(entries) = fs::read_dir(dir) {
            for entry in entries.flatten() {
                if let Some(meta) = read_draft_meta(&entry.path()) {
                    used.insert(meta.title);
                }
            }
        }
    }
    if let Ok(text) = fs::read_to_string(config_dir(app).unwrap_or_default().join("recent_files.json")) {
        if let Ok(list) = serde_json::from_str::<Vec<crate::models::RecentFile>>(&text) {
            for item in list {
                let lower = item.name.to_ascii_lowercase();
                let stem = lower
                    .strip_suffix(".typz")
                    .or_else(|| lower.strip_suffix(".typ"))
                    .unwrap_or(&lower);
                used.insert(stem.to_string());
            }
        }
    }
    let mut index = 1usize;
    loop {
        let title = format!("未命名 {index}");
        if !used.contains(&title) {
            return title;
        }
        index += 1;
    }
}

/// 将 main.typ / state.json / typst.toml / assets 写入草稿或解压工作目录。
pub(crate) fn write_document_work_dir(dir: &Path, doc: &DocumentFile) -> Result<(), String> {
    ensure_typz_skeleton(dir)?;
    let main = dir.join("main.typ");
    let tmp = dir.join("main.typ.tmp");
    fs::write(&tmp, &doc.content).map_err(|e| format!("写入 main.typ 失败: {e}"))?;
    fs::rename(&tmp, &main).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("替换 main.typ 失败: {e}")
    })?;
    match &doc.sidecar {
        Some(value) => {
            let text = serde_json::to_string_pretty(value)
                .map_err(|e| format!("序列化 sidecar 失败: {e}"))?;
            fs::write(dir.join("state.json"), text)
                .map_err(|e| format!("写入 state.json 失败: {e}"))?;
        }
        None => {
            let _ = fs::remove_file(dir.join("state.json"));
        }
    }
    Ok(())
}

pub(crate) fn copy_dir(src: &Path, dst: &Path) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|e| format!("创建目录失败: {e}"))?;
    for entry in fs::read_dir(src).map_err(|e| format!("遍历目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("遍历目录失败: {e}"))?;
        let from = entry.path();
        let to = dst.join(entry.file_name());
        if entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            copy_dir(&from, &to)?;
        } else if from.is_file() {
            fs::copy(&from, &to).map_err(|e| format!("复制文件失败: {e}"))?;
        }
    }
    Ok(())
}

fn draft_document(dir: &Path, meta: &DraftMeta) -> Result<DocumentFile, String> {
    let main = dir.join("main.typ");
    if !main.exists() {
        return Err("草稿缺少 main.typ".into());
    }
    let content = fs::read_to_string(&main).map_err(|e| format!("读取草稿失败: {e}"))?;
    let sidecar = fs::read_to_string(dir.join("state.json"))
        .ok()
        .and_then(|s| serde_json::from_str::<serde_json::Value>(&s).ok());
    let path = draft_archive_path(dir);
    let absolute_dir = dir.to_string_lossy().into_owned();
    Ok(DocumentFile {
        name: format!("{}.typz", meta.title),
        path: path.to_string_lossy().into_owned(),
        format: "typz".into(),
        content,
        modified_at: meta.modified_at.clone(),
        sidecar,
        assets_dir: Some(absolute_dir.clone()),
        is_draft: true,
    })
}

/// 新建空白文档：只在应用缓存目录建立暂存草稿，不在用户目录落文件，也不进最近文件。
pub(crate) fn create_draft(app: &AppHandle, settings: &Settings) -> Result<DocumentFile, String> {
    let title = next_untitled_title(app);
    let id = next_draft_id();
    let dir = draft_dir(app, &id)?;
    fs::create_dir_all(dir.join("assets")).map_err(|e| format!("创建草稿目录失败: {e}"))?;
    let content = default_typst_source(&title, settings);
    let now = now_iso();
    let meta = DraftMeta {
        id: id.clone(),
        title: title.clone(),
        created_at: now.clone(),
        modified_at: now.clone(),
    };
    let doc = DocumentFile {
        name: format!("{title}.typz"),
        path: draft_archive_path(&dir).to_string_lossy().into_owned(),
        format: "typz".into(),
        content,
        modified_at: now,
        sidecar: None,
        assets_dir: Some(dir.to_string_lossy().into_owned()),
        is_draft: true,
    };
    write_document_work_dir(&dir, &doc)?;
    write_draft_meta(&dir, &meta)?;
    Ok(doc)
}

/// 自动保存 / 手动保存草稿：写入暂存目录并刷新元数据，不写最近文件。
pub(crate) fn save_draft(
    _app: &AppHandle,
    state: &State<'_, AppState>,
    doc: &DocumentFile,
) -> Result<DocumentFile, String> {
    let key = doc.path.clone();
    let dir = state
        .typz_work_dirs
        .lock()
        .map_err(|_| "内部状态锁失败".to_string())?
        .get(&key)
        .cloned()
        .or_else(|| {
            doc.assets_dir
                .as_ref()
                .map(PathBuf::from)
                .filter(|p| p.join("draft.json").exists())
        })
        .ok_or_else(|| "找不到草稿暂存目录".to_string())?;
    let mut meta = read_draft_meta(&dir).ok_or_else(|| "草稿元数据丢失".to_string())?;
    meta.modified_at = now_iso();
    write_document_work_dir(&dir, doc)?;
    write_draft_meta(&dir, &meta)?;
    let mut updated = doc.clone();
    updated.modified_at = meta.modified_at.clone();
    updated.name = format!("{}.typz", meta.title);
    Ok(updated)
}

/// 另存为正式文档（.typz / .typ）：将草稿或已有工作目录内容转到目标路径并清理草稿。
pub(crate) fn commit_document_as(
    app: &AppHandle,
    state: &State<'_, AppState>,
    target: &Path,
    doc: &DocumentFile,
) -> Result<DocumentFile, String> {
    let ext = target
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .ok_or_else(|| "目标文件缺少扩展名".to_string())?;
    let format = match ext.as_str() {
        "typ" => "typ",
        "typz" => "typz",
        _ => return Err("仅支持 .typ 与 .typz".into()),
    };
    let settings = read_settings(app)?;
    let mut updated = doc.clone();
    updated.name = target
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "未命名.typz".into());
    updated.path = target.to_string_lossy().into_owned();
    updated.format = format.into();
    updated.is_draft = false;
    updated.modified_at = now_iso();

    // 先取得源目录（草稿目录或已打开 .typz 的解压目录），再把资源迁移到新目标工作目录
    let src_dir = if doc.is_draft {
        state
            .typz_work_dirs
            .lock()
            .map_err(|_| "内部状态锁失败".to_string())?
            .get(&doc.path)
            .cloned()
            .or_else(|| doc.assets_dir.as_ref().map(PathBuf::from))
    } else {
        state
            .typz_work_dirs
            .lock()
            .map_err(|_| "内部状态锁失败".to_string())?
            .get(&doc.path)
            .cloned()
            .or_else(|| doc.assets_dir.as_ref().map(PathBuf::from))
    };

    // 另存为正式文档前做 Typst 编译校验：校验失败不得写出损坏文件，也不清理草稿
    let assets_for_validate = src_dir.clone().filter(|s| s.is_dir());
    if let Err(errors) = crate::commands::typst_engine::validate_compile(&updated.content, assets_for_validate) {
        return Err(format!(
            "保存已取消：文档未通过 Typst 编译校验（草稿/原文件保持不变）。{}",
            errors.join("；")
        ));
    }

    if format == "typ" {
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("创建目标目录失败: {e}"))?;
        }
        fs::write(target, &updated.content).map_err(|e| format!("保存 .typ 失败: {e}"))?;
        if let Some(src) = src_dir.as_ref().filter(|s| s.is_dir()) {
            let assets_src = src.join("assets");
            if assets_src.is_dir() {
                let assets_dst = target.parent().unwrap_or(Path::new(".")).join("assets");
                copy_dir(&assets_src, &assets_dst)?;
                updated.assets_dir = Some(assets_dst.to_string_lossy().into_owned());
            }
        }
    } else {
        let dest = if doc.is_draft {
            work_dir_for(target, &settings)
        } else if let Some(existing) = src_dir.clone().filter(|s| s.is_dir()) {
            existing
        } else {
            work_dir_for(target, &settings)
        };
        if let Some(src) = src_dir.as_ref().filter(|s| s.is_dir() && s.as_path() != dest.as_path()) {
            copy_dir(src, &dest)?;
        }
        write_document_work_dir(&dest, &updated)?;
        pack_typz(&dest, target)?;
        updated.assets_dir = Some(dest.to_string_lossy().into_owned());
        state
            .typz_work_dirs
            .lock()
            .map_err(|_| "内部状态锁失败".to_string())?
            .insert(updated.path.clone(), dest);
    }

    // 草稿转为正式文件后清理草稿目录与映射
    if doc.is_draft {
        if let Some(dir) = doc
            .assets_dir
            .as_ref()
            .map(PathBuf::from)
            .filter(|p| p.join("draft.json").exists())
        {
            let _ = fs::remove_dir_all(&dir);
        }
        state
            .typz_work_dirs
            .lock()
            .map_err(|_| "内部状态锁失败".to_string())?
            .remove(&doc.path);
    }
    record_recent(app, &updated)?;
    Ok(updated)
}

fn collect_drafts(app: &AppHandle, include_ignored: bool) -> Result<Vec<DraftInfo>, String> {
    let mut out = Vec::new();
    for entry in fs::read_dir(drafts_dir(app)?).map_err(|e| format!("读取草稿目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("读取草稿失败: {e}"))?;
        if !entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            continue;
        }
        let dir = entry.path();
        let ignored = is_draft_ignored(&dir);
        if ignored && !include_ignored {
            continue;
        }
        if let Some(meta) = read_draft_meta(&dir) {
            out.push(DraftInfo {
                id: meta.id,
                title: meta.title,
                modified_at: meta.modified_at,
                path: draft_archive_path(&dir).to_string_lossy().into_owned(),
                ignored,
            });
        }
    }
    out.sort_by(|a, b| b.modified_at.cmp(&a.modified_at));
    Ok(out)
}

/// 启动时可提示恢复的草稿（排除已点过「稍后处理」被持久忽略的）。
#[tauri::command]
pub fn list_recoverable_drafts(app: AppHandle) -> Result<Vec<DraftInfo>, String> {
    collect_drafts(&app, false)
}

/// 草稿管理：列出全部暂存草稿（包括被忽略的）。
#[tauri::command]
pub fn list_all_drafts(app: AppHandle) -> Result<Vec<DraftInfo>, String> {
    collect_drafts(&app, true)
}

/// 「稍后处理」：持久忽略指定草稿，后续启动不再弹恢复框。
#[tauri::command]
pub fn dismiss_draft(app: AppHandle, draft_id: String) -> Result<(), String> {
    let dir = draft_dir(&app, &draft_id)?;
    if dir.exists() {
        set_draft_ignored(&dir, true)?;
    }
    Ok(())
}

/// 「稍后处理」全部：持久忽略当前所有待恢复草稿。
#[tauri::command]
pub fn dismiss_all_drafts(app: AppHandle) -> Result<(), String> {
    for entry in fs::read_dir(drafts_dir(&app)?).map_err(|e| format!("读取草稿目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("读取草稿失败: {e}"))?;
        let dir = entry.path();
        if entry.file_type().map(|t| t.is_dir()).unwrap_or(false) && dir.join("draft.json").exists() {
            let _ = set_draft_ignored(&dir, true);
        }
    }
    Ok(())
}

/// 草稿管理：清空全部暂存草稿（含已忽略的）。
#[tauri::command]
pub fn delete_all_drafts(app: AppHandle, state: State<'_, AppState>) -> Result<u32, String> {
    let mut removed = 0u32;
    let mut markers: Vec<String> = Vec::new();
    for entry in fs::read_dir(drafts_dir(&app)?).map_err(|e| format!("读取草稿目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("读取草稿失败: {e}"))?;
        let dir = entry.path();
        if !entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            continue;
        }
        markers.push(draft_archive_path(&dir).to_string_lossy().into_owned());
        if fs::remove_dir_all(&dir).is_ok() {
            removed += 1;
        }
    }
    if let Ok(mut map) = state.typz_work_dirs.lock() {
        for m in markers {
            map.remove(&m);
        }
    }
    Ok(removed)
}

#[tauri::command]
pub fn open_draft(
    app: AppHandle,
    state: State<'_, AppState>,
    draft_id: String,
) -> Result<DocumentFile, String> {
    let dir = draft_dir(&app, &draft_id)?;
    let meta = read_draft_meta(&dir).ok_or_else(|| "草稿不存在或已损坏".to_string())?;
    // 恢复草稿时清除忽略标记，之后若再次异常退出仍可正常提示恢复
    let _ = set_draft_ignored(&dir, false);
    let doc = draft_document(&dir, &meta)?;
    state
        .typz_work_dirs
        .lock()
        .map_err(|_| "内部状态锁失败".to_string())?
        .insert(doc.path.clone(), dir);
    Ok(doc)
}

#[tauri::command]
pub fn delete_draft(
    app: AppHandle,
    state: State<'_, AppState>,
    draft_id: String,
) -> Result<(), String> {
    let dir = draft_dir(&app, &draft_id)?;
    if dir.exists() {
        fs::remove_dir_all(&dir).map_err(|e| format!("删除草稿失败: {e}"))?;
    }
    let marker = draft_archive_path(&dir).to_string_lossy().into_owned();
    state
        .typz_work_dirs
        .lock()
        .map_err(|_| "内部状态锁失败".to_string())?
        .remove(&marker);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ignore_marker_roundtrip_and_validation() {
        let dir = std::env::temp_dir().join(format!("typdoc-draft-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        assert!(!is_draft_ignored(&dir), "新建草稿默认不忽略");
        set_draft_ignored(&dir, true).unwrap();
        assert!(is_draft_ignored(&dir), "稍后处理后应写入 ignored 标记");
        set_draft_ignored(&dir, false).unwrap();
        assert!(!is_draft_ignored(&dir), "恢复草稿后应清除 ignored 标记");
        let _ = fs::remove_dir_all(&dir);
        assert!(validate_draft_id("../escape").is_err(), "草稿 ID 必须防路径穿越");
        assert!(validate_draft_id("d1_123_0").is_ok());
    }
}
