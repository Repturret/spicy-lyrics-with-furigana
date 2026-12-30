package io.github.repturret.lyrics.playback

/** Whether the system's list of enabled notification listeners ("package/class:...") has this app. */
fun isListenerEnabled(enabledListeners: String?, packageName: String): Boolean =
    enabledListeners.orEmpty().split(':').any { it.substringBefore('/') == packageName }
