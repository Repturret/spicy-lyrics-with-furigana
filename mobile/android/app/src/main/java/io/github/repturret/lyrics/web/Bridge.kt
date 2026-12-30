package io.github.repturret.lyrics.web

import android.app.Activity
import android.app.KeyguardManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.SystemClock
import android.provider.Settings
import android.webkit.JavascriptInterface
import io.github.repturret.lyrics.playback.Playback
import io.github.repturret.lyrics.playback.Resumer
import io.github.repturret.lyrics.playback.SpotifySession
import io.github.repturret.lyrics.playback.Track
import io.github.repturret.lyrics.playback.coverStamp
import io.github.repturret.lyrics.playback.isListenerEnabled
import io.github.repturret.lyrics.playback.positionAt
import io.github.repturret.lyrics.playback.songUri
import org.json.JSONObject

/** What the page is told about the player. */
fun stateJson(
    access: Boolean,
    track: Track?,
    playback: Playback?,
    nowMs: Long,
    locked: Boolean = false,
    overlay: Boolean = false,
    cover: Int = 0,
): String {
    val song =
        track?.let {
            JSONObject()
                .put("title", it.title)
                .put("artist", it.artist)
                .put("album", it.album)
                .put("durationMs", it.durationMs)
                .put("uri", songUri(it) ?: JSONObject.NULL)
        }
    return JSONObject()
        .put("access", access)
        .put("track", song ?: JSONObject.NULL)
        .put(
            "positionMs",
            playback?.let { positionAt(it, nowMs, track?.durationMs ?: 0) } ?: 0L,
        )
        .put("playing", playback?.playing == true)
        .put("locked", locked)
        .put("overlay", overlay)
        .put("cover", cover)
        .toString()
}

/** The `Android` object of the page. Its methods are called off the main thread. */
class Bridge(
    private val activity: Activity,
    private val session: SpotifySession,
    private val themed: (light: Boolean) -> Unit = {},
) {
    private val keyguard = activity.getSystemService(KeyguardManager::class.java)
    private val resumer = Resumer(activity)
    @Volatile private var keptOn = true

    fun hasAccess(): Boolean =
        isListenerEnabled(
            Settings.Secure.getString(activity.contentResolver, "enabled_notification_listeners"),
            activity.packageName,
        )

    @JavascriptInterface
    fun state(): String {
        val playback = session.playback()
        val locked = keyguard.isKeyguardLocked
        // The page asks many times a second, so this follows the song and the lock closely enough.
        val on = keepScreenOn(locked, playback?.playing == true)
        if (on != keptOn) {
            keptOn = on
            activity.runOnUiThread { applyKeepScreenOn(activity, on) }
        }
        val song = session.song()
        return stateJson(
            hasAccess(),
            song?.track,
            playback,
            SystemClock.elapsedRealtime(),
            locked,
            Settings.canDrawOverlays(activity),
            song?.cover?.let(::stampOf) ?: 0,
        )
    }

    // A picture whose pixels cannot be read is left out.
    private fun stampOf(cover: Bitmap): Int =
        runCatching { coverStamp(cover.width, cover.height, cover::getPixel) }.getOrDefault(0)

    /** The art of what is playing, asked for when `cover` in the state changes; "" for none. */
    @JavascriptInterface
    fun cover(): String =
        session.song()?.cover?.let { runCatching { coverUrl(it) }.getOrDefault("") }.orEmpty()

    @JavascriptInterface
    fun openOverlaySettings() {
        activity.runOnUiThread {
            activity.startActivity(
                Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:${activity.packageName}"),
                )
            )
        }
    }

    @JavascriptInterface
    fun setLightTheme(light: Boolean) {
        rememberLight(activity, light)
        activity.runOnUiThread { themed(light) }
    }

    @JavascriptInterface
    fun playPause() {
        if (!session.playPause() && hasAccess()) activity.runOnUiThread { resumer.start() }
    }

    @JavascriptInterface
    fun showWhenLocked(on: Boolean) {
        rememberShowWhenLocked(activity, on)
        activity.runOnUiThread { applyShowWhenLocked(activity, on) }
    }

    fun release() = resumer.stop()

    @JavascriptInterface fun next() = session.next()

    @JavascriptInterface fun previous() = session.previous()

    // A number from a page arrives as a double.
    @JavascriptInterface fun seekTo(ms: Double) = session.seekTo(ms.toLong())

    @JavascriptInterface
    fun openAccessSettings() {
        activity.runOnUiThread {
            activity.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }
    }

    @JavascriptInterface
    fun copy(text: String) {
        activity.runOnUiThread {
            activity
                .getSystemService(ClipboardManager::class.java)
                .setPrimaryClip(ClipData.newPlainText("후리가나 가사", text))
        }
    }
}
