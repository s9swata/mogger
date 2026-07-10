package com.mogger.facelandmarker

import android.content.Context
import android.graphics.Bitmap
import androidx.camera.core.ImageProxy
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.facelandmarker.FaceLandmarker
import com.google.mediapipe.tasks.vision.facelandmarker.FaceLandmarkerResult
import com.mrousavy.camera.core.extensions.toBitmap
import com.mrousavy.camera.frameprocessor.Frame
import com.mrousavy.camera.frameprocessor.FrameProcessorPlugin
import com.mrousavy.camera.frameprocessor.VisionCameraProxy
import java.nio.ByteBuffer

class FaceLandmarkerPlugin(
  private val context: Context
) : FrameProcessorPlugin() {

  private var landmarker: FaceLandmarker? = null

  init {
    initializeLandmarker()
  }

  private fun initializeLandmarker() {
    val options = FaceLandmarker.FaceLandmarkerOptions.builder()
      .setBaseOptions(
        BaseOptions.builder()
          .setModelAssetPath("face_landmarker.task")
          .build()
      )
      .setRunningMode(RunningMode.IMAGE)
      .setNumFaces(1)
      .setOutputFaceBlendshapes(false)
      .setOutputFacialTransformationMatrixes(false)
      .build()

    landmarker = FaceLandmarker.createFromOptions(context, options)
  }

  override fun callback(frame: Frame, params: Map<String, Any>?): Any? {
    val bitmap = frame.imageProxy.toBitmap()
    val result = landmarker?.detect(bitmap) ?: return null

    return serializeResult(result, bitmap.width, bitmap.height)
  }

  private fun serializeResult(
    result: FaceLandmarkerResult,
    width: Int,
    height: Int
    ): Map<String, Any> {
    val faces = result.faceLandmarks()?.map { landmarks ->
      mapOf(
        "landmarks" to landmarks.map { lm ->
          mapOf(
            "x" to lm.x(),
            "y" to lm.y(),
            "z" to lm.z()
          )
        }
      )
    } ?: emptyList()

    return mapOf(
      "faces" to faces,
      "imageWidth" to width,
      "imageHeight" to height
    )
  }
}
