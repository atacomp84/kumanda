package com.akilli.kumanda;

import java.util.HashMap;
import java.util.Map;

import org.json.JSONArray;
import org.json.JSONObject;

/** Sony Bravia — REST + IRCC (Ön Paylaşımlı Anahtar). */
final class SonyDriver extends Driver {
    static final Map<String, String> NAMES = new HashMap<String, String>();
    static {
        String[] k = {"POWER", "PowerOff", "UP", "Up", "DOWN", "Down", "LEFT", "Left", "RIGHT", "Right", "OK", "Confirm",
                "BACK", "Return", "HOME", "Home", "MENU", "Options", "SETTINGS", "ActionMenu", "INFO", "Display",
                "EXIT", "Exit", "GUIDE", "GGuide", "INPUT", "Input", "VOL_UP", "VolumeUp", "VOL_DOWN", "VolumeDown",
                "MUTE", "Mute", "CH_UP", "ChannelUp", "CH_DOWN", "ChannelDown", "PLAY", "Play", "PAUSE", "Pause",
                "PLAY_PAUSE", "Play", "STOP", "Stop", "REW", "Rewind", "FF", "Forward", "NEXT", "Next", "PREV", "Prev",
                "RED", "Red", "GREEN", "Green", "YELLOW", "Yellow", "BLUE", "Blue"};
        for (int i = 0; i < k.length; i += 2) NAMES.put(k[i], k[i + 1]);
        for (int i = 0; i <= 9; i++) NAMES.put("NUM_" + i, "Num" + i);
    }

    private final Map<String, String> codes = new HashMap<String, String>();

    SonyDriver(Core c, JSONObject d) { super(c, d); replaceText = true; }

    static final class SonyError extends Exception {
        final int code;
        SonyError(int code, String msg) { super(msg); this.code = code; }
    }

    private JSONArray api(String service, String method, JSONArray params) throws Exception {
        Map<String, String> h = new HashMap<String, String>();
        h.put("Content-Type", "application/json");
        String psk = get("psk");
        h.put("X-Auth-PSK", psk == null ? "" : psk);
        JSONObject body = Util.obj("method", method, "id", 1, "params", params == null ? new JSONArray() : params, "version", "1.0");
        Util.Resp r = Util.http("POST", "http://" + host() + "/sony/" + service, h, body.toString(), 4000);
        if (r.code == 401 || r.code == 403) throw new SonyError(r.code, "PSK hatalı");
        JSONObject j = new JSONObject(r.body);
        if (j.has("error")) {
            JSONArray e = j.getJSONArray("error");
            throw new SonyError(e.optInt(0), e.optString(1, "Sony hata"));
        }
        return j.optJSONArray("result") == null ? new JSONArray() : j.getJSONArray("result");
    }

    @Override
    void connect() throws Exception {
        setState("connecting");
        if (get("psk") == null) {
            setState("pairing", "psk", "TV'de IP kontrolü için belirlediğiniz Ön Paylaşımlı Anahtarı (PSK) girin.");
            return;
        }
        try {
            JSONArray list = api("system", "getRemoteControllerInfo", null).getJSONArray(1);
            for (int i = 0; i < list.length(); i++) {
                JSONObject c = list.getJSONObject(i);
                codes.put(c.getString("name"), c.getString("value"));
            }
        } catch (SonyError e) {
            if (e.code == 401 || e.code == 403 || e.code == 40005) {
                persist("psk", null);
                setState("pairing", "psk", "PSK hatalı, tekrar girin.");
                return;
            }
            throw e;
        }
        if (get("mac") == null) {
            try {
                JSONArray info = api("system", "getNetworkSettings", new JSONArray().put(Util.obj("netif", ""))).getJSONArray(0);
                for (int i = 0; i < info.length(); i++) {
                    String mac = Util.s(info.getJSONObject(i), "hwAddr");
                    if (mac != null && !mac.isEmpty()) { persist("mac", mac); break; }
                }
            } catch (Exception ignored) { }
        }
        setState("connected");
    }

    @Override
    void submitPin(String psk) throws Exception {
        persist("psk", psk.trim());
        connect();
    }

