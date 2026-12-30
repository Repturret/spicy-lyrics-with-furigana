package io.github.repturret.lyrics.playback

import android.content.ComponentName
import android.content.Context
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState

internal const val SPOTIFY = "com.spotify.music"

/** Spotify's media session on this device: what it plays, where it is, and its controls. */
class SpotifySession(context: Context, private val onChange: () -> Unit) {
    private val manager = context.getSystemService(MediaSessionManager::class.java)
    private val listener = ComponentName(context, ListenerService::class.java)
    // Also read by calls from the page, which arrive on another thread.
    @Volatile private var controller: MediaController? = null
    private var started = false

    private val sessionsChanged =
        MediaSessionManager.OnActiveSessionsChangedListener { follow(it.orEmpty()) }

    private val callback =
        object : MediaController.Callback() {
            override fun onPlaybackStateChanged(state: PlaybackState?) = onChange()

            override fun onMetadataChanged(metadata: MediaMetadata?) = onChange()

            override fun onSessionDestroyed() {
                follow(emptyList())
                follow(activeSessions())
            }
        }

    /** Does nothing without notification access. */
    fun start() {
        if (started) return
        try {
            manager.addOnActiveSessionsChangedListener(sessionsChanged, listener)
            started = true
        } catch (e: SecurityException) {
            return
        }
        follow(activeSessions())
    }

    fun stop() {
        if (started) manager.removeOnActiveSessionsChangedListener(sessionsChanged)
        started = false
        follow(emptyList())
    }

    // Access can be withdrawn at any time, which then reads as no session.
    private fun activeSessions(): List<MediaController> =
        try {
            manager.getActiveSessions(listener)
        } catch (e: SecurityException) {
            emptyList()
        }

    private fun follow(sessions: List<MediaController>) {
        val next = sessions.firstOrNull { it.packageName == SPOTIFY }
        if (next?.sessionToken == controller?.sessionToken) return
        controller?.unregisterCallback(callback)
        controller = next
        next?.registerCallback(callback)
        onChange()
    }

    fun track(): Track? =
        controller?.metadata?.let {
            Track(
                title = it.getString(MediaMetadata.METADATA_KEY_TITLE).orEmpty(),
                artist = it.getString(MediaMetadata.METADATA_KEY_ARTIST).orEmpty(),
                album = it.getString(MediaMetadata.METADATA_KEY_ALBUM).orEmpty(),
                durationMs = it.getLong(MediaMetadata.METADATA_KEY_DURATION),
                mediaId = it.getString(MediaMetadata.METADATA_KEY_MEDIA_ID),
                mediaUri = it.getString(MediaMetadata.METADATA_KEY_MEDIA_URI),
            )
        }

    fun playback(): Playback? =
        controller?.playbackState?.let {
            Playback(
                positionMs = it.position,
                updatedAtMs = it.lastPositionUpdateTime,
                speed = it.playbackSpeed,
                playing = it.state == PlaybackState.STATE_PLAYING,
            )
        }

    /** False when there is no session to ask. */
    fun playPause(): Boolean {
        val controls = controller?.transportControls ?: return false
        if (playback()?.playing == true) controls.pause() else controls.play()
        return true
    }

    fun next() {
        controller?.transportControls?.skipToNext()
    }

    fun previous() {
        controller?.transportControls?.skipToPrevious()
    }

    fun seekTo(ms: Long) {
        controller?.transportControls?.seekTo(ms)
    }
}
