package com.akilli.kumanda;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.json.JSONObject;

/**
 * TV keşfi. İki yol birlikte kullanılır:
 * 1) SSDP: TV'nin kendini ağda duyurması (ad ve kimlik buradan gelir).
 * 2) Ağ taraması: telefonun bulunduğu ağdaki tüm adresler TV kumanda bağlantı noktaları için doğrudan yoklanır;
 *    kendini duyurmayan ya da duyurusu yönlendiricide takılan TV'ler de böylece bulunur.
 */
final class Discovery {
    private Discovery() {}

    static String classify(String text) {
        String t = text.toLowerCase();
        if (t.contains("roku")) return "roku";
        if (t.contains("webos") || t.contains("lge")) return "lg";
        if (t.contains("samsung")) return "samsung";
        if (t.contains("sony") && t.contains("scalarwebapi")) return "sony";
        return null;
    }

    /** host -> {host,type,name,location}; yalnızca türü anlaşılan TV'ler */
    static List<JSONObject> ssdp(int timeoutMs) { return ssdp(timeoutMs, false); }

    /** keepUntyped: türü SSDP'den anlaşılamayan cihazlar da (type=null) döner; adları ağ taramasının bulduklarına eklenir */
    static List<JSONObject> ssdp(int timeoutMs, boolean keepUntyped) {
        Map<String, JSONObject> found = new LinkedHashMap<String, JSONObject>();
        DatagramSocket sock = null;
        try {
            sock = new DatagramSocket();
            sock.setSoTimeout(300);
            String[] targets = {"ssdp:all", "roku:ecp", "urn:lge-com:service:webos-second-screen:1",
                    "urn:samsung.com:device:RemoteControlReceiver:1", "urn:schemas-sony-com:service:ScalarWebAPI:1"};
            InetAddress group = InetAddress.getByName("239.255.255.250");
            for (int round = 0; round < 2; round++) {
                for (String st : targets) {
                    byte[] msg = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: " + st + "\r\n\r\n").getBytes(Util.UTF8);
                    sock.send(new DatagramPacket(msg, msg.length, group, 1900));
                }
                Util.sleep(150);
            }
            long end = System.currentTimeMillis() + timeoutMs;
            byte[] buf = new byte[4096];
            while (System.currentTimeMillis() < end) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                try { sock.receive(p); } catch (SocketTimeoutException e) { continue; }
                String text = new String(p.getData(), 0, p.getLength(), Util.UTF8);
                String host = p.getAddress().getHostAddress();
                String location = null;
                for (String line : text.split("\r?\n")) {
                    int i = line.indexOf(':');
                    if (i > 0 && line.substring(0, i).trim().equalsIgnoreCase("location")) location = line.substring(i + 1).trim();
                }
                String type = classify(text);
                JSONObject prev = found.get(host);
                if (prev == null || (Util.s(prev, "type") == null && type != null)) {
                    found.put(host, Util.obj("host", host, "type", type, "location", location));
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (sock != null) sock.close();
        }
        List<JSONObject> out = new ArrayList<JSONObject>();
        for (JSONObject d : found.values()) {
            String loc = Util.s(d, "location");
            if (loc != null) {
                try {
                    String xml = Util.get(loc, 2000).body;
                    String name = Util.between(xml, "<friendlyName>", "</friendlyName>");
                    if (name != null) d.put("name", name.replace("&amp;", "&"));
                    String udn = Util.between(xml, "<UDN>", "</UDN>");
                    if (udn != null) d.put("uuid", udn.trim().replace("uuid:", "").toLowerCase());
                    if (Util.s(d, "type") == null) d.put("type", classify(xml) == null ? JSONObject.NULL : classify(xml));
                } catch (Exception ignored) { }
            }
            if (Util.s(d, "type") != null || keepUntyped) out.add(d);
        }
        return out;
    }

    // ------------------------------------------------------------ ağ taraması
    /** Telefonun Wi-Fi ağındaki (kendi /24 dilimindeki) diğer adresler */
    static List<String> subnetHosts() {
        List<String> out = new ArrayList<String>();
        try {
            byte[] best = null;
            boolean bestWifi = false;
            for (java.util.Enumeration<java.net.NetworkInterface> e = java.net.NetworkInterface.getNetworkInterfaces(); e != null && e.hasMoreElements();) {
                java.net.NetworkInterface ni = e.nextElement();
                String n = ni.getName() == null ? "" : ni.getName().toLowerCase();
                if (!ni.isUp() || ni.isLoopback()) continue;
                // Mobil veri / VPN arayüzleri taranmaz
                if (n.startsWith("rmnet") || n.startsWith("ccmni") || n.startsWith("pdp") || n.startsWith("tun") || n.startsWith("ppp")
                        || n.startsWith("v4-") || n.startsWith("clat") || n.startsWith("dummy") || n.startsWith("p2p")) continue;
                boolean wifi = n.startsWith("wlan") || n.startsWith("eth") || n.startsWith("swlan") || n.startsWith("ap");
                for (java.util.Enumeration<InetAddress> a = ni.getInetAddresses(); a.hasMoreElements();) {
                    InetAddress ia = a.nextElement();
                    if (!(ia instanceof java.net.Inet4Address) || !ia.isSiteLocalAddress()) continue;
                    if (best == null || (wifi && !bestWifi)) { best = ia.getAddress(); bestWifi = wifi; }
                }
            }
            if (best == null) return out;
            String base = (best[0] & 0xff) + "." + (best[1] & 0xff) + "." + (best[2] & 0xff) + ".";
            int self = best[3] & 0xff;
            for (int i = 1; i <= 254; i++) if (i != self) out.add(base + i);
        } catch (Exception ignored) { }
        return out;
    }

    /** Verilen adreslerde tek bir bağlantı noktasını aynı anda yoklar; açık olanların adreslerini döndürür */
    static java.util.Set<String> openOn(List<String> hosts, int[] ports, int waitMs, Map<String, java.util.Set<Integer>> into) {
        java.util.Set<String> hit = new java.util.HashSet<String>();
        java.nio.channels.Selector sel = null;
        List<java.nio.channels.SocketChannel> chans = new ArrayList<java.nio.channels.SocketChannel>();
        try {
            sel = java.nio.channels.Selector.open();
            for (int port : ports) {
                for (String h : hosts) {
                    try {
                        java.nio.channels.SocketChannel c = java.nio.channels.SocketChannel.open();
                        chans.add(c);
                        c.configureBlocking(false);
                        Object[] tag = {h, Integer.valueOf(port)};
                        if (c.connect(new java.net.InetSocketAddress(h, port))) { note(into, hit, h, port); continue; }
                        c.register(sel, java.nio.channels.SelectionKey.OP_CONNECT, tag);
                    } catch (Exception ignored) { } // erişilemeyen adres ya da dosya sınırı: atla
                }
            }
            long end = System.currentTimeMillis() + waitMs;
            while (true) {
                long left = end - System.currentTimeMillis();
                if (left <= 0 || sel.keys().isEmpty()) break;
                sel.select(left);
                for (java.util.Iterator<java.nio.channels.SelectionKey> it = sel.selectedKeys().iterator(); it.hasNext();) {
                    java.nio.channels.SelectionKey k = it.next();
                    it.remove();
                    Object[] tag = (Object[]) k.attachment();
                    try {
                        if (((java.nio.channels.SocketChannel) k.channel()).finishConnect()) note(into, hit, (String) tag[0], (Integer) tag[1]);
                    } catch (Exception ignored) { } // reddedildi / ulaşılamıyor
                    k.cancel();
                }
            }
        } catch (Exception ignored) {
        } finally {
            for (java.nio.channels.SocketChannel c : chans) try { c.close(); } catch (Exception ignored) { }
            if (sel != null) try { sel.close(); } catch (Exception ignored) { }
        }
        return hit;
    }

    private static void note(Map<String, java.util.Set<Integer>> into, java.util.Set<String> hit, String h, int port) {
        hit.add(h);
        java.util.Set<Integer> p = into.get(h);
        if (p == null) { p = new java.util.HashSet<Integer>(); into.put(h, p); }
        p.add(port);
    }

    /** Telefonun ağını tarar: {host,type,name} listesi (yaklaşık 2-3 sn) */
    static List<JSONObject> scan() { return scanHosts(subnetHosts()); }

    static List<JSONObject> scanHosts(List<String> hosts) {
        final List<JSONObject> out = java.util.Collections.synchronizedList(new ArrayList<JSONObject>());
        if (hosts.isEmpty()) return out;
        final Map<String, java.util.Set<Integer>> open = new LinkedHashMap<String, java.util.Set<Integer>>();
        // İlk tur adres çözümlemesini de (ARP) beklediği için daha uzun
        openOn(hosts, new int[]{3000, 8001}, 900, open);
        openOn(hosts, new int[]{6466, 1925}, 500, open);
        openOn(hosts, new int[]{8060, 1926}, 500, open);
        // 80 (Sony IP kontrolü) yalnızca başka TV bağlantı noktası bulunmayan adreslerde anlamlı; hepsinde yoklanır, sonra doğrulanır
        openOn(hosts, new int[]{80}, 450, open);
        List<Thread> ts = new ArrayList<Thread>();
        for (final Map.Entry<String, java.util.Set<Integer>> e : open.entrySet()) {
            Thread t = new Thread(new Runnable() {
                public void run() {
                    try { JSONObject d = identify(e.getKey(), e.getValue()); if (d != null) out.add(d); } catch (Exception ignored) { }
                }
            });
            ts.add(t);
            t.start();
        }
        long end = System.currentTimeMillis() + 1800; // doğrulama en fazla bu kadar bekletir
        for (Thread t : ts) try { t.join(Math.max(1, end - System.currentTimeMillis())); } catch (InterruptedException ignored) { }
        synchronized (out) { return new ArrayList<JSONObject>(out); }
    }

    /** Açık bağlantı noktalarından TV türünü belirler; yanlış eşleşmeyi önlemek için TV'ye özgü bir yanıtla doğrular */
    static JSONObject identify(String h, java.util.Set<Integer> p) {
        if (p.contains(6466)) return Util.obj("host", h, "type", "androidtv", "name", null);
        if (p.contains(8060)) {
            try {
                String xml = Util.get("http://" + h + ":8060/query/device-info", 1200).body;
                if (xml.toLowerCase().contains("roku")) {
                    String n = Util.between(xml, "<user-device-name>", "</user-device-name>");
                    if (n == null || n.isEmpty()) n = Util.between(xml, "<friendly-device-name>", "</friendly-device-name>");
                    return Util.obj("host", h, "type", "roku", "name", n == null || n.isEmpty() ? null : n.replace("&amp;", "&"));
                }
            } catch (Exception ignored) { }
        }
        if (p.contains(8001)) {
            try {
                String body = Util.get("http://" + h + ":8001/api/v2/", 1200).body;
                if (body.toLowerCase().contains("samsung")) {
                    String n = null;
                    try { JSONObject dev = new JSONObject(body).optJSONObject("device"); if (dev != null) n = dev.optString("name", null); } catch (Exception ignored) { }
                    return Util.obj("host", h, "type", "samsung", "name", n == null || n.isEmpty() ? null : n.replace("[TV] ", "").replace("&quot;", "\""));
                }
            } catch (Exception ignored) { }
        }
        if (p.contains(3000) && webSocketAt(h, 3000)) return Util.obj("host", h, "type", "lg", "name", null);
        if (p.contains(1926)) return Util.obj("host", h, "type", "philips", "name", null);
        if (p.contains(1925)) {
            for (int v : new int[]{6, 5, 1}) {
                try {
                    Util.Resp r = Util.get("http://" + h + ":1925/" + v + "/system", 1200);
                    if (r.code == 200 || r.code == 401) {
                        String n = null;
                        try { n = new JSONObject(r.body).optString("name", null); } catch (Exception ignored) { }
                        return Util.obj("host", h, "type", "philips", "name", n == null || n.isEmpty() ? null : "Philips " + n);
                    }
                } catch (Exception ignored) { }
            }
        }
        if (p.contains(80)) {
            try {
                Util.Resp r = Util.http("POST", "http://" + h + "/sony/system", null,
                        "{\"method\":\"getInterfaceInformation\",\"id\":1,\"params\":[],\"version\":\"1.0\"}", 1200);
                if (r.code == 200 && r.body.contains("\"result\"")) {
                    String n = null;
                    try { n = new JSONObject(r.body).getJSONArray("result").getJSONObject(0).optString("modelName", null); } catch (Exception ignored) { }
                    return Util.obj("host", h, "type", "sony", "name", n == null || n.isEmpty() ? null : "Sony " + n);
                }
            } catch (Exception ignored) { }
        }
        return null;
    }

    /** Bağlantı noktası gerçekten bir WebSocket sunucusu mu (LG webOS kumanda servisi)? 3000'i başka programlar da kullanabilir */
    static boolean webSocketAt(String h, int port) {
        java.net.Socket s = new java.net.Socket();
        try {
            s.connect(new java.net.InetSocketAddress(h, port), 1200);
            s.setSoTimeout(1500);
            s.getOutputStream().write(("GET / HTTP/1.1\r\nHost: " + h + ":" + port + "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                    + "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n").getBytes(Util.UTF8));
            byte[] buf = new byte[64];
            int n = s.getInputStream().read(buf);
            return n > 12 && new String(buf, 0, n, Util.UTF8).startsWith("HTTP/1.1 101");
        } catch (Exception e) {
            return false;
        } finally {
            try { s.close(); } catch (Exception ignored) { }
        }
    }

    static String detectType(String host) {
        if (Util.portOpen(host, 8060, 1200)) return "roku";
        if (Util.portOpen(host, 8001, 1200) || Util.portOpen(host, 8002, 1200)) return "samsung";
        if (Util.portOpen(host, 3000, 1200) || Util.portOpen(host, 3001, 1200)) return "lg";
        if (Util.portOpen(host, 6466, 1200) || Util.portOpen(host, 6467, 1200)) return "androidtv";
        if (Util.portOpen(host, 1926, 1200) || Util.portOpen(host, 1925, 1200)) return "philips";
        try {
            Util.Resp r = Util.http("POST", "http://" + host + "/sony/system", null,
                    "{\"method\":\"getInterfaceInformation\",\"id\":1,\"params\":[],\"version\":\"1.0\"}", 1200);
            if (r.code == 200) return "sony";
        } catch (Exception ignored) { }
        return null;
    }
}
