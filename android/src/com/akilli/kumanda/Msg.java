package com.akilli.kumanda;

import android.content.Context;

import java.util.Locale;

/**
 * Uygulamanın Java tarafında kullanıcıya doğrudan gösterilen birkaç metin (bildirim, kısayol, seçici başlığı).
 * Dil, arayüzde seçilen dildir (prefs "lang"); seçilmemişse telefonun dili, o da desteklenmiyorsa İngilizce.
 * Diğer Java mesajları Türkçe üretilir ve arayüzde (i18n.js) çevrilir.
 */
final class Msg {
    private Msg() { }

    static final String[] LANGS = {"tr", "en", "de", "fr", "es", "ru"};
    private static final String[] SPEECH = {"tr-TR", "en-US", "de-DE", "fr-FR", "es-ES", "ru-RU"};

    // Sıra: tr, en, de, fr, es, ru
    private static final String[][] APP = {{"Akıllı Kumanda", "Smart Remote", "Smart-Fernbedienung", "Télécommande intelligente", "Mando inteligente", "Умный пульт"}};
    private static final String[][] T = {
            /* 0 notif   */ {"dokunup açın", "tap to open", "zum Öffnen tippen", "touchez pour ouvrir", "toca para abrir", "нажмите, чтобы открыть"},
            /* 1 volDown */ {"Ses −", "Vol −", "Leiser", "Vol −", "Vol −", "Громк. −"},
            /* 2 play    */ {"Oynat/Durdur", "Play/Pause", "Wiedergabe/Pause", "Lecture/Pause", "Reproducir/Pausa", "Пуск/Пауза"},
            /* 3 volUp   */ {"Ses +", "Vol +", "Lauter", "Vol +", "Vol +", "Громк. +"},
            /* 4 channel */ {"Kumanda", "Remote", "Fernbedienung", "Télécommande", "Mando", "Пульт"},
            /* 5 toggle  */ {"TV aç/kapat gönderiliyor…", "Sending TV on/off…", "TV ein/aus wird gesendet…", "Envoi marche/arrêt du TV…", "Enviando encender/apagar TV…", "Отправка вкл./выкл. ТВ…"},
            /* 6 scene   */ {"Senaryo çalıştırılıyor…", "Running scene…", "Szene wird ausgeführt…", "Exécution du scénario…", "Ejecutando escena…", "Запуск сценария…"},
            /* 7 chooser */ {"TV'de gösterilecek fotoğraf veya video", "Photo or video to show on TV", "Foto oder Video für den Fernseher", "Photo ou vidéo à afficher sur la TV", "Foto o vídeo para mostrar en la TV", "Фото или видео для показа на ТВ"},
            /* 8 speak   */ {"TV'ye yazılacak metni söyleyin", "Say the text to type on the TV", "Sprechen Sie den Text für den Fernseher", "Dites le texte à écrire sur la TV", "Di el texto que quieres escribir en la TV", "Произнесите текст для ввода на ТВ"},
    };
    static final int NOTIF = 0, VOL_DOWN = 1, PLAY = 2, VOL_UP = 3, CHANNEL = 4, TOGGLE = 5, SCENE = 6, CHOOSER = 7, SPEAK = 8;

    /** Telefonun dili destekleniyorsa onu, değilse İngilizceyi döndürür */
    static String systemLang() {
        String l = Locale.getDefault().getLanguage();
        return index(l) >= 0 ? l : "en";
    }

    static String lang(Context c) {
        String l = Hub.get(c).prefs.getString("lang", null);
        return l != null && index(l) >= 0 ? l : systemLang();
    }

    private static int index(String l) {
        for (int i = 0; i < LANGS.length; i++) if (LANGS[i].equals(l)) return i;
        return -1;
    }

    static String get(Context c, int key) { return T[key][Math.max(0, index(lang(c)))]; }

    static String appName(Context c) { return APP[0][Math.max(0, index(lang(c)))]; }

    /** Konuşma tanıma dili: arayüz dili telefonun diliyse telefonun tam yerel ayarı (ör. de-AT), değilse o dilin varsayılanı */
    static String speechLocale(Context c) {
        String l = lang(c);
        Locale d = Locale.getDefault();
        if (l.equals(d.getLanguage()) && d.getCountry().length() > 0) return d.toLanguageTag();
        return SPEECH[Math.max(0, index(l))];
    }
}
