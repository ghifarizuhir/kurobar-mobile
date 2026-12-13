package app.kurobar.mobile

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit
import org.json.JSONObject

/**
 * Syncs while the app is in the background. WorkManager batches this with Doze
 * and retries with exponential backoff; the native call reuses the same
 * `kurobar-client` engine as the foreground loop.
 */
class SyncWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
  override fun doWork(): Result {
    val dataDir = applicationContext.dataDir
    val raw = try {
      SyncNative.syncOnce(applicationContext, dataDir.absolutePath)
    } catch (error: Throwable) {
      return Result.retry()
    }
    val report = try {
      JSONObject(raw)
    } catch (error: Throwable) {
      return Result.retry()
    }
    Log.d(TAG, "report=$report")
    return when (report.optString("status")) {
      "ok" -> {
        notify(report.optInt("applied", 0))
        Result.success()
      }
      "unpaired" -> Result.success()
      else -> Result.retry()
    }
  }

  private fun notify(applied: Int) {
    if (applied <= 0) return
    if (Build.VERSION.SDK_INT >= 33 &&
      applicationContext.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) !=
      PackageManager.PERMISSION_GRANTED
    ) {
      Log.d(TAG, "notification skipped: permission not granted")
      return
    }
    val manager = applicationContext.getSystemService(NotificationManager::class.java) ?: return
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(
        NotificationChannel(
          CHANNEL,
          "Background sync",
          NotificationManager.IMPORTANCE_LOW,
        ).apply { description = "Updates pulled from your desktop" },
      )
    }
    val notification = NotificationCompat.Builder(applicationContext, CHANNEL)
      .setSmallIcon(android.R.drawable.stat_notify_sync)
      .setContentTitle("KuroBar synced")
      .setContentText("$applied update${if (applied == 1) "" else "s"} from your desktop")
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setOnlyAlertOnce(true)
      .setAutoCancel(true)
      .build()
    manager.notify(NOTIFICATION_ID, notification)
    Log.d(TAG, "notification posted: $applied updates")
  }

  companion object {
    private const val TAG = "KuroBarSync"
    private const val CHANNEL = "kurobar-background-sync"
    private const val NOTIFICATION_ID = 7001
  }
}

object SyncScheduler {
  private const val PERIODIC_WORK = "kurobar-sync-periodic"
  private const val IMMEDIATE_WORK = "kurobar-sync-now"

  fun schedulePeriodic(context: Context) {
    val request = PeriodicWorkRequestBuilder<SyncWorker>(15, TimeUnit.MINUTES)
      .setConstraints(networkConstraint())
      .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
      .build()
    WorkManager.getInstance(context).enqueueUniquePeriodicWork(
      PERIODIC_WORK,
      ExistingPeriodicWorkPolicy.KEEP,
      request,
    )
  }

  /** Quick pass shortly after leaving the app; periodic work stays as the floor. */
  fun syncSoon(context: Context) {
    val request = OneTimeWorkRequestBuilder<SyncWorker>()
      .setInitialDelay(60, TimeUnit.SECONDS)
      .setConstraints(networkConstraint())
      .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
      .build()
    WorkManager.getInstance(context).enqueueUniqueWork(
      IMMEDIATE_WORK,
      ExistingWorkPolicy.REPLACE,
      request,
    )
  }

  private fun networkConstraint(): Constraints =
    Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
}
