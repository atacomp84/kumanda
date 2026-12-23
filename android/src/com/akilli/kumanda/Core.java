package com.akilli.kumanda;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Uygulamanın beyni: arayüzden gelen JSON mesajlarını işler, TV sürücülerini yönetir.
 * (Önceki Node.js sunucusunun telefon içinde çalışan karşılığı.)
 */
final class Core {
    interface Host {
        void emit(String json);
        String load();
        void save(String json);
        /** Android TV'leri mDNS ile bul (Android'de NsdManager) */
        List<JSONObject> mdns(int timeoutMs);
    }

    static final Map<String, String> LABELS = new LinkedHashMap<String, String>();
    static {
        LABELS.put("samsung", "Samsung (Tizen)");
        LABELS.put("lg", "LG (webOS)");
        LABELS.put("androidtv", "Android TV / Google TV");
        LABELS.put("roku", "Roku");
        LABELS.put("sony", "Sony Bravia (IP kontrol)");
        LABELS.put("philips", "Philips (JointSpace)");
    }

    private final Host host;
    private JSONArray devices;
    private final Map<String, Live> live = new HashMap<String, Live>();
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private final ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor();

    final class Live {
        final Driver driver;
        final ExecutorService queue = Executors.newSingleThreadExecutor();
        String kind, message;
        String text = "";
        String pendingText;
        boolean textBusy;
        /** Açma sinyalinden sonra TV açılırken hata göstermeden yeniden dene (bu ana kadar) */
        volatile long wakeUntil = 0;
        /** Kullanıcı TV'yi bu uygulamadan kapattı: "Kapalı" göster, boşuna bağlanmaya çalışma */
        volatile long offAt = 0, lastOffTry = 0;
        /** Ardışık başarısız bağlanma sayısı ve bir sonraki otomatik deneme zamanı (gittikçe seyrekleşir) */
        volatile int fails = 0;
        volatile long nextTry = 0;
        Live(Driver d) { driver = d; }
    }

    Core(Host host) {
        this.host = host;
        try { devices = new JSONArray(host.load() == null ? "[]" : host.load()); } catch (Exception e) { devices = new JSONArray(); }
        timer.scheduleWithFixedDelay(new Runnable() { public void run() { autoConnect(); } }, 1, 6, TimeUnit.SECONDS);
    }

    // ---------- Tanılama günlüğü (son 150 satır) ----------
    private final java.util.ArrayDeque<String> diag = new java.util.ArrayDeque<String>();

    void log(String line) {
        String ts = new java.text.SimpleDateFormat("HH:mm:ss").format(new java.util.Date());
        synchronized (diag) {
            diag.addLast(ts + "  " + line);
            while (diag.size() > 150) diag.removeFirst();
        }
    }

    String diagText() {
        synchronized (diag) {
            StringBuilder b = new StringBuilder();
            for (String s : diag) b.append(s).append('\n');
            return b.toString();
        }
    }

    // ---------- Cihaz deposu ----------
    synchronized JSONObject device(String id) {
        for (int i = 0; i < devices.length(); i++) {
            JSONObject d = devices.optJSONObject(i);
            if (d != null && id.equals(Util.s(d, "id"))) return d;
        }
        return null;
    }

    private synchronized List<JSONObject> all() {
        List<JSONObject> l = new ArrayList<JSONObject>();
        for (int i = 0; i < devices.length(); i++) l.add(devices.optJSONObject(i));
        return l;
    }

    private synchronized void saveDevices() { host.save(devices.toString()); }

    synchronized void persist(Driver d, String k, Object v) {
        try { d.dev.put(k, v == null ? JSONObject.NULL : v); } catch (Exception ignored) { }
        saveDevices();
        sendDevices();
    }

    private boolean paired(JSONObject d) {
        String t = Util.s(d, "type");
        return "roku".equals(t) || Util.s(d, "token") != null || Util.s(d, "clientKey") != null
                || "true".equals(Util.s(d, "atvPaired")) || Util.s(d, "psk") != null || Util.s(d, "phPass") != null
                || "true".equals(Util.s(d, "phNoPair")) || "true".equals(Util.s(d, "samAllowed"));
    }

    private JSONObject pub(JSONObject d) {
        String id = Util.s(d, "id"), type = Util.s(d, "type");
        Live l;
        synchronized (this) { l = live.get(id); }
        JSONObject status = l == null ? Util.obj("state", "disconnected")
                : Util.obj("state", l.driver.state, "message", l.message, "pair", l.kind == null ? null : Util.obj("kind", l.kind, "message", l.message));
        return Util.obj("id", id, "name", Util.s(d, "name"), "host", Util.s(d, "host"), "type", type,
                "typeLabel", LABELS.get(type), "mac", Util.s(d, "mac"), "paired", paired(d),
                "pointer", "lg".equals(type), "caps", capsFor(d), "status", status);
    }

