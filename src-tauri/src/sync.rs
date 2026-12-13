//! Pairing and background sync for the Android app.
//!
//! This is the mobile adapter over `kurobar-client`: it owns the config
//! directory, exposes Tauri commands, and runs a foreground sync loop while
//! the app process is alive. Android background wakeups (WorkManager) are
//! intentionally out of scope for iteration 5.

use crate::StorageState;
use kurobar_client::client::RelayClient;
use kurobar_client::config::{DeviceView, JoinStart, SyncConfig, SyncReport, SyncStatus};
use kurobar_client::engine::{CURSOR_KEY, SyncEngine};
use kurobar_client::keys::rotate_space_key;
use kurobar_client::pairing::{JoinOutcome, JoinSession};
use kurobar_store::{
    ensure_device_id, get_state, list_pending_outbox_db, now_unix, reset_device_id, set_state,
};
use serde_json::json;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};

pub struct SyncState {
    config_dir: PathBuf,
    status: Mutex<SyncStatus>,
    join_pairing: Mutex<Option<String>>,
}

/// Serializes foreground sync and WorkManager sync in this process.
pub static SYNC_LOCK: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

impl SyncState {
    pub fn new(config_dir: PathBuf) -> Self {
        Self {
            config_dir,
            status: Mutex::new(SyncStatus::default()),
            join_pairing: Mutex::new(None),
        }
    }

    pub fn config_dir(&self) -> &std::path::Path {
        &self.config_dir
    }

    fn status(&self) -> SyncStatus {
        self.status
            .lock()
            .map(|value| value.clone())
            .unwrap_or_default()
    }

    fn update_status(&self, update: impl FnOnce(&mut SyncStatus)) {
        if let Ok(mut status) = self.status.lock() {
            update(&mut status);
        }
    }
}

pub fn device_name() -> String {
    std::process::Command::new("getprop")
        .arg("ro.product.model")
        .output()
        .ok()
        .and_then(|output| String::from_utf8(output.stdout).ok())
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| "Android phone".to_string())
}

fn platform() -> String {
    "android".to_string()
}

fn emit_status(app: &AppHandle, status: SyncStatus) {
    let _ = app.emit("sync-status", status);
}

fn refresh_status_fields(app: &AppHandle, state: &SyncState, config: &SyncConfig) {
    let db = app.state::<StorageState>().conn.clone();
    let (cursor, pending) = db
        .lock()
        .map(|conn| {
            (
                get_state(&conn, CURSOR_KEY)
                    .ok()
                    .flatten()
                    .and_then(|value| value.parse::<i64>().ok())
                    .unwrap_or(0),
                list_pending_outbox_db(&conn)
                    .map(|rows| rows.len() as i64)
                    .unwrap_or(0),
            )
        })
        .unwrap_or((0, 0));
    state.update_status(|status| {
        status.paired = true;
        status.relay_url = Some(config.relay_url.clone());
        status.space_id = Some(config.space_id.clone());
        status.device_id = Some(config.device_id.clone());
        status.device_name = Some(config.device_name.clone());
        status.cursor = cursor;
        status.pending_outbox = pending;
        status.protection = kurobar_client::config::protection_label().map(str::to_string);
    });
}

pub fn spawn_sync_loop(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        loop {
            let state = app.state::<SyncState>();
            let config = match SyncConfig::load(&state.config_dir) {
                Ok(Some(config)) => config,
                Ok(None) => {
                    state.update_status(|status| {
                        status.paired = false;
                        status.connected = false;
                        status.relay_url = None;
                        status.space_id = None;
                        status.device_id = None;
                        status.device_name = None;
                        status.cursor = 0;
                        status.pending_outbox = 0;
                    });
                    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
                    continue;
                }
                Err(error) => {
                    state.update_status(|status| status.error = Some(error));
                    tokio::time::sleep(std::time::Duration::from_secs(5)).await;
                    continue;
                }
            };

            let db = app.state::<StorageState>().conn.clone();
            let mut engine = match SyncEngine::new(config.clone(), db) {
                Ok(engine) => engine,
                Err(error) => {
                    state.update_status(|status| status.error = Some(error));
                    tokio::time::sleep(std::time::Duration::from_secs(5)).await;
                    continue;
                }
            };
            refresh_status_fields(&app, &state, &config);

            let _guard = SYNC_LOCK.lock().await;
            match engine.sync_once().await {
                Ok(report) => {
                    if report.keys_updated {
                        let _ = engine.config().save(&state.config_dir);
                    }
                    let pending = engine.pending_outbox().unwrap_or(0);
                    let cursor = engine.cursor().unwrap_or(0);
                    state.update_status(|status| {
                        status.paired = true;
                        status.connected = true;
                        status.cursor = cursor;
                        status.pending_outbox = pending;
                        status.last_sync_at = Some(now_unix());
                        status.error = None;
                    });
                    emit_status(&app, state.status());
                    if !report.updated.is_empty() {
                        let _ = app.emit("sync-updated", json!({ "kinds": report.updated }));
                    }
                }
                Err(error) => {
                    state.update_status(|status| {
                        status.connected = false;
                        status.error = Some(error);
                    });
                    emit_status(&app, state.status());
                }
            }

            tokio::time::sleep(std::time::Duration::from_secs(3)).await;
        }
    });
}

#[tauri::command]
pub async fn sync_status(app: AppHandle) -> Result<SyncStatus, String> {
    let state = app.state::<SyncState>();
    let mut status = state.status();
    if let Some(config) = SyncConfig::load(&state.config_dir)? {
        refresh_status_fields(&app, &state, &config);
        status = state.status();
    }
    Ok(status)
}

