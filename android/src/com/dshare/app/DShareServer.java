package com.dshare.app;

import android.content.res.AssetManager;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.CRC32;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/** Embedded zero-dependency LAN HTTP server for D share (port 8800). */
public final class DShareServer {
    public static final int PORT = 8800;
    public static final int DISCOVERY_PORT = 8801;
    private static final int MAX_FILES = 32;
    private static final long PRESENCE_MS = 30_000L;
    private static final long PEER_TTL_MS = 10_000L;
    private static final long ROOM_MS = 5 * 60_000L;
    private static final long SHARE_TTL_MS = 30 * 60_000L;
    private static final String CSP = "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

    public interface FileReceiveListener {
        boolean onIncomingFile(String fileName, InputStream in, long contentLength);
    }

    private static final class LanPeer {
        final String id, ip, kind, name;
        final int port;
        long until;
        LanPeer(String id, String ip, int port, String kind, String name, long until) {
            this.id = id; this.ip = ip; this.port = port; this.kind = kind; this.name = name; this.until = until;
        }
    }

    private final AssetManager assets;
    private final File quickDir;
    private final FileReceiveListener receiveListener;
    private final SecureRandom random = new SecureRandom();
    private final String nodeId;
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private volatile boolean running;
    private ServerSocket serverSocket;
    private DatagramSocket discoverySocket;
    private final Map<String, LanPeer> lanPeers = new ConcurrentHashMap<>();

    private static final class Room {
        final String hostToken;
        String guestToken;
        JSONObject offer;
        JSONObject answer;
        boolean closed;
        long until;
        Room(String hostToken, long until) { this.hostToken = hostToken; this.until = until; }
    }

    private static final class Seat {
        final String room, token, peerId, peerKind, peerName;
        final boolean host;
        Seat(String room, String token, boolean host, String peerId, String peerKind, String peerName) {
            this.room = room; this.token = token; this.host = host; this.peerId = peerId; this.peerKind = peerKind; this.peerName = peerName;
        }
        JSONObject json() throws Exception {
            JSONObject peer = new JSONObject().put("id", peerId).put("kind", peerKind);
            if (peerName != null && !peerName.isEmpty()) peer.put("name", peerName);
            return new JSONObject().put("room", room).put("token", token).put("host", host).put("peer", peer);
        }
    }

    private static final class Visitor {
        final String scope, kind, key, name;
        long until;
        Seat seat;
        Visitor(String scope, String kind, String name, String key, long until) {
            this.scope = scope; this.kind = kind; this.name = name; this.key = key; this.until = until;
        }
    }

    private static final class QuickFile {
        final int index;
        final String name;
        final long size;
        final File file;
        QuickFile(int index, String name, long size, File file) {
            this.index = index; this.name = name; this.size = size; this.file = file;
        }
    }

    private static final class QuickShare {
        final String token;
        final File dir;
        final List<QuickFile> files = new ArrayList<>();
        long until;
        QuickShare(String token, File dir, long until) {
            this.token = token; this.dir = dir; this.until = until;
        }
    }

    private final Map<String, Room> rooms = new HashMap<>();
    private final Map<String, Visitor> visitors = new HashMap<>();
    private final Map<String, QuickShare> shares = new ConcurrentHashMap<>();

    public DShareServer(AssetManager assets, File cacheDir, FileReceiveListener receiveListener) {
        this.assets = assets;
        this.receiveListener = receiveListener;
        this.nodeId = secret(16);
        this.quickDir = new File(cacheDir, "quick-share");
        if (!quickDir.exists()) quickDir.mkdirs();
    }

    public void start() throws IOException {
        if (running) return;
        serverSocket = new ServerSocket();
        serverSocket.setReuseAddress(true);
        serverSocket.bind(new InetSocketAddress("0.0.0.0", PORT));
        running = true;
        pool.execute(() -> {
            while (running) {
                try {
                    Socket sock = serverSocket.accept();
                    pool.execute(() -> handleClient(sock));
                } catch (IOException ignored) {}
            }
        });
        startLanDiscovery();
    }

