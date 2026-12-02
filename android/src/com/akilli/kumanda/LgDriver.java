package com.akilli.kumanda;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.json.JSONObject;

/** LG webOS — SSAP WebSocket protokolü. */
final class LgDriver extends Driver {
    static final Map<String, String> BUTTONS = new HashMap<String, String>();
    static final Map<String, String> APPS = new HashMap<String, String>();
    static {
        String[] b = {"UP", "UP", "DOWN", "DOWN", "LEFT", "LEFT", "RIGHT", "RIGHT", "OK", "ENTER", "BACK", "BACK",
                "HOME", "HOME", "MENU", "MENU", "EXIT", "EXIT", "SETTINGS", "QMENU", "INFO", "INFO", "GUIDE", "GUIDE",
                "RED", "RED", "GREEN", "GREEN", "YELLOW", "YELLOW", "BLUE", "BLUE", "VOL_UP", "VOLUMEUP",
                "VOL_DOWN", "VOLUMEDOWN", "MUTE", "MUTE", "CH_UP", "CHANNELUP", "CH_DOWN", "CHANNELDOWN",
                "PLAY", "PLAY", "PAUSE", "PAUSE", "STOP", "STOP", "REW", "REWIND", "FF", "FASTFORWARD", "INPUT", "INPUT_HUB"};
        for (int i = 0; i < b.length; i += 2) BUTTONS.put(b[i], b[i + 1]);
        for (int i = 0; i <= 9; i++) BUTTONS.put("NUM_" + i, String.valueOf(i));
        APPS.put("youtube", "youtube.leanback.v4");
        APPS.put("netflix", "netflix");
        APPS.put("prime", "amazon");
        APPS.put("disney", "com.disney.disneyplus-prod");
        APPS.put("spotify", "spotify-beehive");
    }

    interface Handler { void on(JSONObject msg); }

    private volatile WsClient ws, pointerWs;
    private final AtomicInteger seq = new AtomicInteger();
    private final Map<String, Handler> pending = new ConcurrentHashMap<String, Handler>();
    private boolean playing = false;
    private volatile boolean keyboardFocus = false;
    private volatile boolean kbdAck = false;
    private volatile int kbdMsgs = 0;

    LgDriver(Core c, JSONObject d) { super(c, d); }

    @Override boolean supportsPointer() { return true; }

    @Override
    void connect() throws Exception {
        setState("connecting");
        String[] urls = {"wss://" + host() + ":3001", "ws://" + host() + ":3000"};
        if ("3000".equals(get("lgPort"))) urls = new String[]{urls[1], urls[0]}; // en son çalışanı önce dene
        StringBuilder errs = new StringBuilder();
        boolean allRefused = true, allUnreachable = true;
        for (int i = 0; i < urls.length; i++) {
            String url = urls[i];
            try {
                try {
                    open(url);
                } catch (Exception e) {
                    // Bağlantı kurulamadıysa diğer porta geç
                    if (!Util.refused(e)) allRefused = false;
                    if (!Util.unreachable(e)) allUnreachable = false;
                    errs.append(i == 0 ? "" : " · ").append(url.contains(":3001") ? "3001 (şifreli): " : "3000: ").append(Util.netError(e));
                    continue;
                }
                String usedPort = url.contains(":3001") ? "3001" : "3000";
                if (!usedPort.equals(get("lgPort"))) persist("lgPort", usedPort);
                boolean firstPairing = get("clientKey") == null;
                register();
                subscribeKeyboard();
                subscribeVolume();
                openPointer();
                if (firstPairing) {
                    try { request("ssap://system.notifications/createToast", Util.obj("message", "Akıllı Kumanda bağlandı")); } catch (Exception ignored) { }
                }
                if (get("mac") == null || get("macs") == null) fetchMac();
                return;
            } catch (Exception e) {
                // Bağlantı kuruldu ama eşleştirme/kayıt başarısız: bu hatayı doğrudan göster
                WsClient c = ws; ws = null;
                if (c != null) c.close();
                throw new Exception("LG eşleştirme hatası: " + (e.getMessage() == null ? e.toString() : e.getMessage()));
            }
        }
        if (allUnreachable) throw new UnreachableException(host());
        if (allRefused) {
            throw new NetworkFailure("LG TV kumanda bağlantısını kabul etmiyor. TV'de şunu açın: Ayarlar → Ağ → \"LG Connect Apps\" = Açık "
                    + "(yeni modellerde: Ayarlar → Genel → Cihazlar → \"Mobil TV Açık\" / harici cihaz bağlantısı). TV tamamen açık olmalı.");
        }
        throw new Exception("LG TV'ye bağlanılamadı — " + errs);
    }

