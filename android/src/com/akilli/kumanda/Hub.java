package com.akilli.kumanda;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.drawable.Icon;
import android.os.Bundle;
import java.util.Calendar;
import org.json.JSONArray;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.os.Build;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import org.json.JSONObject;

/**
 * Uygulama genelinde tek Core örneği. Ekran kapansa/yeniden oluşsa da TV bağlantıları yaşar;
 * kapanma zamanlayıcısı da (ekran açık olmasa bile) buradan çalışır.
 */
final class Hub implements Core.Host {
    interface Listener { void onEmit(String json); }

    private static Hub instance;

    static synchronized Hub get(Context c) {
        if (instance == null) instance = new Hub(c.getApplicationContext());
        return instance;
    }

    final Context ctx;
    final SharedPreferences prefs;
    final Core core;
    volatile Listener ui;

    private Hub(Context ctx) {
        this.ctx = ctx;
        this.prefs = ctx.getSharedPreferences("kumanda", Context.MODE_PRIVATE);
        this.core = new Core(this);
        core.currentId = prefs.getString("current", null);
    }

    // ---------- Core.Host ----------
    @Override
    public void emit(String json) {
        Listener l = ui;
        if (l != null) l.onEmit(json);
    }

    @Override
    public String load() { return prefs.getString("devices", "[]"); }

    @Override
    public void save(String json) { prefs.edit().putString("devices", json).apply(); }

    @Override
    public List<JSONObject> mdns(int timeoutMs) {
        final List<JSONObject> out = Collections.synchronizedList(new ArrayList<JSONObject>());
        final NsdManager nsd = (NsdManager) ctx.getSystemService(Context.NSD_SERVICE);
        if (nsd == null) return out;
        final List<NsdServiceInfo> toResolve = Collections.synchronizedList(new ArrayList<NsdServiceInfo>());
        NsdManager.DiscoveryListener dl = new NsdManager.DiscoveryListener() {
            public void onStartDiscoveryFailed(String t, int e) { }
            public void onStopDiscoveryFailed(String t, int e) { }
            public void onDiscoveryStarted(String t) { }
            public void onDiscoveryStopped(String t) { }
            public void onServiceFound(NsdServiceInfo info) { toResolve.add(info); }
            public void onServiceLost(NsdServiceInfo info) { }
        };
        try {
            nsd.discoverServices("_androidtvremote2._tcp", NsdManager.PROTOCOL_DNS_SD, dl);
        } catch (Exception e) {
            return out;
        }
        long end = System.currentTimeMillis() + timeoutMs;
        int resolved = 0;
        while (System.currentTimeMillis() < end + 1500) {
            NsdServiceInfo next = null;
            synchronized (toResolve) { if (resolved < toResolve.size()) next = toResolve.get(resolved++); }
            if (next == null) {
                if (System.currentTimeMillis() > end) break;
                Util.sleep(100);
                continue;
            }
            // Çözümlemeler sırayla yapılmalı (eski Android sürümleri eşzamanlıyı reddeder)
            final CountDownLatch done = new CountDownLatch(1);
            try {
                nsd.resolveService(next, new NsdManager.ResolveListener() {
                    public void onResolveFailed(NsdServiceInfo i, int e) { done.countDown(); }
                    public void onServiceResolved(NsdServiceInfo i) {
                        if (i.getHost() != null) {
                            String h = i.getHost().getHostAddress();
                            if (h != null && h.indexOf(':') < 0) out.add(Util.obj("host", h, "type", "androidtv", "name", i.getServiceName()));
                        }
                        done.countDown();
                    }
                });
                done.await(3, TimeUnit.SECONDS);
            } catch (Exception ignored) { }
        }
        try { nsd.stopServiceDiscovery(dl); } catch (Exception ignored) { }
        return out;
    }

    // ---------- Arka plan eylemleri (alarm, bildirim, kısayol) ----------
    static final String A_SCHED = "com.akilli.kumanda.SCHED", A_KEY = "com.akilli.kumanda.KEY",
            A_TOGGLE = "com.akilli.kumanda.TOGGLE", A_SCENARIO = "com.akilli.kumanda.SCENARIO";

