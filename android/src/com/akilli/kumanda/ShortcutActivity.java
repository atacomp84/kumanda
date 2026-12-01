package com.akilli.kumanda;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Toast;

/** Ana ekran kısayolu: görünmez; eylemi arka plana devredip hemen kapanır. */
public class ShortcutActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            Intent in = getIntent();
            Intent out = new Intent(this, ActionReceiver.class).setAction(in.getAction());
            if (in.getExtras() != null) out.putExtras(in.getExtras());
            sendBroadcast(out);
            Toast.makeText(this, Hub.A_TOGGLE.equals(in.getAction()) ? "TV aç/kapat gönderiliyor…" : "Senaryo çalıştırılıyor…", Toast.LENGTH_SHORT).show();
        } catch (Throwable ignored) { }
        finish();
    }
}
