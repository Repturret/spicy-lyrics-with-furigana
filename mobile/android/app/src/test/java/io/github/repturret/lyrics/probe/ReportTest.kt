package io.github.repturret.lyrics.probe

import io.github.repturret.lyrics.playback.Playback
import io.github.repturret.lyrics.playback.Track
import org.junit.Assert.assertTrue
import org.junit.Test

class ReportTest {
    @Test fun reportsSongAndPosition() {
        val text = report(
            Track("曲", "歌手", "盤", 200_000, null, null),
            Playback(10_000, 1_000, 1f, true),
            3_500,
            "Pixel 9, Android 16",
        )
        listOf(
            "곡: 曲", "가수: 歌手", "앨범: 盤", "길이: 3:20.0", "곡 ID: 없음", "mediaId: 없음",
            "mediaUri: 없음", "계산한 위치: 0:12.5", "마지막 갱신 후: 0:02.5", "상태: 재생", "속도: 1.0",
            "기기: Pixel 9, Android 16",
        ).forEach { assertTrue(it, text.contains(it)) }
    }

    @Test fun reportsNothingPlaying() =
        assertTrue(report(null, null, 0, "x").contains("재생 중인 곡 없음"))
}
