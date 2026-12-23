package com.akilli.kumanda;

import android.view.KeyEvent;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPublicKey;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.SSLSocket;

import org.json.JSONObject;

/**
 * Android TV / Google TV — "Android TV Remote v2" protokolü.
 * 6467: eşleştirme (TV'de 6 haneli kod), 6466: komutlar. İstemci sertifikası telefonda üretilir.
 */
final class AndroidTvDriver extends Driver {
    static final Map<String, Integer> KEYS = new HashMap<String, Integer>();
    static final Map<String, String> APPS = new HashMap<String, String>();
    static final Map<Character, Integer> CHAR_KEYS = new HashMap<Character, Integer>();
    static {
        Object[] k = {"POWER", KeyEvent.KEYCODE_POWER, "UP", KeyEvent.KEYCODE_DPAD_UP, "DOWN", KeyEvent.KEYCODE_DPAD_DOWN,
                "LEFT", KeyEvent.KEYCODE_DPAD_LEFT, "RIGHT", KeyEvent.KEYCODE_DPAD_RIGHT, "OK", KeyEvent.KEYCODE_DPAD_CENTER,
                "BACK", KeyEvent.KEYCODE_BACK, "HOME", KeyEvent.KEYCODE_HOME, "MENU", KeyEvent.KEYCODE_MENU,
                "EXIT", KeyEvent.KEYCODE_BACK, "SETTINGS", KeyEvent.KEYCODE_SETTINGS, "INFO", KeyEvent.KEYCODE_INFO,
                "GUIDE", KeyEvent.KEYCODE_GUIDE, "INPUT", KeyEvent.KEYCODE_TV_INPUT, "SEARCH", KeyEvent.KEYCODE_SEARCH,
                "VOL_UP", KeyEvent.KEYCODE_VOLUME_UP, "VOL_DOWN", KeyEvent.KEYCODE_VOLUME_DOWN, "MUTE", KeyEvent.KEYCODE_VOLUME_MUTE,
                "CH_UP", KeyEvent.KEYCODE_CHANNEL_UP, "CH_DOWN", KeyEvent.KEYCODE_CHANNEL_DOWN,
                "PLAY", KeyEvent.KEYCODE_MEDIA_PLAY, "PAUSE", KeyEvent.KEYCODE_MEDIA_PAUSE, "PLAY_PAUSE", KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
                "STOP", KeyEvent.KEYCODE_MEDIA_STOP, "REW", KeyEvent.KEYCODE_MEDIA_REWIND, "FF", KeyEvent.KEYCODE_MEDIA_FAST_FORWARD,
                "NEXT", KeyEvent.KEYCODE_MEDIA_NEXT, "PREV", KeyEvent.KEYCODE_MEDIA_PREVIOUS,
                "RED", KeyEvent.KEYCODE_PROG_RED, "GREEN", KeyEvent.KEYCODE_PROG_GREEN, "YELLOW", KeyEvent.KEYCODE_PROG_YELLOW,
                "BLUE", KeyEvent.KEYCODE_PROG_BLUE, "BACKSPACE", KeyEvent.KEYCODE_DEL, "ENTER", KeyEvent.KEYCODE_ENTER};
        for (int i = 0; i < k.length; i += 2) KEYS.put((String) k[i], (Integer) k[i + 1]);
        for (int i = 0; i <= 9; i++) KEYS.put("NUM_" + i, KeyEvent.KEYCODE_0 + i);
        Object[] c = {' ', KeyEvent.KEYCODE_SPACE, '.', KeyEvent.KEYCODE_PERIOD, ',', KeyEvent.KEYCODE_COMMA, '@', KeyEvent.KEYCODE_AT,
                '-', KeyEvent.KEYCODE_MINUS, '/', KeyEvent.KEYCODE_SLASH, '=', KeyEvent.KEYCODE_EQUALS, '+', KeyEvent.KEYCODE_PLUS,
                ';', KeyEvent.KEYCODE_SEMICOLON, '\'', KeyEvent.KEYCODE_APOSTROPHE, '*', KeyEvent.KEYCODE_STAR, '#', KeyEvent.KEYCODE_POUND,
                '\\', KeyEvent.KEYCODE_BACKSLASH, '[', KeyEvent.KEYCODE_LEFT_BRACKET, ']', KeyEvent.KEYCODE_RIGHT_BRACKET,
                '`', KeyEvent.KEYCODE_GRAVE};
        for (int i = 0; i < c.length; i += 2) CHAR_KEYS.put((Character) c[i], (Integer) c[i + 1]);
        APPS.put("youtube", "https://www.youtube.com");
        APPS.put("netflix", "https://www.netflix.com/title");
        APPS.put("prime", "https://app.primevideo.com");
        APPS.put("disney", "https://www.disneyplus.com");
        APPS.put("spotify", "spotify://");
    }
    private static final String TR_FROM = "çğıİöşüÇĞÖŞÜ", TR_TO = "cgiiosucgosu";

