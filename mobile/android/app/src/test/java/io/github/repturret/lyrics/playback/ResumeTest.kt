package io.github.repturret.lyrics.playback

import org.junit.Assert.assertEquals
import org.junit.Test

class ResumeTest {
    private fun step(
        elapsedMs: Long,
        session: Boolean = false,
        playing: Boolean = false,
        asked: Boolean = false,
        opened: Boolean = false,
    ) = resumeStep(elapsedMs, session, playing, asked, opened)

    @Test fun playingEndsIt() {
        assertEquals(ResumeStep.STOP, step(500, session = true, playing = true))
    }

    @Test fun waitsForSpotifyToAnswerThePlayKey() {
        assertEquals(ResumeStep.WAIT, step(1_000))
    }

    @Test fun asksASessionThatAppearedToPlayOnce() {
        assertEquals(ResumeStep.PLAY, step(1_000, session = true))
        assertEquals(ResumeStep.WAIT, step(1_500, session = true, asked = true))
    }

    @Test fun opensSpotifyWhenNothingStartedToPlay() {
        assertEquals(ResumeStep.OPEN, step(3_000))
        assertEquals(ResumeStep.OPEN, step(3_000, session = true, asked = true))
        assertEquals(ResumeStep.WAIT, step(5_000, opened = true))
    }

    @Test fun givesUpInTheEnd() {
        assertEquals(ResumeStep.STOP, step(12_000, opened = true))
    }
}
