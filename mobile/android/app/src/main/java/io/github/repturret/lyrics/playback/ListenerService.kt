package io.github.repturret.lyrics.playback

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.session.MediaSessionManager
import android.provider.Settings
import android.service.notification.NotificationListenerService
import io.github.repturret.lyrics.LyricsActivity
import io.github.repturret.lyrics.web.showsWhenLocked

/**
 * Being an enabled notification listener is what lets the app see other apps' media sessions.
 * Notifications themselves are not read. The system also keeps the service running, which is what
 * lets it bring the lyrics back over the lock screen.
 */
class ListenerService : NotificationListenerService() {
    private val screen =
        object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                when (intent.action) {
                    Intent.ACTION_USER_PRESENT -> lastScreen.unlocked()
                    Intent.ACTION_SCREEN_OFF -> bringBack()
                }
            }
        }

    override fun onCreate() {
        super.onCreate()
        registerReceiver(
            screen,
            IntentFilter(Intent.ACTION_SCREEN_OFF).apply { addAction(Intent.ACTION_USER_PRESENT) },
        )
    }

    override fun onDestroy() {
        unregisterReceiver(screen)
        super.onDestroy()
    }

    // Put behind the lock screen while the screen is off, so it is there when the screen comes on.
    // An app in the background may only do that with leave to draw over other apps.
    private fun bringBack() {
        if (!lastScreen.wantedBack() || !showsWhenLocked(this)) return
        if (!Settings.canDrawOverlays(this) || !spotifyHasSession()) return
        startActivity(
            Intent(this, LyricsActivity::class.java)
                .addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
                )
        )
    }

    private fun spotifyHasSession(): Boolean =
        try {
            getSystemService(MediaSessionManager::class.java)
                .getActiveSessions(ComponentName(this, ListenerService::class.java))
                .any { it.packageName == SPOTIFY }
        } catch (e: SecurityException) {
            false
        }
}