    /** Cihaza göre yetenekler: türün yetenekleri + bağlanınca TV'nin kendisinden öğrenilenler */
    static JSONObject capsFor(JSONObject d) {
        JSONObject c = capsFor(Util.s(d, "type"));
        try {
            c.put("launch", true); // ana ekrandaki YouTube/Netflix… düğmeleri
            c.put("text", !"philips".equals(Util.s(d, "type"))); // JointSpace yazı gönderemez
            if ("true".equals(Util.s(d, "noApps"))) {
                // Markanın arayüzü uygulama açmıyor: yalnızca DIAL ile açılabilenler gösterilir
                String da = Util.s(d, "dialApps");
                JSONArray la = new JSONArray();
                if (da != null) for (String x : da.split(",")) if (!x.isEmpty()) la.put(x);
                c.put("apps", false); c.put("launch", la.length() > 0); c.put("launchApps", la);
            }
        } catch (Exception ignored) { }
        return c;
    }

    /** Arayüzün hangi düğmeleri göstereceğini belirler */
    static JSONObject capsFor(String type) {
        if ("lg".equals(type)) return Util.obj("volume", true, "inputs", true, "apps", true, "channels", true, "url", true);
        if ("sony".equals(type)) return Util.obj("volume", true, "inputs", true, "apps", true);
        if ("philips".equals(type)) return Util.obj("volume", true, "apps", true);
        if ("roku".equals(type)) return Util.obj("apps", true, "url", true);
        if ("androidtv".equals(type)) return Util.obj("url", true);
        if ("samsung".equals(type)) return Util.obj("url", true);
        return new JSONObject();
    }

    private JSONObject devicesMsg() {
        JSONArray a = new JSONArray();
        for (JSONObject d : all()) a.put(pub(d));
        return Util.obj("t", "devices", "devices", a);
    }

    void sendDevices() { host.emit(devicesMsg().toString()); }

    // ---------- Sürücü olayları ----------
    void onStatus(final Driver d, String state, String kind, String message) {
        final String id = Util.s(d.dev, "id");
        synchronized (this) {
            Live l = live.get(id);
            if (l != null && l.driver == d) {
                long now = System.currentTimeMillis();
                if ("connected".equals(state)) {
                    l.wakeUntil = 0; l.offAt = 0;
                    final String rv = Util.s(d.dev, "restoreVol");
                    if (rv != null) {
                        pool.submit(new Runnable() {
                            public void run() {
                                try {
                                    Util.sleep(1500);
                                    d.setVolume(Integer.parseInt(rv));
                                    persist(d, "restoreVol", null);
                                    log("uyku zamanlayıcısından önceki ses seviyesi geri yüklendi: " + rv);
                                } catch (Exception e) { log("ses geri yüklenemedi: " + e.getMessage()); }
                            }
                        });
                    }
                }
                else if (l.wakeUntil > now && ("error".equals(state) || "disconnected".equals(state))) {
                    // TV hâlâ açılıyor: hata yerine bekle ve 2 sn sonra tekrar dene
                    if (message != null) log("açılış sırasında: " + message);
                    state = "waking"; kind = null; message = "TV açılıyor…";
                    d.state = "waking";
                    timer.schedule(new Runnable() {
                        public void run() { if ("waking".equals(d.state)) { d.state = "disconnected"; startConnect(id); } }
                    }, 1200, TimeUnit.MILLISECONDS);
                } else if (l.wakeUntil > now && "connecting".equals(state)) {
                    state = "waking"; message = "TV açılıyor…"; // sürücü durumu "connecting" kalır
                } else if (l.offAt > 0 && ("error".equals(state) || "disconnected".equals(state))) {
                    state = "off"; kind = null; message = null;
                    d.state = "off";
                } else if (l.offAt > 0 && "connecting".equals(state)) {
                    state = "off"; message = null; // kapalı TV'yi sessizce yokluyoruz
                } else if (l.wakeUntil > 0 && l.wakeUntil <= now && "error".equals(state)) {
                    l.wakeUntil = 0;
                    message = "TV açılmadı. TV'de Ayarlar → Genel → Mobil TV Açık ayarı açık mı? " + (message == null ? "" : "(" + message + ")");
                }
                l.kind = kind; l.message = message;
            }
        }
        log("durum: " + state + (message != null ? " — " + message : ""));
        JSONObject m = Util.obj("t", "status", "id", id, "state", state, "message", message);
        if (kind != null) { try { m.put("pair", Util.obj("kind", kind, "message", message)); } catch (Exception ignored) { } }
        host.emit(m.toString());
    }

    void emitFor(Driver d, JSONObject o) {
        try {
            o.put("id", Util.s(d.dev, "id"));
            if ("ime".equals(o.optString("t")) && o.has("text")) {
                synchronized (this) { Live l = live.get(Util.s(d.dev, "id")); if (l != null) l.text = o.optString("text"); }
            }
        } catch (Exception ignored) { }
        host.emit(o.toString());
    }

    // ---------- Sürücü yönetimi ----------
    private synchronized Live ensure(String id) throws Exception {
        Live l = live.get(id);
        if (l != null) return l;
        JSONObject dev = device(id);
        if (dev == null) throw new Exception("Cihaz bulunamadı");
        String t = Util.s(dev, "type");
        Driver d;
        if ("samsung".equals(t)) d = new SamsungDriver(this, dev);
        else if ("lg".equals(t)) d = new LgDriver(this, dev);
        else if ("androidtv".equals(t)) d = new AndroidTvDriver(this, dev);
        else if ("roku".equals(t)) d = new RokuDriver(this, dev);
        else if ("sony".equals(t)) d = new SonyDriver(this, dev);
        else if ("philips".equals(t)) d = new PhilipsDriver(this, dev);
        else throw new Exception("Desteklenmeyen tür: " + t);
        l = new Live(d);
        live.put(id, l);
        return l;
    }