    // ---- Ses seviyesi ----
    private volatile int lastVolume = -1;
    private volatile boolean lastMuted = false;

    private void onVolume(JSONObject p) {
        if (p == null) return;
        JSONObject vs = p.optJSONObject("volumeStatus"); // yeni webOS sürümleri
        if (vs != null) {
            lastVolume = vs.optInt("volume", lastVolume);
            lastMuted = vs.optBoolean("muteStatus", lastMuted);
        } else {
            if (p.has("volume")) lastVolume = p.optInt("volume", lastVolume);
            if (p.has("muted")) lastMuted = p.optBoolean("muted", lastMuted);
            else if (p.has("mute")) lastMuted = p.optBoolean("mute", lastMuted);
        }
        if (lastVolume >= 0) emit(Util.obj("t", "volume", "volume", lastVolume, "muted", lastMuted));
    }

    private void subscribeVolume() {
        WsClient c = ws;
        if (c == null) return;
        String id = "vol_" + seq.incrementAndGet();
        pending.put(id, new Handler() {
            public void on(JSONObject msg) { onVolume(msg.optJSONObject("payload")); }
        });
        try {
            c.send(Util.obj("type", "subscribe", "id", id, "uri", "ssap://audio/getVolume", "payload", new JSONObject()).toString());
        } catch (Exception ignored) { }
    }

    @Override
    JSONObject volume() throws Exception {
        if (lastVolume < 0) onVolume(request("ssap://audio/getVolume", null));
        return Util.obj("volume", lastVolume, "muted", lastMuted);
    }

    @Override
    void setVolume(int v) throws Exception {
        v = Math.max(0, Math.min(100, v));
        request("ssap://audio/setVolume", Util.obj("volume", v));
        lastVolume = v;
    }

    @Override
    void setMute(boolean m) throws Exception { request("ssap://audio/setMute", Util.obj("mute", m)); lastMuted = m; }

    // ---- Kaynaklar, uygulamalar, kanallar ----
    @Override
    org.json.JSONArray inputs() throws Exception {
        org.json.JSONArray out = new org.json.JSONArray();
        org.json.JSONArray a = request("ssap://tv/getExternalInputList", null).optJSONArray("devices");
        for (int i = 0; a != null && i < a.length(); i++) {
            JSONObject d = a.getJSONObject(i);
            out.put(Util.obj("id", Util.s(d, "id"), "label", Util.s(d, "label"), "connected", d.optBoolean("connected", false)));
        }
        return out;
    }

    @Override
    void switchInput(String id) throws Exception { request("ssap://tv/switchInput", Util.obj("inputId", id)); }

    @Override
    org.json.JSONArray apps() throws Exception {
        org.json.JSONArray out = new org.json.JSONArray();
        org.json.JSONArray a;
        try {
            a = request("ssap://com.webos.applicationManager/listLaunchPoints", null).optJSONArray("launchPoints");
        } catch (Exception e) {
            a = request("ssap://com.webos.applicationManager/listApps", null).optJSONArray("apps");
        }
        for (int i = 0; a != null && i < a.length(); i++) {
            JSONObject d = a.getJSONObject(i);
            String title = Util.s(d, "title");
            if (title != null && !title.isEmpty()) out.put(Util.obj("id", Util.s(d, "id"), "title", title));
        }
        return out;
    }

    @Override
    org.json.JSONArray channels() throws Exception {
        org.json.JSONArray out = new org.json.JSONArray();
        org.json.JSONArray a = request("ssap://tv/getChannelList", null).optJSONArray("channelList");
        for (int i = 0; a != null && i < a.length(); i++) {
            JSONObject d = a.getJSONObject(i);
            out.put(Util.obj("id", Util.s(d, "channelId"), "number", Util.s(d, "channelNumber"), "name", Util.s(d, "channelName")));
        }
        return out;
    }

    @Override
    void openChannel(String id) throws Exception { request("ssap://tv/openChannel", Util.obj("channelId", id)); }

    private volatile String mediaSession;

    @Override
    void playMedia(String url, String mime, String title) throws Exception {
        try {
            JSONObject r = request("ssap://media.viewer/open", Util.obj("target", url, "title", title == null ? "Akıllı Kumanda" : title,
                    "description", "", "mimeType", mime, "iconSrc", "", "loop", false));
            mediaSession = Util.s(r, "sessionId");
            log("LG medya görüntüleyici açıldı: " + r);
        } catch (Exception e) {
            log("LG medya görüntüleyici olmadı (" + e.getMessage() + "), DLNA deneniyor");
            super.playMedia(url, mime, title);
        }
    }

