use std::fs;
use std::path::{Path, PathBuf};

use chrono::{SecondsFormat, Utc};
use serde_json::json;
use tauri::{AppHandle, Manager};

use crate::models::{DocumentFile, RecentFile, Settings, ShortcutItem, FALLBACK_FONTS};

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
    serde_json::from_str::<Settings>(&text)
        .map_err(|e| format!("解析设置失败（将回退默认值）: {e}"))
        .or_else(|_| {
            let defaults = Settings::default();
            write_settings_file(&path, &defaults)?;
            Ok(defaults)
        })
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
    let chain = std::iter::once(settings.default_font.as_str())
        .chain(FALLBACK_FONTS.iter().copied().filter(|f| *f != settings.default_font))
        .map(|f| format!("\"{}\"", escape(f)))
        .collect::<Vec<_>>()
        .join(", ");
    let arg = settings.default_font_size_arg;
    let arg_str = if arg.fract() == 0.0 {
        format!("{arg:.0}")
    } else {
        format!("{arg:.1}")
    };
    format!(
        "#import \"@preview/pointless-size:0.1.3\": zh, zihao\n\
         #set document(title: \"{}\")\n\
         #set page(paper: \"{}\", margin: (x: {}cm, y: {}cm))\n\
         #set text(\n\
         \x20 font: ({}),\n\
         \x20 lang: \"zh\",\n\
         \x20 region: \"CN\",\n\
         \x20 size: zh({}),\n\
         )\n\
         #set par(justify: true, first-line-indent: (amount: 2em, all: true))\n\
         \n\
         = {}\n\
         \n\
         在这里开始输入正文。\n",
        escape(title),
        settings.paper,
        settings.margin_x,
        settings.margin_y,
        chain,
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
    vec![
        ShortcutItem { keys: "Ctrl + N".into(), action: "新建空白文档（规划）".into() },
        ShortcutItem { keys: "Ctrl + O".into(), action: "打开文档（规划）".into() },
        ShortcutItem { keys: "Ctrl + S".into(), action: "保存文档（规划）".into() },
        ShortcutItem { keys: "Ctrl + ,".into(), action: "打开选项（规划）".into() },
        ShortcutItem { keys: "Alt + F4".into(), action: "退出应用".into() },
    ]
}
