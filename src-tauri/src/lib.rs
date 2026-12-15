use kurobar_store::init_connection;
use rusqlite::Connection;
use std::sync::{Arc, Mutex};
use tauri::Manager;

mod api;
#[cfg(target_os = "android")]
mod bridge;
mod crash;
mod remote;
#[cfg(target_os = "android")]
mod secure;
mod qr;
mod sync;

pub struct StorageState {
    pub conn: Arc<Mutex<Connection>>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(qr::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            crash::install(&dir);
            let conn =
                init_connection(&dir.join("notch.db")).map_err(std::io::Error::other)?;
            app.manage(StorageState {
                conn: Arc::new(Mutex::new(conn)),
            });
            app.manage(sync::SyncState::new(dir));
            sync::spawn_sync_loop(app.handle().clone());
            app.manage(remote::RemoteState::new());
            remote::spawn_remote_loop(app.handle().clone());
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
            crash::crash_reports,
            crash::crash_clear,
            sync::sync_status,
            sync::sync_pair_join,
            sync::sync_pair_cancel,
            sync::sync_now,
            sync::sync_devices,
            sync::sync_revoke_device,
            sync::sync_unpair,
            qr::qr_scan,
            remote::notch_status,
            remote::notch_command,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
