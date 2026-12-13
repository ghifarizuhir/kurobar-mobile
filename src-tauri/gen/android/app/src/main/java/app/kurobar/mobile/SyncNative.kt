package app.kurobar.mobile

import android.content.Context

/**
 * JNI entry points used by the activity and by WorkManager when the UI process
 * has no Tauri window.
 */
object SyncNative {
  init {
    System.loadLibrary("kurobar_mobile_lib")
  }

  @JvmStatic external fun installKeystore()

  /** Runs one sync pass and returns a JSON report; never throws in Rust. */
  @JvmStatic external fun syncOnce(context: Context, configDir: String): String
}
