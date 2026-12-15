package app.kurobar.mobile

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import androidx.activity.result.ActivityResult
import app.tauri.PermissionState
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

private const val PERMISSION_ALIAS = "camera"

@TauriPlugin(
  permissions = [
    Permission(strings = [Manifest.permission.CAMERA], alias = PERMISSION_ALIAS)
  ]
)
class QrScannerPlugin(private val activity: Activity) : Plugin(activity) {
  @Command
  fun scan(invoke: Invoke) {
    if (!activity.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) {
      resolveStatus(invoke, "no_camera")
      return
    }
    if (getPermissionState(PERMISSION_ALIAS) == PermissionState.GRANTED) {
      launchScanner(invoke)
    } else {
      requestPermissionForAlias(PERMISSION_ALIAS, invoke, "cameraPermissionCallback")
    }
  }

  @PermissionCallback
  fun cameraPermissionCallback(invoke: Invoke) {
    if (getPermissionState(PERMISSION_ALIAS) == PermissionState.GRANTED) {
      launchScanner(invoke)
    } else {
      resolveStatus(invoke, "permission_denied")
    }
  }

  private fun launchScanner(invoke: Invoke) {
    try {
      startActivityForResult(
        invoke,
        Intent(activity, QrScanActivity::class.java),
        "scanResult"
      )
    } catch (e: Exception) {
      resolveError(invoke, e.message ?: e.toString())
    }
  }

  @ActivityCallback
  fun scanResult(invoke: Invoke, result: ActivityResult) {
    val data = result.data
    when (result.resultCode) {
      Activity.RESULT_OK -> {
        val content = data?.getStringExtra(QrScanActivity.EXTRA_CONTENT)
        if (!content.isNullOrBlank()) {
          val response = JSObject()
          response.put("status", "scanned")
          response.put("content", content)
          invoke.resolve(response)
        } else {
          resolveStatus(invoke, "cancelled")
        }
      }
      QrScanActivity.RESULT_ERROR -> {
        val message =
          data?.getStringExtra(QrScanActivity.EXTRA_ERROR) ?: "Camera unavailable"
        resolveError(invoke, message)
      }
      else -> resolveStatus(invoke, "cancelled")
    }
  }

  private fun resolveError(invoke: Invoke, message: String) {
    val response = JSObject()
    response.put("status", "error")
    response.put("message", message)
    invoke.resolve(response)
  }

  private fun resolveStatus(invoke: Invoke, status: String) {
    val response = JSObject()
    response.put("status", status)
    invoke.resolve(response)
  }
}
