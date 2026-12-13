package app.kurobar.mobile

import android.os.Bundle

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Keep the WebView inside the system bars. The overlay UI draws its own
    // bottom tab bar, and edge-to-edge puts it underneath the navigation bar.
    super.onCreate(savedInstanceState)
  }
}
