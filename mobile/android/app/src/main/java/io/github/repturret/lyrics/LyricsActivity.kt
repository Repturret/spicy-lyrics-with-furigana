package io.github.repturret.lyrics

import android.app.Activity
import android.app.KeyguardManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.view.View
import android.view.WindowManager
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import io.github.repturret.lyrics.playback.SpotifySession
import io.github.repturret.lyrics.playback.lastScreen
import io.github.repturret.lyrics.web.AppPage
import io.github.repturret.lyrics.web.Bridge
import io.github.repturret.lyrics.web.applyShowWhenLocked
import io.github.repturret.lyrics.web.applyTheme
import io.github.repturret.lyrics.web.isLight
import io.github.repturret.lyrics.web.showsWhenLocked
import java.io.ByteArrayInputStream
import kotlin.concurrent.thread

// An address no server answers: everything under it comes from the app itself.
private const val HOST = "appassets.androidplatform.net"
private const val PAGE = "https://$HOST/app.html"
// The longest the newest page is waited for before the one at hand is shown.
private const val WAIT_MS = 4000L
private const val PICK_FILE = 1
private val DICTIONARY_FILE = Regex("[a-z_]+\\.dat\\.gz")

/** The lyrics screen: a page, and Spotify's session for it to follow. */
class LyricsActivity : Activity() {
    private lateinit var session: SpotifySession
    private lateinit var bridge: Bridge
    private lateinit var web: WebView
    private val handler = Handler(Looper.getMainLooper())
    private var page: ByteArray? = null
    private var picking: ValueCallback<Array<Uri>>? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        applyShowWhenLocked(this, showsWhenLocked(this))
        session = SpotifySession(this) {}
        val behind = mutableListOf<View>()
        bridge = Bridge(this, session) { light -> applyTheme(this, light, behind) }

        web =
            WebView(this).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                webViewClient = pageClient
                webChromeClient = chromeClient
                addJavascriptInterface(bridge, "Android")
            }
        // Keeps the page clear of the status and navigation bars.
        val frame =
            FrameLayout(this).apply {
                fitsSystemWindows = true
                addView(web)
            }
        setContentView(frame)
        behind += listOf(web, frame)
        applyTheme(this, isLight(this), behind)

        val source = AppPage(applicationContext)
        val open = Runnable { open(source) }
        handler.postDelayed(open, WAIT_MS)
        thread {
            source.refresh()
            handler.post(open)
        }
    }

    private fun open(source: AppPage) {
        if (page != null || isDestroyed) return
        page = source.current().toByteArray()
        web.loadUrl(PAGE)
    }

    private val pageClient =
        object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest,
            ): WebResourceResponse? {
                val url = request.url
                if (url.host != HOST) return null
                if (url.path == "/app.html") {
                    return WebResourceResponse("text/html", "utf-8", ByteArrayInputStream(page))
                }
                val name = url.lastPathSegment.orEmpty()
                if (url.path == "/dict/$name" && DICTIONARY_FILE.matches(name)) {
                    // Stored under another ending: the build unpacks assets named .gz.
                    val asset = assets.open("dict/${name.removeSuffix(".gz")}.bin")
                    return WebResourceResponse("application/octet-stream", null, asset)
                }
                return WebResourceResponse(
                    "text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)),
                )
            }

            // The page can call into the app, so no other page may take its place.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
                request.url.host != HOST
        }

    private val chromeClient =
        object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams,
            ): Boolean {
                picking?.onReceiveValue(null)
                picking = callback
                try {
                    startActivityForResult(params.createIntent(), PICK_FILE)
                } catch (e: ActivityNotFoundException) {
                    picking = null
                    return false
                }
                return true
            }
        }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != PICK_FILE) return
        picking?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
        picking = null
    }

    override fun onStart() {
        super.onStart()
        lastScreen.shown()
        web.onResume()
        web.resumeTimers()
    }

    override fun onResume() {
        super.onResume()
        if (bridge.hasAccess()) session.start() else session.stop()
    }

    // Stopped with visibility, not focus, so it keeps running beside Spotify in split screen.
    override fun onStop() {
        val screenOn = getSystemService(PowerManager::class.java).isInteractive
        lastScreen.hidden(inUse = screenOn && !isLocked())
        session.stop()
        web.onPause()
        web.pauseTimers()
        super.onStop()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        bridge.release()
        web.destroy()
        super.onDestroy()
    }

    private fun isLocked() = getSystemService(KeyguardManager::class.java).isKeyguardLocked

    // The page closes what it has open first.
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("!!(window.onBack && window.onBack())") { handled ->
            // Over the lock screen it is only put aside, ready to come back without loading again.
            if (handled != "true") {
                if (isLocked()) moveTaskToBack(true) else finish()
            }
        }
    }
}
