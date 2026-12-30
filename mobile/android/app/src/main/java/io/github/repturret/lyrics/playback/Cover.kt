package io.github.repturret.lyrics.playback

private const val SAMPLES = 6

/**
 * A number for what a cover picture shows, 0 for no picture. The player hands over a new copy of the
 * same picture with every report, so pictures are told apart by a few of their pixels.
 */
fun coverStamp(width: Int, height: Int, pixel: (x: Int, y: Int) -> Int): Int {
    if (width <= 0 || height <= 0) return 0
    var stamp = 31 * width + height
    for (row in 0 until SAMPLES) {
        for (column in 0 until SAMPLES) {
            val x = (2 * column + 1) * width / (2 * SAMPLES)
            val y = (2 * row + 1) * height / (2 * SAMPLES)
            stamp = 31 * stamp + pixel(x, y)
        }
    }
    return if (stamp == 0) 1 else stamp
}
