package io.github.repturret.lyrics.web

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AppPageTest {
    private fun page(bridge: Int) =
        "<!doctype html>\n<html><head><meta name=\"bridge\" content=\"$bridge\"></head></html>\n"

    @Test fun acceptsAPageThisAppCanRun() = assertTrue(usable(page(BRIDGE_VERSION)))

    @Test fun refusesAPageThatNeedsANewerApp() = assertFalse(usable(page(BRIDGE_VERSION + 1)))

    @Test fun refusesAnythingElseAServerSends() {
        assertFalse(usable("404: Not Found"))
        assertFalse(usable("<html><body>sign in to the network</body></html>"))
        assertFalse(usable(page(BRIDGE_VERSION).substringBefore("</html>")))
    }
}
