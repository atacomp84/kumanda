package com.akilli.kumanda;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

import org.json.JSONObject;

/** Uygulamanın gerçek Core'unu masaüstünde çalıştırır: arayüz mesajları stdin'den gelir, yanıtlar stdout'a yazılır. */
public final class TestKoprusu {
    public static void main(String[] a) throws Exception {
        final Path kayit = Paths.get(a[0]);
        final PrintStream out = new PrintStream(new FileOutputStream(FileDescriptor.out), true, "UTF-8");
        final Core core = new Core(new Core.Host() {
            public void emit(String json) { synchronized (out) { out.println(json); } }
            public String load() {
                try { return Files.exists(kayit) ? new String(Files.readAllBytes(kayit), StandardCharsets.UTF_8) : null; } catch (IOException e) { return null; }
            }
            public synchronized void save(String json) {
                try { Files.write(kayit, json.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { throw new RuntimeException(e); }
            }
            public List<JSONObject> mdns(int ms) { return new ArrayList<JSONObject>(); }
        });
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        String s;
        while ((s = in.readLine()) != null) {
            final JSONObject m = new JSONObject(s);
            if (!"_cast".equals(m.optString("t"))) { core.handle(s); continue; }
            // Hub.castUri'nin karşılığı: "telefondaki dosya" bellekten sunulur
            final byte[] veri = m.getString("veri").getBytes(StandardCharsets.UTF_8);
            new Thread(new Runnable() { public void run() {
                JSONObject r;
                try {
                    core.castNow(m.getString("id"), new MediaServer.Source() {
                        public String mime() { return m.getString("mime"); }
                        public long length() { return veri.length; }
                        public String name() { return "tatil & deniz"; }
                        public InputStream open() { return new ByteArrayInputStream(veri); }
                    });
                    r = Util.obj("t", "ok");
                } catch (Exception e) { r = Util.obj("t", "error", "message", String.valueOf(e.getMessage())); }
                synchronized (out) { out.println(r.put("rid", m.get("rid"))); }
            } }).start();
        }
        System.exit(0);
    }
}