    private synchronized void drop(String id) {
        Live l = live.remove(id);
        if (l != null) { l.driver.disconnect(); l.queue.shutdownNow(); }
    }

    void startConnect(String id) {
        final Live l;
        try { l = ensure(id); } catch (Exception e) { return; }
        String st = l.driver.state;
        if ("connected".equals(st) || "connecting".equals(st) || "pairing".equals(st)) return;
        l.driver.state = "connecting";
        log("bağlanılıyor: " + Util.s(l.driver.dev, "type") + " " + l.driver.host());
        pool.submit(new Runnable() {
            public void run() {
                try {
                    l.driver.connect();
                    l.fails = 0; l.nextTry = 0;
                } catch (Throwable e) {
                    // HTTP ile konuşan TV'ler (Roku, Sony, Philips): ham ağ hatası yerine açıklama göster, TV'yi ağda ara
                    if (!(e instanceof NetworkFailure) && Util.connectFailed(e)) e = new UnreachableException(l.driver.host());
                    // Ulaşılamayan TV'yi her 6 sn'de bir değil, 6 → 12 → 24 → 48 → 90 sn arayla dene
                    l.fails++;
                    l.nextTry = System.currentTimeMillis() + Math.min(90000L, 6000L << Math.min(4, l.fails - 1));
                    if (l.fails <= 2 || l.fails % 5 == 0) log("bağlantı hatası: " + e.getMessage());
                    l.driver.disconnect();
                    l.driver.setState("error", null, e.getMessage() == null ? e.toString() : e.getMessage());
                    if (e instanceof NetworkFailure) relocate(Util.s(l.driver.dev, "id"));
                }
            }
        });
    }

    // ---------- Adresi değişen TV'yi yeniden bul ----------
    private final Map<String, Long> lastRelocate = new HashMap<String, Long>();

    /**
     * Kayıtlı adreste ulaşılamayan TV'yi ağda arar. Önce kalıcı kimliğe (UPnP UUID), yoksa
     * TV'nin ağ adına bakar; tek ve kesin bir eşleşme bulursa kaydı yeni adrese taşır ve bağlanır.
     */
    private final Object relocScanLock = new Object();
    private List<JSONObject> relocScan;
    private long relocScanAt;

    void relocate(final String id) {
        synchronized (lastRelocate) {
            Long t = lastRelocate.get(id);
            if (t != null && System.currentTimeMillis() - t < 45000) return; // sık arama yapma
            lastRelocate.put(id, System.currentTimeMillis());
        }
        pool.submit(new Runnable() {
            public void run() {
                try {
                    JSONObject dev = device(id);
                    if (dev == null) return;
                    String type = Util.s(dev, "type"), oldHost = Util.s(dev, "host"), uuid = Util.s(dev, "uuid");
                    String name = Util.s(dev, "ssdpName") != null ? Util.s(dev, "ssdpName") : Util.s(dev, "name");
                    log("TV ağda aranıyor (eski adres " + oldHost + ")…");
                    List<JSONObject> found;
                    synchronized (relocScanLock) {
                        if (relocScan == null || System.currentTimeMillis() - relocScanAt > 40000) {
                            relocScan = findTvs(3000, 3500, null);
                            relocScanAt = System.currentTimeMillis();
                        }
                        found = relocScan;
                    }
                    java.util.Set<String> taken = new java.util.HashSet<String>();
                    for (JSONObject d : all()) if (!id.equals(Util.s(d, "id"))) taken.add(Util.s(d, "host"));
                    List<JSONObject> byUuid = new ArrayList<JSONObject>(), byName = new ArrayList<JSONObject>(), sameType = new ArrayList<JSONObject>();
                    for (JSONObject f : found) {
                        String h = Util.s(f, "host");
                        if (h == null || h.equals(oldHost) || taken.contains(h) || !type.equals(Util.s(f, "type"))) continue;
                        sameType.add(f);
                        if (uuid != null && uuid.equals(Util.s(f, "uuid"))) byUuid.add(f);
                        else if (uuid == null && name != null && name.equals(Util.s(f, "name"))) byName.add(f);
                    }
                    List<JSONObject> hit = !byUuid.isEmpty() ? byUuid : byName;
                    // Kimliği kayıtlı olmayan (IP ile elle eklenmiş) TV: ağda bu markadan başka kayda ait olmayan tek TV varsa odur
                    if (hit.isEmpty() && uuid == null && sameType.size() == 1) {
                        hit = sameType;
                        log("TV'nin kimliği kayıtlı değildi; ağdaki tek " + LABELS.get(type) + " TV'si eşleştirildi.");
                    }
                    if (hit.size() != 1) {
                        log(hit.isEmpty() ? "TV ağda bulunamadı (kapalı olabilir)." : "Aynı adda birden fazla TV bulundu; adres otomatik değiştirilmedi.");
                        return;
                    }
                    JSONObject f = hit.get(0);
                    String newHost = Util.s(f, "host");
                    log("TV'nin ağ adresi değişmiş: " + oldHost + " → " + newHost + ". Kayıt güncellendi.");
                    Live l;
                    synchronized (Core.this) { l = live.get(id); }
                    patchDevice(id, "host", newHost);
                    patchDevice(id, "dlnaCtl", null);
                    if (Util.s(f, "uuid") != null) patchDevice(id, "uuid", Util.s(f, "uuid"));
                    // Otomatik verilmiş "Marka (eski IP)" adını TV'nin ağdaki adıyla değiştir (kullanıcının verdiği ada dokunma)
                    String curName = Util.s(dev, "name");
                    if (!"true".equals(Util.s(dev, "nameLocked")) && curName != null && curName.endsWith("(" + oldHost + ")")) {
                        patchDevice(id, "name", Util.s(f, "name") != null ? Util.s(f, "name") : LABELS.get(type) + " (" + newHost + ")");
                    }
                    if (Util.s(f, "name") != null) patchDevice(id, "ssdpName", Util.s(f, "name"));
                    sendDevices();
                    if (l != null && !"connected".equals(l.driver.state)) {
                        l.driver.state = "disconnected";
                        startConnect(id);
                    }
                } catch (Throwable e) {
                    log("TV arama hatası: " + e.getMessage());
                }
            }
        });
    }

