package io.github.repturret.lyrics.probe

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import io.github.repturret.lyrics.playback.SpotifySession
import io.github.repturret.lyrics.playback.formatTime
import io.github.repturret.lyrics.playback.isListenerEnabled
import io.github.repturret.lyrics.playback.positionAt

private const val TICK_MS = 100L

/** Shows what Spotify reports on this phone, and whether its controls answer. */
class ProbeActivity : Activity() {
    private lateinit var session: SpotifySession
    private lateinit var position: TextView
    private lateinit var details: TextView
    private lateinit var player: View
    private lateinit var guide: View
    private val handler = Handler(Looper.getMainLooper())

    private val tick =
        object : Runnable {
            override fun run() {
                show()
                handler.postDelayed(this, TICK_MS)
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        session = SpotifySession(this) { show() }

        position = text(48f)
        details = text(16f).apply { setTextIsSelectable(true) }
        player =
            column(
                position,
                row(
                    button("⏮") { session.previous() },
                    button("⏯") { session.playPause() },
                    button("⏭") { session.next() },
                ),
                button("1:00으로 이동") { session.seekTo(60_000) },
                button("결과 복사") { copy() },
                details,
            )
        guide =
            column(
                text(18f).apply {
                    setText(
                        "Spotify의 재생 정보를 읽으려면 알림 접근 권한이 필요합니다. " +
                            "알림 내용은 읽지 않습니다.\n\n아래 버튼을 눌러 「가사 시험」을 켜 주세요.\n\n" +
                            "스위치가 눌리지 않으면: 한 번 눌러 본 다음, 설정 → 애플리케이션 → 가사 시험 → " +
                            "오른쪽 위 ⋮ → 제한된 설정 허용"
                    )
                },
                button("알림 접근 설정 열기") {
                    startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                },
            )

        val content =
            column(player, guide).apply {
                val pad = (16 * resources.displayMetrics.density).toInt()
                setPadding(pad, pad, pad, pad)
            }
        // Keeps the content clear of the status and navigation bars.
        setContentView(
            ScrollView(this).apply {
                fitsSystemWindows = true
                addView(content)
            }
        )
    }

    // Started and stopped with visibility, not focus, so it keeps running beside Spotify in split
    // screen.
    override fun onResume() {
        super.onResume()
        val allowed = hasAccess()
        player.visibility = if (allowed) View.VISIBLE else View.GONE
        guide.visibility = if (allowed) View.GONE else View.VISIBLE
        if (allowed) session.start() else session.stop()
        handler.removeCallbacks(tick)
        handler.post(tick)
    }

    override fun onStop() {
        handler.removeCallbacks(tick)
        session.stop()
        super.onStop()
    }

    private fun hasAccess(): Boolean =
        isListenerEnabled(
            Settings.Secure.getString(contentResolver, "enabled_notification_listeners"),
            packageName,
        )

    private fun currentReport(): String =
        report(
            session.track(),
            session.playback(),
            SystemClock.elapsedRealtime(),
            "${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE}",
        )

    private fun show() {
        val playback = session.playback()
        val duration = session.track()?.durationMs ?: 0
        position.text =
            playback?.let { formatTime(positionAt(it, SystemClock.elapsedRealtime(), duration)) }
                ?: "-"
        val report = currentReport()
        // Rewriting the same text would drop a selection being made in it.
        if (details.text.toString() != report && !details.hasSelection()) details.text = report
    }

    private fun copy() {
        getSystemService(ClipboardManager::class.java)
            .setPrimaryClip(ClipData.newPlainText("가사 시험", currentReport()))
        Toast.makeText(this, "복사했습니다", Toast.LENGTH_SHORT).show()
    }

    private fun text(size: Float) = TextView(this).apply { textSize = size }

    private fun button(label: String, action: () -> Unit) =
        Button(this).apply {
            text = label
            isAllCaps = false
            setOnClickListener { action() }
        }

    private fun column(vararg views: View) =
        LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            views.forEach { addView(it) }
        }

    private fun row(vararg views: View) =
        LinearLayout(this).apply {
            views.forEach {
                addView(it, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            }
        }
}
