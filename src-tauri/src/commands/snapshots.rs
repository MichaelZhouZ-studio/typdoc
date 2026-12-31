use std::collections::hash_map::DefaultHasher;
use std::fs;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};

use chrono::Utc;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::commands::drafts::copy_dir;
use crate::commands::settings::{config_dir, now_iso, read_settings};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SnapshotInfo {
    pub id: String,
    pub created_at: String,
    pub bytes: usize,
    pub has_sidecar: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SnapshotContent {
    pub main_typ: String,
    pub state_json: Option<String>,
}

fn snapshots_root(app: &AppHandle) -> Result<PathBuf, String> {
    let root = match app.path().app_data_dir() {
        Ok(p) => p,
        Err(_) => config_dir(app)?,
    };
    let dir = root.join("snapshots");
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建快照目录: {e}"))?;
    Ok(dir)
}

fn key_dir(app: &AppHandle, doc_key: &str) -> Result<PathBuf, String> {
    let mut hasher = DefaultHasher::new();
    doc_key.hash(&mut hasher);
    let dir = snapshots_root(app)?.join(format!("{:016x}", hasher.finish()));
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建文档快照目录: {e}"))?;
    Ok(dir)
}

fn read_meta(dir: &Path) -> Option<SnapshotInfo> {
    let text = fs::read_to_string(dir.join("meta.json")).ok()?;
    serde_json::from_str::<SnapshotInfo>(&text).ok()
}

fn prune(root: &Path, keep: usize) -> Result<(), String> {
    let mut items: Vec<(String, PathBuf)> = Vec::new();
    for entry in fs::read_dir(root).map_err(|e| format!("遍历快照失败: {e}"))? {
        let entry = entry.map_err(|e| format!("遍历快照失败: {e}"))?;
        if entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            if let Some(meta) = read_meta(&entry.path()) {
                items.push((meta.created_at, entry.path()));
            }
        }
    }
    items.sort_by(|a, b| b.0.cmp(&a.0));
    for (_, path) in items.into_iter().skip(keep) {
        let _ = fs::remove_dir_all(&path);
    }
    Ok(())
}

fn create_snapshot_internal(
    app: &AppHandle,
    doc_key: &str,
    source: &str,
    sidecar: Option<&serde_json::Value>,
    assets_dir: Option<&str>,
    force: bool,
) -> Result<Option<SnapshotInfo>, String> {
    let settings = read_settings(app)?;
    if !force && !settings.auto_snapshot {
        return Ok(None);
    }
    let root = key_dir(app, doc_key)?;
    let id = format!("{}_{}", Utc::now().timestamp_millis(), Utc::now().timestamp_subsec_millis());
    let dir = root.join(&id);
    fs::create_dir_all(dir.join("assets")).map_err(|e| format!("创建快照目录失败: {e}"))?;
    fs::write(dir.join("main.typ"), source).map_err(|e| format!("写入快照 main.typ 失败: {e}"))?;
    fs::write(
        dir.join("typst.toml"),
        "[package]\nname = \"typdoc-document\"\nversion = \"0.1.0\"\nentrypoint = \"main.typ\"\n",
    )
    .map_err(|e| format!("写入快照 typst.toml 失败: {e}"))?;
    if let Some(value) = sidecar {
        let text = serde_json::to_string_pretty(value)
            .map_err(|e| format!("序列化快照 sidecar 失败: {e}"))?;
        fs::write(dir.join("state.json"), text)
            .map_err(|e| format!("写入快照 state.json 失败: {e}"))?;
    }
    if let Some(assets) = assets_dir {
        let src = PathBuf::from(assets).join("assets");
        if src.is_dir() {
            copy_dir(&src, &dir.join("assets"))?;
        }
    }
    let info = SnapshotInfo {
        id: id.clone(),
        created_at: now_iso(),
        bytes: source.len(),
        has_sidecar: sidecar.is_some(),
    };
    fs::write(dir.join("meta.json"), serde_json::to_string_pretty(&info).unwrap())
        .map_err(|e| format!("写入快照元数据失败: {e}"))?;
    prune(&root, settings.snapshot_limit.max(1))?;
    Ok(Some(info))
}