    /** Uygulama öne geldiğinde: kopan bağlantıları hemen yeniden kur */
    volatile boolean foreground = false;
    /** Arayüzde seçili TV: en sık bu denenir */
    volatile String currentId;
    private volatile long lastAliveCheck = 0;

    void resume() {
        foreground = true;
        pool.submit(new Runnable() { public void run() { checkAlive(); autoConnect(true); } });
    }

    void pause() { foreground = false; }

    /** "Bağlı" görünen ama aslında kopmuş bağlantıları bulup hemen yeniden kurar */
    void checkAlive() {
        lastAliveCheck = System.currentTimeMillis();
        List<Live> ls;
        synchronized (this) { ls = new ArrayList<Live>(live.values()); }
        for (final Live l : ls) {
            if (!l.driver.connected()) continue;
            pool.submit(new Runnable() {
                public void run() {
                    long t = System.currentTimeMillis();
                    if (l.driver.alive(1500)) return;
                    log("bağlantı kopmuş (" + (System.currentTimeMillis() - t) + " ms yoklama), hemen yeniden bağlanılıyor");
                    l.driver.disconnect();
                    l.driver.state = "disconnected";
                    startConnect(Util.s(l.driver.dev, "id"));
                }
            });
        }
    }

    private void autoConnect() { autoConnect(false); }

    void markWaking(String id) {
        Live l;
        synchronized (this) { l = live.get(id); }
        if (l == null) return;
        l.offAt = 0;
        l.wakeUntil = System.currentTimeMillis() + 90000;
        if (!l.driver.connected()) {
            final Driver d = l.driver;
            d.setState("waking", null, "TV açılıyor…");
            final String fid = id;
            timer.schedule(new Runnable() {
                public void run() { if ("waking".equals(d.state)) { d.state = "disconnected"; startConnect(fid); } }
            }, 3, TimeUnit.SECONDS);
        }
    }

    void markOff(String id) {
        Live l;
        synchronized (this) { l = live.get(id); }
        if (l == null) return;
        l.wakeUntil = 0;
        l.offAt = System.currentTimeMillis();
        l.lastOffTry = l.offAt;
    }

    private void autoConnect(boolean force) {
        // Uygulama açıkken ~25 sn'de bir bağlantıyı yokla (kopukluk tuşa basmadan fark edilsin)
        if (!force && foreground && System.currentTimeMillis() - lastAliveCheck > 25000) checkAlive();
        try {
            for (JSONObject d : all()) {
                if (!paired(d)) continue;
                String id = Util.s(d, "id");
                Live l;
                synchronized (this) { l = live.get(id); }
                if (l == null || "disconnected".equals(l.driver.state) || "error".equals(l.driver.state)) {
                    // Seçili olmayan TV'ler ve art arda bağlanamayanlar daha seyrek denenir; uygulama öne gelince hemen
                    if (l != null && !force && System.currentTimeMillis() < l.nextTry) continue;
                    if (l != null && !force && !id.equals(currentId) && l.fails > 0 && System.currentTimeMillis() < l.nextTry + 60000) continue;
                    if (l != null) l.driver.state = "disconnected";
                    startConnect(id);
                } else if ("off".equals(l.driver.state)) {
                    // Kapalı TV başka kumandayla açılmış olabilir: uygulama öne gelince veya dakikada bir yokla
                    long now = System.currentTimeMillis();
                    if (force || now - l.lastOffTry > 60000) {
                        l.lastOffTry = now;
                        l.driver.state = "disconnected";
                        startConnect(id);
                    }
                }
            }
        } catch (Throwable ignored) { }
    }

