package io.github.repturret.lyrics.web

import android.app.Activity
import android.content.Context
import android.os.Build
import android.view.WindowManager

private const val PREFERENCES = "screen"
private const val SHOW_WHEN_LOCKED = "showWhenLocked"

/** Over the lock screen a screen kept on while nothing plays would only drain the battery. */
fun keepScreenOn(locked: Boolean, playing: Boolean): Boolean = !locked || playing

/** Kept by the app too, so it holds before the page has loaded. */
fun showsWhenLocked(context: Context): Boolean =
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getBoolean(SHOW_WHEN_LOCKED, true)

fun rememberShowWhenLocked(context: Context, on: Boolean) {
    context
        .getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
        .edit()
        .putBoolean(SHOW_WHEN_LOCKED, on)
        .apply()
}

/** Whether the screen comes up over the lock screen. Older than Android 8.1, it never does. */
fun applyShowWhenLocked(activity: Activity, on: Boolean) {
    if (Build.VERSION.SDK_INT >= 27) activity.setShowWhenLocked(on)
}

fun applyKeepScreenOn(activity: Activity, on: Boolean) {
    if (on) {
        activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    } else {
        activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
}
