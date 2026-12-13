package app.kurobar.mobile

import android.os.Bundle

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    CrashReporter.install(this)
    // Protect sync secrets before Tauri's setup loads the config.
    SyncNative.installKeystore()
    // Keep the WebView inside the system bars. The overlay UI draws its own
    // bottom tab bar, and edge-to-edge puts it underneath the navigation bar.
    super.onCreate(savedInstanceState)
    SyncScheduler.schedulePeriodic(this)
  }

  override fun onStop() {
    super.onStop()
    // A short pass after leaving the app; WorkManager handles the periodic case.
    SyncScheduler.syncSoon(this)
  }
}
