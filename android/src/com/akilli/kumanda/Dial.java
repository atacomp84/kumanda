package com.akilli.kumanda;

import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * DIAL (telefondan "TV'de aç" / YouTube–Netflix yansıtma protokolü). Markanın kendi komut arayüzü uygulama
 * açmaya izin vermese de (ör. Android'siz Philips, birçok Hisense/Vestel/Panasonic) akıllı TV'lerin çoğu
 * YouTube ve Netflix'i bu yolla açar.
 */
final class Dial {
    private Dial() {}

    static final String ST = "urn:dial-multiscreen-org:service:dial:1";

    /** Kumandadaki uygulama kimliği → TV'deki DIAL adı (ilk bulunan kullanılır) */
    static String[] names(String app) {
        if (app == null) return new String[0];
        String a = app.toLowerCase();
        if (a.equals("youtube")) return new String[]{"YouTube"};
        if (a.equals("netflix")) return new String[]{"Netflix"};
        if (a.equals("prime")) return new String[]{"AmazonInstantVideo", "PrimeVideo", "Amazon"};
        if (a.equals("disney")) return new String[]{"DisneyPlus", "Disney+", "Disney"};
        if (a.equals("spotify")) return new String[]{"Spotify", "spotify"};
        return new String[]{app};
    }

    static final String[] BUILTIN = {"youtube", "netflix", "prime", "disney", "spotify"};

    /** TV'nin DIAL uygulama adresini bulur (ör. http://192.168.1.5:56789/apps/); yoksa null */
    static String findAppUrl(String host, int timeoutMs) {
        Set<String> locations = new LinkedHashSet<String>();
        DatagramSocket sock = null;
        try {
            sock = new DatagramSocket();
            sock.setSoTimeout(200);
            byte[] msg = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 1\r\nST: " + ST + "\r\n\r\n").getBytes(Util.UTF8);
            InetAddress tv = InetAddress.getByName(host);
            InetAddress group = InetAddress.getByName("239.255.255.250");
            for (int i = 0; i < 2; i++) {
                try { sock.send(new DatagramPacket(msg, msg.length, tv, 1900)); } catch (Exception ignored) { }
                try { sock.send(new DatagramPacket(msg, msg.length, group, 1900)); } catch (Exception ignored) { }
                Util.sleep(80);
            }
            long end = System.currentTimeMillis() + timeoutMs;
            byte[] buf = new byte[4096];
            while (System.currentTimeMillis() < end) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                try { sock.receive(p); } catch (SocketTimeoutException e) { if (!locations.isEmpty()) break; continue; }
                if (!host.equals(p.getAddress().getHostAddress())) continue;
                String text = new String(p.getData(), 0, p.getLength(), Util.UTF8);
                for (String line : text.split("\r?\n")) {
                    int i = line.indexOf(':');
                    if (i > 0 && line.substring(0, i).trim().equalsIgnoreCase("location")) locations.add(line.substring(i + 1).trim());
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (sock != null) sock.close();
        }
        for (String loc : locations) {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(loc).openConnection(java.net.Proxy.NO_PROXY);
                c.setConnectTimeout(2000);
                c.setReadTimeout(2000);
                c.getResponseCode();
                String u = c.getHeaderField("Application-URL");
                if (u == null) u = c.getHeaderField("application-url");
                c.disconnect();
                if (u != null && !u.trim().isEmpty()) {
                    u = u.trim();
                    return u.endsWith("/") ? u : u + "/";
                }
            } catch (Exception ignored) { }
        }
        return null;
    }

    /** TV'de bu uygulamanın DIAL adı (yoksa null) */
    static String resolve(String appUrl, String app) {
        for (String n : names(app)) {
            try {
                Util.Resp r = Util.http("GET", appUrl + n, null, null, 2000);
                if (r.code == 200) return n;
            } catch (Exception ignored) { }
        }
        return null;
    }

    /** TV'de bulunan yerleşik uygulamalar (youtube, netflix…) */
    static List<String> available(String appUrl) {
        List<String> out = new ArrayList<String>();
        for (String a : BUILTIN) if (resolve(appUrl, a) != null) out.add(a);
        return out;
    }

    /**
     * Uygulamayı başlatır; body ör. YouTube için "v=VIDEO_ID". TV reddederse (403) uygulamanın kendi telefon
     * uygulamasının gönderdiği biçimde (Origin + eşleştirme kodu) tekrar dener. Dönen değer: işe yarayan yol.
     */
    static String launch(String appUrl, String name, String body) throws Exception {
        String b = body == null ? "" : body;
        int code = post(appUrl + name, b, null);
        if (code == 200 || code == 201) return "düz";
        if (code == 403 || code == 400 || code == 401) {
            List<String[]> tries = new ArrayList<String[]>();
            if (name.equalsIgnoreCase("YouTube")) {
                String pc = "pairingCode=" + java.util.UUID.randomUUID() + "&theme=cl";
                String full = b.isEmpty() ? pc : pc + "&" + b + "&t=0";
                tries.add(new String[]{"https://www.youtube.com", b});
                tries.add(new String[]{"https://www.youtube.com", full});
                tries.add(new String[]{"package:com.google.android.youtube", full});
                tries.add(new String[]{"package:com.google.android.youtube", b});
                tries.add(new String[]{null, full});
            } else {
                String host = name.toLowerCase().replace("+", "plus");
                if (host.equals("amazoninstantvideo")) host = "amazon";
                tries.add(new String[]{"https://www." + host + ".com", b});
            }
            for (String[] t : tries) {
                int c = post(appUrl + name, t[1], t[0]);
                if (c == 200 || c == 201) return "Origin=" + t[0] + (t[1].equals(b) ? "" : ", eşleştirme kodlu");
                code = c;
            }
        }
        throw new Exception("TV uygulamayı açmadı (DIAL " + code + ")");
    }

    /** Ham HTTP POST: HttpURLConnection "Origin" başlığını gönderemiyor, boş gövdeye de kendi Content-Type'ını ekliyor */
    private static int post(String url, String body, String origin) throws Exception {
        URL u = new URL(url);
        int port = u.getPort() > 0 ? u.getPort() : 80;
        byte[] b = body.getBytes(Util.UTF8);
        StringBuilder h = new StringBuilder();
        h.append("POST ").append(u.getFile().isEmpty() ? "/" : u.getFile()).append(" HTTP/1.1\r\n");
        h.append("Host: ").append(u.getHost()).append(':').append(port).append("\r\n");
        h.append("User-Agent: Mozilla/5.0 (Linux; Android) AkilliKumanda\r\n");
        if (origin != null) h.append("Origin: ").append(origin).append("\r\n");
        if (b.length > 0) h.append("Content-Type: text/plain; charset=\"utf-8\"\r\n");
        h.append("Content-Length: ").append(b.length).append("\r\nConnection: close\r\n\r\n");
        java.net.Socket so = new java.net.Socket(java.net.Proxy.NO_PROXY);
        try {
            so.connect(new java.net.InetSocketAddress(u.getHost(), port), 3000);
            so.setSoTimeout(6000);
            OutputStream o = so.getOutputStream();
            o.write(h.toString().getBytes(Util.UTF8));
            o.write(b);
            o.flush();
            java.io.InputStream in = so.getInputStream();
            StringBuilder line = new StringBuilder();
            int ch;
            while ((ch = in.read()) >= 0 && ch != '\n') line.append((char) ch);
            String[] parts = line.toString().trim().split(" ");
            if (parts.length < 2) throw new Exception("DIAL: geçersiz yanıt");
            return Integer.parseInt(parts[1]);
        } finally {
            try { so.close(); } catch (Exception ignored) { }
        }
    }
}