fn snapshot_content(root: &Path, id: &str) -> Result<SnapshotContent, String> {
    validate_id(id)?;
    let dir = root.join(id);
    let main = dir.join("main.typ");
    if !main.exists() {
        return Err("快照不存在".into());
    }
    Ok(SnapshotContent {
        main_typ: fs::read_to_string(&main).map_err(|e| format!("读取快照失败: {e}"))?,
        state_json: fs::read_to_string(dir.join("state.json")).ok(),
    })
}

fn validate_id(id: &str) -> Result<(), String> {
    if id.is_empty()
        || id.len() > 64
        || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err("非法快照 ID".into());
    }
    Ok(())
}

#[tauri::command]
pub fn create_snapshot(
    app: AppHandle,
    doc_key: String,
    source: String,
    sidecar: Option<serde_json::Value>,
    assets_dir: Option<String>,
) -> Result<Option<SnapshotInfo>, String> {
    create_snapshot_internal(&app, &doc_key, &source, sidecar.as_ref(), assets_dir.as_deref(), false)
}

#[tauri::command]
pub fn list_snapshots(app: AppHandle, doc_key: String) -> Result<Vec<SnapshotInfo>, String> {
    let root = key_dir(&app, &doc_key)?;
    let mut list = Vec::new();
    for entry in fs::read_dir(&root).map_err(|e| format!("读取快照目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("读取快照失败: {e}"))?;
        if entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            if let Some(meta) = read_meta(&entry.path()) {
                list.push(meta);
            }
        }
    }
    list.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    Ok(list)
}

#[tauri::command]
pub fn read_snapshot(app: AppHandle, doc_key: String, id: String) -> Result<SnapshotContent, String> {
    let root = key_dir(&app, &doc_key)?;
    snapshot_content(&root, &id)
}

/// 还原前先强制保存当前状态为快照，防止误操作丢失未保存内容。
#[tauri::command]
pub fn restore_snapshot(
    app: AppHandle,
    doc_key: String,
    id: String,
    current_source: String,
    current_sidecar: Option<serde_json::Value>,
    assets_dir: Option<String>,
) -> Result<SnapshotContent, String> {
    let root = key_dir(&app, &doc_key)?;
    let content = snapshot_content(&root, &id)?;
    create_snapshot_internal(
        &app,
        &doc_key,
        &current_source,
        current_sidecar.as_ref(),
        assets_dir.as_deref(),
        true,
    )?;
    Ok(content)
}

#[tauri::command]
pub fn cleanup_snapshots(app: AppHandle, doc_key: Option<String>) -> Result<usize, String> {
    let mut removed = 0usize;
    let mut roots = Vec::new();
    if let Some(key) = doc_key {
        roots.push(key_dir(&app, &key)?);
    } else {
        for entry in fs::read_dir(snapshots_root(&app)?).map_err(|e| format!("读取快照根目录失败: {e}"))? {
            let p = entry.map_err(|e| format!("读取快照目录失败: {e}"))?.path();
            if p.is_dir() {
                roots.push(p);
            }
        }
    }
    for root in roots {
        let entries: Vec<(String, PathBuf)> = fs::read_dir(&root)
            .map_err(|e| format!("读取快照目录失败: {e}"))?
            .flatten()
            .filter(|e| e.file_type().map(|t| t.is_dir()).unwrap_or(false))
            .filter_map(|e| read_meta(&e.path()).map(|m| (m.created_at, e.path())))
            .collect();
        removed += entries.len();
        for (_, path) in entries {
            let _ = fs::remove_dir_all(&path);
        }
    }
    Ok(removed)
}
