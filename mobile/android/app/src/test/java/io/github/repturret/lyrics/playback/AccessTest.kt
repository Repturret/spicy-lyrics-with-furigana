package io.github.repturret.lyrics.playback

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AccessTest {
    @Test fun listenerAccess() {
        val id = "io.github.repturret.lyrics"
        assertFalse(isListenerEnabled(null, id))
        assertTrue(isListenerEnabled("a.b/c.D:$id/$id.playback.ListenerService", id))
        assertFalse(isListenerEnabled("${id}fake/x.Y", id))
    }
}
