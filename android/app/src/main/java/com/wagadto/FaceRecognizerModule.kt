package com.wagadto

import android.util.Base64
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.wagadto.specs.NativeFaceRecognizerSpec
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min
import org.opencv.android.OpenCVLoader
import org.opencv.core.Mat
import org.opencv.core.MatOfByte
import org.opencv.core.MatOfInt
import org.opencv.core.Rect
import org.opencv.core.Size
import org.opencv.imgcodecs.Imgcodecs
import org.opencv.imgproc.Imgproc
import org.opencv.objdetect.FaceDetectorYN
import org.opencv.objdetect.FaceRecognizerSF

/**
 * Finds the biggest face in a photo and turns it into numbers that can be compared. Everything runs
 * on the phone: YuNet finds the face, SFace describes it (both from the OpenCV model zoo).
 */
class FaceRecognizerModule(private val context: ReactApplicationContext) :
    NativeFaceRecognizerSpec(context) {

  // The models are not thread safe, so every photo goes through this one thread.
  private val worker = Executors.newSingleThreadExecutor()

  private val models by lazy {
    check(OpenCVLoader.initLocal()) { "OpenCV failed to load" }
    val detector =
        FaceDetectorYN.create(modelPath("face_detection_yunet_2023mar.onnx"), "", Size(320.0, 320.0), 0.8f)
    val recognizer = FaceRecognizerSF.create(modelPath(RECOGNIZER), "")
    detector to recognizer
  }

  override fun getName() = NAME

  override fun invalidate() {
    worker.shutdown()
    super.invalidate()
  }

  override fun analyze(path: String, withPhoto: Boolean, promise: Promise) {
    worker.execute {
      val file = File(path.removePrefix("file://"))
      try {
        promise.resolve(read(file, withPhoto))
      } catch (e: Throwable) {
        promise.reject("face_failed", e.message, e)
      } finally {
        file.delete()
      }
    }
  }

  private fun read(file: File, withPhoto: Boolean): WritableMap {
    val (detector, recognizer) = models
    val image = Imgcodecs.imread(file.path)
    if (image.empty()) throw IOException("Could not read the photo")
    val faces = Mat()
    try {
      val scale = MAX_SIDE / max(image.width(), image.height())
      if (scale < 1) {
        Imgproc.resize(image, image, Size(), scale, scale, Imgproc.INTER_AREA)
      }
      detector.setInputSize(image.size())
      detector.detect(image, faces)

      val result = Arguments.createMap()
      val embedding = Arguments.createArray()
      var turn = 0.0
      var size = 0.0
      var photo = ""
      if (faces.rows() > 0) {
        // Each row: x, y, w, h, right eye, left eye, nose, mouth corners (x, y each), score.
        val rows = (0 until faces.rows()).map { r ->
          FloatArray(15).also { faces.get(r, 0, it) }
        }
        val best = rows.indices.maxBy { rows[it][2] * rows[it][3] }
        val f = rows[best]
        val eyes = max(f[6] - f[4], 1f)
        turn = ((f[8] - (f[4] + f[6]) / 2) / eyes).toDouble()
        size = (f[2] / image.width()).toDouble()
        describe(recognizer, image, faces.row(best)).forEach { embedding.pushDouble(it.toDouble()) }
        if (withPhoto) photo = crop(image, f)
      }
      result.putInt("faces", faces.rows())
      result.putArray("embedding", embedding)
      result.putDouble("turn", turn)
      result.putDouble("size", size)
      result.putString("photoBase64", photo)
      return result
    } finally {
      image.release()
      faces.release()
    }
  }

  private fun describe(recognizer: FaceRecognizerSF, image: Mat, face: Mat): FloatArray {
    val aligned = Mat()
    val feature = Mat()
    try {
      recognizer.alignCrop(image, face, aligned)
      recognizer.feature(aligned, feature)
      return FloatArray(feature.total().toInt()).also { feature.get(0, 0, it) }
    } finally {
      aligned.release()
      feature.release()
    }
  }

  /** A square around the face with room for hair and shoulders. */
  private fun crop(image: Mat, f: FloatArray): String {
    val side = min((max(f[2], f[3]) * 2).toInt(), min(image.width(), image.height()))
    val x = (f[0] + f[2] / 2 - side / 2).toInt().coerceIn(0, image.width() - side)
    val y = (f[1] + f[3] / 2 - side / 2).toInt().coerceIn(0, image.height() - side)
    val square = image.submat(Rect(x, y, side, side))
    val bytes = MatOfByte()
    try {
      Imgcodecs.imencode(".jpg", square, bytes, MatOfInt(Imgcodecs.IMWRITE_JPEG_QUALITY, 88))
      return Base64.encodeToString(bytes.toArray(), Base64.NO_WRAP)
    } finally {
      square.release()
      bytes.release()
    }
  }

  /** OpenCV opens models by path, so copy them out of the app once. */
  private fun modelPath(name: String): String {
    val target = File(context.noBackupFilesDir, name)
    if (!target.exists()) {
      val partial = File(context.noBackupFilesDir, "$name.part")
      context.assets.open("models/$name").use { input ->
        partial.outputStream().use { input.copyTo(it) }
      }
      if (!partial.renameTo(target)) throw IOException("Could not save $name")
    }
    return target.path
  }

  companion object {
    const val NAME = "FaceRecognizer"
    private const val RECOGNIZER = "face_recognition_sface_2021dec_int8.onnx"
    private const val MAX_SIDE = 1280.0
  }
}

class FaceRecognizerPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == FaceRecognizerModule.NAME) FaceRecognizerModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
        FaceRecognizerModule.NAME to
            ReactModuleInfo(
                FaceRecognizerModule.NAME,
                FaceRecognizerModule::class.java.name,
                false, // canOverrideExistingModule
                false, // needsEagerInit
                false, // isCxxModule
                true, // isTurboModule
            )
    )
  }
}
