package io.github.repturret.lyrics.playback

import android.app.Activity
import android.app.KeyguardManager
import android.content.ComponentName
import android.content.Intent
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.KeyEvent

private const val STEP_MS = 250L
// How long Spotify gets to answer the play key before it is opened.
private const val OPEN_AFTER_MS = 3_000L
private const val GIVE_UP_MS = 12_000L

enum class ResumeStep { WAIT, PLAY, OPEN, STOP }

/** What to do next while getting Spotify to play again. */
fun resumeStep(
    elapsedMs: Long,
    session: Boolean,
    playing: Boolean,
    asked: Boolean,
    opened: Boolean,
): ResumeStep =
    when {
        playing || elapsedMs >= GIVE_UP_MS -> ResumeStep.STOP
        !opened && elapsedMs >= OPEN_AFTER_MS -> ResumeStep.OPEN
        session && !asked -> ResumeStep.PLAY
        else -> ResumeStep.WAIT
    }

/**
 * Gets Spotify playing what it last played when it has no session to ask: first the play key a
 * headset would send, then, if nothing comes of it, by opening it. Needs notification access, which
 * is how the result is seen. Call on the main thread.
 */
class Resumer(private val activity: Activity) {
    private val manager = activity.getSystemService(MediaSessionManager::class.java)
    private val listener = ComponentName(activity, ListenerService::class.java)
    // Its own handler and its own look at the sessions: opening Spotify stops this app's screen.
    private val handler = Handler(Looper.getMainLooper())
    private var running = false
    private var startedAt = 0L
    private var asked = false
    private var opened = false

    fun start() {
        if (running) return
        running = true
        startedAt = SystemClock.elapsedRealtime()
        asked = false
        opened = false
        pressPlay()
        handler.postDelayed(step, STEP_MS)
    }

    fun stop() {
        handler.removeCallbacks(step)
        running = false
    }

    private val step =
        object : Runnable {
            override fun run() {
                val controller = spotify()
                val next =
                    resumeStep(
                        SystemClock.elapsedRealtime() - startedAt,
                        controller != null,
                        controller?.playbackState?.state == PlaybackState.STATE_PLAYING,
                        asked,
                        opened,
                    )
                when (next) {
                    ResumeStep.PLAY -> {
                        controller?.transportControls?.play()
                        asked = true
                    }
                    ResumeStep.OPEN -> {
                        open()
                        opened = true
                        // The session it brings up is asked afresh.
                        asked = false
                    }
                    ResumeStep.STOP -> running = false
                    ResumeStep.WAIT -> {}
                }
                if (running) handler.postDelayed(this, STEP_MS)
            }
        }

    private fun spotify(): MediaController? =
        try {
            manager.getActiveSessions(listener).firstOrNull { it.packageName == SPOTIFY }
        } catch (e: SecurityException) {
            null
        }

    private fun pressPlay() {
        for (action in intArrayOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) {
            activity.sendBroadcast(
                Intent(Intent.ACTION_MEDIA_BUTTON)
                    .setPackage(SPOTIFY)
                    .addFlags(Intent.FLAG_RECEIVER_FOREGROUND)
                    .putExtra(Intent.EXTRA_KEY_EVENT, KeyEvent(action, KeyEvent.KEYCODE_MEDIA_PLAY))
            )
        }
    }

    private fun open() {
        // Not over the lock screen, where another app cannot come up without unlocking.
        if (activity.getSystemService(KeyguardManager::class.java).isKeyguardLocked) return
        activity.packageManager.getLaunchIntentForPackage(SPOTIFY)?.let(activity::startActivity)
    }
}
