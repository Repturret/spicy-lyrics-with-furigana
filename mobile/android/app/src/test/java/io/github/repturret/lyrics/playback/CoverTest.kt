package io.github.repturret.lyrics.playback

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class CoverTest {
    @Test fun aCopyOfTheSamePictureKeepsItsNumber() {
        val picture = { x: Int, y: Int -> x * 7 + y }
        assertEquals(coverStamp(640, 640, picture), coverStamp(640, 640, picture))
    }

    @Test fun anotherPictureOfTheSameSizeGetsAnother() {
        assertNotEquals(
            coverStamp(640, 640) { x, y -> x + y },
            coverStamp(640, 640) { x, y -> x - y },
        )
    }

    @Test fun onlyNoPictureIsZero() {
        assertEquals(0, coverStamp(0, 0) { _, _ -> 0 })
        assertNotEquals(0, coverStamp(1, 1) { _, _ -> 0 })
    }

    @Test fun looksOnlyInsideThePicture() {
        coverStamp(3, 2) { x, y ->
            require(x in 0 until 3 && y in 0 until 2)
            0
        }
    }
}
