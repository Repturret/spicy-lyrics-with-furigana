package io.github.repturret.lyrics.probe

import io.github.repturret.lyrics.playback.Playback
import io.github.repturret.lyrics.playback.Track
import io.github.repturret.lyrics.playback.formatTime
import io.github.repturret.lyrics.playback.positionAt
import io.github.repturret.lyrics.playback.songUri

/** Everything the player says, as text that can be read on screen and pasted elsewhere. */
fun report(track: Track?, playback: Playback?, nowMs: Long, device: String): String {
    val song =
        if (track == null) {
            listOf("재생 중인 곡 없음")
        } else {
            listOf(
                "곡: ${track.title}",
                "가수: ${track.artist}",
                "앨범: ${track.album}",
                "길이: ${formatTime(track.durationMs)}",
                "곡 ID: ${songUri(track) ?: "없음"}",
                "mediaId: ${track.mediaId ?: "없음"}",
                "mediaUri: ${track.mediaUri ?: "없음"}",
            )
        }
    val state =
        if (playback == null) {
            listOf("상태: 알 수 없음")
        } else {
            listOf(
                "상태: ${if (playback.playing) "재생" else "일시정지"}",
                "속도: ${playback.speed}",
                "계산한 위치: ${formatTime(positionAt(playback, nowMs, track?.durationMs ?: 0))}",
                "보고된 위치: ${formatTime(playback.positionMs.coerceAtLeast(0))}",
                "마지막 갱신 후: ${formatTime((nowMs - playback.updatedAtMs).coerceAtLeast(0))}",
            )
        }
    return (song + state + "기기: $device").joinToString("\n")
}
