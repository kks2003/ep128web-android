package io.github.kks2003.ep128web;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.Display;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ListView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Runs the bundled Ep128web page in a WebView. The page's files come from the
 * APK's assets under a local https address (needed for WebAssembly streaming,
 * AudioWorklet and IndexedDB). The network is used for one thing: the programs
 * and pictures of the page's catalogue, from NET, and the TVC256k++ card's
 * flash drive (FLASH).
 */
public class MainActivity extends Activity {
    // reserved by Google for this use, never resolves on the internet
    private static final String HOST = "appassets.androidplatform.net";
    private static final String NET = "tvc.homeserver.hu";
    // the page's CARD_FLASH_URL: any version of the image, nothing else of that server
    private static final String FLASH = "https://raw\\.githubusercontent\\.com/dikdom/tvc256kplusplus/main/binaries/flash-root-[\\w.-]+\\.zip";
    private static final String[][] LANGUAGES = {{"hu", "Magyar"}, {"en", "English"}, {"de", "Deutsch"}, {"uk", "Українська"}};
    private static final String OPENED = "/__opened/";
    private static final int REQ_LOAD = 1, REQ_CHOOSER = 2, REQ_FOLDER = 3;
    private static final String LIBRARY = "/__library/", PREF_FOLDER = "folder", PREF_FAST = "fastDisplay";
    private static final int MAX_FILES = 5000, MAX_DEPTH = 6;

    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private AlertDialog menu;
    private SoundOut sound;
    private String lastAxes = "";
    private volatile String language = "hu";
    /** Files picked in the system's file dialog, served under OPENED + index. */
    private final List<Uri> opened = Collections.synchronizedList(new ArrayList<>());

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        pickDisplayMode();

