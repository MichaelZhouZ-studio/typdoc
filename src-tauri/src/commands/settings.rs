use std::fs;
use std::path::{Path, PathBuf};

use chrono::{SecondsFormat, Utc};
use serde_json::json;
use tauri::{AppHandle, Manager};

use crate::commands::fonts::{resolve_font_chain, sanitize_default_font};
use crate::models::{DocumentFile, RecentFile, Settings, ShortcutItem};

const SETTINGS_FILE: &str = "settings.json";
const RECENT_FILE: &str = "recent_files.json";

pub(crate) fn now_iso() -> String {
    Utc::now().to_rfc3339_opts(SecondsFormat::Secs, true)
}

pub(crate) fn config_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("无法获取应用配置目录: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建应用配置目录: {e}"))?;
    Ok(dir)
}

pub(crate) fn read_settings(app: &AppHandle) -> Result<Settings, String> {
    let path = config_dir(app)?.join(SETTINGS_FILE);
    if !path.exists() {
        let defaults = Settings::default();
        write_settings_file(&path, &defaults)?;
        return Ok(defaults);
    }
    let text = fs::read_to_string(&path).map_err(|e| format!("读取设置失败: {e}"))?;
    let mut settings = serde_json::from_str::<Settings>(&text)
        .map_err(|e| format!("解析设置失败（将回退默认值）: {e}"))
        .or_else(|_| -> Result<Settings, String> {
            let defaults = Settings::default();
            write_settings_file(&path, &defaults)?;
            Ok(defaults)
        })?;
    // 校验持久化的默认字体：旧配置可能保存了本机不存在的字体，回退到 DengXian 并写回。
    let installed = crate::commands::typst_engine::installed_font_families();
    let mut changed = false;
    if !installed.is_empty() {
        let normalized = sanitize_default_font(&settings.default_font, &installed);
        if normalized != settings.default_font {
            settings.default_font = normalized;
            changed = true;
        }
    }
    // v0.1.6：旧配置/旧文档可能把纸张存成 Typst 名（iso-b5 / us-letter / a5 等），统一归一化为设置面板取值。
    let normalized_paper = normalize_settings_paper(&settings.paper);
    if normalized_paper != settings.paper {
        settings.paper = normalized_paper;
        changed = true;
    }
    if changed {
        write_settings_file(&path, &settings)?;
    }
    Ok(settings)
}

/// 纸张名归一化：iso-b5/b5 → b5，us-letter/letter → letter，其余（含 a5/自定义）回退 a4。
pub(crate) fn normalize_settings_paper(paper: &str) -> String {
    match paper.trim().to_lowercase().as_str() {
        "b5" | "iso-b5" => "b5".into(),
        "letter" | "us-letter" => "letter".into(),
        _ => "a4".into(),
    }
}

fn write_settings_file(path: &Path, settings: &Settings) -> Result<(), String> {
    let text = serde_json::to_string_pretty(settings).map_err(|e| format!("序列化设置失败: {e}"))?;
    fs::write(path, text).map_err(|e| format!("写入设置失败: {e}"))
}

fn write_json_atomic(path: &Path, value: &serde_json::Value) -> Result<(), String> {
    let tmp = path.with_extension("json.tmp");
    let text = serde_json::to_string_pretty(value).map_err(|e| format!("序列化失败: {e}"))?;
    fs::write(&tmp, text).map_err(|e| format!("写入临时文件失败: {e}"))?;
    fs::rename(&tmp, path).map_err(|e| format!("替换配置文件失败: {e}"))
}

/// 生成干净、可独立编译的中文默认 Typst 文档源码（与前端 defaults.ts 保持一致）。
pub(crate) fn default_typst_source(title: &str, settings: &Settings) -> String {
    let escape = |s: &str| s.replace('\\', "\\\\").replace('"', "\\\"");
    let installed = crate::commands::typst_engine::installed_font_families();
    let chain_fonts = resolve_font_chain(&settings.default_font, &installed);
    // 只把真实安装的字体传给 Typst；若系统未检测到任何字体则不写 font 行，避免 unknown font family。
    let font_line = if chain_fonts.is_empty() {
        String::new()
    } else {
        let chain = chain_fonts
            .iter()
            .map(|f| format!("\"{}\"", escape(f)))
            .collect::<Vec<_>>()
            .join(", ");
        format!("  font: ({}),\n", chain)
    };
    let arg = settings.default_font_size_arg;
    let arg_str = if arg.fract() == 0.0 {
        format!("{arg:.0}")
    } else {
        format!("{arg:.1}")
    };
    // 应用设置里的 a4/b5/letter → Typst 合法 paper 名
    let paper = match settings.paper.as_str() {
        "b5" => "iso-b5",
        "letter" => "us-letter",
        other => other,
    };
    format!(
        "#import \"@preview/pointless-size:0.1.3\": zh, zihao\n\
         #set document(title: \"{}\")\n\
         #set page(paper: \"{}\", margin: (x: {}cm, y: {}cm))\n\
         #set text(\n\
         {}\x20 lang: \"zh\",\n\
         \x20 region: \"CN\",\n\
         \x20 size: zh({}),\n\
         )\n\
         #set par(justify: true, first-line-indent: (amount: 2em, all: true))\n\
         \n\
         = {}\n\
         \n\
         在这里开始输入正文。\n",
        escape(title),
        paper,
        settings.margin_x,
        settings.margin_y,
        font_line,
        arg_str,
        title
    )
}

