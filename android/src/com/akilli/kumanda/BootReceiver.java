package com.akilli.kumanda;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Telefon yeniden başlayınca günlük zamanlama alarmlarını ve bildirim kumandasını geri kurar. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            Hub h = Hub.get(context);
            h.scheduleAll();
            h.updateNotification();
        } catch (Throwable ignored) { }
    }
}
