package com.akilli.kumanda;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import org.json.JSONObject;

/** Samsung Tizen (2016+) — WebSocket uzaktan kumanda API'si. */
final class SamsungDriver extends Driver {
    static final Map<String, String> KEYS = new HashMap<String, String>();
    static final Map<String, String> APPS = new HashMap<String, String>();
    static {
        String[] k = {"POWER", "KEY_POWER", "UP", "KEY_UP", "DOWN", "KEY_DOWN", "LEFT", "KEY_LEFT", "RIGHT", "KEY_RIGHT",
                "OK", "KEY_ENTER", "BACK", "KEY_RETURN", "HOME", "KEY_HOME", "MENU", "KEY_MENU", "EXIT", "KEY_EXIT",
                "VOL_UP", "KEY_VOLUP", "VOL_DOWN", "KEY_VOLDOWN", "MUTE", "KEY_MUTE", "CH_UP", "KEY_CHUP", "CH_DOWN", "KEY_CHDOWN",
                "PLAY", "KEY_PLAY", "PAUSE", "KEY_PAUSE", "PLAY_PAUSE", "KEY_PLAY", "STOP", "KEY_STOP", "REW", "KEY_REWIND",
                "FF", "KEY_FF", "NEXT", "KEY_FF", "PREV", "KEY_REWIND", "INPUT", "KEY_SOURCE", "INFO", "KEY_INFO",
                "SETTINGS", "KEY_MENU", "GUIDE", "KEY_GUIDE", "RED", "KEY_RED", "GREEN", "KEY_GREEN", "YELLOW", "KEY_YELLOW",
                "BLUE", "KEY_CYAN", "BACKSPACE", "KEY_BACKSPACE"};
        for (int i = 0; i < k.length; i += 2) KEYS.put(k[i], k[i + 1]);
        for (int i = 0; i <= 9; i++) KEYS.put("NUM_" + i, "KEY_" + i);
        APPS.put("youtube", "111299001912");
        APPS.put("netflix", "3201907018807");
        APPS.put("prime", "3201910019365");
        APPS.put("disney", "3201901017640");
        APPS.put("spotify", "3201606009684");
    }

    private volatile WsClient ws;

    SamsungDriver(Core c, JSONObject d) { super(c, d); replaceText = true; }

    @Override
    void connect() throws Exception {
        setState("connecting");
        if (get("mac") == null) {
            try {
                JSONObject j = new JSONObject(Util.get("http://" + host() + ":8001/api/v2/", 4000).body);
                String mac = Util.s(j.optJSONObject("device"), "wifiMac");
                if (mac != null) persist("mac", mac);
            } catch (Exception ignored) { }
        }
        String name = Util.b64("Akilli Kumanda".getBytes(Util.UTF8));
        String token = get("token");
        String[] urls = {
                "wss://" + host() + ":8002/api/v2/channels/samsung.remote.control?name=" + name + (token != null ? "&token=" + token : ""),
                "ws://" + host() + ":8001/api/v2/channels/samsung.remote.control?name=" + name,
        };
        StringBuilder errs = new StringBuilder();
        boolean allRefused = true, allUnreachable = true;
        for (int i = 0; i < urls.length; i++) {
            try { open(urls[i]); return; } catch (Exception e) {
                if (!Util.refused(e)) allRefused = false;
                if (!Util.unreachable(e)) allUnreachable = false;
                errs.append(i == 0 ? "8002: " : " · 8001: ").append(Util.netError(e));
            }
        }
        if (allUnreachable) throw new UnreachableException(host());
        if (allRefused) throw new NetworkFailure("Samsung TV kumanda bağlantısını kabul etmiyor. TV tamamen açık mı? Ayarlar → Genel → Harici Cihaz Yöneticisi → Cihaz Bağlantı Yöneticisi'nde erişimi açın.");
        throw new Exception("Samsung TV'ye bağlanılamadı — " + errs);
    }

