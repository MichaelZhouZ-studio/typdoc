mod commands;
mod models;
mod state;

use state::AppState;
use tauri::{Emitter, Manager};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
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
            commands::files::save_document,
            commands::files::save_document_as,
            commands::files::pick_save_path,
            commands::files::pick_image_asset,
            commands::files::read_image_asset,
            commands::drafts::delete_draft,
            commands::drafts::list_recoverable_drafts,
            commands::drafts::open_draft,
            commands::snapshots::create_snapshot,
            commands::snapshots::list_snapshots,
            commands::snapshots::read_snapshot,
            commands::snapshots::restore_snapshot,
            commands::snapshots::cleanup_snapshots,
            commands::typst_engine::compile_preview,
            commands::typst_engine::export_pdf,
            commands::typst_engine::export_svg_preview,
            commands::typst_engine::prepare_print_pdf,
            commands::typst_engine::open_in_shell,
            commands::typst_engine::typst_compile_smoke,
            confirm_close,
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
