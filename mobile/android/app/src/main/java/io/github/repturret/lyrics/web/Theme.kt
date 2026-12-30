package io.github.repturret.lyrics.web

import android.app.Activity
import android.content.Context
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.view.View
import android.view.WindowInsetsController
import io.github.repturret.lyrics.R

private const val PREFERENCES = "screen"
private const val LIGHT = "light"

fun isLight(context: Context): Boolean =
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getBoolean(LIGHT, false)

/** Kept, so the next start is not dark before the page says otherwise. */
fun rememberLight(context: Context, light: Boolean) {
    context
        .getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
        .edit()
        .putBoolean(LIGHT, light)
        .apply()
}

/** The colour behind the page, and of the system's bars around it. */
fun groundColor(context: Context, light: Boolean): Int =
    context.getColor(if (light) R.color.ground_light else R.color.ground)

/** Colours what the page does not reach: `views` behind it, and the bars with icons to match. */
fun applyTheme(activity: Activity, light: Boolean, views: List<View>) {
    val ground = groundColor(activity, light)
    val window = activity.window
    views.forEach { it.setBackgroundColor(ground) }
    window.setBackgroundDrawable(ColorDrawable(ground))
    window.statusBarColor = ground
    window.navigationBarColor = ground
    if (Build.VERSION.SDK_INT >= 30) {
        val bars =
            WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
        window.insetsController?.setSystemBarsAppearance(if (light) bars else 0, bars)
    } else {
        val bars = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        val flags = window.decorView.systemUiVisibility
        window.decorView.systemUiVisibility = if (light) flags or bars else flags and bars.inv()
    }
}