    private void startLanDiscovery() {
        try {
            discoverySocket = new DatagramSocket(null);
            discoverySocket.setReuseAddress(true);
            discoverySocket.setBroadcast(true);
            discoverySocket.bind(new InetSocketAddress(DISCOVERY_PORT));
        } catch (IOException e) {
            discoverySocket = null;
            return;
        }
        // Listener thread: receive beacons from other D share Android phones on the same Wi-Fi
        pool.execute(() -> {
            byte[] buf = new byte[512];
            while (running && discoverySocket != null && !discoverySocket.isClosed()) {
                try {
                    DatagramPacket pkt = new DatagramPacket(buf, buf.length);
                    discoverySocket.receive(pkt);
                    String msg = new String(pkt.getData(), 0, pkt.getLength(), StandardCharsets.UTF_8);
                    JSONObject obj = new JSONObject(msg);
                    if (!"d-share".equals(obj.optString("app"))) continue;
                    String id = obj.optString("id");
                    if (id.isEmpty() || id.equals(nodeId)) continue;
                    String ip = pkt.getAddress() != null ? pkt.getAddress().getHostAddress() : obj.optString("ip");
                    int port = obj.optInt("port", PORT);
                    String kind = obj.optString("kind", "phone");
                    String name = cleanDeviceName(obj.optString("name", ""));
                    if (ip != null && !ip.isEmpty() && !"127.0.0.1".equals(ip)) {
                        lanPeers.put(id, new LanPeer(id, ip, port, kind, name, System.currentTimeMillis() + PEER_TTL_MS));
                    }
                } catch (Exception ignored) {}
            }
        });
        // Broadcaster thread: announce this phone every 2 seconds on LAN
        pool.execute(() -> {
            while (running && discoverySocket != null && !discoverySocket.isClosed()) {
                try {
                    String ip = getLanIp();
                    if (!"127.0.0.1".equals(ip)) {
                        String payload = new JSONObject()
                            .put("app", "d-share")
                            .put("id", nodeId)
                            .put("ip", ip)
                            .put("port", PORT)
                            .put("kind", "phone")
                            .put("name", getDeviceModel())
                            .toString();
                        byte[] data = payload.getBytes(StandardCharsets.UTF_8);
                        DatagramPacket pkt = new DatagramPacket(
                            data, data.length, InetAddress.getByName("255.255.255.255"), DISCOVERY_PORT
                        );
                        discoverySocket.send(pkt);
                    }
                    Thread.sleep(2000);
                } catch (InterruptedException e) {
                    break;
                } catch (Exception ignored) {}
            }
        });
    }

    public void stop() {
        running = false;
        try { if (discoverySocket != null) discoverySocket.close(); } catch (Exception ignored) {}
        try { if (serverSocket != null) serverSocket.close(); } catch (IOException ignored) {}
        pool.shutdownNow();
    }

    public static String getDeviceModel() {
        try {
            String mfr = android.os.Build.MANUFACTURER == null ? "" : android.os.Build.MANUFACTURER.trim();
            String model = android.os.Build.MODEL == null ? "" : android.os.Build.MODEL.trim();
            if (model.isEmpty()) return mfr.isEmpty() ? "Android Phone" : capitalize(mfr);
            if (mfr.isEmpty() || model.toLowerCase(Locale.ROOT).startsWith(mfr.toLowerCase(Locale.ROOT))) {
                return cleanDeviceName(model);
            }
            return cleanDeviceName(capitalize(mfr) + " " + model);
        } catch (Exception ignored) {
            return "Android Phone";
        }
    }

    private static String capitalize(String s) {
        if (s == null || s.isEmpty()) return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    private static String cleanDeviceName(String raw) {
        if (raw == null) return "";
        String s = raw.replaceAll("[\\x00-\\x1f\\x7f]", "").trim();
        return s.length() > 48 ? s.substring(0, 48).trim() : s;
    }

    public static String getLanIp() {
        try {
            Enumeration<NetworkInterface> ifaces = NetworkInterface.getNetworkInterfaces();
            while (ifaces.hasMoreElements()) {
                NetworkInterface ni = ifaces.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (addr instanceof Inet4Address && addr.isSiteLocalAddress()) {
                        return addr.getHostAddress();
                    }
                }
            }
        } catch (Exception ignored) {}
        return "127.0.0.1";
    }

