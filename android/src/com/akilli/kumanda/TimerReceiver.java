package com.akilli.kumanda;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;

/** Kapanma zamanlayıcısının alarmı: süre dolunca TV'yi kapatır (uygulama kapalı olsa da çalışır). */
public class TimerReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(final Context context, Intent intent) {
        final PendingResult result = goAsync();
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        final PowerManager.WakeLock wl = pm == null ? null : pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kumanda:timer");
        if (wl != null) wl.acquire(20000);
        new Thread(new Runnable() {
            public void run() {
                try {
                    Hub.get(context).fireTimer();
                } catch (Throwable ignored) {
                } finally {
                    try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception ignored) { }
                    result.finish();
                }
            }
        }, "kumanda-timer").start();
    }
}
