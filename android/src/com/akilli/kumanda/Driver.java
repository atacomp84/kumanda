package com.akilli.kumanda;

import org.json.JSONObject;

/** Tüm TV sürücülerinin ortak tabanı. */
/** Ağ düzeyinde bağlantı hatası (reddedildi / ulaşılamadı): TV'nin adresi değişmiş olabilir, ağda aranır */
class NetworkFailure extends Exception {
    NetworkFailure(String msg) { super(msg); }
}

/** TV kayıtlı adreste yok: kapalı olabilir ya da modem TV'ye yeni bir IP vermiş olabilir */
final class UnreachableException extends NetworkFailure {
    UnreachableException(String host) {
        super("TV'ye " + host + " adresinde ulaşılamıyor. TV kapalı olabilir ya da ağ adresi değişmiş olabilir; uygulama TV'yi ağda arıyor…");
    }
}

abstract class Driver {
    final Core core;
    final JSONObject dev;
    volatile String state = "disconnected";
    /** true: TV'ye her seferinde tam metin gönderilir; false: fark (ekle/sil) gönderilir */
    boolean replaceText = false;

    Driver(Core core, JSONObject dev) { this.core = core; this.dev = dev; }

    String host() { return Util.s(dev, "host"); }
    String get(String k) { return Util.s(dev, k); }

    void setState(String s) { setState(s, null, null); }

    void setState(String s, String pairKind, String message) {
        state = s;
        core.onStatus(this, s, pairKind, message);
    }

    void persist(String k, Object v) { core.persist(this, k, v); }

    void emit(JSONObject o) { core.emitFor(this, o); }

    boolean connected() { return "connected".equals(state); }

    /** Bağlanır; eşleştirme gerekiyorsa setState("pairing", ...) çağırır. Çağıran iş parçacığını bloklayabilir. */
    abstract void connect() throws Exception;

    void disconnect() { }

    void submitPin(String pin) throws Exception { throw new Exception("Bu TV PIN istemiyor"); }

    abstract void key(String name, String action) throws Exception;

    void insertText(String t) throws Exception { }

    void deleteChars(int n) throws Exception { }

    void setText(String t) throws Exception { }

    void enter() throws Exception { key("OK", null); }

    void applyText(String next, String prev) throws Exception {
        if (replaceText) { setText(next); return; }
        int[] a = prev.codePoints().toArray(), b = next.codePoints().toArray();
        int i = 0;
        while (i < a.length && i < b.length && a[i] == b[i]) i++;
        int del = a.length - i;
        if (del > 0) deleteChars(del);
        if (i < b.length) insertText(new String(b, i, b.length - i));
    }

    void launch(String app) throws Exception { throw new Exception("Bu TV için uygulama başlatma desteklenmiyor"); }

    boolean supportsPointer() { return false; }

    void pointer(String action, double dx, double dy) throws Exception { }

    // ---- İsteğe bağlı yetenekler (destekleyen sürücüler ezer) ----
    JSONObject volume() throws Exception { throw new Exception("Bu TV ses seviyesini bildirmiyor"); }

    void setVolume(int v) throws Exception { throw new Exception("Bu TV'de ses seviyesi doğrudan ayarlanamıyor"); }

    void setMute(boolean m) throws Exception { key("MUTE", null); }

    org.json.JSONArray inputs() throws Exception { return new org.json.JSONArray(); }

    void switchInput(String id) throws Exception { throw new Exception("Bu TV'de kaynak listesi desteklenmiyor"); }

    org.json.JSONArray apps() throws Exception { return new org.json.JSONArray(); }

    org.json.JSONArray channels() throws Exception { return new org.json.JSONArray(); }

    void openChannel(String id) throws Exception { throw new Exception("Bu TV'de kanal listesi desteklenmiyor"); }

    void openUrl(String url) throws Exception { throw new Exception("Bu TV'ye bağlantı gönderilemiyor"); }