    private String secret(int bytes) {
        byte[] buf = new byte[bytes];
        random.nextBytes(buf);
        StringBuilder sb = new StringBuilder(bytes * 2);
        for (byte b : buf) sb.append(String.format(Locale.ROOT, "%02x", b & 0xff));
        return sb.toString();
    }

    private static boolean eqConst(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    private static String safeName(String raw) {
        String s = raw == null ? "file" : raw.replaceAll("[\\x00-\\x1f\\x7f/\\\\:*?\"<>|]", "_").trim();
        while (s.endsWith(".") || s.endsWith(" ")) s = s.substring(0, s.length() - 1);
        if (s.length() > 240) s = s.substring(0, 240);
        return s.isEmpty() ? "file" : s;
    }

    private static String readLine(BufferedInputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') break;
            if (b != '\r') buf.write(b);
            if (buf.size() > 8192) throw new IOException("Header too long");
        }
        if (b == -1 && buf.size() == 0) return null;
        return buf.toString("UTF-8");
    }

    private void handleClient(Socket sock) {
        try (Socket s = sock) {
            s.setSoTimeout(30_000);
            BufferedInputStream in = new BufferedInputStream(s.getInputStream());
            OutputStream out = new BufferedOutputStream(s.getOutputStream());

            String reqLine = readLine(in);
            if (reqLine == null) return;
            String[] parts = reqLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0];
            String rawUrl = parts[1];

            Map<String, String> headers = new HashMap<>();
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int colon = line.indexOf(':');
                if (colon > 0) {
                    headers.put(line.substring(0, colon).trim().toLowerCase(Locale.ROOT), line.substring(colon + 1).trim());
                }
            }

            int qIdx = rawUrl.indexOf('?');
            String path = qIdx == -1 ? rawUrl : rawUrl.substring(0, qIdx);
            String query = qIdx == -1 ? "" : rawUrl.substring(qIdx + 1);
            long contentLength = 0;
            try { if (headers.containsKey("content-length")) contentLength = Long.parseLong(headers.get("content-length")); }
            catch (NumberFormatException ignored) {}

