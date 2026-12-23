package com.akilli.kumanda;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.Charset;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.spec.PKCS8EncodedKeySpec;
import java.text.SimpleDateFormat;
import java.util.Base64;
import java.util.Date;
import java.util.Map;
import java.util.TimeZone;

import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

import org.json.JSONObject;

/** Ağ, kriptografi ve JSON yardımcıları (Android'e bağımlı değil). */
final class Util {
    static final Charset UTF8 = Charset.forName("UTF-8");

    private Util() {}

    // ---------- JSON ----------
    static String s(JSONObject o, String k) {
        if (o == null || !o.has(k) || o.isNull(k)) return null;
        return String.valueOf(o.opt(k));
    }

    static JSONObject obj(Object... kv) {
        JSONObject o = new JSONObject();
        try {
            for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1] == null ? JSONObject.NULL : kv[i + 1]);
        } catch (Exception ignored) { }
        return o;
    }

    /** Ağ hatasını kısa Türkçe açıklamaya çevirir */
    static String netError(Throwable e) {
        String m = String.valueOf(e.getMessage()) + " " + e.getClass().getSimpleName();
        Throwable c = e.getCause();
        if (c != null) m += " " + c.getMessage() + " " + c.getClass().getSimpleName();
        // Sıra önemli: Android "ulaşılamıyor" hatasını da ConnectException olarak verir
        if (m.contains("EHOSTUNREACH") || m.contains("ENETUNREACH") || m.contains("NoRouteToHost") || m.contains("No route to host")) return "TV'ye ulaşılamıyor";
        if (m.contains("ECONNREFUSED") || m.contains("Connection refused")) return "kapalı (bağlantı reddedildi)";
        if (m.contains("timed out") || m.contains("Timeout") || m.contains("ETIMEDOUT")) return "zaman aşımı";
        if (m.contains("SSL") || m.contains("Handshake") || m.contains("TLS")) return "güvenli bağlantı kurulamadı";
        return e.getMessage() == null ? e.toString() : e.getMessage();
    }

    static boolean refused(Throwable e) { return netError(e).startsWith("kapalı"); }

    /** Adrese hiç ulaşılamadı (cihaz o adreste yok / zaman aşımı) */
    static boolean unreachable(Throwable e) { String n = netError(e); return n.startsWith("TV'ye ulaşılamıyor") || n.startsWith("zaman aşımı"); }

    /** Bağlantı hiç kurulamadı (komut TV'ye ulaşmadı, güvenle tekrarlanabilir). Yanıt beklerken oluşan zaman aşımı buna girmez. */
    static boolean connectFailed(Throwable e) {
        String n = netError(e), m = String.valueOf(e.getMessage()).toLowerCase(java.util.Locale.ROOT);
        return refused(e) || n.startsWith("TV'ye ulaşılamıyor") || (n.startsWith("zaman aşımı") && m.contains("connect"));
    }

    static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ignored) { }
    }

    static String b64(byte[] d) { return Base64.getEncoder().encodeToString(d); }
    static byte[] unb64(String s) { return Base64.getDecoder().decode(s); }

    // ---------- TLS: TV'lerin kendinden imzalı sertifikalarını kabul et ----------
    static final X509TrustManager TRUST_ALL = new X509TrustManager() {
        public void checkClientTrusted(X509Certificate[] c, String a) { }
        public void checkServerTrusted(X509Certificate[] c, String a) { }
        public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
    };

    static SSLSocketFactory trustAllFactory() throws Exception {
        SSLContext ctx = SSLContext.getInstance("TLS");
        ctx.init(null, new TrustManager[]{TRUST_ALL}, new SecureRandom());
        return ctx.getSocketFactory();
    }

    static SSLSocketFactory clientCertFactory(PrivateKey key, X509Certificate cert) throws Exception {
        KeyStore ks = KeyStore.getInstance(KeyStore.getDefaultType());
        ks.load(null, null);
        char[] pw = "kumanda".toCharArray();
        ks.setKeyEntry("client", key, pw, new java.security.cert.Certificate[]{cert});
        KeyManagerFactory kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        kmf.init(ks, pw);
        SSLContext ctx = SSLContext.getInstance("TLS");
        ctx.init(kmf.getKeyManagers(), new TrustManager[]{TRUST_ALL}, new SecureRandom());
        return ctx.getSocketFactory();
    }

    // ---------- HTTP ----------
    static final class Resp {
        final int code; final String body;
        Resp(int c, String b) { code = c; body = b; }
    }

    static Resp http(String method, String url, Map<String, String> headers, String body, int timeoutMs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(java.net.Proxy.NO_PROXY);
        if (c instanceof HttpsURLConnection) {
            ((HttpsURLConnection) c).setSSLSocketFactory(trustAllFactory());
            ((HttpsURLConnection) c).setHostnameVerifier(new javax.net.ssl.HostnameVerifier() {
                public boolean verify(String h, javax.net.ssl.SSLSession s) { return true; }
            });
        }
        c.setConnectTimeout(timeoutMs);
        c.setReadTimeout(timeoutMs);
        c.setRequestMethod(method);
        c.setUseCaches(false);
        if (headers != null) for (Map.Entry<String, String> e : headers.entrySet()) c.setRequestProperty(e.getKey(), e.getValue());
        if (body != null) {
            c.setDoOutput(true);
            OutputStream o = c.getOutputStream();
            o.write(body.getBytes(UTF8));
            o.close();
        } else if ("POST".equals(method)) {
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(0);
            c.getOutputStream().close();
        }
        int code = c.getResponseCode();
        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        String text = in == null ? "" : new String(readAll(in), UTF8);
        c.disconnect();
        return new Resp(code, text);
    }

    static Resp get(String url, int timeoutMs) throws Exception { return http("GET", url, null, null, timeoutMs); }

    static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close();
        return b.toByteArray();
    }

    static String between(String s, String a, String b) {
        if (s == null) return null;
        int i = s.indexOf(a);
        if (i < 0) return null;
        int j = s.indexOf(b, i + a.length());
        return j < 0 ? null : s.substring(i + a.length(), j);
    }

    static boolean portOpen(String host, int port, int timeoutMs) {
        Socket s = new Socket();
        try {
            s.connect(new InetSocketAddress(host, port), timeoutMs);
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            try { s.close(); } catch (Exception ignored) { }
        }
    }

    // ---------- Wake-on-LAN ----------
    /** Sihirli paketi her yola gönderir: genel yayın, alt ağ yayını, TV'nin kendi IP'si; 9 ve 7 numaralı portlar. */
    static void wakeOnLan(String mac, String host) throws Exception {
        String hex = mac.replaceAll("[^0-9a-fA-F]", "");
        if (hex.length() != 12) throw new Exception("Geçersiz MAC adresi: " + mac);
        byte[] m = new byte[6];
        for (int i = 0; i < 6; i++) m[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
        byte[] pkt = new byte[102];
        for (int i = 0; i < 6; i++) pkt[i] = (byte) 0xff;
        for (int i = 0; i < 16; i++) System.arraycopy(m, 0, pkt, 6 + i * 6, 6);
        java.util.List<InetAddress> targets = new java.util.ArrayList<InetAddress>();
        targets.add(InetAddress.getByName("255.255.255.255"));
        if (host != null && host.matches("\\d+\\.\\d+\\.\\d+\\.\\d+")) {
            targets.add(InetAddress.getByName(host.substring(0, host.lastIndexOf('.')) + ".255"));
            targets.add(InetAddress.getByName(host));
        }
        DatagramSocket s = new DatagramSocket();
        s.setBroadcast(true);
        for (int round = 0; round < 5; round++) {
            for (InetAddress a : targets) {
                for (int port : new int[]{9, 7}) {
                    try { s.send(new DatagramPacket(pkt, pkt.length, a, port)); } catch (Exception ignored) { }
                }
            }
            sleep(120);
        }
        s.close();
    }

    static void wakeOnLan(String mac) throws Exception {
        String hex = mac.replaceAll("[^0-9a-fA-F]", "");
        if (hex.length() != 12) throw new Exception("Geçersiz MAC adresi");
        byte[] m = new byte[6];
        for (int i = 0; i < 6; i++) m[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
        byte[] pkt = new byte[102];
        for (int i = 0; i < 6; i++) pkt[i] = (byte) 0xff;
        for (int i = 0; i < 16; i++) System.arraycopy(m, 0, pkt, 6 + i * 6, 6);
        DatagramSocket s = new DatagramSocket();
        s.setBroadcast(true);
        for (int i = 0; i < 3; i++) {
            s.send(new DatagramPacket(pkt, pkt.length, InetAddress.getByName("255.255.255.255"), 9));
            sleep(100);
        }
        s.close();
    }

    // ---------- Kendinden imzalı istemci sertifikası (Android TV eşleştirmesi için) ----------
    static byte[] der(int tag, byte[]... parts) {
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        for (byte[] p : parts) body.write(p, 0, p.length);
        byte[] b = body.toByteArray();
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        o.write(tag);
        int len = b.length;
        if (len < 128) o.write(len);
        else if (len < 256) { o.write(0x81); o.write(len); }
        else if (len < 65536) { o.write(0x82); o.write(len >> 8); o.write(len & 0xff); }
        else { o.write(0x83); o.write(len >> 16); o.write((len >> 8) & 0xff); o.write(len & 0xff); }
        o.write(b, 0, b.length);
        return o.toByteArray();
    }

    private static byte[] time(Date d) {
        SimpleDateFormat f = new SimpleDateFormat("yyMMddHHmmss'Z'");
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return der(0x17, f.format(d).getBytes(UTF8));
    }

    /** returns {pkcs8Base64, certDerBase64} */
    static String[] generateClientCert(String cn) throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("RSA");
        g.initialize(2048);
        KeyPair kp = g.generateKeyPair();
        byte[] sigAlg = der(0x30, new byte[]{0x06, 0x09, 0x2a, (byte) 0x86, 0x48, (byte) 0x86, (byte) 0xf7, 0x0d, 0x01, 0x01, 0x0b}, new byte[]{0x05, 0x00});
        byte[] name = der(0x30, der(0x31, der(0x30, new byte[]{0x06, 0x03, 0x55, 0x04, 0x03}, der(0x0c, cn.getBytes(UTF8)))));
        long now = System.currentTimeMillis();
        byte[] validity = der(0x30, time(new Date(now - 86400000L)), time(new Date(now + 86400000L * 365 * 20)));
        byte[] serial = der(0x02, new BigInteger(63, new SecureRandom()).add(BigInteger.ONE).toByteArray());
        byte[] version = der(0xa0, der(0x02, new byte[]{0x02}));
        byte[] tbs = der(0x30, version, serial, sigAlg, name, validity, name, kp.getPublic().getEncoded());
        Signature sig = Signature.getInstance("SHA256withRSA");
        sig.initSign(kp.getPrivate());
        sig.update(tbs);
        byte[] s = sig.sign();
        byte[] bitString = new byte[s.length + 1];
        System.arraycopy(s, 0, bitString, 1, s.length);
        byte[] cert = der(0x30, tbs, sigAlg, der(0x03, bitString));
        // Sertifikanın geçerli olduğunu doğrula
        CertificateFactory.getInstance("X.509").generateCertificate(new java.io.ByteArrayInputStream(cert));
        return new String[]{b64(kp.getPrivate().getEncoded()), b64(cert)};
    }

    static PrivateKey loadKey(String b64) throws Exception {
        return KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(unb64(b64)));
    }

    static X509Certificate loadCert(String b64) throws Exception {
        return (X509Certificate) CertificateFactory.getInstance("X.509").generateCertificate(new java.io.ByteArrayInputStream(unb64(b64)));
    }

    /** BigInteger -> işaretsiz, baştaki sıfırları atılmış bayt dizisi */
    static byte[] unsigned(BigInteger v) {
        byte[] b = v.toByteArray();
        int i = 0;
        while (i < b.length - 1 && b[i] == 0) i++;
        byte[] o = new byte[b.length - i];
        System.arraycopy(b, i, o, 0, o.length);
        return o;
    }
}
