package io.github.repturret.lyrics.playback

/** Whether the lyrics are what was last left on screen, for as long as the phone stays locked. */
class LastScreen {
    private var onScreen = false
    private var left = false

    fun shown() {
        onScreen = true
        left = true
    }

    /** `inUse`: the screen is on and unlocked, so leaving it was a move to something else. */
    fun hidden(inUse: Boolean) {
        onScreen = false
        if (inUse) left = false
    }

    fun unlocked() {
        if (!onScreen) left = false
    }

    /** Whether to bring it up again as the screen goes off. */
    fun wantedBack(): Boolean = left && !onScreen
}

/** Shared by the screen, which reports, and the service, which outlives it. */
val lastScreen = LastScreen()
