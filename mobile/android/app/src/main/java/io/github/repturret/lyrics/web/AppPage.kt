package io.github.repturret.lyrics.web

import android.content.Context
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** What this app offers a page. A page that asks for more than this is left alone. */
const val BRIDGE_VERSION = 1

private const val LATEST =
    "https://raw.githubusercontent.com/Repturret/spicy-lyrics-with-furigana/main/mobile/web/app.html"
private const val TIMEOUT_MS = 3000
private val BRIDGE = Regex("<meta name=\"bridge\" content=\"(\\d+)\">")

/** Whether this is a whole page of ours that this app can run. */
fun usable(html: String): Boolean {
    val needs = BRIDGE.find(html)?.groupValues?.get(1)?.toIntOrNull() ?: return false
    return needs in 1..BRIDGE_VERSION && html.trimEnd().endsWith("</html>")
}

/** The lyrics screen: the newest one fetched, or else the one the app came with. */
class AppPage(private val context: Context) {
    private val saved = File(context.filesDir, "app.html")

    fun current(): String =
        saved.takeIf { it.isFile }?.readText()?.takeIf(::usable)
            ?: context.assets.open("app.html").bufferedReader().use { it.readText() }

    /** Fetches the newest page for later calls of [current]. Call off the main thread. */
    fun refresh() {
        try {
            val connection = URL(LATEST).openConnection() as HttpURLConnection
            connection.connectTimeout = TIMEOUT_MS
            connection.readTimeout = TIMEOUT_MS
            try {
                if (connection.responseCode != HttpURLConnection.HTTP_OK) return
                val html = connection.inputStream.bufferedReader().use { it.readText() }
                if (!usable(html)) return
                // Written aside first, so a page cut off by closing the app never replaces a whole one.
                val part = File(context.filesDir, "app.html.part")
                part.writeText(html)
                part.renameTo(saved)
            } finally {
                connection.disconnect()
            }
        } catch (e: Exception) {
            // Offline or refused: the page at hand is used.
        }
    }
}
