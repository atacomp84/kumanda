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

    /** Uygulamayı başlatır; body ör. YouTube için "v=VIDEO_ID" */
    static void launch(String appUrl, String name, String body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(appUrl + name).openConnection(java.net.Proxy.NO_PROXY);
        c.setConnectTimeout(3000);
        c.setReadTimeout(6000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        byte[] b = (body == null ? "" : body).getBytes(Util.UTF8);
        c.setRequestProperty("Content-Type", "text/plain; charset=utf-8");
        c.setFixedLengthStreamingMode(b.length);
        OutputStream o = c.getOutputStream();
        o.write(b);
        o.close();
        int code = c.getResponseCode();
        c.disconnect();
        if (code != 200 && code != 201) throw new Exception("TV uygulamayı açmadı (DIAL " + code + ")");
    }
}
