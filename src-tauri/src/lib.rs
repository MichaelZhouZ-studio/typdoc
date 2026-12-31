mod commands;
mod models;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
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
            commands::files::pick_save_path,
            commands::files::pick_image_asset,
            commands::typst_engine::compile_preview,
            commands::typst_engine::export_pdf,
            commands::typst_engine::open_in_shell,
            commands::typst_engine::typst_compile_smoke,
        ])
        .run(tauri::generate_context!())
        .expect("error while running TypDoc");
}
