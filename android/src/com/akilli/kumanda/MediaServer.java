package com.akilli.kumanda;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.security.SecureRandom;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Telefondaki bir fotoğraf/videoyu yerel ağda HTTP ile sunar; TV bu adresi açarak oynatır.
 * Video sarma için "Range" isteklerini destekler.
 */
final class MediaServer {
    interface Source {
        String mime();
        long length();
        String name();
        InputStream open() throws Exception;
    }

    private ServerSocket server;
    private final Map<String, Source> items = new ConcurrentHashMap<String, Source>();
    private final SecureRandom rnd = new SecureRandom();
    private final Core core;

    MediaServer(Core core) { this.core = core; }

    private synchronized int port() throws Exception {
        if (server == null || server.isClosed()) {
            server = new ServerSocket();
            server.setReuseAddress(true);
            server.bind(new InetSocketAddress(0));
            final ServerSocket ss = server;
            Thread t = new Thread(new Runnable() {
                public void run() {
                    while (!ss.isClosed()) {
                        try {
                            final Socket c = ss.accept();
                            new Thread(new Runnable() { public void run() { serve(c); } }, "media-conn").start();
                        } catch (Exception e) {
                            if (ss.isClosed()) return;
                        }
                    }
                }
            }, "media-server");
            t.setDaemon(true);
            t.start();
        }
        return server.getLocalPort();
    }

    /** TV'ye ulaşmak için kullanılan yerel IP adresi (telefonun Wi-Fi adresi) */
    static String localIpFor(String tvHost) throws Exception {
        DatagramSocket s = new DatagramSocket();
        try {
            s.connect(InetAddress.getByName(tvHost), 9);
            InetAddress a = s.getLocalAddress();
            if (a == null || a.isAnyLocalAddress()) throw new Exception("Telefonun ağ adresi bulunamadı");
            return a.getHostAddress();
        } finally {
            s.close();
        }
    }

    /** Dosyayı yayınlar ve TV'nin açacağı adresi döner */
    String publish(Source src, String tvHost) throws Exception {
        items.clear(); // aynı anda tek dosya: öncekinin bağlantısı kapanır
        byte[] b = new byte[9];
        rnd.nextBytes(b);
        String token = Util.b64(b).replace('/', '_').replace('+', '-').replace("=", "");
        items.put(token, src);
        String ext = extFor(src.mime());
        return "http://" + localIpFor(tvHost) + ":" + port() + "/m/" + token + "/medya" + ext;
    }

    static String extFor(String mime) {
        if (mime == null) return "";
        if (mime.equals("image/jpeg")) return ".jpg";
        if (mime.equals("image/png")) return ".png";
        if (mime.equals("image/gif")) return ".gif";
        if (mime.equals("image/webp")) return ".webp";
        if (mime.equals("image/heic") || mime.equals("image/heif")) return ".heic";
        if (mime.equals("video/mp4")) return ".mp4";
        if (mime.equals("video/quicktime")) return ".mov";
        if (mime.equals("video/x-matroska")) return ".mkv";
        if (mime.equals("video/webm")) return ".webm";
        if (mime.equals("video/3gpp")) return ".3gp";
        return "";
    }

    private void serve(Socket c) {
        try {
            c.setSoTimeout(30000);
            BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), Util.UTF8));
            String req = r.readLine();
            if (req == null) { c.close(); return; }
            String range = null, line;
            while ((line = r.readLine()) != null && !line.isEmpty()) {
                int i = line.indexOf(':');
                if (i > 0 && line.substring(0, i).trim().equalsIgnoreCase("range")) range = line.substring(i + 1).trim();
            }
            String[] parts = req.split(" ");
            String method = parts[0], path = parts.length > 1 ? parts[1] : "/";
            OutputStream out = c.getOutputStream();
            String token = path.startsWith("/m/") ? path.substring(3).split("/")[0] : "";
            Source src = items.get(token);
            if (src == null) {
                out.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes(Util.UTF8));
                out.close(); c.close(); return;
            }
            long len = src.length();
            long start = 0, end = len - 1;
            boolean partial = false;
            if (range != null && range.startsWith("bytes=") && len > 0) {
                String[] se = range.substring(6).split(",")[0].split("-", -1);
                try {
                    if (!se[0].isEmpty()) start = Long.parseLong(se[0].trim());
                    if (se.length > 1 && !se[1].isEmpty()) end = Math.min(len - 1, Long.parseLong(se[1].trim()));
                    if (se[0].isEmpty() && se.length > 1) { start = len - Long.parseLong(se[1].trim()); end = len - 1; }
                    partial = true;
                } catch (NumberFormatException ignored) { }
            }
            boolean image = src.mime() != null && src.mime().startsWith("image/");
            StringBuilder h = new StringBuilder();
            h.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            h.append("Content-Type: ").append(src.mime() == null ? "application/octet-stream" : src.mime()).append("\r\n");
            if (len >= 0) h.append("Content-Length: ").append(end - start + 1).append("\r\n");
            if (partial) h.append("Content-Range: bytes ").append(start).append('-').append(end).append('/').append(len).append("\r\n");
            h.append("Accept-Ranges: bytes\r\n");
            h.append("transferMode.dlna.org: ").append(image ? "Interactive" : "Streaming").append("\r\n");
            h.append("contentFeatures.dlna.org: DLNA.ORG_OP=01;DLNA.ORG_CI=0;DLNA.ORG_FLAGS=01700000000000000000000000000000\r\n");
            h.append("Connection: close\r\n\r\n");
            out.write(h.toString().getBytes(Util.UTF8));
            if (!"HEAD".equals(method)) {
                InputStream in = src.open();
                try {
                    long skip = start;
                    while (skip > 0) { long n = in.skip(skip); if (n <= 0) break; skip -= n; }
                    long remaining = len >= 0 ? end - start + 1 : Long.MAX_VALUE;
                    byte[] buf = new byte[64 * 1024];
                    while (remaining > 0) {
                        int n = in.read(buf, 0, (int) Math.min(buf.length, remaining));
                        if (n < 0) break;
                        out.write(buf, 0, n);
                        remaining -= n;
                    }
                } finally {
                    in.close();
                }
            }
            out.flush();
            c.close();
        } catch (Exception e) {
            try { c.close(); } catch (Exception ignored) { }
        }
    }
}
