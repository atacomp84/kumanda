package com.akilli.kumanda;

import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.security.SecureRandom;

import javax.net.ssl.SSLSocket;

/** Küçük bir WebSocket istemcisi (ws:// ve kendinden imzalı wss://). */
final class WsClient {
    interface Listener {
        void onText(String text);
        void onClose();
    }

    private final Socket sock;
    private final InputStream in;
    private final OutputStream out;
    private final Listener listener;
    private volatile boolean open = true;
    private volatile long lastRx = System.currentTimeMillis();
    private final SecureRandom rnd = new SecureRandom();

    private WsClient(Socket s, InputStream in, OutputStream out, Listener l) {
        this.sock = s; this.in = in; this.out = out; this.listener = l;
    }

    static WsClient connect(String url, int timeoutMs, Listener l) throws Exception {
        URI u = new URI(url);
        boolean ssl = "wss".equals(u.getScheme());
        int port = u.getPort() > 0 ? u.getPort() : (ssl ? 443 : 80);
        String host = u.getHost();
        Socket raw = new Socket();
        raw.connect(new InetSocketAddress(host, port), timeoutMs);
        raw.setTcpNoDelay(true);
        Socket s = raw;
        if (ssl) {
            SSLSocket ss = (SSLSocket) Util.trustAllFactory().createSocket(raw, host, port, true);
            ss.setSoTimeout(timeoutMs);
            ss.startHandshake();
            s = ss;
        }
        s.setSoTimeout(timeoutMs);
        InputStream in = s.getInputStream();
        OutputStream out = s.getOutputStream();
        byte[] keyBytes = new byte[16];
        new SecureRandom().nextBytes(keyBytes);
        String path = (u.getRawPath() == null || u.getRawPath().isEmpty() ? "/" : u.getRawPath()) + (u.getRawQuery() != null ? "?" + u.getRawQuery() : "");
        String req = "GET " + path + " HTTP/1.1\r\n" +
                "Host: " + host + ":" + port + "\r\n" +
                "Upgrade: websocket\r\nConnection: Upgrade\r\n" +
                "Sec-WebSocket-Key: " + Util.b64(keyBytes) + "\r\n" +
                "Sec-WebSocket-Version: 13\r\n\r\n";
        out.write(req.getBytes(Util.UTF8));
        out.flush();
        // Yanıt başlıklarını oku
        ByteArrayOutputStream h = new ByteArrayOutputStream();
        int state = 0;
        while (state < 4) {
            int b = in.read();
            if (b < 0) throw new EOFException("WebSocket el sıkışması başarısız");
            h.write(b);
            if ((state == 0 || state == 2) && b == '\r') state++;
            else if ((state == 1 || state == 3) && b == '\n') state++;
            else state = b == '\r' ? 1 : 0;
            if (h.size() > 16384) throw new Exception("Geçersiz yanıt");
        }
        String head = new String(h.toByteArray(), Util.UTF8);
        if (!head.startsWith("HTTP/1.1 101") && !head.startsWith("HTTP/1.0 101")) {
            throw new Exception("WebSocket reddedildi: " + head.split("\r\n")[0]);
        }
        s.setSoTimeout(0);
        final WsClient c = new WsClient(s, in, out, l);
        Thread t = new Thread(new Runnable() { public void run() { c.readLoop(); } }, "ws-read");
        t.setDaemon(true);
        t.start();
        return c;
    }

    boolean isOpen() { return open; }

    /** Bağlantı canlı mı? WebSocket ping gönderir, karşıdan herhangi bir veri gelmesini bekler. */
    boolean ping(int timeoutMs) {
        if (!open) return false;
        long start = System.currentTimeMillis();
        try { frame(9, new byte[0]); } catch (Exception e) { return false; }
        while (System.currentTimeMillis() - start < timeoutMs) {
            if (lastRx >= start) return true;
            if (!open) return false;
            Util.sleep(30);
        }
        return lastRx >= start;
    }

    synchronized void send(String text) throws Exception { frame(1, text.getBytes(Util.UTF8)); }

    private synchronized void frame(int opcode, byte[] payload) throws Exception {
        if (!open) throw new Exception("Bağlantı kapalı");
        ByteArrayOutputStream f = new ByteArrayOutputStream();
        f.write(0x80 | opcode);
        int len = payload.length;
        if (len < 126) f.write(0x80 | len);
        else if (len < 65536) { f.write(0x80 | 126); f.write(len >> 8); f.write(len & 0xff); }
        else {
            f.write(0x80 | 127);
            for (int i = 7; i >= 0; i--) f.write((int) (((long) len >> (8 * i)) & 0xff));
        }
        byte[] mask = new byte[4];
        rnd.nextBytes(mask);
        f.write(mask, 0, 4);
        for (int i = 0; i < len; i++) f.write(payload[i] ^ mask[i & 3]);
        try {
            out.write(f.toByteArray());
            out.flush();
        } catch (Exception e) {
            close();
            throw new Exception("Bağlantı koptu");
        }
    }

    private int readByte() throws Exception {
        int b = in.read();
        if (b < 0) throw new EOFException();
        return b;
    }

    private void readLoop() {
        ByteArrayOutputStream msg = new ByteArrayOutputStream();
        try {
            while (open) {
                int b0 = readByte(), b1 = readByte();
                lastRx = System.currentTimeMillis();
                int opcode = b0 & 0x0f;
                boolean fin = (b0 & 0x80) != 0;
                long len = b1 & 0x7f;
                if (len == 126) len = (readByte() << 8) | readByte();
                else if (len == 127) { len = 0; for (int i = 0; i < 8; i++) len = (len << 8) | readByte(); }
                byte[] mask = null;
                if ((b1 & 0x80) != 0) { mask = new byte[4]; for (int i = 0; i < 4; i++) mask[i] = (byte) readByte(); }
                byte[] p = new byte[(int) len];
                int off = 0;
                while (off < len) {
                    int n = in.read(p, off, (int) len - off);
                    if (n < 0) throw new EOFException();
                    off += n;
                }
                if (mask != null) for (int i = 0; i < p.length; i++) p[i] ^= mask[i & 3];
                if (opcode == 8) break;
                if (opcode == 9) { frame(10, p); continue; }
                if (opcode == 10) continue;
                msg.write(p, 0, p.length);
                if (fin) {
                    String text = new String(msg.toByteArray(), Util.UTF8);
                    msg.reset();
                    try { listener.onText(text); } catch (Exception ignored) { }
                }
            }
        } catch (Exception ignored) {
        }
        close();
    }

    void close() {
        boolean was = open;
        open = false;
        try { sock.close(); } catch (Exception ignored) { }
        if (was) listener.onClose();
    }
}
