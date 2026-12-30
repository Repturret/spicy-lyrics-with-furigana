package io.github.repturret.lyrics.playback

import android.service.notification.NotificationListenerService

/**
 * Being an enabled notification listener is what lets the app see other apps' media sessions.
 * Notifications themselves are not read.
 */
class ListenerService : NotificationListenerService()