    private static final int SHORT = 3, START_LONG = 1, END_LONG = 2;
    private static final int STATUS_OK = 200;

    private volatile SSLSocket remote;
    private volatile OutputStream remoteOut;
    private final LinkedBlockingQueue<String> pinQueue = new LinkedBlockingQueue<String>();
    private final LinkedBlockingQueue<String> pinResult = new LinkedBlockingQueue<String>();
    private volatile boolean waitingPin = false;
    private volatile int imeCounter = -1, fieldCounter = -1;
    private volatile long lastRx = 0;
    /** TV'nin bildirdiği ekran durumu (remote_start). Birçok TV bekleme modunda da bağlı kalır. */
    private volatile boolean screenOn = true;
    /** Komut bağlantısı TV tarafından kesildiyse nedeni */
    private volatile Exception remoteError;

    /** TV birkaç saniyede bir ping gönderir; yakın zamanda veri geldiyse bağlantı canlıdır. */
    @Override
    boolean alive(int timeoutMs) {
        if (remote == null) return false;
        long start = System.currentTimeMillis();
        if (start - lastRx < 7000) return true;
        while (System.currentTimeMillis() - start < timeoutMs + 5000) { // TV pingi en geç ~5 sn'de gelir
            if (lastRx >= start) return true;
            if (remote == null) return false;
            Util.sleep(50);
        }
        return false;
    }

    AndroidTvDriver(Core c, JSONObject d) { super(c, d); replaceText = true; }

    // ---------- Bağlantı ----------
    @Override
    void connect() throws Exception {
        setState("connecting");
        if (get("certKey") == null || get("certDer") == null) {
            String[] kc = Util.generateClientCert("atvremote");
            persist("certKey", kc[0]);
            persist("certDer", kc[1]);
            persist("atvPaired", false);
        }
        if (!"true".equals(get("atvPaired"))) {
            try {
                pair();
            } catch (java.io.EOFException | java.net.SocketException | javax.net.ssl.SSLException e) {
                // TV eşleştirme bağlantısını kesti: yeni bir istemci kimliğiyle bir kez daha dene
                log("Android TV eşleştirme kesildi (" + e.getClass().getSimpleName() + ": " + e.getMessage() + "), yeni kimlikle tekrar deneniyor");
                String[] kc = Util.generateClientCert("atvremote" + (System.currentTimeMillis() % 1000));
                persist("certKey", kc[0]);
                persist("certDer", kc[1]);
                Util.sleep(1500);
                try {
                    pair();
                } catch (java.io.EOFException | java.net.SocketException | javax.net.ssl.SSLException e2) {
                    throw new Exception("TV eşleştirmeyi kesti (" + e2.getClass().getSimpleName() + "). TV'de \"Android TV Remote Service\" "
                            + "uygulaması eski olabilir; Philips ise bu TV'yi \"Philips (JointSpace)\" türüyle ekleyin.");
                }
            }
            persist("atvPaired", true);
            setState("connecting");
            Util.sleep(800);
        }
        try {
            openRemote();
        } catch (javax.net.ssl.SSLException e) {
            // TV sertifikamızı artık tanımıyor -> yeniden eşleştir
            persist("atvPaired", false);
            throw new Exception("TV eşleşmeyi tanımıyor. Tekrar bağlanınca yeni kod istenecek.");
        }
    }

