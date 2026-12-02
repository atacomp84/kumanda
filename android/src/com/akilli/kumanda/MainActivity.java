package com.akilli.kumanda;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.speech.RecognizerIntent;
import android.graphics.Color;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import org.json.JSONObject;

public class MainActivity extends Activity implements Hub.Listener {
    private WebView web;
    private Hub hub;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WifiManager.MulticastLock multicastLock;
    private volatile boolean pageReady = false;
    private final List<String> outbox = new ArrayList<String>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#0e1116"));
        w.setNavigationBarColor(Color.parseColor("#0e1116"));

        WifiManager wifi = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wifi != null) {
            multicastLock = wifi.createMulticastLock("kumanda");
            multicastLock.setReferenceCounted(false);
        }

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0e1116"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                List<String> pending;
                synchronized (outbox) { pending = new ArrayList<String>(outbox); outbox.clear(); }
                for (String m : pending) deliver(m);
                main.postDelayed(new Runnable() { public void run() { flushShare(); } }, 400);
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        setContentView(web);

        hub = Hub.get(this);
        hub.ui = this;
        hub.scheduleAll();
        hub.updateNotification();
        handleShare(getIntent());
        web.loadUrl("file:///android_asset/www/index.html");
    }

    // ---------- Başka uygulamadan paylaşılan bağlantı (ör. YouTube) ----------
    private volatile String pendingShare;

    /** Fotoğraf/video'yu arka planda TV'ye gönderir, sonucu arayüze bildirir */
    private void castInBackground(final android.net.Uri uri) {
        js("window.__castStart && window.__castStart()");
        new Thread(new Runnable() {
            public void run() {
                try {
                    String name = hub.castUri(uri);
                    js("window.__castResult && window.__castResult(true, " + JSONObject.quote(name) + ")");
                } catch (Throwable e) {
                    String m = e.getMessage() == null ? e.toString() : e.getMessage();
                    hub.core.log("medya hatası: " + m);
                    js("window.__castResult && window.__castResult(false, " + JSONObject.quote(m) + ")");
                }
            }
        }, "kumanda-cast").start();
    }

    private void handleShare(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        String type = i.getType();
        if (type != null && (type.startsWith("image/") || type.startsWith("video/"))) {
            final android.net.Uri uri = i.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri != null) main.postDelayed(new Runnable() { public void run() { castInBackground(uri); } }, pageReady ? 0 : 1500);
            return;
        }
        String text = i.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null || text.isEmpty()) return;
        pendingShare = text;
        if (pageReady) flushShare();
    }

    private void flushShare() {
        String s = pendingShare;
        if (s == null) return;
        pendingShare = null;
        js("window.__share && window.__share(" + JSONObject.quote(s) + ")");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShare(intent);
    }

    // ---------- Sesle yazma ----------
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 78 && resultCode == RESULT_OK && data != null && data.getData() != null) {
            castInBackground(data.getData());
            return;
        }
        if (requestCode == 77 && resultCode == RESULT_OK && data != null) {
            ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (r != null && !r.isEmpty()) js("window.__speech && window.__speech(" + JSONObject.quote(r.get(0)) + ")");
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        hub.updateNotification();
        js("window.__resume && window.__resume()");
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (multicastLock != null) multicastLock.acquire();
        hub.ui = this;
        hub.core.resume();
        touchAwake();
        js("window.__resume && window.__resume()");
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (multicastLock != null && multicastLock.isHeld()) multicastLock.release();
        hub.core.pause();
        main.removeCallbacks(releaseAwake);
        getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    // ---------- Ekranı açık tutma: son dokunuştan sonra seçilen süre kadar ----------
    private final Runnable releaseAwake = new Runnable() {
        public void run() { getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }
    };

    /** dakika: 0 = telefonun kendi ayarı, -1 = uygulama açıkken hep açık */
    private int awakeMinutes() { return hub.prefs.getInt("awakeMin", 3); }

    private void touchAwake() {
        main.post(new Runnable() {
            public void run() {
                int m = awakeMinutes();
                main.removeCallbacks(releaseAwake);
                if (m == 0) { releaseAwake.run(); return; }
                getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                if (m > 0) main.postDelayed(releaseAwake, m * 60000L);
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (hub != null && hub.ui == this) hub.ui = null;
        super.onDestroy();
    }

    // ---------- Telefonun ses tuşları TV'nin sesini kontrol eder ----------
    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            if (hub.prefs.getBoolean("volKeys", true)) {
                js("window.__hwkey && window.__hwkey('" + (keyCode == KeyEvent.KEYCODE_VOLUME_UP ? "VOL_UP" : "VOL_DOWN") + "')");
                return true;
            }
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__back ? window.__back() : false", new ValueCallback<String>() {
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) MainActivity.super.onBackPressed();
            }
        });
    }

    private void js(final String code) {
        main.post(new Runnable() { public void run() { web.evaluateJavascript(code, null); } });
    }

    private void deliver(String json) {
        js("window.__native && window.__native(" + JSONObject.quote(json) + ")");
    }

    @Override
    public void onEmit(String json) {
        if (!pageReady) { synchronized (outbox) { outbox.add(json); } return; }
        deliver(json);
    }

    // ---------- JavaScript köprüsü ----------
    public final class Bridge {
        @JavascriptInterface
        public void send(String json) { hub.core.handle(json); }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null) return;
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(Math.max(1, ms), VibrationEffect.DEFAULT_AMPLITUDE));
                else v.vibrate(ms);
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public String clipboard() {
            final String[] r = {""};
            final CountDownLatch done = new CountDownLatch(1);
            main.post(new Runnable() {
                public void run() {
                    try {
                        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                        ClipData c = cm == null ? null : cm.getPrimaryClip();
                        if (c != null && c.getItemCount() > 0) {
                            CharSequence t = c.getItemAt(0).coerceToText(MainActivity.this);
                            r[0] = t == null ? "" : t.toString();
                        }
                    } catch (Exception ignored) { }
                    done.countDown();
                }
            });
            try { done.await(2, TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
            return r[0];
        }

        /** TV'de yazı alanı açıldığında telefon klavyesini dokunmadan göster */
        @JavascriptInterface
        public void showKeyboard() {
            main.postDelayed(new Runnable() {
                public void run() {
                    try {
                        web.requestFocus();
                        InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                        if (imm != null) imm.showSoftInput(web, 0);
                    } catch (Exception ignored) { }
                }
            }, 120);
        }

        // Kapanma zamanlayıcısı
        @JavascriptInterface
        public void setTimer(String deviceId, int minutes) { hub.setTimer(deviceId, minutes); }

        @JavascriptInterface
        public boolean fade() { return hub.fadeEnabled(); }

        @JavascriptInterface
        public void setFade(boolean on) { hub.setFade(on); }

        /** Galeri/dosya seçiciyi açar; seçilen fotoğraf/video TV'de gösterilir */
        @JavascriptInterface
        public void pickMedia() {
            main.post(new Runnable() {
                public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE)
                                .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"});
                        startActivityForResult(Intent.createChooser(i, Msg.get(MainActivity.this, Msg.CHOOSER)), 78);
                    } catch (Exception e) {
                        js("window.__castResult && window.__castResult(false, 'Dosya seçici açılamadı')");
                    }
                }
            });
        }

        @JavascriptInterface
        public void cancelTimer() { hub.cancelTimer(); }

        @JavascriptInterface
        public String timerInfo() { return hub.timerInfo(); }

        // Günlük zamanlama, senaryolar
        @JavascriptInterface
        public String getSchedules() { return hub.getSchedules(); }

        @JavascriptInterface
        public void setSchedules(String json) { hub.setSchedules(json); }

        @JavascriptInterface
        public String getScenarios() { return hub.getScenarios(); }

        @JavascriptInterface
        public void setScenarios(String json) { hub.setScenarios(json); }

        // Bildirim çubuğu kumandası
        @JavascriptInterface
        public void setCurrent(String id) { hub.setCurrent(id); }

        @JavascriptInterface
        public boolean notificationEnabled() { return hub.notificationEnabled(); }

        @JavascriptInterface
        public void setNotification(final boolean on) {
            hub.setNotification(on);
            if (on && Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                main.post(new Runnable() {
                    public void run() { requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 5); }
                });
            }
        }

        // Ana ekran kısayolu
        @JavascriptInterface
        public boolean pinShortcut(String kind, String id, String label) { return hub.pinShortcut(kind, id, label); }

        // Sesle yazma (telefonun konuşma tanıma penceresi)
        @JavascriptInterface
        public boolean speak() {
            try {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Msg.speechLocale(MainActivity.this));
                i.putExtra(RecognizerIntent.EXTRA_PROMPT, Msg.get(MainActivity.this, Msg.SPEAK));
                startActivityForResult(i, 77);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void touch() { touchAwake(); }

        @JavascriptInterface
        public int awake() { return awakeMinutes(); }

        @JavascriptInterface
        public void setAwake(int minutes) { hub.prefs.edit().putInt("awakeMin", minutes).apply(); touchAwake(); }

        @JavascriptInterface
        public void setVolumeKeys(boolean on) { hub.prefs.edit().putBoolean("volKeys", on).apply(); }

        @JavascriptInterface
        public boolean volumeKeys() { return hub.prefs.getBoolean("volKeys", true); }

        /** Telefonun dili (ör. "tr"); arayüz varsayılan olarak bunu kullanır */
        @JavascriptInterface
        public String systemLang() { return java.util.Locale.getDefault().getLanguage(); }

        /** Arayüzde seçilen dil: bildirim, kısayol ve sesle yazma da bu dili kullanır */
        @JavascriptInterface
        public void setLang(String lang) {
            if (lang == null || lang.equals(hub.prefs.getString("lang", null))) return;
            hub.prefs.edit().putString("lang", lang).apply();
            hub.updateNotification();
        }
    }
}