#[tauri::command]
pub async fn sync_pair_join(app: AppHandle, uri: String) -> Result<JoinStart, String> {
    let state = app.state::<SyncState>();
    if SyncConfig::load(&state.config_dir)?.is_some() {
        return Err("this device is already paired".into());
    }
    let db = app.state::<StorageState>().conn.clone();
    let device_id = {
        let conn = db.lock().map_err(|e| e.to_string())?;
        ensure_device_id(&conn)?
    };
    let (session, start) =
        match JoinSession::start(&uri, device_id.clone(), &device_name(), &platform()).await {
            Ok(value) => value,
            // A revoked or already-registered device id cannot join again. Rotate
            // the local identity once and retry with the same pairing token.
            Err(error) if error.contains("device already exists") => {
                let fresh = {
                    let conn = db.lock().map_err(|e| e.to_string())?;
                    reset_device_id(&conn)?
                };
                JoinSession::start(&uri, fresh, &device_name(), &platform()).await?
            }
            Err(error) => return Err(error),
        };
    let pairing_id = session.pairing_id.clone();
    *state.join_pairing.lock().map_err(|e| e.to_string())? = Some(pairing_id.clone());
    state.update_status(|status| status.error = None);
    spawn_join_poll(app.clone(), session, pairing_id);
    Ok(start)
}

fn spawn_join_poll(app: AppHandle, session: JoinSession, pairing_id: String) {
    tauri::async_runtime::spawn(async move {
        let state = app.state::<SyncState>();
        for _ in 0..90 {
            {
                let current = state.join_pairing.lock().unwrap().clone();
                if current.as_deref() != Some(pairing_id.as_str()) {
                    return;
                }
            }
            match session.poll().await {
                Ok(JoinOutcome::Approved(config)) => {
                    match config.save(&state.config_dir) {
                        Ok(()) => {
                            *state.join_pairing.lock().unwrap() = None;
                            refresh_status_fields(&app, &state, &config);
                            let _ = app.emit("sync-paired", json!({ "space_id": config.space_id }));
                            emit_status(&app, state.status());
                        }
                        Err(error) => state.update_status(|status| status.error = Some(error)),
                    }
                    return;
                }
                Ok(JoinOutcome::Expired) => {
                    *state.join_pairing.lock().unwrap() = None;
                    state.update_status(|status| {
                        status.error = Some("pairing expired or used".into())
                    });
                    emit_status(&app, state.status());
                    return;
                }
                Ok(JoinOutcome::Pending) => {}
                Err(error) => state.update_status(|status| status.error = Some(error)),
            }
            tokio::time::sleep(std::time::Duration::from_secs(2)).await;
        }
        *state.join_pairing.lock().unwrap() = None;
        state.update_status(|status| status.error = Some("pairing timed out".into()));
        emit_status(&app, state.status());
    });
}

#[tauri::command]
pub async fn sync_pair_cancel(app: AppHandle) -> Result<(), String> {
    let state = app.state::<SyncState>();
    *state.join_pairing.lock().map_err(|e| e.to_string())? = None;
    state.update_status(|status| status.error = None);
    Ok(())
}

#[tauri::command]
pub async fn sync_now(app: AppHandle) -> Result<SyncReport, String> {
    let state = app.state::<SyncState>();
    let config =
        SyncConfig::load(&state.config_dir)?.ok_or_else(|| "sync is not configured".to_string())?;
    let db = app.state::<StorageState>().conn.clone();
    let mut engine = SyncEngine::new(config.clone(), db)?;
    let report = {
        let _guard = SYNC_LOCK.lock().await;
        let report = engine.sync_once().await?;
        if report.keys_updated {
            let _ = engine.config().save(&state.config_dir);
        }
        report
    };
    refresh_status_fields(&app, &state, &config);
    state.update_status(|status| {
        status.connected = true;
        status.last_sync_at = Some(now_unix());
        status.error = None;
    });
    emit_status(&app, state.status());
    if !report.updated.is_empty() {
        let _ = app.emit("sync-updated", json!({ "kinds": report.updated }));
    }
    Ok(report)
}

#[tauri::command]
pub async fn sync_devices(app: AppHandle) -> Result<Vec<DeviceView>, String> {
    let state = app.state::<SyncState>();
    let config =
        SyncConfig::load(&state.config_dir)?.ok_or_else(|| "sync is not configured".to_string())?;
    RelayClient::new(&config)?.devices(&config.space_id).await
}

#[tauri::command]
pub async fn sync_revoke_device(app: AppHandle, device_id: String) -> Result<(), String> {
    let state = app.state::<SyncState>();
    let config =
        SyncConfig::load(&state.config_dir)?.ok_or_else(|| "sync is not configured".to_string())?;
    if device_id == config.device_id {
        return Err("cannot revoke the current device".into());
    }
    let client = RelayClient::new(&config)?;
    client.revoke_device(&config.space_id, &device_id).await?;
    let mut rotated = config.clone();
    if let Err(error) = rotate_space_key(&mut rotated, &client).await {
        return Err(format!(
            "device revoked, but rotating the space key failed: {error}"
        ));
    }
    rotated.save(state.config_dir())?;
    Ok(())
}

#[tauri::command]
pub async fn sync_unpair(app: AppHandle) -> Result<(), String> {
    let state = app.state::<SyncState>();
    SyncConfig::delete(&state.config_dir)?;
    {
        let db = app.state::<StorageState>().conn.clone();
        let conn = db.lock().map_err(|e| e.to_string())?;
        set_state(&conn, CURSOR_KEY, "0")?;
        // A revoked device cannot re-register with the same id, so unpairing
        // rotates the local device identity. Existing data stays.
        reset_device_id(&conn)?;
    }
    *state.join_pairing.lock().map_err(|e| e.to_string())? = None;
    state.update_status(|status| *status = SyncStatus::default());
    emit_status(&app, state.status());
    Ok(())
}
