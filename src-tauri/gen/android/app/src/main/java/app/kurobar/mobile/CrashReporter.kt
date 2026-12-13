package app.kurobar.mobile

import android.content.Context
import java.io.File

/**
 * Writes Java/Kotlin uncaught exceptions to the same local crash directory the
 * Rust side uses. No data is uploaded; Settings lets the user copy the report.
 */
object CrashReporter {
  private const val MAX_REPORTS = 20

  fun install(context: Context) {
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      try {
        write(context, thread, error)
      } catch (_: Throwable) {
        // Never mask the original crash.
      }
      previous?.uncaughtException(thread, error)
    }
  }

  private fun write(context: Context, thread: Thread, error: Throwable) {
    val dir = File(context.dataDir, "crashes").apply { mkdirs() }
    val body = buildString {
      appendLine("kind=java")
      appendLine("version=${BuildConfig.VERSION_NAME}")
      appendLine("platform=android")
      appendLine("thread=${thread.name}")
      appendLine("class=${error.javaClass.name}")
      appendLine("message=${error.message ?: ""}")
      appendLine("stack:")
      appendLine(error.stackTraceToString())
    }
    val stamp = System.currentTimeMillis()
    File(dir, "java-$stamp-${thread.id}.txt").writeText(body)
    prune(dir)
  }

  private fun prune(dir: File) {
    val files = dir.listFiles()?.filter { it.isFile }?.sortedBy { it.lastModified() } ?: return
    files.dropLast(MAX_REPORTS).forEach { it.delete() }
  }
}
