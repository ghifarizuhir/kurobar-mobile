//! Live desktop notch status and remote media/volume commands.
//!
//! The phone polls encrypted status blobs from the relay and sends sealed
//! commands back. The relay only routes ciphertext.

use crate::sync::SyncState;
use kurobar_client::SyncConfig;
use kurobar_client::client::RelayClient;
use kurobar_client::keys::sync_epoch_keys;
use kurobar_client::presence::{
    MediaStatus, RemoteAction, RemoteCommand, STATUS_KIND_NOTCH, STATUS_PROTOCOL_VERSION,
    SealedBlob, open_status_with_config, seal_command,
};
use serde::Serialize;
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};
use uuid::Uuid;

const DEVICE_CACHE_TTL: Duration = Duration::from_secs(60);
const POLL_INTERVAL: Duration = Duration::from_secs(2);

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct RemoteStatusView {
    pub device_id: String,
    pub device_name: String,
    pub updated_at: i64,
    pub media: MediaStatus,
    pub volume: kurobar_client::presence::VolumeStatus,
}

pub struct RemoteState {
    status: Mutex<Option<RemoteStatusView>>,
}

impl RemoteState {
    pub fn new() -> Self {
        Self {
            status: Mutex::new(None),
        }
    }

    fn get(&self) -> Option<RemoteStatusView> {
        self.status.lock().ok().and_then(|value| value.clone())
    }

    fn set(&self, value: Option<RemoteStatusView>) {
        if let Ok(mut status) = self.status.lock() {
            *status = value;
        }
    }
}

impl Default for RemoteState {
    fn default() -> Self {
        Self::new()
    }
}

pub fn spawn_remote_loop(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        let mut devices: Option<DeviceCache> = None;
        let mut space_id = String::new();
        let mut emitted: Option<RemoteStatusView> = None;

        loop {
            let mut config = {
                let state = app.state::<SyncState>();
                match SyncConfig::load(state.config_dir()) {
                    Ok(Some(config)) => config,
                    _ => {
                        clear_status(&app, &mut emitted);
                        devices = None;
                        space_id.clear();
                        tokio::time::sleep(POLL_INTERVAL).await;
                        continue;
                    }
                }
            };

            let Ok(client) = RelayClient::new(&config) else {
                tokio::time::sleep(POLL_INTERVAL).await;
                continue;
            };
            if config.space_id != space_id {
                space_id = config.space_id.clone();
                devices = None;
                clear_status(&app, &mut emitted);
            }
            if sync_epoch_keys(&mut config, &client).await.unwrap_or(false) {
                save_config(&app, &config);
            }
            if devices
                .as_ref()
                .map(|cache| cache.is_stale())
                .unwrap_or(true)
                && let Ok(cache) = DeviceCache::load(&client, &config.space_id).await
            {
                devices = Some(cache);
            }

            refresh_status(&app, &client, &config, &mut devices, &mut emitted).await;
            tokio::time::sleep(POLL_INTERVAL).await;
        }
    });
}

async fn refresh_status(
    app: &AppHandle,
    client: &RelayClient,
    config: &SyncConfig,
    devices: &mut Option<DeviceCache>,
    emitted: &mut Option<RemoteStatusView>,
) {
    let Ok(records) = client.statuses(&config.space_id).await else {
        return;
    };
    let Some(record) = records
        .into_iter()
        .filter(|record| record.kind == STATUS_KIND_NOTCH)
        .max_by_key(|record| record.updated_at)
    else {
        clear_status(app, emitted);
        return;
    };
    let Some(sender) = devices
        .as_ref()
        .and_then(|cache| cache.public_key(&record.device_id))
    else {
        return;
    };
    let blob = SealedBlob {
        nonce: record.nonce.clone(),
        ciphertext: record.ciphertext.clone(),
        sig: record.sig.clone(),
    };
    let Ok(payload) = open_status_with_config(
        config,
        &sender,
        &record.device_id,
        &record.kind,
        record.updated_at,
        &blob,
    ) else {
        return;
    };
    let view = RemoteStatusView {
        device_id: record.device_id,
        device_name: record.device_name,
        updated_at: record.updated_at,
        media: payload.presence.media,
        volume: payload.presence.volume,
    };
    if emitted.as_ref() == Some(&view) {
        return;
    }
    let state = app.state::<RemoteState>();
    state.set(Some(view.clone()));
    let _ = app.emit("notch-status", view.clone());
    *emitted = Some(view);
}

