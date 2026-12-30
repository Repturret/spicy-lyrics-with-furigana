package io.github.repturret.lyrics.web

import io.github.repturret.lyrics.playback.Playback
import io.github.repturret.lyrics.playback.Track
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BridgeTest {
    @Test fun tellsThePageWhatIsPlaying() {
        val state = JSONObject(
            stateJson(
                true,
                Track("曲 \"1\"", "歌手", "盤", 200_000, "spotify:track:4uLU6hMCjMI75M1A2tKUQC", null),
                Playback(10_000, 1_000, 1f, true),
                3_500,
            )
        )
        assertTrue(state.getBoolean("access"))
        assertTrue(state.getBoolean("playing"))
        assertEquals(12_500L, state.getLong("positionMs"))
        val track = state.getJSONObject("track")
        assertEquals("曲 \"1\"", track.getString("title"))
        assertEquals("歌手", track.getString("artist"))
        assertEquals(200_000L, track.getLong("durationMs"))
        assertEquals("spotify:track:4uLU6hMCjMI75M1A2tKUQC", track.getString("uri"))
    }

    @Test fun nothingPlayingIsNullNotMissing() {
        val state = JSONObject(stateJson(false, null, null, 0))
        assertFalse(state.getBoolean("access"))
        assertTrue(state.isNull("track"))
        assertTrue(state.has("track"))
        assertEquals(0L, state.getLong("positionMs"))
    }

    @Test fun saysWhetherThePhoneIsLocked() {
        assertFalse(JSONObject(stateJson(true, null, null, 0)).getBoolean("locked"))
        assertTrue(JSONObject(stateJson(true, null, null, 0, locked = true)).getBoolean("locked"))
    }

    // Over the lock screen a screen kept on while nothing plays would only drain the battery.
    @Test fun keepsTheScreenOnOverTheLockScreenOnlyWhilePlaying() {
        assertTrue(keepScreenOn(locked = false, playing = false))
        assertTrue(keepScreenOn(locked = true, playing = true))
        assertFalse(keepScreenOn(locked = true, playing = false))
    }

    @Test fun saysWhetherItMayComeUpByItself() {
        assertFalse(JSONObject(stateJson(true, null, null, 0)).getBoolean("overlay"))
        assertTrue(JSONObject(stateJson(true, null, null, 0, overlay = true)).getBoolean("overlay"))
    }

    @Test fun saysWhichCoverThereIs() {
        assertEquals(0, JSONObject(stateJson(true, null, null, 0)).getInt("cover"))
        assertEquals(42, JSONObject(stateJson(true, null, null, 0, cover = 42)).getInt("cover"))
    }
}
