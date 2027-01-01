mod commands;
mod models;
mod state;

use state::AppState;
use std::path::PathBuf;
use tauri::{Emitter, Manager};

/// 从启动参数中找出第一个存在的 .typz/.typ 文件路径（Windows 双击文件关联启动）。
pub(crate) fn startup_file_from_args<I: IntoIterator<Item = String>>(args: I) -> Option<PathBuf> {
    for raw in args.into_iter().skip(1) {
        let trimmed = raw.trim().trim_matches('"');
        if trimmed.starts_with('-') {
            continue;
        }
        let lower = trimmed.to_ascii_lowercase();
        if !(lower.ends_with(".typz") || lower.ends_with(".typ")) {
            continue;
        }
        let candidate = PathBuf::from(trimmed);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // 单实例必须最先注册：应用已运行时双击 .typz/.typ 不再启动第二实例，
        // 由回调把新实例的参数转发给已有窗口并聚焦。
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            let payload: Option<String> =
                startup_file_from_args(args).map(|p| p.to_string_lossy().into_owned());
            // 早到兜底：先写入 pending_open，前端注册监听后主动取走（事件竞态不丢文件）
            if let Some(path) = &payload {
                let state = app.state::<AppState>();
                let mut guard = match state.pending_open.lock() {
                    Ok(g) => g,
                    Err(_) => {
                        let _ = app.emit("typdoc-open-file-request", payload.clone());
                        return;
                    }
                };
                *guard = Some(path.clone());
                drop(guard);
            }
            let _ = app.emit("typdoc-open-file-request", payload);
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        // v0.1.10 应用内更新：tauri-plugin-updater（minisign 验签 + 静态更新清单）
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(AppState::default())
        .manage(commands::updater::UpdaterState::default())
        .setup(|app| {
            if let Some(file) = startup_file_from_args(std::env::args()) {
                let state = app.state::<AppState>();
                let mut guard = match state.startup_file.lock() {
                    Ok(g) => g,
                    Err(_) => return Ok(()),
                };
                *guard = Some(file.to_string_lossy().into_owned());
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                if !app.state::<AppState>().allow_close() {
                    // 先阻止退出，通知前端按 Word 范式弹出「保存 / 不保存 / 取消」询问。
                    api.prevent_close();
                    let _ = window.emit("typdoc-close-requested", ());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::settings::load_settings,
            commands::settings::save_settings,
            commands::settings::list_recent_files,
            commands::settings::clear_recent_files,
            commands::settings::get_shortcuts,
            commands::fonts::list_system_fonts,
            commands::files::create_blank_document,
            commands::files::open_document,
            commands::files::pick_document,
            commands::files::pick_document_path,
            commands::files::save_document,
            commands::files::save_document_as,
            commands::files::pick_save_path,
            commands::files::pick_image_asset,
            commands::files::save_image_data,
            commands::files::read_image_asset,
            commands::drafts::delete_draft,
            commands::drafts::list_recoverable_drafts,
            commands::drafts::list_all_drafts,
            commands::drafts::dismiss_draft,
            commands::drafts::dismiss_all_drafts,
            commands::drafts::delete_all_drafts,
            commands::drafts::open_draft,
            commands::snapshots::create_snapshot,
            commands::snapshots::list_snapshots,
            commands::snapshots::read_snapshot,
            commands::snapshots::restore_snapshot,
            commands::snapshots::cleanup_snapshots,
            commands::typst_engine::compile_preview,
            commands::typst_engine::compile_pages,
            commands::typst_engine::export_pdf,
            commands::typst_engine::export_svg_preview,
            commands::typst_engine::prepare_print_pdf,
            commands::typst_engine::open_in_shell,
            commands::typst_engine::typst_compile_smoke,
            commands::updater::typdoc_updater_check_source,
            commands::updater::typdoc_updater_install,
            commands::docx::pick_docx_document,
            commands::docx::docx_import,
            commands::docx::docx_export,
            confirm_close,
            take_startup_file,
            take_pending_open,
        ])
        .run(tauri::generate_context!())
        .expect("error while running TypDoc");
}

/// 前端完成保存询问后调用：打开关闭闸门并请求主窗口关闭。
#[tauri::command]
fn confirm_close(app: tauri::AppHandle) -> Result<(), String> {
    app.state::<AppState>().set_allow_close(true);
    if let Some(window) = app.get_webview_window("main") {
        window.close().map_err(|e| format!("关闭窗口失败: {e}"))?;
    }
    Ok(())
}

/// 前端启动时调用：一次性取走单实例转发早到的打开请求（v0.1.6 竞态兜底）。
#[tauri::command]
fn take_pending_open(state: tauri::State<'_, AppState>) -> Option<String> {
    match state.pending_open.lock() {
        Ok(mut guard) => guard.take(),
        Err(_) => None,
    }
}

/// 前端启动时调用：一次性取走双击文件关联传入的 .typz/.typ 路径。
#[tauri::command]
fn take_startup_file(state: tauri::State<'_, AppState>) -> Option<String> {
    state
        .startup_file
        .lock()
        .ok()
        .and_then(|mut slot| slot.take())
}

#[cfg(test)]
mod startup_tests {
    use super::startup_file_from_args;
    use std::fs;

    #[test]
    fn startup_arg_picks_existing_typz_or_typ() {
        let dir = std::env::temp_dir().join(format!("typdoc-startup-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let f = dir.join("doc.typz");
        fs::write(&f, "x").unwrap();
        let path = f.to_string_lossy().into_owned();
        assert_eq!(
            startup_file_from_args(vec!["typdoc.exe".into(), "--flag".into(), path.clone()]),
            Some(f.clone()),
            "启动参数中的存在的 .typz 应被识别"
        );
        assert_eq!(
            startup_file_from_args(vec!["typdoc.exe".into(), dir.join("missing.typz").to_string_lossy().into_owned()]),
            None,
            "不存在的路径应忽略"
        );
        let txt = dir.join("a.txt");
        fs::write(&txt, "x").unwrap();
        assert_eq!(
            startup_file_from_args(vec!["typdoc.exe".into(), txt.to_string_lossy().into_owned()]),
            None,
            "非 .typz/.typ 扩展名应忽略"
        );
        let _ = fs::remove_dir_all(&dir);
    }
}