    /** ActionReceiver'dan çağrılır; bloklayıcıdır. */
    void runAction(String action, Bundle x) {
        try {
            if (A_KEY.equals(action)) {
                String cur = prefs.getString("current", null);
                if (cur != null) core.keyNow(cur, x.getString("key"));
            } else if (A_TOGGLE.equals(action)) {
                core.toggleNow(x.getString("dev"));
            } else if (A_SCENARIO.equals(action)) {
                JSONObject sc = findBy(getScenarios(), x.getString("sid"));
                if (sc != null) core.runSteps(Util.s(sc, "dev"), sc.getJSONArray("steps"));
            } else if (A_SCHED.equals(action)) {
                JSONObject s = findBy(getSchedules(), x.getString("sid"));
                if (s != null && s.optBoolean("on", true)) {
                    if ("on".equals(s.optString("action"))) core.powerOnNow(Util.s(s, "dev"));
                    else core.powerOffNow(Util.s(s, "dev"));
                }
                scheduleAll();
            }
        } catch (Throwable ignored) { }
    }

    private static JSONObject findBy(String json, String sid) {
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) if (String.valueOf(a.getJSONObject(i).opt("sid")).equals(sid)) return a.getJSONObject(i);
        } catch (Exception ignored) { }
        return null;
    }

    private PendingIntent actionIntent(int code, String action, String k, String v) {
        Intent i = new Intent(ctx, ActionReceiver.class).setAction(action);
        if (k != null) i.putExtra(k, v);
        return PendingIntent.getBroadcast(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void alarmAt(long at, PendingIntent pi) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        try {
            boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    // ---------- Günlük zamanlama: [{sid, dev, action:"on"|"off", h, m, on}] ----------
    String getSchedules() { return prefs.getString("schedules", "[]"); }

    void setSchedules(String json) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        try { // eski alarmları iptal et
            JSONArray old = new JSONArray(getSchedules());
            for (int i = 0; am != null && i < old.length(); i++) {
                String sid = String.valueOf(old.getJSONObject(i).opt("sid"));
                am.cancel(actionIntent(1000 + old.getJSONObject(i).optInt("sid"), A_SCHED, "sid", sid));
            }
        } catch (Exception ignored) { }
        prefs.edit().putString("schedules", json).apply();
        scheduleAll();
    }

    /** Etkin her zamanlama için bir sonraki çalışma anına alarm kurar */
    void scheduleAll() {
        try {
            JSONArray a = new JSONArray(getSchedules());
            for (int i = 0; i < a.length(); i++) {
                JSONObject s = a.getJSONObject(i);
                if (!s.optBoolean("on", true)) continue;
                Calendar c = Calendar.getInstance();
                c.set(Calendar.HOUR_OF_DAY, s.optInt("h"));
                c.set(Calendar.MINUTE, s.optInt("m"));
                c.set(Calendar.SECOND, 0);
                c.set(Calendar.MILLISECOND, 0);
                if (c.getTimeInMillis() <= System.currentTimeMillis() + 30000) c.add(Calendar.DAY_OF_YEAR, 1);
                alarmAt(c.getTimeInMillis(), actionIntent(1000 + s.optInt("sid"), A_SCHED, "sid", String.valueOf(s.opt("sid"))));
            }
        } catch (Exception ignored) { }
    }

    // ---------- Senaryolar: [{sid, name, dev, steps:[{type,value,label}]}] ----------
    String getScenarios() { return prefs.getString("scenarios", "[]"); }

    void setScenarios(String json) { prefs.edit().putString("scenarios", json).apply(); }

    // ---------- Bildirim çubuğu kumandası ----------
    void setCurrent(String id) {
        prefs.edit().putString("current", id).apply();
        core.currentId = id;
        updateNotification();
    }

    boolean notificationEnabled() { return prefs.getBoolean("notif", false); }

    void setNotification(boolean on) {
        prefs.edit().putBoolean("notif", on).apply();
        updateNotification();
    }

    void updateNotification() {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            String cur = prefs.getString("current", null);
            JSONObject dev = cur == null ? null : core.device(cur);
            boolean allowed = Build.VERSION.SDK_INT < 33
                    || ctx.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == android.content.pm.PackageManager.PERMISSION_GRANTED;
            if (!notificationEnabled() || dev == null || !allowed) { nm.cancel(1); return; }
            NotificationChannel ch = new NotificationChannel("kumanda", Msg.get(ctx, Msg.CHANNEL), NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
            Icon ic = Icon.createWithResource(ctx, android.R.drawable.ic_media_play);
            PendingIntent open = PendingIntent.getActivity(ctx, 2, new Intent(ctx, MainActivity.class),
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification n = new Notification.Builder(ctx, "kumanda")
                    .setSmallIcon(android.R.drawable.ic_media_play)
                    .setContentTitle(Util.s(dev, "name"))
                    .setContentText(Msg.appName(ctx) + " · " + Msg.get(ctx, Msg.NOTIF))
                    .setOngoing(true).setShowWhen(false).setOnlyAlertOnce(true)
                    .setContentIntent(open)
                    .addAction(new Notification.Action.Builder(ic, Msg.get(ctx, Msg.VOL_DOWN), actionIntent(11, A_KEY, "key", "VOL_DOWN")).build())
                    .addAction(new Notification.Action.Builder(ic, Msg.get(ctx, Msg.PLAY), actionIntent(12, A_KEY, "key", "PLAY_PAUSE")).build())
                    .addAction(new Notification.Action.Builder(ic, Msg.get(ctx, Msg.VOL_UP), actionIntent(13, A_KEY, "key", "VOL_UP")).build())
                    .build();
            nm.notify(1, n);
        } catch (Throwable ignored) { }
    }

    // ---------- Ana ekran kısayolları ----------
    private Bitmap shortcutIcon(boolean power) {
        int n = 192;
        Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(power ? 0xFFE5484D : 0xFF4F8CFF);
        c.drawCircle(n / 2f, n / 2f, n / 2f - 8, p);
        p.setColor(0xFFFFFFFF);
        if (power) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(14);
            p.setStrokeCap(Paint.Cap.ROUND);
            c.drawArc(new RectF(54, 58, 138, 142), -60, 300, false, p);
            c.drawLine(96, 44, 96, 96, p);
        } else {
            Path t = new Path();
            t.moveTo(76, 58); t.lineTo(136, 96); t.lineTo(76, 134); t.close();
            c.drawPath(t, p);
        }
        return b;
    }

    /** kind: "toggle" (id = cihaz) veya "scenario" (id = senaryo sid) */
    boolean pinShortcut(String kind, String id, String label) {
        try {
            ShortcutManager sm = (ShortcutManager) ctx.getSystemService(Context.SHORTCUT_SERVICE);
            if (sm == null || !sm.isRequestPinShortcutSupported()) return false;
            boolean toggle = "toggle".equals(kind);
            Intent i = new Intent(ctx, ShortcutActivity.class).setAction(toggle ? A_TOGGLE : A_SCENARIO)
                    .putExtra(toggle ? "dev" : "sid", id);
            ShortcutInfo info = new ShortcutInfo.Builder(ctx, kind + "_" + id)
                    .setShortLabel(label).setLongLabel(label)
                    .setIcon(Icon.createWithBitmap(shortcutIcon(toggle)))
                    .setIntent(i).build();
            return sm.requestPinShortcut(info, null);
        } catch (Throwable e) {
            return false;
        }
    }

    // ---------- Kapanma zamanlayıcısı ----------
    private PendingIntent timerIntent() {
        return PendingIntent.getBroadcast(ctx, 1, new Intent(ctx, TimerReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static final int FADE_MIN = 5;

    boolean fadeEnabled() { return prefs.getBoolean("timerFade", true); }

    void setFade(boolean on) { prefs.edit().putBoolean("timerFade", on).apply(); }

    void setTimer(String deviceId, int minutes) {
        long at = System.currentTimeMillis() + minutes * 60000L;
        // Ses kısma açıksa alarm, kapanmadan FADE_MIN dakika önce çalar (süre kısaysa hemen başlar)
        long fadeMs = fadeEnabled() ? Math.min(FADE_MIN * 60000L, Math.max(0, minutes * 60000L - 20000)) : 0;
        prefs.edit().putLong("timerAt", at).putString("timerId", deviceId).putLong("timerFadeMs", fadeMs).apply();
        at = at - fadeMs;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = timerIntent();
        try {
            boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    void cancelTimer() {
        prefs.edit().remove("timerAt").remove("timerId").remove("timerFadeMs").apply();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(timerIntent());
    }

    /** "" veya {"id":..., "at":epochMs} */
    String timerInfo() {
        long at = prefs.getLong("timerAt", 0);
        String id = prefs.getString("timerId", null);
        if (id == null || at <= System.currentTimeMillis()) return "";
        return Util.obj("id", id, "at", at, "fadeMs", prefs.getLong("timerFadeMs", 0)).toString();
    }

    /** Alarm çaldığında: TV'yi kapat (çağıran iş parçacığını en çok ~8 sn bloklar) */
    void fireTimer() {
        final String id = prefs.getString("timerId", null);
        final long at = prefs.getLong("timerAt", 0);
        long fadeMs = prefs.getLong("timerFadeMs", 0);
        if (id == null) return;
        if (at - fadeMs > System.currentTimeMillis() + 60000) return; // iptal edilip yeniden kurulmuş
        if (fadeMs > 0 && at - System.currentTimeMillis() > 20000) {
            // Ses kısma süresi: alıcıyı bekletmeden ayrı iş parçacığında, uyanık kalma kilidiyle
            new Thread(new Runnable() { public void run() { fadeThenOff(id, at); } }, "kumanda-fade").start();
            return;
        }
        finishTimer(id);
    }

    private void finishTimer(String id) {
        prefs.edit().remove("timerAt").remove("timerId").remove("timerFadeMs").apply();
        try { core.powerOffNow(id); } catch (Throwable e) { core.log("zamanlayıcı: kapatılamadı: " + e.getMessage()); }
        emit(Util.obj("t", "timerFired", "id", id).toString());
    }

    private boolean timerStillSet(String id, long at) {
        return id.equals(prefs.getString("timerId", null)) && prefs.getLong("timerAt", 0) == at;
    }

    /** Kapanmadan önce sesi yavaş yavaş kısar, sonra TV'yi kapatır. Eski ses bir sonraki bağlanışta geri gelir. */
    private void fadeThenOff(String id, long at) {
        android.os.PowerManager pm = (android.os.PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        android.os.PowerManager.WakeLock wl = pm == null ? null : pm.newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "kumanda:fade");
        if (wl != null) wl.acquire(at - System.currentTimeMillis() + 60000);
        try {
            final String fid = id;
            final long fat = at;
            boolean done = core.fadeVolume(id, at, new Core.StillSet() { public boolean ok() { return timerStillSet(fid, fat); } });
            if (done && timerStillSet(id, at)) finishTimer(id);
        } finally {
            try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception ignored) { }
        }
    }


    // ---------- Telefondan TV'ye fotoğraf / video ----------
    /** content:// adresindeki dosyayı seçili TV'de açar; dosya adını döner */
    String castUri(final android.net.Uri uri) throws Exception {
        String id = prefs.getString("current", null);
        if (id == null) throw new Exception("Önce bir TV seçin");
        final android.content.ContentResolver cr = ctx.getContentResolver();
        String name = "Medya", mime = cr.getType(uri);
        long size = -1;
        android.database.Cursor c = null;
        try {
            c = cr.query(uri, new String[]{android.provider.OpenableColumns.DISPLAY_NAME, android.provider.OpenableColumns.SIZE}, null, null, null);
            if (c != null && c.moveToFirst()) {
                if (!c.isNull(0)) name = c.getString(0);
                if (!c.isNull(1)) size = c.getLong(1);
            }
        } catch (Exception ignored) {
        } finally { if (c != null) c.close(); }
        if (size < 0) {
            try { android.content.res.AssetFileDescriptor fd = cr.openAssetFileDescriptor(uri, "r"); size = fd.getLength(); fd.close(); } catch (Exception ignored) { }
        }
        if (mime == null) mime = name.toLowerCase().matches(".*\\.(mp4|mov|mkv|webm|3gp)$") ? "video/mp4" : "image/jpeg";
        if (!mime.startsWith("image/") && !mime.startsWith("video/")) throw new Exception("Yalnızca fotoğraf ve video gönderilebilir");
        final String fName = name, fMime = mime;
        final long fSize = size;
        core.castNow(id, new MediaServer.Source() {
            public String mime() { return fMime; }
            public long length() { return fSize; }
            public String name() { return fName; }
            public java.io.InputStream open() throws Exception { return cr.openInputStream(uri); }
        });
        return name;
    }

    // ---------- (eski) ----------
}
