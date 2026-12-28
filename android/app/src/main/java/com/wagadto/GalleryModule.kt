package com.wagadto

import android.media.MediaScannerConnection
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.wagadto.specs.NativeGallerySpec

/** Tells the phone about saved pictures: the gallery doesn't look for new files by itself. */
class GalleryModule(private val context: ReactApplicationContext) : NativeGallerySpec(context) {

  override fun getName() = NAME

  override fun show(path: String, promise: Promise) {
    MediaScannerConnection.scanFile(context, arrayOf(path), arrayOf("image/jpeg")) { _, uri ->
      if (uri != null) promise.resolve(null)
      else promise.reject("gallery_failed", "The gallery did not take $path")
    }
  }

  companion object {
    const val NAME = "Gallery"
  }
}

class GalleryPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == GalleryModule.NAME) GalleryModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
        GalleryModule.NAME to
            ReactModuleInfo(
                GalleryModule.NAME,
                GalleryModule::class.java.name,
                false,
                false,
                false,
                true,
            )
    )
  }
}
