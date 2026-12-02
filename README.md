# 📺 Akıllı Kumanda

Evdeki akıllı TV'leri telefondan kontrol eden, **telefon klavyesiyle TV'ye yazı yazabilen** uzaktan kumanda.

| Marka / Platform | Eşleştirme | Klavyeyle yazma |
|---|---|---|
| **LG** (webOS) | TV'de "Kabul Et" | ✅ TV'nin kendi yazı alanlarında, + fare modu |
| **Samsung** (Tizen, 2016+) | TV'de "İzin Ver" | ✅ |
| **Android TV / Google TV** (Sony, Philips, TCL, Xiaomi, Hisense…) | TV'de 6 haneli kod | ✅ Türkçe dahil |
| **Roku** | Gerekmez | ✅ |
| **Sony Bravia** (IP kontrol) | Ön Paylaşımlı Anahtar | ✅ |
| **Philips** (JointSpace) | TV'de 4 haneli PIN | ❌ (tuşlar, ses, uygulamalar çalışır) |

## Özellikler
- Yön tuşları, kaydırarak kontrol, LG'de fare imleci
- Canlı klavye (yazdıkça TV'ye gider), sesle yazma, yapıştırma
- Ses çubuğu, kaynak/HDMI ve uygulama listesi, kanal listesi ve favoriler
- Kapalı TV'yi açma (Wake-on-LAN), kapanma zamanlayıcısı (son 5 dk sesi yavaşça kısar), her gün aç/kapat
- Senaryolar (ör. "Film modu": TV'yi aç → Netflix → ses 20)
- Telefondaki fotoğraf/videoyu TV'de gösterme (LG medya görüntüleyici / DLNA), YouTube bağlantısı paylaşma
- Bildirim çubuğu kumandası, ana ekrana Aç/Kapat kısayolu, telefonun ses tuşlarıyla TV sesi
- Yatay ekran / tablet düzeni, uygulama içi kurulum rehberi ve tanılama günlüğü

## Kurulum (telefon)
[`AkilliKumanda.apk`](AkilliKumanda.apk) dosyasını Android telefona indirip açın (Android 8+).
Google Play dışından kurulduğu için "bilinmeyen kaynak" / Play Protect uyarısı çıkabilir: "Yine de yükle".
Ardından uygulamadaki **📘 Kurulum rehberi**'ni izleyin.

## Klasörler
```
AkilliKumanda.apk     Hazır Android uygulaması
android/              Android uygulamasının Java kaynak kodu + APK derleme betiği
  src/                  TV sürücüleri (LG, Samsung, Android TV, Roku, Sony, Philips), DLNA, medya sunucusu
  build_apk.py          Android SDK/Gradle olmadan APK üretir
store/galaxy/         Galaxy Store mağaza paketi (simge, ekran görüntüleri, metinler, gizlilik politikası)
web/                  Arayüz (HTML/CSS/JS) + bilgisayarda çalışan Node.js sunucu sürümü
  public/               Uygulamanın arayüzü (APK'nın içine de bu klasör konur)
  server/               Node.js sürümünün TV sürücüleri
```

## Bilgisayar sürümü (isteğe bağlı)
Telefon uygulaması tek başına çalışır. Arayüzü bilgisayardan sunmak isterseniz:
```bash
cd web && npm install && npm start
```
Ayrıntılar: [web/README.md](web/README.md)

## APK'yı yeniden derlemek
`android/build_apk.py`, Android SDK olmadan APK üretir. Gerekenler: JDK 17+, Python 3 + `cryptography`,
ve `android/tools/` klasöründe:
- `android-35.jar` (Android SDK platform jar'ı)
- `dx.jar` (Maven Central: `com.jakewharton.android.repackaged:dalvik-dx`)

```bash
cd android && python3 build_apk.py
```
İmza anahtarı (`imza-anahtari.pem`) ilk derlemede `android/` içinde üretilir ve **depoya eklenmez**.
Telefondaki uygulamanın üzerine güncelleme yapabilmek için aynı anahtarı saklayın; farklı anahtarla
imzalanan APK, eski kurulumun üzerine kurulamaz.
