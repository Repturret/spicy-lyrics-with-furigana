package io.github.repturret.lyrics.web

import android.graphics.Bitmap
import android.util.Base64
import java.io.ByteArrayOutputStream

// The page shows it small, at up to three device pixels to each of its own.
private const val SIDE = 144

/** The picture as an address the page can show: a small JPEG carried in the address itself. */
fun coverUrl(cover: Bitmap): String {
    val scale = SIDE.toFloat() / maxOf(cover.width, cover.height)
    val small =
        if (scale >= 1) {
            cover
        } else {
            val width = (cover.width * scale).toInt().coerceAtLeast(1)
            val height = (cover.height * scale).toInt().coerceAtLeast(1)
            Bitmap.createScaledBitmap(cover, width, height, true)
        }
    val bytes = ByteArrayOutputStream()
    small.compress(Bitmap.CompressFormat.JPEG, 85, bytes)
    return "data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
}
