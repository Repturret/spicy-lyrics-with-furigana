package io.github.repturret.lyrics.playback

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LastScreenTest {
    private val screen = LastScreen().apply { shown() }

    @Test fun comesBackAfterTheScreenWasSimplyTurnedOff() {
        screen.hidden(inUse = false)
        assertTrue(screen.wantedBack())
    }

    // Back or home over the lock screen is also while locked.
    @Test fun comesBackAfterBeingPutAsideOverTheLockScreen() {
        screen.hidden(inUse = false)
        assertTrue(screen.wantedBack())
        assertTrue(screen.wantedBack())
    }

    @Test fun staysAwayAfterSwitchingToSomethingElse() {
        screen.hidden(inUse = true)
        assertFalse(screen.wantedBack())
    }

    @Test fun staysAwayOnceThePhoneWasUnlocked() {
        screen.hidden(inUse = false)
        screen.unlocked()
        assertFalse(screen.wantedBack())
    }

    @Test fun unlockingWhileItIsOnScreenLeavesItWanted() {
        screen.unlocked()
        screen.hidden(inUse = false)
        assertTrue(screen.wantedBack())
    }

    @Test fun nothingToBringBackWhileItIsStillThereOrWasNeverShown() {
        assertFalse(screen.wantedBack())
        assertFalse(LastScreen().wantedBack())
    }
}
