use kurobar_store::init_connection;
use rusqlite::Connection;
use std::sync::{Arc, Mutex};
use tauri::Manager;

mod api;

pub struct StorageState {
    pub conn: Arc<Mutex<Connection>>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let conn =
                init_connection(&dir.join("notch.db")).map_err(std::io::Error::other)?;
            app.manage(StorageState {
                conn: Arc::new(Mutex::new(conn)),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            api::list_notes,
            api::add_note_item,
            api::update_note_item,
            api::delete_note_item,
            api::list_reminders,
            api::parse_reminder_preview,
            api::add_reminder,
            api::snooze_reminder,
            api::dismiss_reminder,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