    // ---------- Mesaj işleme ----------
    void handle(String raw) {
        final JSONObject msg;
        try { msg = new JSONObject(raw); } catch (Exception e) { return; }
        final String t = msg.optString("t");
        final Object rid = msg.opt("rid");
        final String id = Util.s(msg, "id");
        Runnable job = new Runnable() {
            public void run() {
                try {
                    JSONObject res;
                    try {
                        res = exec(t, msg, id);
                    } catch (Exception first) {
                        // Bağlantı kopmuşsa (telefon uykudan döndü vb.) yeniden bağlanıp bir kez daha dene
                        Live l;
                        synchronized (Core.this) { l = id == null ? null : live.get(id); }
                        boolean deviceOp = "key".equals(t) || "text".equals(t) || "enter".equals(t) || "launch".equals(t);
                        if (deviceOp && l != null && l.driver.connected() && Util.connectFailed(first)) {
                            // Sürekli bağlantısı olmayan TV (HTTP) artık yanıt vermiyor: "bağlı" görünmesin
                            l.driver.disconnect();
                            l.driver.setState("disconnected");
                        }
                        if (!deviceOp || l == null || l.driver.connected()) throw first;
                        if ("error".equals(l.driver.state)) l.driver.state = "disconnected";
                        res = exec(t, msg, id);
                    }
                    if (res == null) res = Util.obj("t", "ok");
                    if (rid != null) res.put("rid", rid);
                    host.emit(res.toString());
                } catch (Throwable e) {
                    String m = e.getMessage() == null ? e.toString() : e.getMessage();
                    log("HATA " + t + ": " + m);
                    host.emit(Util.obj("t", "error", "rid", rid, "message", m).toString());
                }
            }
        };
        List<String> deviceOps = Arrays.asList("key", "text", "enter", "launch", "pointer", "volumeSet", "muteSet");
        if (deviceOps.contains(t) && id != null) {
            try { ensure(id).queue.submit(job); } catch (Exception e) { pool.submit(job); }
        } else {
            pool.submit(job);
        }
    }

    private JSONObject exec(String t, JSONObject m, String id) throws Exception {
        if ("list".equals(t)) return devicesMsg();
        if ("diag".equals(t)) return Util.obj("t", "diag", "text", diagText());
        if ("discover".equals(t)) return discover();
        if ("add".equals(t)) {
            JSONObject r = add(Util.s(m, "host"), Util.s(m, "type"), Util.s(m, "name"));
            String uuid = Util.s(m, "uuid");
            if (uuid != null) patchDevice(r.getString("id"), "uuid", uuid);
            if (Util.s(m, "name") != null) patchDevice(r.getString("id"), "ssdpName", Util.s(m, "name"));
            return r;
        }
        if ("connect".equals(t)) {
            Live l = ensure(id);
            l.fails = 0; l.nextTry = 0; // kullanıcı istedi: hemen dene
            if ("error".equals(l.driver.state) || "off".equals(l.driver.state)) l.driver.state = "disconnected";
            startConnect(id);
            return null;
        }
        if ("pin".equals(t)) { ensure(id).driver.submitPin(Util.s(m, "pin")); return null; }
        if ("remove".equals(t)) {
            drop(id);
            synchronized (this) {
                for (int i = 0; i < devices.length(); i++) if (id.equals(Util.s(devices.optJSONObject(i), "id"))) { devices.remove(i); break; }
                saveDevices();
            }
            sendDevices();
            return null;
        }
        if ("rename".equals(t)) {
            JSONObject d = device(id);
            synchronized (this) { d.put("name", Util.s(m, "name")); d.put("nameLocked", true); saveDevices(); }
            sendDevices();
            return null;
        }
        if ("setMac".equals(t)) {
            JSONObject d = device(id);
            synchronized (this) { d.put("mac", m.isNull("mac") ? JSONObject.NULL : m.optString("mac")); saveDevices(); }
            sendDevices();
            return null;
        }
        if ("unpair".equals(t)) {
            drop(id);
            JSONObject d = device(id);
            synchronized (this) {
                for (String k : new String[]{"token", "clientKey", "certKey", "certDer", "psk", "phPass", "phUser", "lgPermVer", "samAllowed"}) d.put(k, JSONObject.NULL);
                d.put("atvPaired", false);
                saveDevices();
            }
            sendDevices();
            return null;
        }
        if ("textReset".equals(t)) {
            Live l = ensure(id);
            synchronized (this) { l.text = m.optString("text", ""); }
            JSONObject k = l.driver.connected() ? l.driver.keyboardOpened() : null;
            if (k == null) return null;
            k.put("t", "kbdState");
            return k;
        }

        if ("scenario".equals(t)) { runSteps(id, m.getJSONArray("steps")); return null; }

        Live l = ensure(id);
        Driver d = l.driver;
        if ("key".equals(t)) {
            String key = Util.s(m, "key");
            if ("POWER".equals(key)) {
                if (d.connected() && d.isOn()) { markOff(id); d.powerOff(); log("güç: kapat"); }
                else { d.powerOn(); markWaking(id); log("güç: aç"); }
                return null;
            }
            requireConnected(l);
            d.key(key, Util.s(m, "action"));
            return null;
        }
        requireConnected(l);
        if ("text".equals(t)) {
            String next = m.optString("text", "");
            String prev;
            synchronized (this) { prev = l.text; l.text = next; }
            if (!next.equals(prev)) d.applyText(next, prev);
            return null;
        }
        if ("enter".equals(t)) { d.enter(); synchronized (this) { l.text = ""; } return null; }
        if ("launch".equals(t)) {
            String app = Util.s(m, "app");
            if ("true".equals(Util.s(d.dev, "noApps"))) { d.dialLaunch(app, null); return null; }
            try { d.launch(app); }
            catch (Exception e) { try { d.dialLaunch(app, null); } catch (Exception e2) { throw e; } } // yedek yol: DIAL
            return null;
        }
        if ("pointer".equals(t)) { d.pointer(Util.s(m, "action"), m.optDouble("dx", 0), m.optDouble("dy", 0)); return null; }
        if ("volumeGet".equals(t)) { JSONObject v = d.volume(); v.put("t", "volume"); v.put("id", id); return v; }
        if ("volumeSet".equals(t)) { d.setVolume(m.optInt("volume", 0)); return null; }
        if ("muteSet".equals(t)) { d.setMute(m.optBoolean("mute", false)); return null; }
        if ("lists".equals(t)) {
            JSONArray in = new JSONArray(), ap = new JSONArray();
            try { in = d.inputs(); } catch (Exception ignored) { }
            try { ap = d.apps(); } catch (Exception ignored) { }
            return Util.obj("t", "lists", "inputs", in, "apps", ap);
        }
        if ("switchInput".equals(t)) { d.switchInput(Util.s(m, "input")); return null; }
        if ("channels".equals(t)) return Util.obj("t", "channels", "items", d.channels());
        if ("openChannel".equals(t)) { d.openChannel(Util.s(m, "channel")); return null; }
        if ("openUrl".equals(t)) {
            String url = Util.s(m, "url");
            try { d.openUrl(url); }
            catch (Exception e) {
                String yt = Driver.youtubeId(url); // YouTube bağlantısı: DIAL ile TV'nin YouTube'unda aç
                if (yt == null) throw e;
                try { d.dialLaunch("youtube", "v=" + yt); } catch (Exception e2) { throw e; }
            }
            return null;
        }
        if ("castStop".equals(t)) { d.stopMedia(); return null; }
        throw new Exception("Bilinmeyen komut: " + t);
    }

