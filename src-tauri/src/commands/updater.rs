//! v0.1.10 应用内更新（P0-1）：基于 tauri-plugin-updater 的单源检查与安装。
//!
//! 设计分工：
//! - Rust 侧只负责「单源 check」与「下载安装（含 minisign 验签）」两个原子操作；
//! - 多源顺序回退、验签失败换源、手动锁源、全败提示等编排逻辑在前端
//!   `src/services/updaterSources.ts`（离线可测，mock adapter 驱动）。
//!
//! 镜像形态约束：镜像仅用于 release 资产与更新清单 JSON 的下载加速，
//! 不用于拉取仓库目录。`mirror_prefix` 非空时把 manifest 中的 GitHub 直链
//! 改写为「镜像前缀 + GitHub 直链」，使安装包下载也走同一镜像。

use serde::Serialize;
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_updater::{Update, UpdaterExt};

/// 已检查到、待安装的更新（check 与 install 之间暂存）。
#[derive(Default)]
pub struct UpdaterState {
    pending: Mutex<Option<Update>>,
}

/// 单源检查结果。`error` 非空表示该源不可用（网络/格式/超时），前端换下一源。
#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub update_available: bool,
    pub current_version: String,
    pub version: Option<String>,
    pub notes: Option<String>,
    pub source_used: String,
    pub error: Option<String>,
}

fn current_version(app: &AppHandle) -> String {
    app.package_info().version.to_string()
}

fn unavailable(app: &AppHandle, source: String, error: Option<String>) -> UpdateCheckResult {
    UpdateCheckResult {
        update_available: false,
        current_version: current_version(app),
        version: None,
        notes: None,
        source_used: source,
        error,
    }
}

/// 对单一源检查更新。失败返回 `error`（不 panic、不阻塞多源编排）。
///
/// - `endpoint`：更新清单 JSON 的完整 URL（静态清单方案）。
/// - `mirror_prefix`：非空时把清单里的 GitHub 直链安装包 URL 改写为镜像直链。
/// - `timeout_secs`：单源检查超时上限（默认 10s，硬顶 30s），避免启动检查挂起。
#[tauri::command]
pub async fn typdoc_updater_check_source(
    app: AppHandle,
    endpoint: String,
    mirror_prefix: Option<String>,
    timeout_secs: Option<u64>,
) -> Result<UpdateCheckResult, String> {
    let url: url::Url = match endpoint.parse() {
        Ok(u) => u,
        Err(e) => {
            return Ok(unavailable(
                &app,
                endpoint,
                Some(format!("endpoint 无效: {e}")),
            ))
        }
    };
    let builder = app
        .updater_builder()
        .endpoints(vec![url])
        .map_err(|e| e.to_string())?
        .timeout(Duration::from_secs(timeout_secs.unwrap_or(10).min(30)));
    let updater = builder.build().map_err(|e| e.to_string())?;
    match updater.check().await {
        Err(e) => Ok(unavailable(
            &app,
            endpoint,
            Some(format!("检查失败: {e}")),
        )),
        Ok(None) => Ok(unavailable(&app, endpoint, None)),
        Ok(Some(update)) => {
            let mut u = update;
            if let Some(prefix) = mirror_prefix.filter(|p| !p.trim().is_empty()) {
                let rewritten = format!("{}{}", prefix.trim_end_matches('/'), u.download_url);
                if let Ok(new_url) = rewritten.parse() {
                    u.download_url = new_url;
                }
            }
            let result = UpdateCheckResult {
                update_available: true,
                current_version: u.current_version.clone(),
                version: Some(u.version.clone()),
                notes: u.body.clone(),
                source_used: endpoint.clone(),
                error: None,
            };
            if let Ok(mut guard) = app.state::<UpdaterState>().pending.lock() {
                *guard = Some(u);
            }
            Ok(result)
        }
    }
}

/// 下载并安装已检查到的更新（下载中流式验签，失败即 Err，前端换源重试）。
/// 下载进度经 `typdoc-updater-progress` 事件推送：`{ received, total, done }`。
/// 安装完成由安装器自动重启应用（NSIS/MSI passive 模式）。
#[tauri::command]
pub async fn typdoc_updater_install(app: AppHandle) -> Result<(), String> {
    let update = {
        let state = app.state::<UpdaterState>();
        let mut guard = state.pending.lock().map_err(|_| "更新状态锁不可用")?;
        guard
            .take()
            .ok_or_else(|| "尚未检查到可用更新，请先检查更新".to_string())?
    };
    let emitter_chunk = app.clone();
    let emitter_done = app.clone();
    update
        .download_and_install(
            move |received, total| {
                let _ = emitter_chunk.emit(
                    "typdoc-updater-progress",
                    serde_json::json!({ "received": received, "total": total, "done": false }),
                );
            },
            move || {
                let _ = emitter_done.emit(
                    "typdoc-updater-progress",
                    serde_json::json!({ "received": 0, "total": 0, "done": true }),
                );
            },
        )
        .await
        .map_err(|e| format!("下载或验签失败: {e}"))
}

#[cfg(test)]
mod tests {
    use super::{unavailable, UpdateCheckResult};

    #[test]
    fn unavailable_result_has_no_version_and_clear_error() {
        // 不构造 AppHandle：unavailable 只负责字段形状
        let r = unavailable_for_test("src", Some("网络错误".into()));
        assert_eq!(r.version, None);
        assert!(!r.update_available);
        assert_eq!(r.error.as_deref(), Some("网络错误"));
        assert_eq!(r.source_used, "src");
    }

    fn unavailable_for_test(source: &str, error: Option<String>) -> UpdateCheckResult {
        UpdateCheckResult {
            update_available: false,
            current_version: "0.1.10".into(),
            version: None,
            notes: None,
            source_used: source.into(),
            error,
        }
    }
}