            // Route: LAN Peer Discovery (phone-to-phone on same Wi-Fi)
            if ("GET".equals(method) && "/api/lan-peers".equals(path)) {
                long now = System.currentTimeMillis();
                lanPeers.entrySet().removeIf(e -> e.getValue().until <= now);
                JSONArray arr = new JSONArray();
                for (LanPeer p : lanPeers.values()) {
                    JSONObject obj = new JSONObject().put("id", p.id).put("ip", p.ip).put("port", p.port).put("kind", p.kind);
                    if (p.name != null && !p.name.isEmpty()) obj.put("name", p.name);
                    arr.put(obj);
                }
                sendJson(out, 200, new JSONObject().put("peers", arr).toString());
                return;
            }
            // Route: Receive a direct pushed file from another D share phone
            if ("POST".equals(method) && "/api/push-file".equals(path)) {
                String rawName = queryParam(query, "name", "file");
                String fileName = safeName(rawName);
                InputStream limited = new LimitedInputStream(in, contentLength);
                boolean ok = receiveListener != null && receiveListener.onIncomingFile(fileName, limited, contentLength);
                sendJson(out, ok ? 200 : 500, ok ? "{\"ok\":true}" : "{\"error\":\"Save failed\"}");
                return;
            }
            // Route: Proxy-send a file from this phone's WebView straight to another phone on LAN
            if ("PUT".equals(method) && "/api/send-to-peer".equals(path)) {
                String ip = queryParam(query, "ip", "");
                String portStr = queryParam(query, "port", String.valueOf(PORT));
                String rawName = queryParam(query, "name", "file");
                if (ip.isEmpty()) { sendJson(out, 400, "{\"error\":\"Missing peer IP\"}"); return; }
                int peerPort = PORT;
                try { peerPort = Integer.parseInt(portStr); } catch (NumberFormatException ignored) {}
                String targetUrl = "http://" + ip + ":" + peerPort + "/api/push-file?name=" + URLEncoder.encode(rawName, "UTF-8");
                HttpURLConnection conn = null;
                try {
                    conn = (HttpURLConnection) new URL(targetUrl).openConnection();
                    conn.setRequestMethod("POST");
                    conn.setDoOutput(true);
                    conn.setConnectTimeout(8000);
                    conn.setReadTimeout(120_000);
                    conn.setFixedLengthStreamingMode(contentLength);
                    conn.setRequestProperty("Content-Type", "application/octet-stream");
                    byte[] buf = new byte[65536];
                    long remaining = contentLength;
                    try (OutputStream pout = conn.getOutputStream()) {
                        while (remaining > 0) {
                            int n = in.read(buf, 0, (int) Math.min(buf.length, remaining));
                            if (n == -1) break;
                            pout.write(buf, 0, n);
                            remaining -= n;
                        }
                    }
                    int code = conn.getResponseCode();
                    sendJson(out, code >= 200 && code < 300 ? 200 : 502,
                        code >= 200 && code < 300 ? "{\"ok\":true}" : "{\"error\":\"Peer rejected file\"}");
                } catch (Exception e) {
                    sendJson(out, 502, "{\"error\":\"Could not reach peer phone\"}");
                } finally {
                    if (conn != null) conn.disconnect();
                }
                return;
            }
            // Route: Quick Share API
            if (path.startsWith("/api/quick-share")) {
                handleQuickShare(method, path.substring("/api/quick-share".length()), query, headers, contentLength, in, out);
                return;
            }
            // Route: Direct Download from QR code
            if (path.startsWith("/d/")) {
                handleDownload(method, path.substring(3), out);
                return;
            }
            // Route: Direct Share WebRTC signaling API
            if (path.startsWith("/api/direct-share/")) {
                String action = path.substring("/api/direct-share/".length());
                handleDirectShareApi(method, action, contentLength, in, out);
                return;
            }
            // Static assets
            if ("GET".equals(method) || "HEAD".equals(method)) {
                if ("/".equals(path)) {
                    sendResponse(out, 302, "text/plain", new byte[0], "Location: /share/\r\nCache-Control: no-store\r\n");
                    return;
                }
                if ("/share".equals(path) || "/share/".equals(path)) {
                    serveAsset(out, "index.html", "text/html; charset=utf-8", true, "HEAD".equals(method));
                    return;
                }
                if ("/share/app.js".equals(path)) {
                    serveAsset(out, "app.js", "text/javascript; charset=utf-8", true, "HEAD".equals(method));
                    return;
                }
                if ("/favicon.svg".equals(path)) {
                    serveAsset(out, "favicon.svg", "image/svg+xml; charset=utf-8", false, "HEAD".equals(method));
                    return;
                }
                if ("/manifest.webmanifest".equals(path)) {
                    serveAsset(out, "manifest.webmanifest", "application/manifest+json; charset=utf-8", false, "HEAD".equals(method));
                    return;
                }
                if ("/sw.js".equals(path)) {
                    serveAsset(out, "sw.js", "text/javascript; charset=utf-8", false, "HEAD".equals(method));
                    return;
                }
            }
            sendJson(out, 404, "{\"error\":\"Not found\"}");
        } catch (Exception ignored) {}
    }

    private void serveAsset(OutputStream out, String name, String contentType, boolean strictCsp, boolean headOnly) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        try (InputStream is = assets.open(name)) {
            byte[] tmp = new byte[8192];
            int n;
            while ((n = is.read(tmp)) != -1) buf.write(tmp, 0, n);
        }
        String extra = "Cache-Control: no-store\r\nReferrer-Policy: no-referrer\r\n";
        if (strictCsp) {
            extra += "Content-Security-Policy: " + CSP + "\r\nX-Frame-Options: DENY\r\nX-Content-Type-Options: nosniff\r\n";
        }
        sendResponse(out, 200, contentType, buf.toByteArray(), extra, headOnly);
    }

    private void handleDirectShareApi(String method, String action, long contentLength, InputStream in, OutputStream out) throws Exception {
        if (!"POST".equals(method)) { sendJson(out, 404, "{\"error\":\"No such endpoint\"}"); return; }
        byte[] bodyBytes = readExact(in, (int) Math.min(contentLength, 65536));
        JSONObject body = new JSONObject(new String(bodyBytes, StandardCharsets.UTF_8));
        long now = System.currentTimeMillis();
        String scope = "lan";

        JSONObject result;
        synchronized (this) {
            rooms.entrySet().removeIf(e -> e.getValue().until <= now);
            visitors.entrySet().removeIf(e -> e.getValue().until <= now);

            if ("enter".equals(action)) {
                String id = secret(16), key = secret(32);
                String name = cleanDeviceName(body.optString("name", ""));
                visitors.put(id, new Visitor(scope, body.optString("kind", "phone"), name, key, now + PRESENCE_MS));
                result = new JSONObject().put("device", id).put("key", key);
            } else if ("devices".equals(action)) {
                Visitor v = authVisitor(body);
                if (v == null) { sendJson(out, 404, "{\"error\":\"Unavailable\"}"); return; }
                v.until = now + PRESENCE_MS;
                JSONArray peers = new JSONArray();
                String selfId = body.optString("device");
                for (Map.Entry<String, Visitor> e : visitors.entrySet()) {
                    if (!e.getKey().equals(selfId)) {
                        JSONObject pObj = new JSONObject().put("id", e.getKey()).put("kind", e.getValue().kind).put("busy", e.getValue().seat != null);
                        if (e.getValue().name != null && !e.getValue().name.isEmpty()) pObj.put("name", e.getValue().name);
                        peers.put(pObj);
                    }
                }
                result = new JSONObject().put("peers", peers).put("connection", v.seat != null ? v.seat.json() : JSONObject.NULL);
            } else if ("connect".equals(action)) {
                Visitor v = authVisitor(body);
                Visitor p = visitors.get(body.optString("peer"));
                if (v == null || p == null) { sendJson(out, 404, "{\"error\":\"Unavailable\"}"); return; }
                if (v.seat != null) { result = v.seat.json(); }
                else if (p.seat != null) { sendJson(out, 409, "{\"error\":\"Busy\"}"); return; }
                else {
                    String rid = secret(16), hTok = secret(32), gTok = secret(32);
                    Room r = new Room(hTok, now + ROOM_MS);
                    r.guestToken = gTok;
                    rooms.put(rid, r);
                    v.seat = new Seat(rid, hTok, true, body.optString("peer"), p.kind, p.name);
                    p.seat = new Seat(rid, gTok, false, body.optString("device"), v.kind, v.name);
                    result = v.seat.json();
                }
            } else if ("depart".equals(action)) {
                Visitor v = authVisitor(body);
                if (v != null) {
                    if (v.seat != null) closeRoom(v.seat.room, now);
                    visitors.remove(body.optString("device"));
                }
                result = new JSONObject().put("ok", true);
            } else if ("signal".equals(action) || "poll".equals(action) || "leave".equals(action)) {
                String rid = body.optString("room"), tok = body.optString("token");
                Room r = rooms.get(rid);
                if (r == null) {
                    if ("leave".equals(action)) { closeRoom(rid, now); sendJson(out, 200, "{\"ok\":true}"); return; }
                    sendJson(out, 404, "{\"error\":\"Unavailable\"}"); return;
                }
                boolean isHost = eqConst(r.hostToken, tok);
                if (!isHost && !eqConst(r.guestToken, tok)) { sendJson(out, 404, "{\"error\":\"Unavailable\"}"); return; }
                if ("poll".equals(action)) {
                    JSONObject desc = isHost ? r.answer : r.offer;
                    result = new JSONObject().put("joined", r.guestToken != null).put("closed", r.closed)
                        .put("description", desc != null ? desc : JSONObject.NULL);
                } else if ("signal".equals(action)) {
                    JSONObject desc = body.getJSONObject("description");
                    if (isHost) r.offer = desc; else r.answer = desc;
                    result = new JSONObject().put("ok", true);
                } else {
                    closeRoom(rid, now);
                    result = new JSONObject().put("ok", true);
                }
            } else {
                sendJson(out, 404, "{\"error\":\"No such action\"}"); return;
            }
        }
        sendJson(out, 200, result.toString());
    }

    private Visitor authVisitor(JSONObject body) {
        Visitor v = visitors.get(body.optString("device"));
        return (v != null && eqConst(v.key, body.optString("key"))) ? v : null;
    }

    private void closeRoom(String rid, long now) {
        for (Visitor v : visitors.values()) if (v.seat != null && v.seat.room.equals(rid)) v.seat = null;
        Room r = rooms.get(rid);
        if (r != null && !r.closed) {
            r.closed = true;
            r.until = Math.min(r.until, now + 15_000L);
            r.offer = null; r.answer = null;
        }
    }

    private void pruneShares() {
        long now = System.currentTimeMillis();
        Iterator<Map.Entry<String, QuickShare>> it = shares.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, QuickShare> e = it.next();
            if (e.getValue().until <= now) {
                deleteDir(e.getValue().dir);
                it.remove();
            }
        }
    }

    private static void deleteDir(File dir) {
        if (dir == null || !dir.exists()) return;
        File[] list = dir.listFiles();
        if (list != null) for (File f : list) deleteDir(f);
        dir.delete();
    }

    private String baseUrl(Map<String, String> headers) {
        String host = headers.getOrDefault("host", getLanIp() + ":" + PORT);
        if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
            return "http://" + getLanIp() + ":" + PORT;
        }
        return "http://" + host;
    }

    private void handleQuickShare(String method, String sub, String query, Map<String, String> headers,
                                  long contentLength, InputStream in, OutputStream out) throws Exception {
        pruneShares();
        if ("POST".equals(method) && sub.isEmpty()) {
            String token = secret(16);
            File dir = new File(quickDir, token);
            dir.mkdirs();
            shares.put(token, new QuickShare(token, dir, System.currentTimeMillis() + SHARE_TTL_MS));
            sendJson(out, 200, new JSONObject().put("token", token).toString());
            return;
        }
        if ("PUT".equals(method) && sub.matches("/[0-9a-f]{32}/file")) {
            String token = sub.substring(1, 33);
            QuickShare qs = shares.get(token);
            if (qs == null || qs.files.size() >= MAX_FILES) { sendJson(out, 404, "{\"error\":\"Unavailable\"}"); return; }
            String rawName = "file";
            for (String kv : query.split("&")) {
                if (kv.startsWith("name=")) rawName = URLDecoder.decode(kv.substring(5), "UTF-8");
            }
            int idx = qs.files.size();
            File target = new File(qs.dir, String.valueOf(idx));
            long remaining = contentLength, written = 0;
            byte[] buf = new byte[65536];
            try (FileOutputStream fos = new FileOutputStream(target)) {
                while (remaining > 0) {
                    int read = in.read(buf, 0, (int) Math.min(buf.length, remaining));
                    if (read == -1) break;
                    fos.write(buf, 0, read);
                    remaining -= read;
                    written += read;
                }
            }
            qs.files.add(new QuickFile(idx, safeName(rawName), written, target));
            qs.until = System.currentTimeMillis() + SHARE_TTL_MS;
            sendJson(out, 200, new JSONObject().put("index", idx).put("name", safeName(rawName)).put("size", written).toString());
            return;
        }
        if ("POST".equals(method) && sub.matches("/[0-9a-f]{32}/finish")) {
            String token = sub.substring(1, 33);
            QuickShare qs = shares.get(token);
            if (qs == null || qs.files.isEmpty()) { sendJson(out, 404, "{\"error\":\"No files\"}"); return; }
            sendJson(out, 200, summarizeShare(qs, baseUrl(headers)).toString());
            return;
        }
        if ("GET".equals(method) && sub.matches("/[0-9a-f]{32}/meta")) {
            String token = sub.substring(1, 33);
            QuickShare qs = shares.get(token);
            if (qs == null || qs.files.isEmpty()) { sendJson(out, 404, "{\"error\":\"Not found\"}"); return; }
            sendJson(out, 200, summarizeShare(qs, baseUrl(headers)).toString());
            return;
        }
        if ("GET".equals(method) && sub.matches("/[0-9a-f]{32}/qr\\.svg")) {
            String token = sub.substring(1, 33);
            QuickShare qs = shares.get(token);
            if (qs == null) { sendJson(out, 404, "{\"error\":\"Not found\"}"); return; }
            byte[] svg = QrSvg.toSvg(baseUrl(headers) + "/d/" + token).getBytes(StandardCharsets.UTF_8);
            sendResponse(out, 200, "image/svg+xml; charset=utf-8", svg, "Cache-Control: no-store\r\n");
            return;
        }
        if ("DELETE".equals(method) && sub.matches("/[0-9a-f]{32}")) {
            QuickShare qs = shares.remove(sub.substring(1));
            if (qs != null) deleteDir(qs.dir);
            sendJson(out, 200, "{\"ok\":true}");
            return;
        }
        sendJson(out, 404, "{\"error\":\"Not found\"}");
    }

    private JSONObject summarizeShare(QuickShare qs, String base) throws Exception {
        String url = base + "/d/" + qs.token;
        JSONArray files = new JSONArray();
        long total = 0;
        for (QuickFile f : qs.files) {
            total += f.size;
            files.put(new JSONObject().put("index", f.index).put("name", f.name).put("size", f.size).put("url", url + "/" + f.index));
        }
        return new JSONObject()
            .put("token", qs.token)
            .put("url", url)
            .put("qrSvg", QrSvg.toSvg(url))
            .put("totalSize", total)
            .put("files", files);
    }

    /** Create a Quick Share entry directly from Android Share menu streams. */
    public String createQuickShareSession() {
        pruneShares();
        String token = secret(16);
        File dir = new File(quickDir, token);
        dir.mkdirs();
        shares.put(token, new QuickShare(token, dir, System.currentTimeMillis() + SHARE_TTL_MS));
        return token;
    }

    public boolean addStreamToQuickShare(String token, String rawName, InputStream in) {
        QuickShare qs = shares.get(token);
        if (qs == null || qs.files.size() >= MAX_FILES) return false;
        int idx = qs.files.size();
        String name = safeName(rawName);
        File target = new File(qs.dir, String.valueOf(idx));
        long written = 0;
        byte[] buf = new byte[65536];
        try (FileOutputStream fos = new FileOutputStream(target)) {
            int n;
            while ((n = in.read(buf)) != -1) {
                fos.write(buf, 0, n);
                written += n;
            }
        } catch (IOException e) {
            target.delete();
            return false;
        }
        qs.files.add(new QuickFile(idx, name, written, target));
        qs.until = System.currentTimeMillis() + SHARE_TTL_MS;
        return true;
    }

    private void handleDownload(String method, String rest, OutputStream out) throws IOException {
        pruneShares();
        String[] parts = rest.split("/");
        if (parts.length == 0) { sendJson(out, 404, "{\"error\":\"Not found\"}"); return; }
        QuickShare qs = shares.get(parts[0]);
        if (qs == null || qs.files.isEmpty()) { sendJson(out, 404, "{\"error\":\"Share expired\"}"); return; }

        if (parts.length == 2 && "all.zip".equals(parts[1])) {
            streamZip(out, qs.files);
            return;
        }
        if (parts.length == 2 && parts[1].matches("\\d+")) {
            int idx = Integer.parseInt(parts[1]);
            if (idx >= 0 && idx < qs.files.size()) {
                streamFile(out, qs.files.get(idx), "HEAD".equals(method));
                return;
            }
            sendJson(out, 404, "{\"error\":\"File not found\"}");
            return;
        }
        if (parts.length == 1) {
            if (qs.files.size() == 1) {
                streamFile(out, qs.files.get(0), "HEAD".equals(method));
                return;
            }
            StringBuilder rows = new StringBuilder();
            for (QuickFile f : qs.files) {
                rows.append("<li><a href=\"/d/").append(qs.token).append('/').append(f.index)
                    .append("\">").append(esc(f.name)).append("</a></li>");
            }
            String html = "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<title>D share · " + qs.files.size() + " files</title></head>"
                + "<body style='font-family:system-ui,sans-serif;padding:1.5rem'>"
                + "<h1>" + qs.files.size() + " files ready</h1>"
                + "<p><a id='zip' href='/d/" + qs.token + "/all.zip'>Download all (.zip)</a></p><ul>" + rows + "</ul>"
                + "<script>document.getElementById('zip').click();</script></body></html>";
            sendResponse(out, 200, "text/html; charset=utf-8", html.getBytes(StandardCharsets.UTF_8), "Cache-Control: no-store\r\n");
            return;
        }
        sendJson(out, 404, "{\"error\":\"Not found\"}");
    }

    private static String queryParam(String query, String key, String fallback) {
        if (query == null || query.isEmpty()) return fallback;
        String prefix = key + "=";
        for (String kv : query.split("&")) {
            if (kv.startsWith(prefix)) {
                try { return URLDecoder.decode(kv.substring(prefix.length()), "UTF-8"); }
                catch (Exception ignored) { return kv.substring(prefix.length()); }
            }
        }
        return fallback;
    }

    private static final class LimitedInputStream extends FilterInputStream {
        private long remaining;
        LimitedInputStream(InputStream in, long limit) { super(in); this.remaining = limit; }
        @Override public int read() throws IOException {
            if (remaining <= 0) return -1;
            int b = super.read();
            if (b != -1) remaining--;
            return b;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (remaining <= 0) return -1;
            int n = super.read(b, off, (int) Math.min(len, remaining));
            if (n > 0) remaining -= n;
            return n;
        }
    }

    private void streamFile(OutputStream out, QuickFile f, boolean headOnly) throws IOException {
        String encoded = URLEncoder.encode(f.name, "UTF-8").replace("+", "%20");
        String header = "HTTP/1.1 200 OK\r\n"
            + "Content-Type: application/octet-stream\r\n"
            + "Content-Disposition: attachment; filename=\"" + f.name.replace("\"", "_") + "\"; filename*=UTF-8''" + encoded + "\r\n"
            + "Content-Length: " + f.size + "\r\n"
            + "Cache-Control: no-store\r\nConnection: close\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.UTF_8));
        if (!headOnly) {
            byte[] buf = new byte[65536];
            try (FileInputStream fis = new FileInputStream(f.file)) {
                int n;
                while ((n = fis.read(buf)) != -1) out.write(buf, 0, n);
            }
        }
        out.flush();
    }

    private void streamZip(OutputStream out, List<QuickFile> files) throws IOException {
        String header = "HTTP/1.1 200 OK\r\n"
            + "Content-Type: application/zip\r\n"
            + "Content-Disposition: attachment; filename=\"d-share-files.zip\"\r\n"
            + "Cache-Control: no-store\r\nConnection: close\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.UTF_8));
        ZipOutputStream zos = new ZipOutputStream(out);
        zos.setMethod(ZipOutputStream.STORED);
        byte[] buf = new byte[65536];
        for (QuickFile f : files) {
            CRC32 crc = new CRC32();
            try (FileInputStream fis = new FileInputStream(f.file)) {
                int n;
                while ((n = fis.read(buf)) != -1) crc.update(buf, 0, n);
            }
            ZipEntry entry = new ZipEntry(f.name);
            entry.setSize(f.size);
            entry.setCompressedSize(f.size);
            entry.setCrc(crc.getValue());
            zos.putNextEntry(entry);
            try (FileInputStream fis = new FileInputStream(f.file)) {
                int n;
                while ((n = fis.read(buf)) != -1) zos.write(buf, 0, n);
            }
            zos.closeEntry();
        }
        zos.finish();
        out.flush();
    }

    private static String esc(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    private static byte[] readExact(InputStream in, int len) throws IOException {
        byte[] buf = new byte[len];
        int off = 0;
        while (off < len) {
            int n = in.read(buf, off, len - off);
            if (n == -1) break;
            off += n;
        }
        return Arrays.copyOf(buf, off);
    }

    private static void sendJson(OutputStream out, int status, String json) throws IOException {
        sendResponse(out, status, "application/json; charset=utf-8", json.getBytes(StandardCharsets.UTF_8), "Cache-Control: no-store\r\n");
    }

    private static void sendResponse(OutputStream out, int status, String type, byte[] body, String extra) throws IOException {
        sendResponse(out, status, type, body, extra, false);
    }

    private static void sendResponse(OutputStream out, int status, String type, byte[] body, String extra, boolean headOnly) throws IOException {
        String reason = status == 200 ? "OK" : status == 302 ? "Found" : status == 404 ? "Not Found" : status == 409 ? "Conflict" : "Error";
        String hdr = "HTTP/1.1 " + status + " " + reason + "\r\n"
            + "Content-Type: " + type + "\r\n"
            + "Content-Length: " + body.length + "\r\n"
            + extra
            + "Connection: close\r\n\r\n";
        out.write(hdr.getBytes(StandardCharsets.UTF_8));
        if (!headOnly && body.length > 0) out.write(body);
        out.flush();
    }
}