    /** Zamanlayıcı: gerekirse bağlanıp TV'yi kapatır. TV zaten kapalıysa (bağlanılamıyorsa) hiçbir şey yapmaz. */
    void powerOffNow(String id) throws Exception {
        Live l = ensure(id);
        if ("error".equals(l.driver.state)) l.driver.state = "disconnected";
        requireConnected(l);
        markOff(id);
        l.driver.powerOff();
    }

    final MediaServer media = new MediaServer(this);

    /** Cihaz kaydındaki bir alanı değiştirip diske yazar (null = sil) */
    void patchDevice(String id, String k, Object v) {
        synchronized (this) {
            JSONObject d = device(id);
            if (d == null) return;
            try { if (v == null) d.remove(k); else d.put(k, v); } catch (Exception ignored) { }
            saveDevices();
        }
    }

    /** Telefondaki dosyayı TV'de açar */
    void castNow(String id, MediaServer.Source src) throws Exception {
        Live l = ensure(id);
        if ("error".equals(l.driver.state) || "off".equals(l.driver.state)) l.driver.state = "disconnected";
        requireConnected(l);
        String url = media.publish(src, l.driver.host());
        log("medya: " + src.name() + " (" + src.mime() + ", " + (src.length() / 1024) + " KB) → " + url);
        l.driver.playMedia(url, src.mime(), src.name());
    }

    interface StillSet { boolean ok(); }

    /**
     * Uyku zamanlayıcısı: "at" anına kadar sesi yavaş yavaş kısar. Eski ses kaydedilir, bir sonraki bağlanışta geri gelir.
     * İptal edilirse sesi hemen geri verir ve false döner.
     */
    boolean fadeVolume(String id, long at, StillSet still) {
        int start = volumeNow(id);
        log("zamanlayıcı: ses kısılıyor (başlangıç " + (start >= 0 ? String.valueOf(start) : "bilinmiyor, tuşla") + ")");
        if (start > 0) patchDevice(id, "restoreVol", start);
        long begin = System.currentTimeMillis(), total = Math.max(1, at - begin);
        int lastSet = start;
        while (System.currentTimeMillis() < at - 3000) {
            if (!still.ok()) {
                log("zamanlayıcı iptal edildi, ses geri yükleniyor");
                if (start > 0) { try { setVolumeNow(id, start); } catch (Exception ignored) { } patchDevice(id, "restoreVol", null); }
                return false;
            }
            long left = at - System.currentTimeMillis();
            try {
                if (start > 0) {
                    int v = (int) Math.round(start * Math.max(0, left) / (double) total);
                    if (v < lastSet) { setVolumeNow(id, v); lastSet = v; log("zamanlayıcı: ses " + v); }
                } else {
                    keyNow(id, "VOL_DOWN"); // ses seviyesini bildirmeyen TV'ler: tuşla kıs
                }
            } catch (Exception e) { log("zamanlayıcı ses adımı: " + e.getMessage()); }
            long step = start > 0 ? Math.max(500, Math.min(20000, total / Math.max(1, start))) : 15000;
            Util.sleep(Math.min(step, Math.max(200, at - 3000 - System.currentTimeMillis())));
        }
        if (start > 0 && lastSet > 0) { try { setVolumeNow(id, 0); log("zamanlayıcı: ses 0"); } catch (Exception ignored) { } }
        return true;
    }

