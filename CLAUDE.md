# Akıllı Kumanda deposu

- **Push kuralı:** Bu depoda yapılan her güncellemeden sonra GitHub'a push etmeden önce kullanıcıya
  "Push edeyim mi?" diye sor ve açık onay bekle. Ayrıntılar: `.claude/skills/push-onayi/SKILL.md`.
- Kullanıcıyla Türkçe konuş.
- Gizli dosyalar (imza anahtarı `*.pem`, `web/data/devices.json`, `android/tools/`) asla depoya eklenmez.

## Proje özeti

- **Ne:** Akıllı TV'leri telefondan kontrol eden, telefon klavyesiyle TV'ye yazı yazabilen Android kumanda uygulaması. Desteklenen markalar ve özellikler `README.md`'de.
- **Yapı:**
  - `web/public/` — arayüz (`index.html`, `app.js`, `style.css`, `sw.js`). APK'nın içine de bu klasör konur.
  - `android/src/com/akilli/kumanda/` — Java kaynak kodu: TV sürücüleri (`LgDriver`, `SamsungDriver`, `AndroidTvDriver`, `RokuDriver`, `SonyDriver`, `PhilipsDriver`), `Dial`, `Discovery`, `Dlna`, `MediaServer`, `Hub`, `Core`.
  - `android/build_apk.py` — Android SDK / Gradle olmadan APK üretir.
  - `web/server/` — bilgisayarda çalışan Node.js sürümü ve kendi sürücüleri (`drivers/`: androidtv, lg, roku, samsung, sony). Philips ve DIAL yalnızca Android tarafında var.
  - `store/galaxy/` — Galaxy Store mağaza paketi (metinler, ekran görüntüleri, gizlilik politikası, inceleme notu).
  - `test/` — sahte TV testleri (`test/calistir.sh`) ve gerçek TV test formu. Sürücü ya da `Core` değişince çalıştırılır.
  - `AkilliKumanda.apk` — depo kökündeki hazır APK.
- **Sürüm:** `android/build_apk.py` içindeki `VERSION_CODE` ve `VERSION_NAME`. Arayüz ya da Android kodu değişince ikisi de artar ve APK yeniden üretilir (adımlar `push-onayi` skill'inde).
- **Diller:** 6 dil: `web/public/i18n/` altında `tr`, `en`, `de`, `es`, `fr`, `ru`; yükleyici `web/public/i18n.js`. Arayüze yeni metin eklenince altı dosya da güncellenir.
- **İki sürücü kümesi:** Bir TV protokolü düzeltmesi hem Java (`android/src`) hem Node (`web/server/drivers`) tarafını ilgilendirebilir; ikisine de bak.
