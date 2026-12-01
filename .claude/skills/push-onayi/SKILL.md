---
name: push-onayi
description: Akıllı Kumanda deposunda (atacomp84/kumanda) herhangi bir değişiklik bittiğinde — kod, arayüz, APK, README, ayar ya da bu skill dahil — GitHub'a push etmeden önce kullanıcıya "Push edeyim mi?" diye sorma kuralı. Her güncellemenin sonunda, commit ya da push düşünülen her an kullanılır.
---

# Push onayı

Bu depoda **hiçbir değişiklik kullanıcı açıkça onay vermeden GitHub'a push edilmez.**
Bu kural, kullanıcının önceki bir mesajda "push et" demiş olmasına rağmen her yeni güncelleme için ayrı ayrı geçerlidir.

## Her güncellemenin sonunda

1. **Değişikliği bitir ve doğrula.** Kod değiştiyse derle ve test et.
   Arayüz (`web/public/`) veya Android kodu (`android/src/`) değiştiyse APK'yı yeniden üret:
   - `android/build_apk.py` içinde `VERSION_CODE`'u 1, `VERSION_NAME`'i uygun şekilde artır.
   - `cd android && python3 build_apk.py` (araçlar `android/tools/` altında; imza anahtarı `android/imza-anahtari.pem`, depoya girmez).
   - Üretilen `android/AkilliKumanda.apk` dosyasını depo kökündeki `AkilliKumanda.apk`'nın üzerine kopyala, `android/` içindekini sil.
2. **Gizli dosya kontrolü yap.** Şu komut hiçbir şey yazdırmamalı:
   `git ls-files --others --cached --exclude-standard | grep -iE "\.pem$|imza-sertifikasi|devices\.json|node_modules|^android/tools"`
   Bir şey çıkarsa onu commit'e alma, `.gitignore`'u düzelt.
3. **Yerel commit oluştur** (push etmeden). Commit mesajı Türkçe, kısa ve neyin değiştiğini anlatsın.
4. **Kullanıcıya sor ve bekle.** Mesajın sonunda şunlar olsun:
   - Neler değişti (kısa madde listesi)
   - Yeni sürüm numarası (APK değiştiyse)
   - Commit'in tek satırlık özeti
   - Açık soru: **"GitHub'a (atacomp84/kumanda) push edeyim mi?"**
5. **Sadece açık onayda push et.** "Evet", "push et", "gönder", "olur", "tamam" gibi net bir onay gelirse:
   `git push origin main`
   Push sonrası `git ls-remote origin main` ile uzak dalın yerel commit'le aynı olduğunu doğrula ve kullanıcıya bildir.
6. **Onay yoksa push etme.** Kullanıcı "hayır", "bekle", "sonra" derse ya da soruyu yanıtlamadan başka bir şey isterse commit yerelde kalır.
   Sonraki güncellemeler de yerel commit olarak birikir. Bir sonraki soruda push edilmeyi bekleyen **tüm** commit'leri listele (`git log origin/main..HEAD --oneline`).

## Yapma

- Onay almadan `git push` çalıştırma, push'u bir alt ajana ya da betiğe devretme.
- `--force` ile push etme (kullanıcı özellikle istemedikçe ve nedenini açıklamadıkça).
- İmza anahtarını (`*.pem`), TV eşleşme kayıtlarını (`web/data/devices.json`) veya `android/tools/` içeriğini depoya ekleme.