    /** Ses seviyesi (0-100) ya da TV bildirmiyorsa -1 */
    int volumeNow(String id) {
        try {
            Live l = ensure(id);
            requireConnected(l);
            return l.driver.volume().optInt("volume", -1);
        } catch (Exception e) {
            return -1;
        }
    }

    void setVolumeNow(String id, int v) throws Exception {
        Live l = ensure(id);
        requireConnected(l);
        l.driver.setVolume(v);
    }

    void keyNow(String id, String key) throws Exception {
        Live l = ensure(id);
        if ("error".equals(l.driver.state)) l.driver.state = "disconnected";
        requireConnected(l);
        l.driver.key(key, null);
    }

    void powerOnNow(String id) throws Exception {
        Live l = ensure(id);
        if (l.driver.connected() && l.driver.isOn()) return;
        l.driver.powerOn();
        markWaking(id);
    }

    /** Kısayol: TV açıksa kapatır, kapalıysa açar */
    void toggleNow(String id) throws Exception {
        Live l = ensure(id);
        if ("error".equals(l.driver.state)) l.driver.state = "disconnected";
        boolean on = l.driver.connected();
        if (!on) { try { requireConnected(l); on = true; } catch (Exception e) { on = false; } }
        if (on) on = l.driver.isOn();
        if (on) { markOff(id); l.driver.powerOff(); } else { l.driver.powerOn(); markWaking(id); }
    }

    private void waitConnected(Live l, String id, int ms) throws Exception {
        long end = System.currentTimeMillis() + ms;
        while (System.currentTimeMillis() < end) {
            if (l.driver.connected()) return;
            String st = l.driver.state;
            if ("error".equals(st)) l.driver.state = "disconnected";
            if (!"connecting".equals(st) && !"pairing".equals(st) && !"waking".equals(st)) startConnect(id);
            Util.sleep(700);
        }
        throw new Exception("TV açılmadı veya bağlanılamadı");
    }

    /** Senaryo: adımları sırayla çalıştırır. Adım: {type: on|off|app|volume|input|key|wait, value} */
    void runSteps(String id, JSONArray steps) throws Exception {
        Live l = ensure(id);
        Driver d = l.driver;
        for (int i = 0; i < steps.length(); i++) {
            JSONObject s = steps.getJSONObject(i);
            String type = s.optString("type"), value = Util.s(s, "value");
            if ("wait".equals(type)) { Util.sleep((long) (s.optDouble("value", 1) * 1000)); continue; }
            if ("on".equals(type)) {
                if (d.connected() && !d.isOn()) { d.powerOn(); Util.sleep(4000); continue; }
                if (!d.connected()) {
                    try { waitConnected(l, id, 2500); } catch (Exception e) { d.powerOn(); markWaking(id); waitConnected(l, id, 60000); Util.sleep(3000); }
                }
                continue;
            }
            if (!d.connected()) waitConnected(l, id, 8000);
            if ("off".equals(type)) { markOff(id); d.powerOff(); }
            else if ("app".equals(type)) { d.launch(value); Util.sleep(1500); }
            else if ("volume".equals(type)) d.setVolume(s.optInt("value", 10));
            else if ("input".equals(type)) { d.switchInput(value); Util.sleep(1000); }
            else if ("key".equals(type)) { d.key(value, null); Util.sleep(300); }
        }
    }

    private void requireConnected(Live l) throws Exception {
        if (l.driver.connected()) return;
        String id = Util.s(l.driver.dev, "id");
        startConnect(id);
        // TV açılıyorsa tuşu bekletip TV hazır olunca gönder
        long end = System.currentTimeMillis() + (l.wakeUntil > System.currentTimeMillis() ? 45000 : 6000);
        while (System.currentTimeMillis() < end && !l.driver.connected()) {
            if ("pairing".equals(l.driver.state)) break;
            if ("error".equals(l.driver.state) && l.wakeUntil <= System.currentTimeMillis()) break;
            Util.sleep(100);
        }
        if (!l.driver.connected()) throw new Exception("TV bağlı değil");
    }

    /**
     * Ağdaki TV'leri bulur: ağ taraması + SSDP + mDNS birlikte çalışır, sonuçlar adres başına birleştirilir.
     * Tür önceliği: Android TV (klavye desteği daha iyi) > ağ taraması > SSDP. Ad önceliği: SSDP > mDNS > tarama.
     * onPartial: ağ taraması biter bitmez (SSDP/mDNS beklenmeden) ilk sonuçlarla bir kez çağrılır.
     */
    List<JSONObject> findTvs(int ssdpMs, final int mdnsMs, final Runnable1 onPartial) throws Exception {
        final List<JSONObject>[] mdns = new List[]{null}, scan = new List[]{null};
        Thread mt = new Thread(new Runnable() { public void run() { try { if (mdnsMs > 0) mdns[0] = host.mdns(mdnsMs); } catch (Throwable ignored) { } } });
        Thread st = new Thread(new Runnable() {
            public void run() {
                try {
                    scan[0] = Discovery.scan();
                    if (onPartial != null) onPartial.run(mergeFound(scan[0], null, null));
                } catch (Throwable ignored) { }
            }
        });
        mt.start();
        st.start();
        List<JSONObject> s = Discovery.ssdp(ssdpMs, true);
        mt.join(mdnsMs + 2000);
        st.join(6000);
        List<JSONObject> out = mergeFound(scan[0], s, mdns[0]);
        log("Ağ taraması: " + out.size() + " TV (tarama " + (scan[0] == null ? 0 : scan[0].size()) + ", duyuru " + s.size()
                + ", mDNS " + (mdns[0] == null ? 0 : mdns[0].size()) + ")");
        return out;
    }

