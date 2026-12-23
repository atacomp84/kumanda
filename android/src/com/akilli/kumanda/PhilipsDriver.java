package com.akilli.kumanda;

import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.HostnameVerifier;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLSession;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Philips — JointSpace API.
 * - Android'li modeller (2016+): v6, HTTPS 1926, Digest kimlik doğrulama; TV ekranında 4 haneli PIN çıkar.
 * - Android'siz / eski modeller: v1, v5 ya da v6, HTTP 1925, eşleştirme YOK (PIN istemez).
 * Sürüm bağlanırken algılanır. Tuşlar, güç, ses; uygulamalar yalnızca Android'li modellerde.
 * (Metin girişi yok: klavye için Android'li TV'yi "Android TV" olarak da ekleyin.)
 */
final class PhilipsDriver extends Driver {
    static final Map<String, String> KEYS = new HashMap<String, String>();
    static {
        String[] k = {"POWER", "Standby", "UP", "CursorUp", "DOWN", "CursorDown", "LEFT", "CursorLeft", "RIGHT", "CursorRight",
                "OK", "Confirm", "BACK", "Back", "HOME", "Home", "MENU", "Options", "SETTINGS", "Adjust", "INFO", "Info",
                "EXIT", "Back", "GUIDE", "Options", "INPUT", "Source", "VOL_UP", "VolumeUp", "VOL_DOWN", "VolumeDown",
                "MUTE", "Mute", "CH_UP", "ChannelStepUp", "CH_DOWN", "ChannelStepDown", "PLAY", "Play", "PAUSE", "Pause",
                "PLAY_PAUSE", "PlayPause", "STOP", "Stop", "REW", "Rewind", "FF", "FastForward", "NEXT", "Next",
                "PREV", "Previous", "RED", "RedColour", "GREEN", "GreenColour", "YELLOW", "YellowColour", "BLUE", "BlueColour"};
        for (int i = 0; i < k.length; i += 2) KEYS.put(k[i], k[i + 1]);
        for (int i = 0; i <= 9; i++) KEYS.put("NUM_" + i, "Digit" + i);
    }
    // JointSpace eşleştirme imzası için Philips uygulamalarının kullandığı ortak anahtar
    private static final String SECRET = "ZmVay1EQVFOaZhwQ4Kv81ypLAZNczV9sG4KkseXWn1NEk6cXmPKO/MCa9sryslvLCFMnNe4Z4CPXzToowvhHvA==";

    private final LinkedBlockingQueue<String> pinQueue = new LinkedBlockingQueue<String>();
    private final LinkedBlockingQueue<String> pinResult = new LinkedBlockingQueue<String>();
    private volatile boolean waitingPin = false;
    private int port = 1926;
    private String scheme = "https";
    /** TV'nin konuştuğu JointSpace sürümü (yol öneki): 6, 5 ya da 1 */
    private volatile int ver = 6;

    private String p(String path) { return "/" + ver + path; }

    PhilipsDriver(Core c, JSONObject d) { super(c, d); }

    // ---------- HTTP + Digest ----------
    static final class R { final int code; final String body; final String wwwAuth; R(int c, String b, String w) { code = c; body = b; wwwAuth = w; } }

    private R raw(String method, String path, String body, String auth) throws Exception {
        URL u = new URL(scheme + "://" + host() + ":" + port + path);
        HttpURLConnection c = (HttpURLConnection) u.openConnection(java.net.Proxy.NO_PROXY);
        if (c instanceof HttpsURLConnection) {
            ((HttpsURLConnection) c).setSSLSocketFactory(Util.trustAllFactory());
            ((HttpsURLConnection) c).setHostnameVerifier(new HostnameVerifier() { public boolean verify(String h, SSLSession s) { return true; } });
        }
        c.setConnectTimeout(3500);
        c.setReadTimeout(5000);
        c.setRequestMethod(method);
        c.setUseCaches(false);
        c.setRequestProperty("Content-Type", "application/json");
        if (auth != null) c.setRequestProperty("Authorization", auth);
        if (body != null) {
            c.setDoOutput(true);
            c.getOutputStream().write(body.getBytes(Util.UTF8));
            c.getOutputStream().close();
        }
        int code = c.getResponseCode();
        java.io.InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        String text = in == null ? "" : new String(Util.readAll(in), Util.UTF8);
        String w = c.getHeaderField("WWW-Authenticate");
        c.disconnect();
        return new R(code, text, w);
    }

