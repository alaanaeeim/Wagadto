package com.wagadto

import android.app.Activity
import android.content.Intent
import android.provider.ContactsContract.CommonDataKinds.Phone
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.wagadto.specs.NativeContactPickerSpec

/**
 * Lets the user choose one phone number from the phone's own contact list. The app can only read
 * the chosen contact, so it needs no permission to read them all.
 */
class ContactPickerModule(private val context: ReactApplicationContext) :
    NativeContactPickerSpec(context) {

  private var pending: Promise? = null

  private val listener =
      object : BaseActivityEventListener() {
        override fun onActivityResult(
            activity: Activity,
            requestCode: Int,
            resultCode: Int,
            data: Intent?,
        ) {
          if (requestCode != REQUEST) return
          val promise = pending ?: return
          pending = null
          val uri = data?.data
          if (resultCode != Activity.RESULT_OK || uri == null) {
            promise.resolve(null)
            return
          }
          try {
            val columns = arrayOf(Phone.DISPLAY_NAME, Phone.NUMBER)
            val contact =
                context.contentResolver.query(uri, columns, null, null, null)?.use {
                  if (!it.moveToFirst()) return@use null
                  Arguments.createMap().apply {
                    putString("name", it.getString(0) ?: "")
                    putString("phone", it.getString(1) ?: "")
                  }
                }
            promise.resolve(contact)
          } catch (e: Exception) {
            promise.reject("contact_failed", e.message, e)
          }
        }
      }

  init {
    context.addActivityEventListener(listener)
  }

  override fun getName() = NAME

  override fun invalidate() {
    context.removeActivityEventListener(listener)
    super.invalidate()
  }

  override fun pick(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) {
      promise.reject("contact_failed", "The app is not open")
      return
    }
    pending?.resolve(null)
    pending = promise
    try {
      activity.startActivityForResult(Intent(Intent.ACTION_PICK, Phone.CONTENT_URI), REQUEST)
    } catch (e: Exception) {
      pending = null
      promise.reject("contact_failed", e.message, e)
    }
  }

  companion object {
    const val NAME = "ContactPicker"
    private const val REQUEST = 4107
  }
}

class ContactPickerPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == ContactPickerModule.NAME) ContactPickerModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
        ContactPickerModule.NAME to
            ReactModuleInfo(
                ContactPickerModule.NAME,
                ContactPickerModule::class.java.name,
                false,
                false,
                false,
                true,
            )
    )
  }
}