    // ---- DIAL: markanın kendi arayüzü izin vermediğinde YouTube, Netflix… açma ----
    String dialUrl(boolean fresh) {
        String u = get("dialUrl");
        if (!fresh && u != null && u.contains("//" + host() + ":")) return u;
        String f = Dial.findAppUrl(host(), 1500);
        if (f != null && !f.equals(u)) persist("dialUrl", f);
        return f != null ? f : u;
    }

    void dialLaunch(String app, String body) throws Exception {
        String u = dialUrl(false);
        if (u == null) throw new Exception("Bu TV için uygulama başlatma desteklenmiyor");
        String n = Dial.resolve(u, app);
        if (n == null) { // TV yeniden başlayınca DIAL adresi değişebilir
            String f = dialUrl(true);
            if (f != null && !f.equals(u)) { u = f; n = Dial.resolve(u, app); }
        }
        if (n == null) throw new Exception("Bu uygulama TV'de bulunamadı");
        String how = Dial.launch(u, n, body);
        log("DIAL ile açıldı: " + n + " (" + how + ")");
    }

    /** YouTube bağlantısından video kimliğini çıkarır; YouTube değilse null */
    static String youtubeId(String url) {
        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("(?:youtu\\.be/|youtube\\.com/(?:watch\\?(?:.*&)?v=|shorts/|live/|embed/))([A-Za-z0-9_-]{6,})").matcher(url);
        return m.find() ? m.group(1) : null;
    }

    /** TV'yi kapatır. Mümkün olan sürücülerde aç/kapa geçişi değil, kesin "kapat" komutudur. */
    void powerOff() throws Exception { key("POWER", null); }

    void log(String s) { core.log(s); }

    // ---- Telefondaki fotoğraf/videoyu TV'de oynatma (varsayılan: DLNA) ----
    private String dlnaCtl() throws Exception {
        String ctl = get("dlnaCtl");
        if (ctl == null) {
            ctl = Dlna.findControlUrl(host(), 2500);
            log("DLNA denetim adresi: " + ctl);
            if (ctl == null) throw new Exception("Bu TV ağdan medya oynatmayı (DLNA) desteklemiyor ya da bu özellik TV'de kapalı.");
            persist("dlnaCtl", ctl);
        }
        return ctl;
    }

    void playMedia(String url, String mime, String title) throws Exception {
        try {
            Dlna.play(dlnaCtl(), url, mime, title);
        } catch (java.io.IOException e) {
            persist("dlnaCtl", null); // TV'nin DLNA portu değişmiş olabilir: yeniden bul
            Dlna.play(dlnaCtl(), url, mime, title);
        }
    }

    void stopMedia() throws Exception { Dlna.stop(dlnaCtl()); }

    /** Telefonda klavye paneli açıldı. Sürücü TV'deki yazı alanı durumunu bildirebilir (yoksa null). */
    JSONObject keyboardOpened() { return null; }

    /** Bağlantı gerçekten canlı mı (telefon uykudan dönünce kopmuş olabilir)? Varsayılan: durum bilgisine güven. */
    boolean alive(int timeoutMs) { return connected(); }

    /** TV gerçekten açık mı (ekran açık)? Varsayılan: bağlıysa açık. */
    boolean isOn() { return connected(); }

    void powerOn() throws Exception {
        String mac = get("mac"), macs = get("macs");
        if ((mac == null || mac.isEmpty()) && (macs == null || macs.isEmpty())) {
            throw new Exception("TV'nin MAC adresi bilinmiyor. TV açıkken uygulamayla bir kez bağlanın ya da TV'de "
                    + "Ayarlar → Genel → Bu TV hakkında bölümündeki MAC adresini cihaz ayarlarına (⋯) girin.");
        }
        java.util.LinkedHashSet<String> all = new java.util.LinkedHashSet<String>();
        if (mac != null && !mac.isEmpty()) all.add(mac.toLowerCase());
        if (macs != null) for (String x : macs.split(",")) if (!x.trim().isEmpty()) all.add(x.trim().toLowerCase());
        for (String m : all) {
            Util.wakeOnLan(m, host());
            log("açma sinyali gönderildi: " + m + " → " + host());
        }
    }
}