    private static String md5(String s) throws Exception {
        byte[] d = MessageDigest.getInstance("MD5").digest(s.getBytes(Util.UTF8));
        StringBuilder b = new StringBuilder();
        for (byte x : d) b.append(String.format("%02x", x & 0xff));
        return b.toString();
    }

    private static String param(String h, String k) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile(k + "=\"?([^\",]*)\"?").matcher(h);
        return m.find() ? m.group(1) : null;
    }

    private int nc = 0;

    private String digest(String challenge, String method, String path, String user, String pass) throws Exception {
        String realm = param(challenge, "realm"), nonce = param(challenge, "nonce"), qop = param(challenge, "qop"), opaque = param(challenge, "opaque");
        String ha1 = md5(user + ":" + realm + ":" + pass), ha2 = md5(method + ":" + path);
        String ncs = String.format("%08x", ++nc);
        byte[] cn = new byte[8];
        new SecureRandom().nextBytes(cn);
        String cnonce = md5(Util.b64(cn)).substring(0, 16);
        String resp = qop != null ? md5(ha1 + ":" + nonce + ":" + ncs + ":" + cnonce + ":auth:" + ha2) : md5(ha1 + ":" + nonce + ":" + ha2);
        StringBuilder a = new StringBuilder("Digest username=\"" + user + "\", realm=\"" + realm + "\", nonce=\"" + nonce + "\", uri=\"" + path + "\", response=\"" + resp + "\"");
        if (qop != null) a.append(", qop=auth, nc=").append(ncs).append(", cnonce=\"").append(cnonce).append("\"");
        if (opaque != null) a.append(", opaque=\"").append(opaque).append("\"");
        return a.toString();
    }

    /** Kimlik doğrulamalı istek (gerekirse Digest ile yeniden dener) */
    private R call(String method, String path, String body, String user, String pass) throws Exception {
        R r = raw(method, path, body, null);
        if (r.code == 401 && r.wwwAuth != null && user != null) r = raw(method, path, body, digest(r.wwwAuth, method, path, user, pass));
        return r;
    }

    private R api(String method, String path, String body) throws Exception {
        R r = call(method, path, body, get("phUser"), get("phPass"));
        if (r.code == 401) throw new Exception("Philips eşleşmesi geçersiz. Cihaz ayarlarından eşleşmeyi sıfırlayın.");
        if (r.code >= 400) throw new Exception("Philips hata " + r.code);
        return r;
    }

    // ---------- Bağlantı / eşleştirme ----------
    private void findPort() throws Exception {
        if (Util.portOpen(host(), 1926, 2500)) { port = 1926; scheme = "https"; return; }
        if (Util.portOpen(host(), 1925, 2500)) { port = 1925; scheme = "http"; return; }
        throw new NetworkFailure("Philips TV'ye ulaşılamadı (1925/1926). TV açık mı? Eski modellerde TV'de JointSpace'i açmak gerekebilir.");
    }

    private JSONObject deviceSpec() {
        return Util.obj("device_name", "heliotrope", "device_os", "Android", "app_name", "Akilli Kumanda", "app_id", "app.id",
                "type", "native", "id", get("phUser"));
    }

    @Override
    void connect() throws Exception {
        setState("connecting");
        findPort();
        log("Philips: port " + port + " (" + scheme + ")");
        if (get("phUser") == null) {
            byte[] r = new byte[8];
            new SecureRandom().nextBytes(r);
            StringBuilder b = new StringBuilder();
            for (byte x : r) b.append(String.format("%02x", x & 0xff));
            persist("phUser", b.toString());
        }
        // Sürümü algıla: /6/system, /5/system, /1/system sırasıyla denenir
        R sys = null;
        for (int v : new int[]{6, 5, 1}) {
            R r = call("GET", "/" + v + "/system", null, get("phUser"), get("phPass"));
            if (r.code == 200 || r.code == 401) { ver = v; sys = r; break; }
        }
        if (sys == null) throw new Exception("Philips TV yanıt verdi ama kumanda arayüzü (JointSpace) bulunamadı.");
        // Eşleştirme yalnızca TV gerçekten istiyorsa (komut uçları 401 dönüyorsa) yapılır
        if (get("phPass") == null) {
            R probe = raw("GET", p("/audio/volume"), null, null);
            boolean needsPair = sys.code == 401 || probe.code == 401;
            log("Philips: JointSpace v" + ver + (needsPair ? ", eşleştirme gerekli" : ", eşleştirme gerekmiyor"));
            if (needsPair) { pair(); sys = api("GET", p("/system"), null); }
            else persist("phNoPair", "true"); // açılışta kendiliğinden bağlanabilsin
        } else {
            log("Philips: JointSpace v" + ver);
            if (sys.code == 401) throw new Exception("Philips eşleşmesi geçersiz. Cihaz ayarlarından eşleşmeyi sıfırlayın.");
        }
        try {
            JSONObject o = new JSONObject(sys.body);
            if (get("nameLocked") == null && Util.s(o, "name") != null) persist("name", "Philips " + o.getString("name"));
        } catch (Exception ignored) { }
        // Uygulama listesi/açma yalnızca Android'li Philips'lerde var; Android'siz (Saphi) modellerde 403/404 döner
        if (get("noApps") == null) {
            boolean apps = false;
            try { R a = call("GET", p("/applications"), null, get("phUser"), get("phPass")); apps = a.code == 200 && a.body.contains("applications"); }
            catch (Exception ignored) { }
            log("Philips: uygulama açma " + (apps ? "destekleniyor" : "desteklenmiyor (Android'siz model)"));
            persist("noApps", apps ? "false" : "true");
        }
        if ("true".equals(get("noApps"))) {
            // JointSpace uygulama açmıyor; TV'nin DIAL'ı (telefondan YouTube/Netflix açma) ile açılabilenleri bul
            new Thread(new Runnable() { public void run() {
                String u = dialUrl(true);
                java.util.List<String> a = u == null ? new java.util.ArrayList<String>() : Dial.available(u);
                StringBuilder sb = new StringBuilder();
                for (String x : a) sb.append(sb.length() > 0 ? "," : "").append(x);
                log("Philips: DIAL " + (u == null ? "bulunamadı" : u) + " → açılabilen: " + (sb.length() == 0 ? "yok" : sb));
                if (!sb.toString().equals(get("dialApps"))) persist("dialApps", sb.toString());
            } }).start();
        }
        setState("connected");
    }

    private void pair() throws Exception {
        JSONObject req = Util.obj("scope", new JSONArray().put("read").put("write").put("control"), "device", deviceSpec());
        R r = raw("POST", "/6/pair/request", req.toString(), null);
        log("Philips pair/request → " + r.code + " " + r.body);
        if (r.code != 200) throw new Exception("Philips eşleştirme isteği reddedildi (" + r.code + ")");
        JSONObject j = new JSONObject(r.body);
        String authKey = j.getString("auth_key");
        long ts = j.getLong("timestamp");
        setState("pairing", "pin", "TV ekranında görünen 4 haneli PIN'i girin.");
        waitingPin = true;
        pinQueue.clear();
        try {
            while (true) {
                String pin = pinQueue.poll(3, TimeUnit.MINUTES);
                if (pin == null) throw new Exception("PIN girilmedi (zaman aşımı)");
                pin = pin.trim();
                // İmza biçimi Philips sürümüne göre değişebilir: iki yaygın biçimi sırayla dene
                boolean ok = false;
                for (int variant = 0; variant < 2 && !ok; variant++) {
                    JSONObject grant = Util.obj("auth", Util.obj("auth_AppId", "1", "pin", pin, "auth_timestamp", ts,
                            "auth_signature", signature(ts + pin, variant == 0)), "device", deviceSpec());
                    R g = call("POST", "/6/pair/grant", grant.toString(), get("phUser"), authKey);
                    log("Philips pair/grant (biçim " + (variant + 1) + ") → " + g.code + " " + g.body);
                    ok = g.code == 200;
                }
                if (ok) { persist("phPass", authKey); pinResult.put("ok"); return; }
                pinResult.put("bad");
            }
        } finally {
            waitingPin = false;
        }
    }

    private static String signature(String data, boolean hexThenB64) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA1");
        mac.init(new SecretKeySpec(Util.unb64(SECRET), "HmacSHA1"));
        byte[] d = mac.doFinal(data.getBytes(Util.UTF8));
        if (!hexThenB64) return Util.b64(d);
        StringBuilder b = new StringBuilder();
        for (byte x : d) b.append(String.format("%02x", x & 0xff));
        return Util.b64(b.toString().getBytes(Util.UTF8));
    }

    @Override
    void submitPin(String pin) throws Exception {
        if (!waitingPin) throw new Exception("Şu an PIN beklenmiyor");
        pinResult.clear();
        pinQueue.put(pin);
        String r = pinResult.poll(15, TimeUnit.SECONDS);
        if (!"ok".equals(r)) throw new Exception("PIN kabul edilmedi, TV'deki PIN'i tekrar girin");
        setState("connecting");
    }

    // ---------- Komutlar ----------
    @Override
    void key(String name, String action) throws Exception {
        if ("Release".equals(action)) return;
        if ("POWER".equals(name)) { if (isOn()) powerOff(); else powerOn(); return; }
        String k = KEYS.containsKey(name) ? KEYS.get(name) : name;
        api("POST", p("/input/key"), Util.obj("key", k).toString());
    }

    @Override
    boolean alive(int timeoutMs) { return connected() && Util.portOpen(host(), port, timeoutMs); }

    @Override
    boolean isOn() {
        if (!connected()) return false;
        try { return "On".equalsIgnoreCase(new JSONObject(api("GET", p("/powerstate"), null).body).optString("powerstate")); }
        catch (Exception e) { return true; }
    }

    @Override
    void powerOff() throws Exception {
        try { api("POST", p("/powerstate"), Util.obj("powerstate", "Standby").toString()); }
        catch (Exception e) { api("POST", p("/input/key"), Util.obj("key", "Standby").toString()); } // eski modeller
    }

    @Override
    void powerOn() throws Exception {
        if (connected()) {
            try { api("POST", p("/powerstate"), Util.obj("powerstate", "On").toString()); return; } catch (Exception ignored) { }
        }
        super.powerOn();
    }

    @Override
    JSONObject volume() throws Exception {
        JSONObject v = new JSONObject(api("GET", p("/audio/volume"), null).body);
        int max = Math.max(1, v.optInt("max", 60));
        return Util.obj("volume", Math.round(v.optInt("current") * 100f / max), "muted", v.optBoolean("muted"));
    }

    @Override
    void setVolume(int pct) throws Exception {
        JSONObject v = new JSONObject(api("GET", p("/audio/volume"), null).body);
        int max = Math.max(1, v.optInt("max", 60));
        api("POST", p("/audio/volume"), Util.obj("muted", false, "current", Math.round(Math.max(0, Math.min(100, pct)) * max / 100f)).toString());
    }

    @Override
    void setMute(boolean m) throws Exception {
        JSONObject v = new JSONObject(api("GET", p("/audio/volume"), null).body);
        api("POST", p("/audio/volume"), Util.obj("muted", m, "current", v.optInt("current")).toString());
    }

    private JSONArray appCache;

    @Override
    JSONArray apps() throws Exception {
        JSONArray a = new JSONObject(api("GET", p("/applications"), null).body).optJSONArray("applications");
        appCache = a == null ? new JSONArray() : a;
        JSONArray out = new JSONArray();
        for (int i = 0; i < appCache.length(); i++) out.put(Util.obj("id", String.valueOf(i), "title", appCache.getJSONObject(i).optString("label")));
        return out;
    }

    @Override
    void launch(String app) throws Exception {
        if (appCache == null) {
            try { apps(); } catch (Exception e) { throw new Exception("Bu TV için uygulama başlatma desteklenmiyor"); }
        }
        JSONObject hit = null;
        if (app.matches("\\d+") && Integer.parseInt(app) < appCache.length()) hit = appCache.getJSONObject(Integer.parseInt(app));
        String want = app.toLowerCase().replace("prime", "prime video").replace("disney", "disney");
        for (int i = 0; hit == null && i < appCache.length(); i++) {
            if (appCache.getJSONObject(i).optString("label").toLowerCase().contains(want)) hit = appCache.getJSONObject(i);
        }
        if (hit == null) throw new Exception("Uygulama bulunamadı");
        api("POST", p("/activities/launch"), hit.toString());
    }

    @Override
    void enter() throws Exception { key("OK", null); }

    @Override
    void applyText(String next, String prev) throws Exception {
        throw new Exception("Philips JointSpace yazı göndermeyi desteklemiyor. Klavye için bu TV'yi \"Android TV\" türüyle de ekleyin.");
    }
}