    private SSLSocket tls(int port) throws Exception {
        PrivateKey key = Util.loadKey(get("certKey"));
        X509Certificate cert = Util.loadCert(get("certDer"));
        Socket raw = new Socket();
        raw.connect(new InetSocketAddress(host(), port), 5000);
        raw.setTcpNoDelay(true);
        SSLSocket s = (SSLSocket) Util.clientCertFactory(key, cert).createSocket(raw, host(), port, true);
        s.setSoTimeout(10000);
        s.startHandshake();
        return s;
    }

    private static Proto.W pairingMsg(int field, Proto.W body) {
        return new Proto.W().num(1, 2).num(2, STATUS_OK).msg(field, body);
    }

    private static Proto.W encoding() { return new Proto.W().num(1, 3).num(2, 6); } // HEX, 6 hane

    private void pair() throws Exception {
        SSLSocket s;
        try {
            s = tls(6467);
        } catch (Exception e) {
            log("Android TV 6467: " + e.getClass().getSimpleName() + ": " + e.getMessage());
            if (Util.unreachable(e)) throw new UnreachableException(host());
            boolean refused = Util.refused(e);
            if (refused) throw new NetworkFailure("Android TV kumanda servisi kapalı (6467). TV açık mı? TV'de \"Android TV Remote Service\" yüklü ve güncel olmalı. Philips ise \"Philips (JointSpace)\" türünü deneyin.");
            throw new Exception(refused
                    ? "Android TV kumanda servisi kapalı (6467). TV açık mı? TV'de \"Android TV Remote Service\" yüklü ve güncel olmalı. Philips ise \"Philips (JointSpace)\" türünü deneyin."
                    : "Android TV'ye bağlanılamadı (6467): " + Util.netError(e));
        }
        try {
            InputStream in = s.getInputStream();
            OutputStream out = s.getOutputStream();
            out.write(pairingMsg(10, new Proto.W().str(1, "atvremote").str(2, "Akilli Kumanda")).delimited());
            out.flush();
            log("Android TV: eşleştirme isteği gönderildi (TLS " + s.getSession().getProtocol() + ")");
            s.setSoTimeout(15000);
            while (true) {
                Proto.M m = Proto.parse(Proto.readDelimited(in));
                long status = m.num(2, 0);
                if (status != STATUS_OK) {
                    throw new Exception(status == 402 ? "Kod hatalı" : "TV eşleştirmeyi reddetti (" + status + ")");
                }
                if (m.has(11)) { // pairing_request_ack
                    out.write(pairingMsg(20, new Proto.W().msg(1, encoding()).num(3, 1)).delimited());
                    out.flush();
                } else if (m.has(20)) { // pairing_option
                    out.write(pairingMsg(30, new Proto.W().msg(1, encoding()).num(2, 1)).delimited());
                    out.flush();
                } else if (m.has(31)) { // configuration_ack -> TV kodu gösteriyor
                    setState("pairing", "pin", "TV ekranında görünen 6 haneli kodu girin.");
                    s.setSoTimeout(0);
                    byte[] secret = waitForValidPin(s);
                    s.setSoTimeout(15000);
                    out.write(pairingMsg(40, new Proto.W().bytes(1, secret)).delimited());
                    out.flush();
                } else if (m.has(41)) { // secret_ack
                    return;
                }
            }
        } finally {
            waitingPin = false;
            try { s.close(); } catch (Exception ignored) { }
        }
    }

    /** Kullanıcı doğru kodu girene kadar bekler (yanlış kodda TV'ye bir şey göndermeden tekrar sorar). */
    private byte[] waitForValidPin(SSLSocket s) throws Exception {
        pinQueue.clear();
        waitingPin = true;
        X509Certificate client = Util.loadCert(get("certDer"));
        X509Certificate server = (X509Certificate) s.getSession().getPeerCertificates()[0];
        while (true) {
            String code = pinQueue.poll(5, TimeUnit.MINUTES);
            if (code == null) throw new Exception("Kod girilmedi (zaman aşımı)");
            byte[] secret = secretFor(code, (RSAPublicKey) client.getPublicKey(), (RSAPublicKey) server.getPublicKey());
            if (secret != null) { pinResult.put("ok"); return secret; }
            pinResult.put("bad");
        }
    }

