package io.github.repturret.lyrics.playback

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PlaybackTest {
    @Test fun pausedStaysPut() =
        assertEquals(10_000L, positionAt(Playback(10_000, 1_000, 1f, false), 9_000, 60_000))

    @Test fun playingAdvances() =
        assertEquals(12_500L, positionAt(Playback(10_000, 1_000, 1f, true), 3_500, 60_000))

    @Test fun speedScales() =
        assertEquals(12_000L, positionAt(Playback(10_000, 1_000, 2f, true), 2_000, 60_000))

    @Test fun neverPastEnd() =
        assertEquals(11_000L, positionAt(Playback(10_000, 1_000, 1f, true), 3_500, 11_000))

    @Test fun unknownDurationIsNotClamped() =
        assertEquals(12_500L, positionAt(Playback(10_000, 1_000, 1f, true), 3_500, 0))

    @Test fun noUpdateTimeDoesNotJump() =
        assertEquals(10_000L, positionAt(Playback(10_000, 0, 1f, true), 3_500, 60_000))

    @Test fun unknownPositionIsZero() =
        assertEquals(0L, positionAt(Playback(-1, 1_000, 1f, false), 2_000, 60_000))

    @Test fun uriFromEitherField() {
        val uri = "spotify:track:4uLU6hMCjMI75M1A2tKUQC"
        assertEquals(uri, songUri(Track("t", "a", "b", 1, uri, null)))
        assertEquals(uri, songUri(Track("t", "a", "b", 1, "abc", uri)))
        assertNull(songUri(Track("t", "a", "b", 1, null, null)))
        assertNull(songUri(Track("t", "a", "b", 1, "spotify:ad:4uLU6hMCjMI75M1A2tKUQC", null)))
    }

    @Test fun timeText() {
        assertEquals("1:05.3", formatTime(65_300))
        assertEquals("0:00.0", formatTime(0))
    }
}
