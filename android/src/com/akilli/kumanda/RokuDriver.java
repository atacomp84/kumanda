package com.akilli.kumanda;

import java.net.URLEncoder;
import java.util.HashMap;
import java.util.Map;

import org.json.JSONObject;

/** Roku — External Control Protocol (HTTP 8060). Eşleştirme gerekmez. */
final class RokuDriver extends Driver {
    static final Map<String, String> KEYS = new HashMap<String, String>();
    static final Map<String, String> APPS = new HashMap<String, String>();
    static {
        String[] k = {"POWER", "Power", "UP", "Up", "DOWN", "Down", "LEFT", "Left", "RIGHT", "Right", "OK", "Select",
                "BACK", "Back", "HOME", "Home", "MENU", "Info", "SETTINGS", "Info", "INFO", "Info", "EXIT", "Home",
                "INPUT", "InputHDMI1", "VOL_UP", "VolumeUp", "VOL_DOWN", "VolumeDown", "MUTE", "VolumeMute",
                "CH_UP", "ChannelUp", "CH_DOWN", "ChannelDown", "PLAY", "Play", "PAUSE", "Play", "PLAY_PAUSE", "Play",
                "STOP", "Back", "REW", "Rev", "FF", "Fwd", "NEXT", "Fwd", "PREV", "InstantReplay", "SEARCH", "Search",
                "BACKSPACE", "Backspace", "ENTER", "Enter"};
        for (int i = 0; i < k.length; i += 2) KEYS.put(k[i], k[i + 1]);
        APPS.put("youtube", "837");
        APPS.put("netflix", "12");
        APPS.put("prime", "13");
        APPS.put("disney", "291097");
        APPS.put("spotify", "22297");
    }

    RokuDriver(Core c, JSONObject d) { super(c, d); }

    private String base() { return "http://" + host() + ":8060"; }

    @Override
    void connect() throws Exception {
        setState("connecting");
        String xml = Util.get(base() + "/query/device-info", 4000).body;
        String name = Util.between(xml, "<user-device-name>", "</user-device-name>");
        String mac = Util.between(xml, "<wifi-mac>", "</wifi-mac>");
        if (mac == null) mac = Util.between(xml, "<ethernet-mac>", "</ethernet-mac>");
        if (mac != null && get("mac") == null) persist("mac", mac);
        if (name != null && !"true".equals(get("nameLocked"))) persist("name", name);
        setState("connected");
    }

    private void post(String path) throws Exception {
        Util.Resp r = Util.http("POST", base() + path, null, null, 4000);
        if (r.code == 403) throw new Exception("Roku'da \"Mobil uygulamalarla kontrol\" kapalı");
        if (r.code >= 400) throw new Exception(path.startsWith("/launch/") ? "Uygulama bulunamadı" : "Bu TV'de bu tuş yok");
    }

    @Override
    void key(String name, String action) throws Exception {
        if ("POWER".equals(name) && !connected()) { powerOn(); return; }
        String k = KEYS.containsKey(name) ? KEYS.get(name) : name;
        String verb = "Press".equals(action) ? "keydown" : "Release".equals(action) ? "keyup" : "keypress";
        post("/" + verb + "/" + k);
    }

    @Override
    org.json.JSONArray apps() throws Exception {
        org.json.JSONArray out = new org.json.JSONArray();
        String xml = Util.get(base() + "/query/apps", 4000).body;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("<app id=\"([^\"]+)\"[^>]*>([^<]*)</app>").matcher(xml);
        while (m.find()) out.put(Util.obj("id", m.group(1), "title", m.group(2).replace("&amp;", "&")));
        return out;
    }

    @Override
    void openUrl(String url) throws Exception {
        String yt = youtubeId(url);
        if (yt == null) throw new Exception("Roku'ya yalnızca YouTube bağlantısı gönderilebilir");
        post("/launch/837?contentId=" + yt);
    }

    @Override
    boolean alive(int timeoutMs) { return connected() && Util.portOpen(host(), 8060, timeoutMs); }

    /** Roku TV'ler bekleme modunda da ağda kalıp yanıt verir; ekranın açık olup olmadığını power-mode söyler */
    @Override
    boolean isOn() {
        if (!connected()) return false;
        try {
            String m = Util.between(Util.get(base() + "/query/device-info", 3000).body, "<power-mode>", "</power-mode>");
            return !("DisplayOff".equalsIgnoreCase(m) || "Ready".equalsIgnoreCase(m) || "PowerOff".equalsIgnoreCase(m));
        } catch (Exception e) { return !Util.connectFailed(e); }
    }

    @Override
    void powerOff() throws Exception { post("/keypress/PowerOff"); }

    @Override
    void powerOn() throws Exception {
        try { post("/keypress/PowerOn"); return; } // bekleme modunda
        catch (Exception e) { if (!Util.connectFailed(e) && !Util.unreachable(e)) throw e; }
        super.powerOn(); // ağdan düşmüş: Wake-on-LAN
    }

    @Override
    void insertText(String t) throws Exception {
        int[] cps = t.codePoints().toArray();
        for (int cp : cps) post("/keypress/Lit_" + URLEncoder.encode(new String(Character.toChars(cp)), "UTF-8").replace("+", "%20"));
    }

    @Override
    void deleteChars(int n) throws Exception { for (int i = 0; i < n; i++) post("/keypress/Backspace"); }

    @Override
    void enter() throws Exception { post("/keypress/Enter"); }

    @Override
    void launch(String app) throws Exception { post("/launch/" + (APPS.containsKey(app) ? APPS.get(app) : app)); }
}
