package com.akilli.kumanda;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.PowerManager;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Uygulama ekranı açık olmadan gelen eylemler: günlük zamanlama alarmı, bildirim çubuğu tuşları,
 * ana ekran kısayolları (aç/kapat, senaryo).
 */
public class ActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(final Context context, final Intent intent) {
        final PendingResult result = goAsync();
        final AtomicBoolean finished = new AtomicBoolean(false);
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        final PowerManager.WakeLock wl = pm == null ? null : pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kumanda:action");
        if (wl != null) wl.acquire(60000);
        final String action = intent.getAction();
        final Bundle extras = intent.getExtras() == null ? new Bundle() : intent.getExtras();
        new Thread(new Runnable() {
            public void run() {
                try {
                    Hub.get(context).runAction(action, extras);
                } catch (Throwable ignored) {
                } finally {
                    try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception ignored) { }
                    if (finished.compareAndSet(false, true)) result.finish();
                }
            }
        }, "kumanda-action").start();
        // Uzun süren senaryolarda sistemi bekletme: yayını en geç 8 sn'de kapat, iş arka planda sürer
        new Thread(new Runnable() {
            public void run() {
                Util.sleep(8000);
                if (finished.compareAndSet(false, true)) result.finish();
            }
        }, "kumanda-action-guard").start();
    }
}