pub(crate) fn record_recent(app: &AppHandle, doc: &DocumentFile) -> Result<(), String> {
    let settings = read_settings(app)?;
    let path = config_dir(app)?.join(RECENT_FILE);
    let mut list: Vec<RecentFile> = if path.exists() {
        let text = fs::read_to_string(&path).map_err(|e| format!("读取最近文件失败: {e}"))?;
        serde_json::from_str(&text).unwrap_or_default()
    } else {
        Vec::new()
    };
    let entry = RecentFile {
        id: doc.path.clone(),
        name: doc.name.clone(),
        path: doc.path.clone(),
        modified_at: doc.modified_at.clone(),
        format: doc.format.clone(),
    };
    list.retain(|r| r.path != entry.path);
    list.insert(0, entry);
    list.truncate(settings.recent_files_limit.max(1));
    write_json_atomic(&path, &json!(list))
}

#[tauri::command]
pub fn load_settings(app: AppHandle) -> Result<Settings, String> {
    read_settings(&app)
}

#[tauri::command]
pub fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    let mut settings = settings;
    let installed = crate::commands::typst_engine::installed_font_families();
    if !installed.is_empty() {
        settings.default_font = sanitize_default_font(&settings.default_font, &installed);
    }
    let path = config_dir(&app)?.join(SETTINGS_FILE);
    write_settings_file(&path, &settings)
}

#[tauri::command]
pub fn list_recent_files(app: AppHandle) -> Result<Vec<RecentFile>, String> {
    let settings = read_settings(&app)?;
    let path = config_dir(&app)?.join(RECENT_FILE);
    if !path.exists() {
        return Ok(Vec::new());
    }
    let text = fs::read_to_string(&path).map_err(|e| format!("读取最近文件失败: {e}"))?;
    let mut list: Vec<RecentFile> =
        serde_json::from_str(&text).map_err(|e| format!("解析最近文件失败: {e}"))?;
    list.truncate(settings.recent_files_limit.max(1));
    Ok(list)
}

#[tauri::command]
pub fn clear_recent_files(app: AppHandle) -> Result<(), String> {
    let path = config_dir(&app)?.join(RECENT_FILE);
    write_json_atomic(&path, &json!([]))
}

#[tauri::command]
pub fn get_shortcuts() -> Vec<ShortcutItem> {
    let items: &[(&str, &str)] = &[
        ("Ctrl + N", "新建空白文档"),
        ("Ctrl + O", "打开文档"),
        ("Ctrl + S", "保存文档"),
        ("Ctrl + P", "打印预览"),
        ("Ctrl + Z", "撤销"),
        ("Ctrl + Y / Ctrl + Shift + Z", "重做"),
        ("Ctrl + B", "加粗"),
        ("Ctrl + I", "斜体"),
        ("Ctrl + U", "下划线"),
        ("Ctrl + F", "查找"),
        ("Ctrl + H", "替换"),
        ("Ctrl + 1 / 2 / 3", "应用标题 1 / 2 / 3（再按一次恢复正文）"),
        ("Ctrl + Alt + M", "新建批注（Word 同款为 Ctrl+Alt+M）"),
        ("Ctrl + Shift + E", "修订开关（审阅模式）"),
        ("Ctrl + C / V / X", "复制 / 粘贴 / 剪切（保留系统默认行为）"),
        ("Ctrl + ,", "打开选项（规划）"),
        ("Alt + F4", "退出应用"),
    ];
    items
        .iter()
        .map(|(keys, action)| ShortcutItem {
            keys: (*keys).into(),
            action: (*action).into(),
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{default_typst_source, normalize_settings_paper};
    use crate::models::Settings;

    #[test]
    fn default_source_has_single_title_and_no_test_residue() {
        let settings = Settings {
            default_font: "DengXian".into(),
            default_font_size_arg: 5.0,
            paper: "a4".into(),
            margin_x: 2.5,
            margin_y: 2.5,
            ..Settings::default()
        };
        let src = default_typst_source("未命名 9", &settings);
        assert_eq!(src.lines().filter(|l| l.starts_with("= ")).count(), 1, "新建模板标题行恒为 1（单一真源）");
        assert!(src.contains("= 未命名 9"), "新建模板应包含未命名标题");
        assert_eq!(src.matches("在这里开始输入正文。").count(), 1, "新建模板只有一处正文占位");
        for kw in ["Z1", "Z2", "W1", "W2", "验收", "测试表格", "#table("] {
            assert!(!src.contains(kw), "默认模板不得包含测试残留：{kw}");
        }
    }

    #[test]
    fn normalize_settings_paper_maps_legacy_typst_names() {
        assert_eq!(normalize_settings_paper("iso-b5"), "b5");
        assert_eq!(normalize_settings_paper("B5"), "b5");
        assert_eq!(normalize_settings_paper("us-letter"), "letter");
        assert_eq!(normalize_settings_paper("letter"), "letter");
        assert_eq!(normalize_settings_paper("a4"), "a4");
        assert_eq!(normalize_settings_paper("a5"), "a4");
        assert_eq!(normalize_settings_paper(""), "a4");
    }
}
