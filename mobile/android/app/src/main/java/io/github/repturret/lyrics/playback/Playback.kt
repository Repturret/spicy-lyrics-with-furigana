package io.github.repturret.lyrics.playback

data class Track(
    val title: String,
    val artist: String,
    val album: String,
    val durationMs: Long,
    val mediaId: String?,
    val mediaUri: String?,
)

/** What a player last reported: where it was, and at which moment of the device's uptime. */
data class Playback(
    val positionMs: Long,
    val updatedAtMs: Long,
    val speed: Float,
    val playing: Boolean,
)

/**
 * Where playback is at `nowMs`. A player reports its position only now and then, so while it plays
 * the time since the last report is added. A duration of 0 or less means it is unknown.
 */
fun positionAt(playback: Playback, nowMs: Long, durationMs: Long): Long {
    val elapsed =
        if (playback.playing && playback.updatedAtMs > 0) {
            ((nowMs - playback.updatedAtMs) * playback.speed).toLong()
        } else {
            0L
        }
    // A player that does not know its position reports -1.
    val position = (playback.positionMs.coerceAtLeast(0) + elapsed).coerceAtLeast(0)
    return if (durationMs > 0) position.coerceAtMost(durationMs) else position
}

private val SONG_URI = Regex("spotify:track:[A-Za-z0-9]{22}")

/** The song's URI, when the player says it. Ads and episodes have none. */
fun songUri(track: Track): String? =
    listOfNotNull(track.mediaId, track.mediaUri).firstOrNull { SONG_URI.matches(it) }

fun formatTime(ms: Long): String {
    val tenths = ms / 100
    val seconds = tenths / 10
    return "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}.${tenths % 10}"
}
