use serde::{Deserialize, Serialize};
use tauri::{
    plugin::{Builder, TauriPlugin},
    AppHandle, Runtime,
};

#[cfg(target_os = "android")]
use tauri::{plugin::PluginHandle, Manager};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum ScanOutcome {
    Scanned { content: String },
    Cancelled,
    PermissionDenied,
    NoCamera,
    Error { message: String },
}

#[cfg(target_os = "android")]
pub struct QrScanner<R: Runtime>(PluginHandle<R>);

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    #[cfg(target_os = "android")]
    {
        Builder::new("qr-scanner")
            .setup(|app, api| {
                let handle =
                    api.register_android_plugin("app.kurobar.mobile", "QrScannerPlugin")?;
                app.manage(QrScanner(handle));
                Ok(())
            })
            .build()
    }
    #[cfg(not(target_os = "android"))]
    {
        Builder::new("qr-scanner").build()
    }
}

#[tauri::command]
pub async fn qr_scan(app: AppHandle) -> ScanOutcome {
    #[cfg(target_os = "android")]
    {
        let scanner = app.state::<QrScanner<tauri::Wry>>();
        match scanner
            .0
            .run_mobile_plugin_async::<ScanOutcome>("scan", ())
            .await
        {
            Ok(outcome) => outcome,
            Err(error) => ScanOutcome::Error {
                message: error.to_string(),
            },
        }
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        ScanOutcome::Error {
            message: "QR scanning is only available on Android.".into(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn scan_outcome_serializes_plugin_shape() {
        assert_eq!(
            serde_json::to_value(ScanOutcome::Scanned { content: "x".into() }).unwrap(),
            json!({ "status": "scanned", "content": "x" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::Cancelled).unwrap(),
            json!({ "status": "cancelled" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::PermissionDenied).unwrap(),
            json!({ "status": "permission_denied" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::NoCamera).unwrap(),
            json!({ "status": "no_camera" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::Error { message: "boom".into() }).unwrap(),
            json!({ "status": "error", "message": "boom" })
        );
    }
}