    @Override
    void stopMedia() throws Exception {
        String s = mediaSession;
        mediaSession = null;
        if (s != null) {
            try { request("ssap://media.viewer/close", Util.obj("sessionId", s)); return; } catch (Exception ignored) { }
        }
        try { super.stopMedia(); } catch (Exception e) { key("BACK", null); }
    }

    @Override
    void openUrl(String url) throws Exception {
        String yt = youtubeId(url);
        if (yt != null) {
            request("ssap://system.launcher/launch", Util.obj("id", "youtube.leanback.v4",
                    "params", Util.obj("contentTarget", "https://www.youtube.com/tv?v=" + yt)));
        } else {
            request("ssap://system.launcher/open", Util.obj("target", url));
        }
    }

    /** TV'nin kablolu ve Wi-Fi MAC adreslerini alır; ağa hangisiyle bağlıysa onu öne koyar. */
    private void fetchMac() {
        java.util.LinkedHashSet<String> macs = new java.util.LinkedHashSet<String>();
        String primary = null;
        try {
            JSONObject r = request("ssap://com.webos.service.connectionmanager/getinfo", new JSONObject());
            JSONObject wired = r.optJSONObject("wiredInfo"), wifi = r.optJSONObject("wifiInfo");
            String wm = Util.s(wired, "macAddress"), fm = Util.s(wifi, "macAddress");
            boolean wiredUp = wired != null && ("connected".equalsIgnoreCase(wired.optString("state")) || host().equals(wired.optString("ipAddress")));
            if (wiredUp && wm != null) primary = wm;
            if (fm != null) { macs.add(fm); if (primary == null) primary = fm; }
            if (wm != null) macs.add(wm);
            log("LG MAC: kablolu=" + wm + " wifi=" + fm);
        } catch (Exception e) { log("LG getinfo: " + e.getMessage()); }
        if (primary == null) {
            try {
                String dev = Util.s(request("ssap://com.webos.service.update/getCurrentSWInformation", null), "device_id");
                if (dev != null && dev.replaceAll("[^0-9a-fA-F]", "").length() == 12) { primary = dev; macs.add(dev); }
            } catch (Exception ignored) { }
        }
        if (primary != null) persist("mac", primary);
        if (!macs.isEmpty()) persist("macs", String.join(",", macs));
    }

    private void open(String url) throws Exception {
        final WsClient[] holder = {null};
        WsClient c = WsClient.connect(url, 3000, new WsClient.Listener() {
            public void onText(String text) {
                try {
                    JSONObject m = new JSONObject(text);
                    Handler h = pending.get(m.optString("id"));
                    if (h != null) h.on(m);
                } catch (Exception ignored) { }
            }

            public void onClose() {
                if (holder[0] != null && ws == holder[0]) {
                    ws = null;
                    keyboardFocus = false;
                    kbdAck = false;
                    kbdMsgs = 0;
                    pending.clear();
                    WsClient p = pointerWs; pointerWs = null;
                    if (p != null) p.close();
                    setState("disconnected");
                }
            }
        });
        holder[0] = c;
        ws = c;
    }

    private void register() throws Exception {
        final String id = "register_" + seq.incrementAndGet();
        JSONObject payload = Util.obj("forcePairing", false, "pairingType", "PROMPT", "manifest", new JSONObject(LgManifest.JSON));
        if (!"2".equals(get("lgPermVer")) && get("clientKey") != null) {
            log("LG: yazı izinleri için yeniden onay isteniyor");
            persist("clientKey", null);
        }
        if (get("clientKey") != null) payload.put("client-key", get("clientKey"));
        final CountDownLatch done = new CountDownLatch(1);
        final String[] err = {null};
        pending.put(id, new Handler() {
            public void on(JSONObject msg) {
                String type = msg.optString("type");
                JSONObject p = msg.optJSONObject("payload");
                if ("response".equals(type) && p != null && "PROMPT".equals(p.optString("pairingType"))) {
                    setState("pairing", "confirm", "TV ekranındaki bağlantı isteğini \"Kabul Et\" ile onaylayın.");
                } else if ("registered".equals(type)) {
                    if (p != null && Util.s(p, "client-key") != null) persist("clientKey", Util.s(p, "client-key"));
                    persist("lgPermVer", "2");
                    done.countDown();
                } else if ("error".equals(type)) {
                    err[0] = msg.optString("error", "Eşleştirme reddedildi");
                    done.countDown();
                }
            }
        });
        try {
            ws.send(Util.obj("type", "register", "id", id, "payload", payload).toString());
            if (!done.await(60, TimeUnit.SECONDS)) throw new Exception("Eşleştirme zaman aşımı");
        } finally {
            pending.remove(id);
        }
        if (err[0] != null) {
            if (get("clientKey") != null) persist("clientKey", null);
            throw new Exception(err[0]);
        }
        setState("connected");
    }

