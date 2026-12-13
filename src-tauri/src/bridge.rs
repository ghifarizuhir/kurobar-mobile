//! JNI entry points for Android Keystore setup and WorkManager sync passes.

use std::path::Path;
use std::sync::{Arc, Mutex};

use jni::objects::{JClass, JObject, JString};
use jni::sys::jstring;
use jni::JNIEnv;
use kurobar_client::config::SyncConfig;
use kurobar_client::engine::SyncEngine;
use kurobar_store::init_connection;
use serde_json::json;

use crate::secure;

#[unsafe(no_mangle)]
pub extern "system" fn Java_app_kurobar_mobile_SyncNative_installKeystore(
    mut env: JNIEnv,
    _class: JClass,
) {
    let _ = secure::install_from_env(&mut env);
}

/// Called by `SyncWorker` (and never by the UI): returns a JSON report so the
/// Kotlin side can decide between success, retry, and a notification.
#[unsafe(no_mangle)]
pub extern "system" fn Java_app_kurobar_mobile_SyncNative_syncOnce<'local>(
    mut env: JNIEnv<'local>,
    _class: JClass<'local>,
    _context: JObject<'local>,
    config_dir: JString<'local>,
) -> jstring {
    let payload = sync_payload(&mut env, &config_dir).unwrap_or_else(|error| {
        json!({ "status": "error", "error": error }).to_string()
    });
    match env.new_string(payload) {
        Ok(value) => value.into_raw(),
        Err(_) => std::ptr::null_mut(),
    }
}

fn sync_payload(env: &mut JNIEnv, config_dir: &JString) -> Result<String, String> {
    secure::install_from_env(env)?;
    let dir: String = env
        .get_string(config_dir)
        .map_err(|error| format!("read config dir: {error}"))?
        .into();
    run_sync_once(Path::new(&dir))
}

fn run_sync_once(dir: &Path) -> Result<String, String> {
    let Some(config) = SyncConfig::load(dir)? else {
        return Ok(json!({ "status": "unpaired" }).to_string());
    };
    let conn = init_connection(&dir.join("notch.db"))?;
    let db = Arc::new(Mutex::new(conn));
    let mut engine = SyncEngine::new(config, db)?;
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(|error| format!("build sync runtime: {error}"))?;
    let report = runtime.block_on(async {
        let _guard = crate::sync::SYNC_LOCK.lock().await;
        engine.sync_once().await
    })?;
    if report.keys_updated {
        engine.config().save(dir)?;
    }
    Ok(json!({
        "status": "ok",
        "pushed": report.pushed,
        "pulled": report.pulled,
        "applied": report.applied,
        "updated": report.updated,
    })
    .to_string())
}