fn save_config(app: &AppHandle, config: &SyncConfig) {
    let state = app.state::<SyncState>();
    let _ = config.save(state.config_dir());
}

fn clear_status(app: &AppHandle, emitted: &mut Option<RemoteStatusView>) {
    if emitted.is_none() {
        return;
    }
    let state = app.state::<RemoteState>();
    state.set(None);
    let _ = app.emit("notch-status", Option::<RemoteStatusView>::None);
    *emitted = None;
}

#[tauri::command]
pub fn notch_status(app: AppHandle) -> Option<RemoteStatusView> {
    app.state::<RemoteState>().get()
}

#[tauri::command]
pub async fn notch_command(
    app: AppHandle,
    action: String,
    percent: Option<u8>,
    position_secs: Option<u64>,
) -> Result<(), String> {
    let config = {
        let state = app.state::<SyncState>();
        SyncConfig::load(state.config_dir())?
            .ok_or_else(|| "this device is not paired".to_string())?
    };
    let target = app
        .state::<RemoteState>()
        .get()
        .ok_or_else(|| "desktop is offline".to_string())?;
    let action = parse_action(&action, percent, position_secs)?;
    let now = kurobar_store::now_unix();
    let command_id = format!("cmd_{}", Uuid::now_v7());
    let command = RemoteCommand {
        v: STATUS_PROTOCOL_VERSION,
        created_at: now,
        action: action.clone(),
    };
    let blob = seal_command(
        &config.space_key()?,
        &config.ed25519_secret()?,
        &config.device_id,
        &target.device_id,
        &command_id,
        &command,
    )?;
    let client = RelayClient::new(&config)?;
    client
        .post_command(&config.space_id, &target.device_id, &command_id, now, &blob)
        .await?;
    apply_optimistic(&app, &action);
    Ok(())
}

fn parse_action(
    action: &str,
    percent: Option<u8>,
    position_secs: Option<u64>,
) -> Result<RemoteAction, String> {
    match action {
        "play_pause" => Ok(RemoteAction::PlayPause),
        "next" => Ok(RemoteAction::Next),
        "prev" => Ok(RemoteAction::Prev),
        "shuffle" => Ok(RemoteAction::Shuffle),
        "repeat" => Ok(RemoteAction::Repeat),
        "toggle_mute" => Ok(RemoteAction::ToggleMute),
        "set_volume" => Ok(RemoteAction::SetVolume {
            percent: percent
                .ok_or_else(|| "percent is required".to_string())?
                .min(100),
        }),
        "seek" => Ok(RemoteAction::Seek {
            position_secs: position_secs.ok_or_else(|| "position_secs is required".to_string())?,
        }),
        other => Err(format!("unknown remote action: {other}")),
    }
}

fn apply_optimistic(app: &AppHandle, action: &RemoteAction) {
    let state = app.state::<RemoteState>();
    let Some(mut view) = state.get() else {
        return;
    };
    match action {
        RemoteAction::PlayPause => view.media.playing = !view.media.playing,
        RemoteAction::ToggleMute => view.volume.muted = !view.volume.muted,
        RemoteAction::SetVolume { percent } => view.volume.percent = *percent,
        RemoteAction::Seek { position_secs } => view.media.position_secs = *position_secs,
        _ => return,
    }
    state.set(Some(view.clone()));
    let _ = app.emit("notch-status", view);
}

struct DeviceCache {
    fetched: Instant,
    public: HashMap<String, [u8; 32]>,
}

impl DeviceCache {
    async fn load(client: &RelayClient, space_id: &str) -> Result<Self, String> {
        let public = client.device_public_keys(space_id).await?;
        Ok(Self {
            fetched: Instant::now(),
            public,
        })
    }

    fn is_stale(&self) -> bool {
        self.fetched.elapsed() > DEVICE_CACHE_TTL
    }

    fn public_key(&self, device_id: &str) -> Option<[u8; 32]> {
        self.public.get(device_id).copied()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_supported_actions() {
        assert_eq!(
            parse_action("play_pause", None, None).unwrap(),
            RemoteAction::PlayPause
        );
        assert_eq!(
            parse_action("set_volume", Some(150), None).unwrap(),
            RemoteAction::SetVolume { percent: 100 }
        );
        assert_eq!(
            parse_action("seek", None, Some(30)).unwrap(),
            RemoteAction::Seek { position_secs: 30 }
        );
        assert!(parse_action("set_volume", None, None).is_err());
        assert!(parse_action("seek", None, None).is_err());
        assert!(parse_action("explode", None, None).is_err());
    }
}