    /**
     * TV'ye "uzak klavye" olarak kaydolur. Bu kayıt olmadan webOS insertText/sendEnterKey
     * komutlarını yok sayar. Ayrıca TV'de bir yazı alanı odaklanınca/kapanınca olay gelir.
     */
    private void subscribeKeyboard() {
        WsClient c = ws;
        if (c == null) return;
        final String id = "kbd_" + seq.incrementAndGet();
        pending.put(id, new Handler() {
            public void on(JSONObject msg) {
                JSONObject p = msg.optJSONObject("payload");
                boolean error = "error".equals(msg.optString("type"));
                if (!error) kbdAck = true;
                if (kbdMsgs++ < 6 || error) {
                    String s = msg.toString();
                    log("LG klavye kaydı cevabı: " + (s.length() > 300 ? s.substring(0, 300) + "…" : s));
                }
                if (error) return;
                JSONObject w = p == null ? null : p.optJSONObject("currentWidget");
                if (w == null) return;
                log("LG yazı alanı: " + w);
                boolean focus = w.optBoolean("focus", false);
                if (focus == keyboardFocus) return;
                keyboardFocus = focus;
                if (focus) emit(Util.obj("t", "ime", "open", true, "text", ""));
                else emit(Util.obj("t", "ime", "open", false));
            }
        });
        try {
            c.send(Util.obj("type", "subscribe", "id", id, "uri", "ssap://com.webos.service.ime/registerRemoteKeyboard", "payload", new JSONObject()).toString());
            log("LG uzak klavye kaydı gönderildi (" + id + ")");
        } catch (Exception e) { log("LG klavye kaydı gönderilemedi: " + e.getMessage()); }
    }

    @Override
    JSONObject keyboardOpened() {
        if (!kbdAck && connected()) {
            log("LG: klavye kaydına cevap yok, yeniden kaydolunuyor");
            subscribeKeyboard();
            Util.sleep(700);
        }
        log("LG klavye durumu: kayıt=" + (kbdAck ? "tamam" : "cevap yok") + " yazı alanı=" + (keyboardFocus ? "açık" : "algılanmadı"));
        return Util.obj("registered", kbdAck, "focus", keyboardFocus);
    }

    JSONObject request(String uri, JSONObject payload) throws Exception {
        WsClient c = ws;
        if (c == null || !c.isOpen()) throw new Exception("TV bağlı değil");
        String id = "req_" + seq.incrementAndGet();
        final CountDownLatch done = new CountDownLatch(1);
        final JSONObject[] res = {null};
        pending.put(id, new Handler() {
            public void on(JSONObject msg) { res[0] = msg; done.countDown(); }
        });
        try {
            c.send(Util.obj("type", "request", "id", id, "uri", uri, "payload", payload == null ? new JSONObject() : payload).toString());
            if (!done.await(5, TimeUnit.SECONDS)) throw new Exception("TV yanıt vermedi");
        } finally {
            pending.remove(id);
        }
        if ("error".equals(res[0].optString("type"))) {
            log("LG ✗ " + uri.replace("ssap://", "") + " → " + res[0].optString("error"));
            String e = res[0].optString("error", "LG hata");
            if (e.contains("401") || e.toLowerCase().contains("permission")) e = "TV bu komuta izin vermiyor (" + e + "). Cihaz ayarlarından eşleşmeyi sıfırlayıp tekrar eşleştirin.";
            throw new Exception(e);
        }
        if (uri.contains("ime") || uri.contains("power") || uri.contains("turnOff")) {
            log("LG ✓ " + uri.replace("ssap://", "") + " " + res[0].optJSONObject("payload"));
        }
        JSONObject p = res[0].optJSONObject("payload");
        return p == null ? new JSONObject() : p;
    }