    interface Runnable1 { void run(List<JSONObject> items); }

    private static List<JSONObject> mergeFound(List<JSONObject> scan, List<JSONObject> ssdp, List<JSONObject> mdns) throws Exception {
        Map<String, JSONObject> map = new LinkedHashMap<String, JSONObject>();
        for (List<JSONObject> src : new List[]{ssdp, scan, mdns}) {
            if (src == null) continue;
            for (JSONObject d : src) {
                String h = Util.s(d, "host"), type = Util.s(d, "type");
                if (h == null) continue;
                JSONObject prev = map.get(h);
                if (prev == null) { map.put(h, new JSONObject(d.toString())); continue; }
                String pt = Util.s(prev, "type");
                // SSDP'den (ilk kaynak) sonra gelen tarama/mDNS türü daha güvenilir; Android TV her zaman önceliklidir
                if (type != null && !"androidtv".equals(pt)) prev.put("type", type);
                if (Util.s(prev, "name") == null && Util.s(d, "name") != null) prev.put("name", Util.s(d, "name"));
                if (Util.s(prev, "uuid") == null && Util.s(d, "uuid") != null) prev.put("uuid", Util.s(d, "uuid"));
            }
        }
        List<JSONObject> out = new ArrayList<JSONObject>();
        for (JSONObject d : map.values()) {
            String type = Util.s(d, "type");
            if (type == null) continue; // TV olmayan SSDP cihazı (yönlendirici, yazıcı…)
            if (Util.s(d, "name") == null) {
                String base = LABELS.get(type) == null ? null : LABELS.get(type).replaceAll(" [(/].*", "");
                d.put("name", base == null ? Util.s(d, "host") : base.endsWith("TV") ? base : base + " TV");
            }
            out.add(d);
        }
        return out;
    }

    private JSONArray foundItems(List<JSONObject> found) {
        java.util.Set<String> known = new java.util.HashSet<String>();
        for (JSONObject d : all()) known.add(Util.s(d, "host"));
        JSONArray items = new JSONArray();
        for (JSONObject d : found) {
            items.put(Util.obj("host", Util.s(d, "host"), "type", Util.s(d, "type"), "name", Util.s(d, "name"), "uuid", Util.s(d, "uuid"),
                    "typeLabel", LABELS.get(Util.s(d, "type")), "known", known.contains(Util.s(d, "host"))));
        }
        return items;
    }

    private JSONObject discover() throws Exception {
        List<JSONObject> found = findTvs(2500, 3000, new Runnable1() {
            public void run(List<JSONObject> items) {
                // Tarama bitti: SSDP/mDNS'i beklemeden ilk sonuçları arayüze gönder
                if (!items.isEmpty()) host.emit(Util.obj("t", "found", "items", foundItems(items)).toString());
            }
        });
        return Util.obj("t", "discovered", "items", foundItems(found));
    }

    private JSONObject add(String h, String type, String name) throws Exception {
        if (h == null || h.trim().isEmpty()) throw new Exception("IP adresi gerekli");
        h = h.trim();
        if (type == null || "auto".equals(type)) type = Discovery.detectType(h);
        if (type == null) throw new Exception("TV türü algılanamadı. Türü elle seçin.");
        String id;
        synchronized (this) {
            JSONObject existing = null;
            for (JSONObject d : all()) if (h.equals(Util.s(d, "host"))) existing = d;
            if (existing != null) {
                id = Util.s(existing, "id");
                boolean changed = !type.equals(Util.s(existing, "type"));
                if (changed) {
                    drop(id);
                    for (String k : new String[]{"token", "clientKey", "certKey", "certDer", "psk", "samAllowed"}) existing.put(k, JSONObject.NULL);
                    existing.put("atvPaired", false);
                    existing.put("nameLocked", false);
                    existing.put("type", type);
                    existing.put("name", name != null ? name : LABELS.get(type) + " (" + h + ")");
                } else if (name != null && !"true".equals(Util.s(existing, "nameLocked"))) {
                    existing.put("name", name);
                }
            } else {
                id = "tv_" + Long.toString(System.currentTimeMillis(), 36);
                devices.put(Util.obj("id", id, "host", h, "type", type, "name", name != null ? name : LABELS.get(type) + " (" + h + ")"));
            }
            saveDevices();
        }
        sendDevices();
        Live l = ensure(id);
        if ("error".equals(l.driver.state)) l.driver.state = "disconnected";
        startConnect(id);
        return Util.obj("t", "added", "id", id);
    }
}
