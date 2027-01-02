package io.github.jkusa87art.photo

import android.Manifest
import android.app.Activity
import android.app.WallpaperManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.print.PrintHelper
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Locale
import java.util.concurrent.Executors

/** Przeglądarka i Edytor Zdjęć by Paker – interfejs to wspólny kod z folderu shared/ (WebView).
 *  Zdjęcia są czytane przez adres https://appassets.androidplatform.net/uri?u=<content://…>, zapis trafia do Obrazy/Paker. */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private val io = Executors.newSingleThreadExecutor()
    private var pickCb = 0
    private var pendingWrite: (() -> Unit)? = null
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private var incoming = JSONArray()

    private companion object {
        private var goneAt = -60_000L
        const val HOST = "appassets.androidplatform.net"
        const val REQ_PICK = 11
        const val REQ_TREE = 12
        const val REQ_CHOOSER = 13
        const val REQ_PERM = 14
        val OK_SCHEME = Regex("^(https?|mailto):", RegexOption.IGNORE_CASE)
        val IMG_EXT = Regex("\\.(jpe?g|jfif|png|apng|gif|webp|bmp|dib|ico|cur|avif|svg|heic|heif|hif|tiff?|pdf|dng|cr2|cr3|nef|nrw|arw|orf|rw2|raf|pef|srw)$", RegexOption.IGNORE_CASE)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val dark = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        val bar = Color.parseColor(if (dark) "#141B2A" else "#FFFFFF")
        window.statusBarColor = bar
        window.navigationBarColor = bar
        @Suppress("DEPRECATION")
        if (!dark && Build.VERSION.SDK_INT >= 26) window.decorView.systemUiVisibility = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR

        web = WebView(this)
        web.setBackgroundColor(Color.parseColor(if (dark) "#0B101B" else "#F6F7FA"))
        setContentView(PakerEdge.wrap(this, web))

        val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        val s = web.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.builtInZoomControls = false
        s.userAgentString = s.userAgentString + " PhotoByPaker"

        web.webViewClient = object : WebViewClient() {
            /* Gdy systemowi zabraknie pamięci, zamyka proces strony. Bez tej obsługi Android zamykał wtedy cały program. */
            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                android.util.Log.w("PakerPhoto", "WebView renderer gone, crash=" + detail.didCrash())
                (view.parent as? android.view.ViewGroup)?.removeView(view)
                gone = true; if (shown) window.decorView.post { revive() }
                return true
            }
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val u = request.url
                if (u.host == HOST && u.path == "/uri") return serveUri(u.getQueryParameter("u"))
                val r = loader.shouldInterceptRequest(u)
                val path = u.path ?: ""
                if (r != null && path.endsWith(".mjs")) r.mimeType = "text/javascript"
                if (r != null && path.endsWith(".wasm")) r.mimeType = "application/wasm"
                return r
            }
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == HOST) return false
                if (!request.isForMainFrame && request.url.scheme == "https" && request.url.host == "pakersoft.com") return false // instrukcja w ramce
                openExternal(request.url.toString()); return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            // bez domyślnego szarego obrazka ze strzałką w pustym filmie
            override fun getDefaultVideoPoster(): android.graphics.Bitmap = android.graphics.Bitmap.createBitmap(1, 1, android.graphics.Bitmap.Config.ARGB_8888)
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCb?.onReceiveValue(null); fileCb = cb
                val types = params.acceptTypes.flatMap { it.split(',') }.map { it.trim() }.filter { it.contains('/') }.distinct()
                val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                when {
                    types.isEmpty() -> i.setType("image/*")
                    types.size == 1 -> i.setType(types[0])
                    else -> i.setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, types.toTypedArray())
                }
                return try { startActivityForResult(i, REQ_CHOOSER); true } catch (e: ActivityNotFoundException) { fileCb = null; false }
            }
        }
        web.addJavascriptInterface(Bridge(), "PakerAndroid")
        web.addJavascriptInterface(PakerFolder.Js(this), "PakerFolderAndroid")
        readIntent(intent)
        web.loadUrl("https://$HOST/assets/index.html")
    }

    private var gone = false
    /** Okno od nowa: od razu, gdy je widać, a w tle dopiero po powrocie. */
    private fun revive() {
        if (!gone || isFinishing || isDestroyed) return
        gone = false; val now = android.os.SystemClock.elapsedRealtime(); val again = now - goneAt < 10_000; goneAt = now
        if (again) finish() else recreate() // pada raz za razem: nie kręcimy się w kółko
    }
    private var shown = false
    override fun onStart() { super.onStart(); shown = true; if (gone) window.decorView.post { revive() } }
    override fun onStop() { shown = false; super.onStop() }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        readIntent(intent)
        if (incoming.length() > 0) {
            val j = JSONObject.quote(incoming.toString()); incoming = JSONArray()
            web.evaluateJavascript("window.PhotoApp&&PhotoApp.incoming($j)", null)
        }
    }

    /** Zdjęcia przekazane z innej aplikacji: „Otwórz za pomocą” i „Udostępnij”. */
    private fun readIntent(i: Intent?) {
        if (i == null) return
        val uris = ArrayList<Uri>()
        when (i.action) {
            Intent.ACTION_VIEW, Intent.ACTION_EDIT -> i.data?.let { uris.add(it) }
            Intent.ACTION_SEND -> i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.add(it) }
            Intent.ACTION_SEND_MULTIPLE -> i.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.addAll(it) }
        }
        val a = JSONArray()
        for (u in uris) a.put(describe(u, null))
        incoming = a
    }

    private fun describe(u: Uri, name0: String?): JSONObject {
        var name = name0 ?: ""; var size = 0L
        try {
            contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    if (name.isEmpty() && !c.isNull(0)) name = c.getString(0)
                    if (!c.isNull(1)) size = c.getLong(1)
                }
            }
        } catch (e: Exception) { /* brak opisu */ }
        if (name.isEmpty()) name = u.lastPathSegment?.substringAfterLast('/') ?: "image.jpg"
        if (!IMG_EXT.containsMatchIn(name)) {
            val t = contentResolver.getType(u) ?: ""
            name += when { t.contains("png") -> ".png"; t.contains("gif") -> ".gif"; t.contains("webp") -> ".webp"; t.contains("bmp") -> ".bmp"; t.contains("heic") || t.contains("heif") -> ".heic"; t.contains("tif") -> ".tif"; else -> ".jpg" }
        }
        return JSONObject().put("uri", u.toString()).put("name", name).put("size", size)
    }

    private fun serveUri(s: String?): WebResourceResponse? {
        if (s == null) return null
        return try {
            val u = Uri.parse(s)
            val st = contentResolver.openInputStream(u) ?: return null
            val r = WebResourceResponse(contentResolver.getType(u) ?: "application/octet-stream", null, st)
            r.responseHeaders = mapOf("Cache-Control" to "no-store", "Access-Control-Allow-Origin" to "https://$HOST")
            r
        } catch (e: Exception) { WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null) }
    }

    private fun cb(id: Int, json: String) = runOnUiThread { web.evaluateJavascript("window.PhotoApp&&PhotoApp.cb($id," + JSONObject.quote(json) + ")", null) }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            REQ_CHOOSER -> {
                val list = ArrayList<Uri>()
                if (resultCode == RESULT_OK && data != null) { data.clipData?.let { cd -> for (k in 0 until cd.itemCount) list.add(cd.getItemAt(k).uri) } ?: data.data?.let { list.add(it) } }
                fileCb?.onReceiveValue(if (list.isEmpty()) null else list.toTypedArray()); fileCb = null
            }
            REQ_PICK -> {
                val id = pickCb; pickCb = 0
                if (resultCode != RESULT_OK || data == null) { cb(id, "null"); return }
                val list = ArrayList<Uri>()
                data.clipData?.let { cd -> for (k in 0 until cd.itemCount) list.add(cd.getItemAt(k).uri) } ?: data.data?.let { list.add(it) }
                io.execute {
                    val a = JSONArray()
                    for (u in list) { try { contentResolver.takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (e: Exception) { /* bez trwałego dostępu */ }; a.put(describe(u, null)) }
                    cb(id, a.toString())
                }
            }
            REQ_TREE -> {
                val id = pickCb; pickCb = 0
                val tree = data?.data
                if (resultCode != RESULT_OK || tree == null) { cb(id, "null"); return }
                try { contentResolver.takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (e: Exception) { /* bez trwałego dostępu */ }
                io.execute { cb(id, listTree(tree).toString()) }
            }
        }
    }

    /** Zdjęcia w wybranym folderze, posortowane jak w Eksploratorze (zdjecie2 przed zdjecie10). */
    private fun listTree(tree: Uri): JSONArray {
        val out = ArrayList<JSONObject>()
        try {
            val docId = DocumentsContract.getTreeDocumentId(tree)
            val kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, docId)
            contentResolver.query(kids, arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_SIZE, DocumentsContract.Document.COLUMN_LAST_MODIFIED), null, null, null)?.use { c ->
                while (c.moveToNext()) {
                    val name = c.getString(1) ?: continue
                    val mime = c.getString(2) ?: ""
                    if (!mime.startsWith("image/") && !IMG_EXT.containsMatchIn(name) || name.endsWith(".pdf", true)) continue
                    val u = DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0))
                    out.add(JSONObject().put("uri", u.toString()).put("name", name).put("size", c.getLong(3)).put("mtime", c.getLong(4)))
                }
            }
        } catch (e: Exception) { /* folder niedostępny */ }
        val key = Regex("(\\d+)|(\\D+)")
        out.sortWith { a, b ->
            val x = key.findAll(a.getString("name").lowercase(Locale.ROOT)).map { it.value }.toList()
            val y = key.findAll(b.getString("name").lowercase(Locale.ROOT)).map { it.value }.toList()
            var r = 0
            for (k in 0 until minOf(x.size, y.size)) {
                val p = x[k]; val q = y[k]
                r = if (p[0].isDigit() && q[0].isDigit()) (p.toBigInteger().compareTo(q.toBigInteger())) else p.compareTo(q)
                if (r != 0) break
            }
            if (r != 0) r else x.size - y.size
        }
        return JSONArray(out)
    }

    /** Zapis do Pobrane/Paker/Zdjęcia albo wybranego folderu; Galeria też je widzi (Android 10+ bez uprawnień, starsze – uprawnienie do zapisu). */
    private fun savePicture(name: String, mime: String, data: ByteArray): String? {
        return try {
            if (PakerFolder.save(this, name, mime) { it.write(data) } != null) name
            else if (Build.VERSION.SDK_INT >= 29) null
            else {
                @Suppress("DEPRECATION")
                val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), PakerFolder.sub(this)); dir.mkdirs()
                var f = File(dir, name); var k = 2
                while (f.exists()) { f = File(dir, name.substringBeforeLast('.') + " ($k)." + name.substringAfterLast('.')); k++ }
                f.writeBytes(data)
                android.media.MediaScannerConnection.scanFile(this, arrayOf(f.absolutePath), arrayOf(mime), null)
                f.name
            }
        } catch (e: Exception) { null }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        val p = pendingWrite; pendingWrite = null
        if (requestCode == REQ_PERM && p != null) io.execute(p)
    }

    private fun openExternal(url: String) {
        if (!OK_SCHEME.containsMatchIn(url)) return
        try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (e: ActivityNotFoundException) { Toast.makeText(this, getString(R.string.no_app), Toast.LENGTH_SHORT).show() }
    }

    inner class Bridge {
        /** „Aktualizuj” przy nowej wersji: Menedżer aplikacji Paker instaluje sam; bez niego program otwiera plik z wydania. */
        @JavascriptInterface fun openManager(): Boolean {
            val p = "io.github.jkusa87art.pakermenedzer"; val i = packageManager.getLaunchIntentForPackage(p) ?: packageManager.getLeanbackLaunchIntentForPackage(p) ?: return false
            runOnUiThread { try { startActivity(i) } catch (e: android.content.ActivityNotFoundException) { } }; return true
        }
        @JavascriptInterface fun version(): String = try { packageManager.getPackageInfo(packageName, 0).versionName ?: "" } catch (e: Exception) { "" }
        @JavascriptInterface fun setLang(l: String) { /* tytuły w systemie biorą nazwę z zasobów */ }
        @JavascriptInterface fun openUrl(u: String) = runOnUiThread { openExternal(u) }
        @JavascriptInterface fun incoming(): String { val s = incoming.toString(); incoming = JSONArray(); return s }

        @JavascriptInterface fun pick(multi: Boolean, id: Int) = runOnUiThread {
            pickCb = id
            val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                .putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/*", "application/pdf", "application/octet-stream"))
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multi).addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            try { startActivityForResult(i, REQ_PICK) } catch (e: ActivityNotFoundException) { cb(id, "null") }
        }
        @JavascriptInterface fun pickFolder(id: Int) = runOnUiThread {
            pickCb = id
            try { startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION), REQ_TREE) }
            catch (e: ActivityNotFoundException) { cb(id, "null") }
        }
        @JavascriptInterface fun save(name: String, mime: String, b64: String, id: Int) {
            val data = try { Base64.decode(b64, Base64.DEFAULT) } catch (e: Exception) { cb(id, "{\"ok\":false}"); return }
            val job = { val n = savePicture(name, mime, data); cb(id, if (n != null) JSONObject().put("ok", true).put("name", n).toString() else "{\"ok\":false}") }
            if (Build.VERSION.SDK_INT < 29 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread { pendingWrite = job; requestPermissions(arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), REQ_PERM) }
            } else io.execute(job)
        }
        @JavascriptInterface fun share(name: String, mime: String, b64: String) {
            io.execute {
                try {
                    val dir = File(cacheDir, "share"); dir.mkdirs(); dir.listFiles()?.forEach { it.delete() }
                    val f = File(dir, name.replace(Regex("[\\\\/:*?\"<>|]"), "_")); f.writeBytes(Base64.decode(b64, Base64.DEFAULT))
                    val u = FileProvider.getUriForFile(this@MainActivity, "$packageName.files", f)
                    val i = Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    runOnUiThread { startActivity(Intent.createChooser(i, null)) }
                } catch (e: Exception) { /* nie udało się udostępnić */ }
            }
        }
        @JavascriptInterface fun wallpaper(b64: String, id: Int) {
            io.execute {
                val ok = try {
                    val d = Base64.decode(b64, Base64.DEFAULT); val bmp = BitmapFactory.decodeByteArray(d, 0, d.size)
                    WallpaperManager.getInstance(this@MainActivity).setBitmap(bmp); true
                } catch (e: Exception) { false }
                cb(id, if (ok) "true" else "false")
            }
        }
        @JavascriptInterface fun print(b64: String, name: String, dpi: Int) {
            runOnUiThread {
                try {
                    val d = Base64.decode(b64, Base64.DEFAULT); val bmp = BitmapFactory.decodeByteArray(d, 0, d.size)
                    if (dpi > 0) bmp.density = dpi
                    val h = PrintHelper(this@MainActivity); h.scaleMode = PrintHelper.SCALE_MODE_FIT; h.printBitmap(name, bmp)
                } catch (e: Exception) { /* brak drukowania */ }
            }
        }
    }
}