    @Override
    void key(String name, String action) throws Exception {
        if ("Release".equals(action)) return;
        if ("POWER".equals(name)) {
            if (isOn()) powerOff(); else powerOn();
            return;
        }
        String code = codes.get(NAMES.containsKey(name) ? NAMES.get(name) : name);
        if (code == null) throw new Exception("Bu TV'de bu tuş yok");
        String body = "<?xml version=\"1.0\"?><s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\" s:encodingStyle=\"http://schemas.xmlsoap.org/soap/encoding/\"><s:Body><u:X_SendIRCC xmlns:u=\"urn:schemas-sony-com:service:IRCC:1\"><IRCCCode>" + code + "</IRCCCode></u:X_SendIRCC></s:Body></s:Envelope>";
        Map<String, String> h = new HashMap<String, String>();
        h.put("Content-Type", "text/xml; charset=UTF-8");
        h.put("SOAPACTION", "\"urn:schemas-sony-com:service:IRCC:1#X_SendIRCC\"");
        h.put("X-Auth-PSK", get("psk"));
        Util.Resp r = Util.http("POST", "http://" + host() + "/sony/IRCC", h, body, 4000);
        if (r.code == 401 || r.code == 403) throw new SonyError(r.code, "PSK hatalı");
        if (r.code >= 400) throw new Exception("Sony hata " + r.code);
    }

    @Override
    boolean alive(int timeoutMs) { return connected() && Util.portOpen(host(), 80, timeoutMs); }

    /** Bravia bekleme modunda da yanıt verir; ekranın açık olup olmadığını TV'ye sor */
    @Override
    boolean isOn() {
        if (!connected()) return false;
        try { return "active".equals(api("system", "getPowerStatus", null).getJSONObject(0).optString("status")); }
        catch (Exception e) { return !Util.connectFailed(e); }
    }

    @Override
    void powerOn() throws Exception {
        try { api("system", "setPowerStatus", new JSONArray().put(Util.obj("status", true))); }
        catch (Exception e) { super.powerOn(); } // ağdan düşmüş: Wake-on-LAN
    }

    @Override
    JSONObject volume() throws Exception {
        JSONArray a = api("audio", "getVolumeInformation", null).getJSONArray(0);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.getJSONObject(i);
            if ("speaker".equals(o.optString("target"))) return Util.obj("volume", o.optInt("volume"), "muted", o.optBoolean("mute"));
        }
        JSONObject o = a.getJSONObject(0);
        return Util.obj("volume", o.optInt("volume"), "muted", o.optBoolean("mute"));
    }

    @Override
    void setVolume(int v) throws Exception {
        api("audio", "setAudioVolume", new JSONArray().put(Util.obj("target", "speaker", "volume", String.valueOf(Math.max(0, Math.min(100, v))))));
    }

    @Override
    JSONArray inputs() throws Exception {
        JSONArray out = new JSONArray();
        JSONArray a = api("avContent", "getCurrentExternalInputsStatus", null).getJSONArray(0);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.getJSONObject(i);
            String label = o.optString("label");
            out.put(Util.obj("id", o.optString("uri"), "label", label.isEmpty() ? o.optString("title") : o.optString("title") + " · " + label,
                    "connected", o.optBoolean("connection", false)));
        }
        return out;
    }

    @Override
    void switchInput(String id) throws Exception { api("avContent", "setPlayContent", new JSONArray().put(Util.obj("uri", id))); }

    @Override
    JSONArray apps() throws Exception {
        JSONArray out = new JSONArray();
        JSONArray a = api("appControl", "getApplicationList", null).getJSONArray(0);
        for (int i = 0; i < a.length(); i++) out.put(Util.obj("id", a.getJSONObject(i).optString("uri"), "title", a.getJSONObject(i).optString("title")));
        return out;
    }

    @Override
    void powerOff() throws Exception { api("system", "setPowerStatus", new JSONArray().put(Util.obj("status", false))); }

    @Override
    void setText(String t) throws Exception { api("appControl", "setTextForm", new JSONArray().put(t)); }

    @Override
    void launch(String app) throws Exception {
        Map<String, String> want = new HashMap<String, String>();
        want.put("youtube", "youtube"); want.put("netflix", "netflix"); want.put("prime", "prime video");
        want.put("disney", "disney"); want.put("spotify", "spotify");
        if (app.contains("://")) { api("appControl", "setActiveApp", new JSONArray().put(Util.obj("uri", app))); return; }
        String w = want.containsKey(app) ? want.get(app) : app;
        JSONArray apps = api("appControl", "getApplicationList", null).getJSONArray(0);
        for (int i = 0; i < apps.length(); i++) {
            JSONObject a = apps.getJSONObject(i);
            // Uygulama listesinden seçilince TV'nin verdiği adres gelir (ör. com.sony.dtv.…)
            if (app.equals(a.optString("uri")) || a.optString("title").toLowerCase().contains(w)) {
                api("appControl", "setActiveApp", new JSONArray().put(Util.obj("uri", a.getString("uri"))));
                return;
            }
        }
        throw new Exception("Uygulama bulunamadı");
    }
}
