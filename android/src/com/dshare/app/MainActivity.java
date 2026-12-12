package com.dshare.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;

/** Main Activity for D share (Android 6+ / API 23+, native Android Share + reliable Downloads saving). */
public class MainActivity extends Activity {
    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_STORAGE = 1003;

    private DShareServer server;
    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;

    public final class NativeBridge {
        /** Save a file received over WebRTC (base64) directly to Downloads (works on Android 6-15). */
        @JavascriptInterface
        public boolean saveReceivedFile(String fileName, String base64Data) {
            try {
                byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                final String cleanName = sanitizeName(fileName);
                boolean ok = saveStreamToDownloads(cleanName, new ByteArrayInputStream(bytes));
                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    ok ? ("Saved to Downloads: " + cleanName) : ("Could not save " + cleanName),
                    Toast.LENGTH_SHORT
                ).show());
                return ok;
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not save file", Toast.LENGTH_SHORT).show());
                return false;
            }
        }

        @JavascriptInterface
        public String getLanUrl() {
            return "http://" + DShareServer.getLanIp() + ":" + DShareServer.PORT + "/share/";
        }

        @JavascriptInterface
        public String getDeviceName() {
            return DShareServer.getDeviceModel();
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Request storage permission on Android 6-9 so receiving into Downloads always works
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) {
            if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{
                    Manifest.permission.WRITE_EXTERNAL_STORAGE,
                    Manifest.permission.READ_EXTERNAL_STORAGE
                }, REQ_STORAGE);
            }
        }

        server = new DShareServer(getAssets(), getCacheDir(), (fileName, in, contentLength) -> {
            final String cleanName = sanitizeName(fileName);
            final long t0 = System.currentTimeMillis();
            boolean ok = saveStreamToDownloads(cleanName, in);
            final long elapsedMs = Math.max(50L, System.currentTimeMillis() - t0);
            runOnUiThread(() -> {
                if (ok) notifyWebReceived(cleanName, contentLength, elapsedMs);
                else Toast.makeText(MainActivity.this, "Could not save " + cleanName, Toast.LENGTH_SHORT).show();
            });
            return ok;
        });
        try {
            server.start();
        } catch (Exception e) {
            Toast.makeText(this, "D share server port 8800 busy", Toast.LENGTH_LONG).show();
        }

        webView = new WebView(this);
        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }

        webView.addJavascriptInterface(new NativeBridge(), "DShareNative");
        webView.setWebViewClient(new WebViewClient());
        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
                if (url != null && url.startsWith("http")) {
                    downloadHttpFile(url, contentDisposition, mimetype);
                }
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    startActivityForResult(Intent.createChooser(intent, "Choose files (up to 32)"), REQ_FILE_CHOOSER);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        setContentView(webView);
        handleIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        String base = "http://127.0.0.1:" + DShareServer.PORT + "/share/";
        if (intent == null) {
            webView.loadUrl(base);
            return;
        }
        String action = intent.getAction();

        // Android Share Menu: single file
        if (Intent.ACTION_SEND.equals(action)) {
            Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri != null) {
                List<Uri> list = new ArrayList<>();
                list.add(uri);
                importSharedUris(list);
                return;
            }
        }

        // Android Share Menu: multiple files
        if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> uris = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (uris != null && !uris.isEmpty()) {
                importSharedUris(uris);
                return;
            }
        }

        // Scanned QR code / deep link -> download straight into Downloads
        Uri data = intent.getData();
        if (data != null && data.getPath() != null && data.getPath().startsWith("/d/")) {
            downloadHttpFile(data.toString(), null, "application/octet-stream");
            webView.loadUrl(base);
            return;
        }

        webView.loadUrl(base);
    }

    private void importSharedUris(final List<Uri> uris) {
        Toast.makeText(this, "Preparing " + uris.size() + " file(s) for sharing…", Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            String token = server.createQuickShareSession();
            int added = 0;
            ContentResolver cr = getContentResolver();
            for (int i = 0; i < uris.size() && i < 32; i++) {
                Uri uri = uris.get(i);
                String name = queryDisplayName(uri, "shared-" + (i + 1));
                try (InputStream is = cr.openInputStream(uri)) {
                    if (is != null && server.addStreamToQuickShare(token, name, is)) {
                        added++;
                    }
                } catch (Exception ignored) {}
            }
            final String targetUrl = added > 0
                ? "http://127.0.0.1:" + DShareServer.PORT + "/share/?shared=" + token
                : "http://127.0.0.1:" + DShareServer.PORT + "/share/";
            final int count = added;
            runOnUiThread(() -> {
                if (count == 0) {
                    Toast.makeText(MainActivity.this, "Could not read shared file(s)", Toast.LENGTH_SHORT).show();
                }
                webView.loadUrl(targetUrl);
            });
        }).start();
    }

    private String queryDisplayName(Uri uri, String fallback) {
        try (Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String name = cursor.getString(idx);
                    if (name != null && !name.trim().isEmpty()) return name.trim();
                }
            }
        } catch (Exception ignored) {}
        String last = uri.getLastPathSegment();
        return (last != null && !last.trim().isEmpty()) ? last.trim() : fallback;
    }

    /** Reliable direct HTTP download to Android Downloads (works for LAN IPs & Android 6-15). */
    private void downloadHttpFile(final String urlStr, final String contentDisposition, final String mimetype) {
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(10_000);
                conn.setReadTimeout(60_000);
                conn.connect();
                if (conn.getResponseCode() >= 400) {
                    throw new IOException("HTTP " + conn.getResponseCode());
                }
                String disp = conn.getHeaderField("Content-Disposition");
                if (disp == null) disp = contentDisposition;
                String parsed = parseContentDispositionFilename(disp);
                String name = sanitizeName(parsed != null ? parsed : URLUtil.guessFileName(urlStr, disp, mimetype));
                final long t0 = System.currentTimeMillis();
                final long len = conn.getContentLengthLong() > 0 ? conn.getContentLengthLong() : 0L;
                try (InputStream in = conn.getInputStream()) {
                    boolean ok = saveStreamToDownloads(name, in);
                    final long elapsedMs = Math.max(50L, System.currentTimeMillis() - t0);
                    runOnUiThread(() -> {
                        if (ok) notifyWebReceived(name, len, elapsedMs);
                        else Toast.makeText(MainActivity.this, "Download failed: " + name, Toast.LENGTH_SHORT).show();
                    });
                }
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Download failed", Toast.LENGTH_SHORT).show());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    private boolean saveStreamToDownloads(String fileName, InputStream in) {
        byte[] buf = new byte[65536];
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                // Android 10-15: MediaStore.Downloads (no storage permission needed)
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                values.put(MediaStore.Downloads.MIME_TYPE, "application/octet-stream");
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                ContentResolver cr = getContentResolver();
                Uri item = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (item == null) return false;
                try (OutputStream out = cr.openOutputStream(item)) {
                    if (out == null) return false;
                    int n;
                    while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                }
                return true;
            } else {
                // Android 6-9: public Downloads directory
                File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!dir.exists()) dir.mkdirs();
                File target = uniqueFile(dir, fileName);
                try (FileOutputStream out = new FileOutputStream(target)) {
                    int n;
                    while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                }
                MediaScannerConnection.scanFile(this, new String[]{target.getAbsolutePath()}, null, null);
                return true;
            }
        } catch (Exception e) {
            return false;
        }
    }

    private static File uniqueFile(File dir, String name) {
        File f = new File(dir, name);
        if (!f.exists()) return f;
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name;
        String ext = dot > 0 ? name.substring(dot) : "";
        for (int i = 2; i < 1000; i++) {
            File candidate = new File(dir, base + " (" + i + ")" + ext);
            if (!candidate.exists()) return candidate;
        }
        return new File(dir, System.currentTimeMillis() + "-" + name);
    }

    private static String parseContentDispositionFilename(String disp) {
        if (disp == null || disp.isEmpty()) return null;
        // Prefer RFC 5987 UTF-8 filename*=UTF-8''...
        int starIdx = disp.toLowerCase().indexOf("filename*=utf-8''");
        if (starIdx >= 0) {
            String raw = disp.substring(starIdx + 17);
            int semi = raw.indexOf(';');
            if (semi >= 0) raw = raw.substring(0, semi);
            try {
                String decoded = java.net.URLDecoder.decode(raw.trim(), "UTF-8");
                if (!decoded.isEmpty()) return decoded;
            } catch (Exception ignored) {}
        }
        int fnIdx = disp.toLowerCase().indexOf("filename=");
        if (fnIdx >= 0) {
            String raw = disp.substring(fnIdx + 9).trim();
            if (raw.startsWith("\"")) {
                int end = raw.indexOf('"', 1);
                if (end > 1) return raw.substring(1, end);
            } else {
                int semi = raw.indexOf(';');
                if (semi >= 0) raw = raw.substring(0, semi);
                if (!raw.trim().isEmpty()) return raw.trim();
            }
        }
        return null;
    }

    private static String sanitizeName(String raw) {
        String s = raw == null ? "file" : raw.replaceAll("[\\x00-\\x1f\\x7f/\\\\:*?\"<>|]", "_").trim();
        while (s.endsWith(".") || s.endsWith(" ")) s = s.substring(0, s.length() - 1);
        if (s.length() > 240) s = s.substring(0, 240);
        return s.isEmpty() ? "file" : s;
    }

    private void notifyWebReceived(String fileName, long bytes, long elapsedMs) {
        double secs = Math.max(0.05, elapsedMs / 1000.0);
        double bps = (bytes * 8.0) / secs;
        String speed = bps >= 1e9 ? String.format("%.1f Gbps", bps / 1e9)
            : bps >= 1e6 ? String.format("%.1f Mbps", bps / 1e6)
            : bps >= 1e3 ? String.format("%.1f Kbps", bps / 1e3)
            : String.format("%.0f bps", bps);
        Toast.makeText(this, "Received: " + fileName + " · " + speed + " · " + String.format("%.2fs", secs), Toast.LENGTH_SHORT).show();
        if (webView != null) {
            String safeJsName = fileName.replace("\\", "\\\\").replace("'", "\\'");
            String js = "window.onDShareReceived&&window.onDShareReceived('" + safeJsName + "'," + bytes + "," + elapsedMs + ");";
            webView.evaluateJavascript(js, null);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER && fileCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null) {
                    int count = Math.min(clip.getItemCount(), 32);
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) results[i] = clip.getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            fileCallback.onReceiveValue(results);
            fileCallback = null;
        }
    }

    @Override
    protected void onDestroy() {
        if (server != null) server.stop();
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