    static byte[] secretFor(String code, RSAPublicKey client, RSAPublicKey server) throws Exception {
        code = code.trim().toUpperCase();
        if (!code.matches("[0-9A-F]{6}")) return null;
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        sha.update(Util.unsigned(client.getModulus()));
        sha.update(Util.unsigned(client.getPublicExponent()));
        sha.update(Util.unsigned(server.getModulus()));
        sha.update(Util.unsigned(server.getPublicExponent()));
        byte[] tail = new byte[2];
        tail[0] = (byte) Integer.parseInt(code.substring(2, 4), 16);
        tail[1] = (byte) Integer.parseInt(code.substring(4, 6), 16);
        sha.update(tail);
        byte[] hash = sha.digest();
        int check = Integer.parseInt(code.substring(0, 2), 16);
        return (hash[0] & 0xff) == check ? hash : null;
    }

    @Override
    void submitPin(String pin) throws Exception {
        if (!waitingPin) throw new Exception("Şu an kod beklenmiyor");
        pinResult.clear();
        pinQueue.put(pin);
        String r = pinResult.poll(5, TimeUnit.SECONDS);
        if (!"ok".equals(r)) throw new Exception("Kod hatalı, TV'deki kodu tekrar girin");
        setState("connecting");
    }

    private void openRemote() throws Exception {
        final SSLSocket s = tls(6466);
        s.setSoTimeout(0);
        remoteError = null;
        screenOn = true;
        remote = s;
        remoteOut = s.getOutputStream();
        final InputStream in = s.getInputStream();
        Thread t = new Thread(new Runnable() {
            public void run() {
                try {
                    while (true) { byte[] msg = Proto.readDelimited(in); lastRx = System.currentTimeMillis(); onRemote(Proto.parse(msg)); }
                } catch (Exception e) {
                    if (remote == s) remoteError = e;
                }
                if (remote == s) {
                    remote = null;
                    remoteOut = null;
                    setState("disconnected");
                }
            }
        }, "atv-read");
        t.setDaemon(true);
        t.start();
        // TV yapılandırma mesajı gönderip "hazır" olana kadar bekle
        long end = System.currentTimeMillis() + 8000;
        while (!connected() && remote == s && System.currentTimeMillis() < end) Util.sleep(50);
        if (!connected()) {
            if (remote == s) { try { s.close(); } catch (Exception ignored) { } }
            // TLS 1.3'te TV, tanımadığı sertifikayı el sıkışma bittikten SONRA bir uyarıyla reddeder
            Exception re = remoteError;
            if (re instanceof javax.net.ssl.SSLException && String.valueOf(re.getMessage()).matches("(?is).*alert.*(cert|unknown.ca|access).*"))
                throw (javax.net.ssl.SSLException) re;
            throw new Exception("Android TV yanıt vermedi");
        }
    }

    private synchronized void write(Proto.W msg) throws Exception {
        OutputStream o = remoteOut;
        if (o == null) throw new Exception("TV bağlı değil");
        o.write(msg.delimited());
        o.flush();
    }

    private void onRemote(Proto.M m) throws Exception {
        if (m.has(1)) { // remote_configure
            write(new Proto.W().msg(1, new Proto.W().num(1, 622).msg(2, new Proto.W()
                    .str(1, "Akilli Kumanda").str(2, "Android").num(3, 1).str(4, "1")
                    .str(5, "com.akilli.kumanda").str(6, "1.0.0"))));
            setState("connected");
        } else if (m.has(2)) { // set_active
            write(new Proto.W().msg(2, new Proto.W().num(1, 622)));
        } else if (m.has(8)) { // ping
            write(new Proto.W().msg(9, new Proto.W().num(1, m.msg(8).num(1, 0))));
        } else if (m.has(40)) { // remote_start: ekran açıldı / bekleme moduna geçti
            Proto.M st = m.msg(40);
            screenOn = st != null && st.num(1, 0) != 0;
            log("Android TV ekranı: " + (screenOn ? "açık" : "kapalı"));
        } else if (m.has(50)) { // set_volume_level
            Proto.M v = m.msg(50);
            int max = v.i(6);
            if (max > 0) emit(Util.obj("t", "volume", "volume", Math.round(v.i(7) * 100f / max), "muted", v.i(8) != 0, "readOnly", true));
        } else if (m.has(20)) { // ime_key_inject
            Proto.M st = m.msg(20).msg(2);
            if (st != null) { fieldCounter = st.i(1); if (imeCounter < 0) imeCounter = 0; }
            Proto.M app = m.msg(20).msg(1);
            if (app != null && app.str(12) != null) emit(Util.obj("t", "info", "app", app.str(12)));
        } else if (m.has(21)) { // ime_batch_edit
            Proto.M b = m.msg(21);
            imeCounter = b.i(1);
            fieldCounter = b.i(2);
        } else if (m.has(22)) { // ime_show_request
            Proto.M st = m.msg(22).msg(2);
            if (st != null) {
                fieldCounter = st.i(1);
                if (imeCounter < 0) imeCounter = 0;
                String v = st.str(2);
                emit(Util.obj("t", "ime", "open", true, "text", v == null ? "" : v));
            }
        }
    }