        sound = new SoundOut(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        setContentView(web);
        hideBars();
        web.requestFocus();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /**
     * The console's own refresh rate, or if asked for in the menu, the best one
     * for the machines' 50 pictures a second: 50 or 100 Hz if there is one, else
     * the fastest (the RG476H has 60, 90 and 120 Hz): the shorter a refresh, the
     * more even the pictures, but it may use more of the battery.
     */
    private void pickDisplayMode() {
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredDisplayModeId = fastDisplay() ? bestMode().getModeId() : 0;   // 0: the system's
        getWindow().setAttributes(p);
    }

    private boolean fastDisplay() {
        return getPreferences(MODE_PRIVATE).getBoolean(PREF_FAST, false);
    }

    private Display.Mode bestMode() {
        Display d = getDisplayCompat();
        Display.Mode now = d.getMode(), best = now;
        for (Display.Mode m : d.getSupportedModes())
            if (m.getPhysicalWidth() == now.getPhysicalWidth()
                    && m.getPhysicalHeight() == now.getPhysicalHeight() && score(m) > score(best)) best = m;
        return best;
    }

    private static float score(Display.Mode m) {
        float r = m.getRefreshRate();
        return Math.abs(r - 50) < 0.5f || Math.abs(r - 100) < 0.5f ? 1000 + r : r;
    }

    @SuppressWarnings("deprecation")
    private Display getDisplayCompat() {
        return getWindowManager().getDefaultDisplay();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    private void js(String code) {
        web.evaluateJavascript("window.epApp && (" + code + ")", null);
    }

    // --- life cycle ---

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
        else { lastAxes = ""; js("epApp.releaseAll()"); }
    }

    @Override
    protected void onPause() {
        js("epApp.releaseAll()");
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        sound.close();
        super.onDestroy();
    }

    // --- buttons: handled here, not by the WebView's Gamepad API, so that
    // buttons the browser does not know work too ---

    private static boolean isPad(int source) {
        return (source & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
                || (source & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }

    private static boolean isDpad(int code) {
        return code >= KeyEvent.KEYCODE_DPAD_UP && code <= KeyEvent.KEYCODE_DPAD_CENTER;
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int code = e.getKeyCode();
        boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
        if (code == KeyEvent.KEYCODE_BACK) {
            if (!down && !e.isCanceled())
                web.evaluateJavascript("window.epApp ? epApp.back() : false",
                        r -> { if (!"true".equals(r)) showMenu(); });
            return true;
        }
        InputDevice dev = e.getDevice();
        boolean pad = KeyEvent.isGamepadButton(code)
                || (isDpad(code) && (isPad(e.getSource()) || (dev != null && isPad(dev.getSources()))));
        if (!pad) {
            if (down && e.getRepeatCount() == 0) js("epApp.otherKey(" + quote(name(code)) + ")");
            return super.dispatchKeyEvent(e);
        }
        if (e.getRepeatCount() == 0)
            js("epApp.key(" + quote(name(code)) + "," + down + "," + code + "," + e.getScanCode()
                    + "," + quote(dev == null ? "" : dev.getName()) + ")");
        return true;
    }

    private static String name(int code) {
        // the RG476H sends the two stick buttons the wrong way round
        if (android.os.Build.MODEL.contains("476H")) {
            if (code == KeyEvent.KEYCODE_BUTTON_THUMBL) code = KeyEvent.KEYCODE_BUTTON_THUMBR;
            else if (code == KeyEvent.KEYCODE_BUTTON_THUMBR) code = KeyEvent.KEYCODE_BUTTON_THUMBL;
        }
        return KeyEvent.keyCodeToString(code).replace("KEYCODE_", "");
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if (!isPad(e.getSource()) || e.getActionMasked() != MotionEvent.ACTION_MOVE)
            return super.dispatchGenericMotionEvent(e);
        int[] ids = {MotionEvent.AXIS_X, MotionEvent.AXIS_Y, MotionEvent.AXIS_Z, MotionEvent.AXIS_RZ,
                MotionEvent.AXIS_HAT_X, MotionEvent.AXIS_HAT_Y};
        StringBuilder b = new StringBuilder();
        for (int id : ids) b.append(round(e.getAxisValue(id))).append(',');
        // the analogue triggers come on one of two axes, depending on the pad
        b.append(round(Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE)))).append(',');
        b.append(round(Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS))));
        String axes = b.toString();
        if (!axes.equals(lastAxes)) {
            lastAxes = axes;
            js("epApp.axes([" + axes + "])");
        }
        return true;
    }

    private static String round(float v) {
        return String.format(Locale.ROOT, "%.1f", v);
    }

    private static String quote(String s) {
        return JSONObject.quote(s);
    }

    // --- menu (a system dialog: the D-pad, A and B work in it by themselves) ---

    private void showMenu() {
        if (isFinishing() || (menu != null && menu.isShowing())) return;
        String[] items = {
                Texts.t("Játékválasztó"), Texts.t("Játékmappa kiválasztása…"), Texts.t("Egy fájl betöltése…"), Texts.t("Gyorsmentés"), Texts.t("Gyorsmentés betöltése"),
                Texts.t("Gombkiosztás…"), Texts.t("Képernyő-billentyűzet be / ki"), Texts.t("Turbó be / ki"), Texts.t("Reset"), Texts.t("Hideg reset"), Texts.t("BASIC (játék nélkül)"),
                Texts.t("Kép: arányos / kitöltés"), Texts.t("A gép kerete: elrejtés / mutatás"),
                Texts.t("Nyelv") + ("hu".equals(language) ? " (Language)" : ""),
                Texts.t("Képfrissítés: ") + (fastDisplay() ? Texts.t("gyors") + " (" + Math.round(bestMode().getRefreshRate()) + " Hz)" : Texts.t("a konzolé")),
                Texts.t("Teljes képernyő / beállítások nézet"), Texts.t("Gombteszt és gépadatok"), Texts.t("Kilépés")};
        String[] acts = {"picker", null, null, "save", "load", "map", "kbd", "turbo", "reset", "cold", "basic", "fit", "border", null, null, "ui", "test", null};
        menu = new AlertDialog.Builder(this)
                .setTitle("Ep128web")
                .setItems(items, (d, i) -> {
                    if (i == 1) pickFolder();
                    else if (i == 2) pick(REQ_LOAD, true);
                    else if (i == items.length - 4) {
                        getPreferences(MODE_PRIVATE).edit().putBoolean(PREF_FAST, !fastDisplay()).apply();
                        pickDisplayMode();
                        toast(Texts.t("Képfrissítés: ") + (fastDisplay() ? Math.round(bestMode().getRefreshRate()) + " Hz"
                                : Texts.t("a konzol beállítása szerint")));
                    }
                    else if (i == items.length - 5) showLanguages();
                    else if (i == items.length - 1) finishAndRemoveTask();
                    else js("epApp.action(" + quote(acts[i]) + ")");
                })
                .create();
        showWithPad();
    }

    private void showLanguages() {
        String[] names = new String[LANGUAGES.length];
        int now = 0;
        for (int i = 0; i < names.length; i++) {
            names[i] = LANGUAGES[i][1];
            if (LANGUAGES[i][0].equals(language)) now = i;
        }
        int start = now;
        menu = new AlertDialog.Builder(this)
                .setTitle(Texts.t("Nyelv"))
                .setSingleChoiceItems(names, now, (d, i) -> {
                    d.dismiss();
                    js("epApp.language(" + quote(LANGUAGES[i][0]) + ")");
                })
                .create();
        showWithPad();
        menu.getListView().setSelection(start);
    }

    /** Shows the list in 'menu'. */
    private void showWithPad() {
        // A and B by hand: not every pad's key table maps them to OK and Back
        menu.setOnKeyListener((d, code, e) -> {
            if (code != KeyEvent.KEYCODE_BUTTON_A && code != KeyEvent.KEYCODE_BUTTON_B) return false;
            if (e.getAction() == KeyEvent.ACTION_UP) {
                ListView list = menu.getListView();
                int i = list.getSelectedItemPosition();
                if (code == KeyEvent.KEYCODE_BUTTON_B) menu.dismiss();
                else if (i >= 0) list.performItemClick(list.getSelectedView(), i, list.getItemIdAtPosition(i));
            }
            return true;
        });
        menu.show();
        menu.getListView().requestFocus();
    }

    // --- files ---

    private void pick(int req, boolean multiple) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple);
        try {
            startActivityForResult(i, req);
        } catch (ActivityNotFoundException e) {
            cancelChooser();
            toast(Texts.t("Nincs fájlválasztó a gépen"));
        }
    }

    // --- the games' folder ---

    private Uri folder() {
        String s = getPreferences(MODE_PRIVATE).getString(PREF_FOLDER, null);
        return s == null ? null : Uri.parse(s);
    }

    private void pickFolder() {
        Uri now = folder();
        // the dialog opens in the present folder, or in "TVC" if there is one
        Uri start = now != null
                ? DocumentsContract.buildDocumentUriUsingTree(now, DocumentsContract.getTreeDocumentId(now))
                : DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:TVC");
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
                .putExtra(DocumentsContract.EXTRA_INITIAL_URI, start);
        try {
            startActivityForResult(i, REQ_FOLDER);
        } catch (ActivityNotFoundException e) {
            toast(Texts.t("Nincs mappaválasztó a gépen"));
        }
    }

    private void setFolder(Uri tree) {
        Uri old = folder();
        try {
            getContentResolver().takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (old != null && !old.equals(tree))
                getContentResolver().releasePersistableUriPermission(old, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (SecurityException e) { /* the old one was already gone */ }
        getPreferences(MODE_PRIVATE).edit().putString(PREF_FOLDER, tree.toString()).apply();
        scan();
    }

    /** Lists the folder in the background, then calls epApp.library(). */
    private void scan() {
        Uri tree = folder();
        new Thread(() -> {
            JSONObject o = new JSONObject();
            try {
                if (tree != null) {
                    String root = DocumentsContract.getTreeDocumentId(tree);
                    o.put("folder", root.substring(root.indexOf(':') + 1));
                    JSONArray files = new JSONArray();
                    try {
                        list(tree, root, "", 0, files);
                        o.put("files", files);
                    } catch (RuntimeException e) {     // card taken out, permission lost
                        o.put("error", String.valueOf(e.getMessage()));
                    }
                }
            } catch (JSONException e) { /* cannot happen: constant keys */ }
            runOnUiThread(() -> { if (!isDestroyed()) js("epApp.library(" + o + ")"); });
        }).start();
    }

    /** Adds [name, folder, document id, size] of every file. */
    private void list(Uri tree, String dir, String path, int depth, JSONArray out) {
        List<String[]> dirs = new ArrayList<>();
        String[] cols = {DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_SIZE};
        try (Cursor c = getContentResolver().query(
                DocumentsContract.buildChildDocumentsUriUsingTree(tree, dir), cols, null, null, null)) {
            if (c == null) throw new IllegalStateException("not readable: " + dir);
            while (c.moveToNext() && out.length() < MAX_FILES) {
                String id = c.getString(0), name = c.getString(1);
                if (id == null || name == null || name.startsWith(".")) continue;
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(2))) dirs.add(new String[]{id, name});
                else out.put(new JSONArray().put(name).put(path).put(id).put(c.getLong(3)));
            }
        }
        if (depth < MAX_DEPTH) for (String[] d : dirs)
            list(tree, d[0], path.isEmpty() ? d[1] : path + "/" + d[1], depth + 1, out);
    }

    private void cancelChooser() {
        if (chooser != null) chooser.onReceiveValue(null);
        chooser = null;
    }

    @Override
    protected void onActivityResult(int req, int result, Intent data) {
        List<Uri> uris = new ArrayList<>();
        if (result == RESULT_OK && data != null) {
            ClipData c = data.getClipData();
            if (c != null) for (int i = 0; i < c.getItemCount(); i++) uris.add(c.getItemAt(i).getUri());
            else if (data.getData() != null) uris.add(data.getData());
        }
        if (req == REQ_CHOOSER) {
            if (chooser != null) chooser.onReceiveValue(uris.isEmpty() ? null : uris.toArray(new Uri[0]));
            chooser = null;
        } else if (req == REQ_FOLDER) {
            if (!uris.isEmpty()) setFolder(uris.get(0));
        } else if (req == REQ_LOAD && !uris.isEmpty()) {
            JSONArray list = new JSONArray();
            try {
                for (Uri u : uris) {
                    opened.add(u);
                    list.put(new JSONObject().put("name", displayName(u)).put("url", OPENED + (opened.size() - 1)));
                }
            } catch (JSONException e) {
                return;
            }
            js("epApp.open(" + list + ")");
        }
    }

    private String displayName(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (RuntimeException e) { /* below */ }
        String s = u.getLastPathSegment();
        return s == null ? "file" : s;
    }

    private void toast(String s) {
        Toast.makeText(this, s, Toast.LENGTH_LONG).show();
    }

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            cancelChooser();
            chooser = cb;
            pick(REQ_CHOOSER, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            return true;
        }
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String scheme = u.getScheme();
            if ("blob".equals(scheme) || "data".equals(scheme)) return null;
            String path = u.getPath();
            if ("GET".equals(r.getMethod()) && (NET.equals(u.getHost()) && "https".equals(scheme) || u.toString().matches(FLASH)))
                return answer(200, mime(String.valueOf(path)), new NetStream(u.toString()));
            if (!HOST.equals(u.getHost()) || path == null) return answer(403, "text/plain", null);
            try {
                if (path.startsWith(OPENED)) {
                    Uri f = opened.get(Integer.parseInt(path.substring(OPENED.length())));
                    return answer(200, "application/octet-stream", getContentResolver().openInputStream(f));
                }
                if (path.startsWith(LIBRARY)) {
                    Uri f = DocumentsContract.buildDocumentUriUsingTree(folder(), path.substring(LIBRARY.length()));
                    return answer(200, "application/octet-stream", getContentResolver().openInputStream(f));
                }
                if (path.contains("..")) return answer(403, "text/plain", null);
                if (path.equals("/")) path = "/index.html";
                return answer(200, mime(path), getAssets().open("web" + path));
            } catch (IOException | RuntimeException e) {
                return answer(404, "text/plain", null);
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
            } catch (ActivityNotFoundException e) {
                toast(r.getUrl().toString());
            }
            return true;
        }
    }

    private static WebResourceResponse answer(int code, String mime, InputStream in) {
        boolean text = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json");
        return new WebResourceResponse(mime, text ? "utf-8" : null, code,
                code == 200 ? "OK" : "Error", Map.of("Cache-Control", "no-store", "Access-Control-Allow-Origin", "https://" + HOST),
                in == null ? new ByteArrayInputStream(new byte[0]) : in);
    }

    private static String mime(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": case "webmanifest": return "application/json";
            case "wasm": return "application/wasm";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "gif": return "image/gif";
            case "jpg": return "image/jpeg";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }

    /** Called by assets/web/app/app.js. */
    private class Bridge {
        @JavascriptInterface
        public String info() {
            JSONObject o = new JSONObject();
            try {
                Display d = getDisplayCompat();
                JSONArray modes = new JSONArray();
                for (Display.Mode m : d.getSupportedModes())
                    modes.put(m.getPhysicalWidth() + "x" + m.getPhysicalHeight() + " @ " + round(m.getRefreshRate()));
                PackageInfo w = WebView.getCurrentWebViewPackage();
                o.put(Texts.t("Gép"), android.os.Build.MANUFACTURER + " " + android.os.Build.MODEL);
                o.put("Android", android.os.Build.VERSION.RELEASE + " (" + android.os.Build.DISPLAY + ")");
                o.put("WebView", w == null ? "?" : w.packageName + " " + w.versionName);
                o.put(Texts.t("Kijelzőmódok"), modes.join(", ").replace("\"", ""));
                o.put(Texts.t("Mostani frissítés"), round(d.getRefreshRate()) + " Hz");
            } catch (JSONException e) { /* cannot happen: constant keys */ }
            return o.toString();
        }

        /** The page's language and the app's texts in it (strings.js). */
        @JavascriptInterface
        public void texts(String lang, String json) {
            try {
                Texts.set(new JSONObject(json));
                language = lang;
            } catch (JSONException e) { /* they stay as they are */ }
        }

        @JavascriptInterface
        public void menu() {
            runOnUiThread(MainActivity.this::showMenu);
        }

        @JavascriptInterface
        public void pickFolder() {
            runOnUiThread(MainActivity.this::pickFolder);
        }

        @JavascriptInterface
        public boolean soundOpen(int rate) { return sound.open(rate); }

        @JavascriptInterface
        public int sound(String pcm) { return sound.write(android.util.Base64.decode(pcm, android.util.Base64.DEFAULT)); }

        @JavascriptInterface
        public String soundInfo() { return sound.info(); }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(MainActivity.this::finishAndRemoveTask);
        }

        /** Answers with epApp.library(). */
        @JavascriptInterface
        public void scan() {
            runOnUiThread(MainActivity.this::scan);
        }

        /** Saves a file the page offers for download into Download/Ep128web. */
        @JavascriptInterface
        public boolean save(String name, String base64) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, name);
            v.put(MediaStore.Downloads.MIME_TYPE, "application/octet-stream");
            v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Ep128web");
            try {
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) return false;
                try (OutputStream out = getContentResolver().openOutputStream(u)) {
                    if (out == null) return false;
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                }
                return true;
            } catch (IOException | RuntimeException e) {
                return false;
            }
        }
    }
}