    private void open(String url) throws Exception {
        final CountDownLatch ready = new CountDownLatch(1);
        final String[] error = {null};
        final WsClient[] holder = {null};
        WsClient c = WsClient.connect(url, 5000, new WsClient.Listener() {
            public void onText(String text) {
                try {
                    JSONObject m = new JSONObject(text);
                    String ev = m.optString("event");
                    if ("ms.channel.connect".equals(ev)) {
                        JSONObject data = m.optJSONObject("data");
                        String tok = Util.s(data, "token");
                        if (tok != null) persist("token", tok);
                        ready.countDown();
                    } else if ("ms.channel.unauthorized".equals(ev)) {
                        error[0] = "TV bağlantıyı reddetti (TV ayarlarından izin verin)";
                        ready.countDown();
                    } else if ("ms.remote.imeStart".equals(ev)) {
                        emit(Util.obj("t", "ime", "open", true));
                    } else if ("ms.remote.imeEnd".equals(ev)) {
                        emit(Util.obj("t", "ime", "open", false));
                    }
                } catch (Exception ignored) { }
            }

            public void onClose() {
                ready.countDown();
                if (holder[0] != null && ws == holder[0]) { ws = null; setState("disconnected"); }
            }
        });
        holder[0] = c;
        if (!ready.await(1500, TimeUnit.MILLISECONDS)) {
            setState("pairing", "confirm", "TV ekranındaki \"İzin Ver\" istemini onaylayın.");
            if (!ready.await(60, TimeUnit.SECONDS)) { c.close(); throw new Exception("Onay zaman aşımı"); }
        }
        if (error[0] != null || !c.isOpen()) { c.close(); throw new Exception(error[0] != null ? error[0] : "Bağlantı kapandı"); }
        ws = c;
        // Eski modeller (8001) token vermez; TV'nin izin verdiğini kaydet ki açılışta kendiliğinden bağlanılsın
        if (get("token") == null && !"true".equals(get("samAllowed"))) persist("samAllowed", "true");
        setState("connected");
    }

    private void send(JSONObject o) throws Exception {
        WsClient c = ws;
        if (c == null || !c.isOpen()) throw new Exception("TV bağlı değil");
        c.send(o.toString());
    }

    private static JSONObject rc(Object... kv) { return Util.obj("method", "ms.remote.control", "params", Util.obj(kv)); }

    @Override
    void key(String name, String action) throws Exception {
        if ("POWER".equals(name) && !connected()) { powerOn(); return; }
        String code = KEYS.containsKey(name) ? KEYS.get(name) : name;
        String cmd = "Press".equals(action) ? "Press" : "Release".equals(action) ? "Release" : "Click";
        send(rc("Cmd", cmd, "DataOfCmd", code, "Option", "false", "TypeOfRemote", "SendRemoteKey"));
    }

    @Override
    void setText(String t) throws Exception {
        send(rc("Cmd", Util.b64(t.getBytes(Util.UTF8)), "DataOfCmd", "base64", "TypeOfRemote", "SendInputString"));
    }

    @Override
    void enter() throws Exception { send(rc("TypeOfRemote", "SendInputEnd")); }

    @Override
    void launch(String app) throws Exception {
        String id = APPS.containsKey(app) ? APPS.get(app) : app;
        send(Util.obj("method", "ms.channel.emit", "params",
                Util.obj("event", "ed.apps.launch", "to", "host", "data", Util.obj("appId", id, "action_type", "DEEP_LINK"))));
    }

    @Override
    void openUrl(String url) throws Exception {
        String yt = youtubeId(url);
        if (yt != null) {
            send(Util.obj("method", "ms.channel.emit", "params", Util.obj("event", "ed.apps.launch", "to", "host",
                    "data", Util.obj("appId", APPS.get("youtube"), "action_type", "DEEP_LINK", "metaTag", "v=" + yt))));
        } else {
            send(Util.obj("method", "ms.channel.emit", "params", Util.obj("event", "ed.apps.launch", "to", "host",
                    "data", Util.obj("appId", "org.tizen.browser", "action_type", "NATIVE_LAUNCH", "metaTag", url))));
        }
    }

    @Override
    boolean alive(int timeoutMs) { WsClient c = ws; return c != null && c.ping(timeoutMs); }

    @Override
    void disconnect() { WsClient c = ws; ws = null; if (c != null) c.close(); }
}