    // ---------- Komutlar ----------
    private void sendKeyCode(int code, int dir) throws Exception {
        write(new Proto.W().msg(10, new Proto.W().num(1, code).num(2, dir)));
    }

    @Override
    void key(String name, String action) throws Exception {
        Integer code = KEYS.get(name);
        if (code == null) throw new Exception("Bilinmeyen tuş: " + name);
        int dir = "Press".equals(action) ? START_LONG : "Release".equals(action) ? END_LONG : SHORT;
        sendKeyCode(code, dir);
    }

    @Override
    void applyText(String next, String prev) throws Exception {
        if (imeCounter >= 0 && fieldCounter >= 0) {
            int len = next.codePointCount(0, next.length());
            write(new Proto.W().msg(21, new Proto.W().num(1, imeCounter).num(2, fieldCounter)
                    .msg(3, new Proto.W().num(1, 1).msg(2, new Proto.W().num(1, len - 1).num(2, len - 1).str(3, next)))));
            return;
        }
        // Yedek yöntem: tuş kodlarıyla yaz
        int[] a = prev.codePoints().toArray(), b = next.codePoints().toArray();
        int i = 0;
        while (i < a.length && i < b.length && a[i] == b[i]) i++;
        for (int d = 0; d < a.length - i; d++) sendKeyCode(KeyEvent.KEYCODE_DEL, SHORT);
        for (int j = i; j < b.length; j++) {
            char ch = Character.toLowerCase((char) b[j]);
            int tr = TR_FROM.indexOf((char) b[j]);
            if (tr >= 0) ch = TR_TO.charAt(tr);
            Integer code = CHAR_KEYS.get(ch);
            if (code == null && ch >= 'a' && ch <= 'z') code = KeyEvent.KEYCODE_A + (ch - 'a');
            if (code == null && ch >= '0' && ch <= '9') code = KeyEvent.KEYCODE_0 + (ch - '0');
            if (code != null) sendKeyCode(code, SHORT);
            Util.sleep(25);
        }
    }

    @Override
    void openUrl(String url) throws Exception {
        String yt = youtubeId(url);
        write(new Proto.W().msg(90, new Proto.W().str(1, yt != null ? "https://www.youtube.com/watch?v=" + yt : url)));
    }

    @Override
    boolean isOn() { return connected() && screenOn; }

    @Override
    void powerOff() throws Exception { sendKeyCode(KeyEvent.KEYCODE_SLEEP, SHORT); }

    @Override
    void powerOn() throws Exception {
        if (connected()) { if (!screenOn) sendKeyCode(KeyEvent.KEYCODE_POWER, SHORT); return; }
        super.powerOn();
    }

    @Override
    void enter() throws Exception { sendKeyCode(KeyEvent.KEYCODE_ENTER, SHORT); }

    @Override
    void launch(String app) throws Exception {
        write(new Proto.W().msg(90, new Proto.W().str(1, APPS.containsKey(app) ? APPS.get(app) : app)));
    }

    @Override
    void disconnect() {
        SSLSocket s = remote;
        remote = null;
        remoteOut = null;
        if (s != null) try { s.close(); } catch (Exception ignored) { }
    }
}