    private void openPointer() {
        try {
            String path = Util.s(request("ssap://com.webos.service.networkinput/getPointerInputSocket", null), "socketPath");
            if (path == null) return;
            final WsClient[] holder = {null};
            holder[0] = WsClient.connect(path, 5000, new WsClient.Listener() {
                public void onText(String t) { }
                public void onClose() { if (pointerWs == holder[0]) pointerWs = null; }
            });
            pointerWs = holder[0];
        } catch (Exception ignored) {
            // pointer soketi yoksa SSAP ile devam
        }
    }

    private void pointerSend(String s) throws Exception {
        WsClient p = pointerWs;
        if (p == null || !p.isOpen()) {
            openPointer();
            p = pointerWs;
            if (p == null) throw new Exception("İmleç bağlantısı yok");
        }
        p.send(s + "\n\n");
    }

    /** webOS güç durumu: "Active" dışındakiler (Active Standby, Screen Off, Suspend) TV'nin kapalı göründüğü hâllerdir. */
    private String powerState() {
        try {
            String st = Util.s(request("ssap://com.webos.service.tvpower/power/getPowerState", null), "state");
            log("LG güç durumu: " + st);
            return st;
        } catch (Exception e) {
            return null; // eski sürümler bu servisi sunmaz: bağlıysa açık kabul et
        }
    }

    @Override
    boolean alive(int timeoutMs) { WsClient c = ws; return c != null && c.ping(timeoutMs); }

    @Override
    boolean isOn() {
        if (!connected()) return false;
        String st = powerState();
        return st == null || "Active".equalsIgnoreCase(st);
    }

    @Override
    void powerOn() throws Exception {
        if (connected()) {
            try { request("ssap://com.webos.service.tvpower/power/turnOnScreen", Util.obj("standbyMode", "active")); log("LG: ekran açma komutu"); } catch (Exception e) { log("LG turnOnScreen: " + e.getMessage()); }
        }
        super.powerOn();
    }

    @Override
    void key(String name, String action) throws Exception {
        if ("Release".equals(action)) return;
        if ("POWER".equals(name)) {
            if (isOn()) request("ssap://system/turnOff", null); else powerOn();
            return;
        }
        if ("PLAY_PAUSE".equals(name)) {
            playing = !playing;
            request(playing ? "ssap://media.controls/play" : "ssap://media.controls/pause", null);
            return;
        }
        if ("NEXT".equals(name)) { request("ssap://media.controls/fastForward", null); return; }
        if ("PREV".equals(name)) { request("ssap://media.controls/rewind", null); return; }
        if ("BACKSPACE".equals(name)) { deleteChars(1); return; }
        String btn = BUTTONS.containsKey(name) ? BUTTONS.get(name) : name;
        try {
            pointerSend("type:button\nname:" + btn);
        } catch (Exception e) {
            Map<String, String> fb = new HashMap<String, String>();
            fb.put("VOL_UP", "ssap://audio/volumeUp");
            fb.put("VOL_DOWN", "ssap://audio/volumeDown");
            fb.put("CH_UP", "ssap://tv/channelUp");
            fb.put("CH_DOWN", "ssap://tv/channelDown");
            if (fb.containsKey(name)) request(fb.get(name), null);
            else throw new Exception("Tuş gönderilemedi");
        }
    }

    @Override
    void powerOff() throws Exception { request("ssap://system/turnOff", null); }

    @Override
    void insertText(String t) throws Exception { request("ssap://com.webos.service.ime/insertText", Util.obj("text", t, "replace", 0)); }

    @Override
    void deleteChars(int n) throws Exception { request("ssap://com.webos.service.ime/deleteCharacters", Util.obj("count", n)); }

    @Override
    void enter() throws Exception { request("ssap://com.webos.service.ime/sendEnterKey", null); }

    @Override
    void launch(String app) throws Exception {
        request("ssap://system.launcher/launch", Util.obj("id", APPS.containsKey(app) ? APPS.get(app) : app));
    }

    @Override
    void pointer(String action, double dx, double dy) throws Exception {
        if ("move".equals(action)) pointerSend("type:move\ndx:" + Math.round(dx) + "\ndy:" + Math.round(dy) + "\ndown:0");
        else if ("click".equals(action)) pointerSend("type:click");
        else if ("scroll".equals(action)) pointerSend("type:scroll\ndx:0\ndy:" + Math.round(dy));
    }

    @Override
    void disconnect() {
        WsClient p = pointerWs, c = ws;
        pointerWs = null; ws = null;
        if (p != null) p.close();
        if (c != null) c.close();
    }
}
