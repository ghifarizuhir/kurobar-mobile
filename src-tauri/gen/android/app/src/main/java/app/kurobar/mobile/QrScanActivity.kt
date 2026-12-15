package app.kurobar.mobile

import android.content.Intent
import android.os.Bundle
import android.util.Size
import android.widget.Button
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import com.google.mlkit.vision.barcode.BarcodeScanner
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class QrScanActivity : AppCompatActivity() {
  private lateinit var previewView: PreviewView
  private lateinit var analysisExecutor: ExecutorService
  private var cameraProvider: ProcessCameraProvider? = null
  private var scanner: BarcodeScanner? = null
  private val finished = AtomicBoolean(false)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setContentView(R.layout.activity_qr_scan)

    previewView = findViewById(R.id.preview_view)
    findViewById<Button>(R.id.cancel_button).setOnClickListener {
      setResult(RESULT_CANCELED)
      finish()
    }

    analysisExecutor = Executors.newSingleThreadExecutor()
    scanner =
      BarcodeScanning.getClient(
        BarcodeScannerOptions.Builder()
          .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
          .build()
      )
    startCamera()
  }

  private fun startCamera() {
    val future = ProcessCameraProvider.getInstance(this)
    future.addListener(
      {
        try {
          val provider = future.get()
          cameraProvider = provider
          bindCamera(provider, CameraSelector.DEFAULT_BACK_CAMERA)
        } catch (e: Exception) {
          finishWithError(e.message ?: getString(R.string.qr_scan_error))
        }
      },
      ContextCompat.getMainExecutor(this)
    )
  }

  private fun bindCamera(provider: ProcessCameraProvider, selector: CameraSelector) {
    try {
      val preview = Preview.Builder().build()
      preview.setSurfaceProvider(previewView.surfaceProvider)

      val analysis =
        ImageAnalysis.Builder()
          .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
          .setTargetResolution(Size(1280, 720))
          .build()
      analysis.setAnalyzer(analysisExecutor) { image -> analyze(image) }

      provider.unbindAll()
      provider.bindToLifecycle(this, selector, preview, analysis)
    } catch (e: Exception) {
      if (selector == CameraSelector.DEFAULT_BACK_CAMERA) {
        try {
          bindCamera(provider, CameraSelector.DEFAULT_FRONT_CAMERA)
        } catch (fallbackError: Exception) {
          finishWithError(
            fallbackError.message ?: getString(R.string.qr_scan_error)
          )
        }
      } else {
        finishWithError(e.message ?: getString(R.string.qr_scan_error))
      }
    }
  }

  private fun analyze(image: ImageProxy) {
    if (finished.get()) {
      image.close()
      return
    }
    val mediaImage = image.image
    if (mediaImage == null) {
      image.close()
      return
    }
    val activeScanner = scanner
    if (activeScanner == null) {
      image.close()
      mediaImage.close()
      return
    }
    val inputImage =
      InputImage.fromMediaImage(mediaImage, image.imageInfo.rotationDegrees)
    activeScanner
      .process(inputImage)
      .addOnSuccessListener { barcodes ->
        if (finished.get()) return@addOnSuccessListener
        val content = barcodes.firstOrNull()?.rawValue
        if (!content.isNullOrBlank() && finished.compareAndSet(false, true)) {
          runOnUiThread {
            setResult(RESULT_OK, Intent().putExtra(EXTRA_CONTENT, content))
            finish()
          }
        }
      }
      .addOnCompleteListener {
        image.close()
        mediaImage.close()
      }
  }

  private fun finishWithError(message: String) {
    if (!finished.compareAndSet(false, true)) return
    runOnUiThread {
      setResult(RESULT_ERROR, Intent().putExtra(EXTRA_ERROR, message))
      finish()
    }
  }

  override fun onDestroy() {
    super.onDestroy()
    cameraProvider?.unbindAll()
    scanner?.close()
    if (::analysisExecutor.isInitialized) {
      analysisExecutor.shutdown()
    }
  }

  companion object {
    const val EXTRA_CONTENT = "content"
    const val EXTRA_ERROR = "error"
    const val RESULT_ERROR = 2
  }
}
