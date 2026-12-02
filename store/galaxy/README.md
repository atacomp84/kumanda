# Galaxy Store mağaza paketi

Akıllı Kumanda'yı Samsung Galaxy Store'a yüklemek için gereken her şey bu klasörde.

| Dosya | Seller Portal'da nereye |
|---|---|
| `../../AkilliKumanda.apk` | **Binary** — yüklenecek uygulama dosyası (APK, imza v1+v2, hedef API 34) |
| `simge-512.png` | **App icon** — 512×512 PNG |
| `ekran-goruntuleri/*.png` | **Screenshots** — 8 adet, 1080×1920 (9:16) |
| `magaza-metni.md` | **Title / Description / Tags / Category / Age rating** — kopyala-yapıştır metinler (Türkçe + isteğe bağlı İngilizce) |
| `gizlilik-politikasi.html` | **Privacy policy URL** — bir web adresinde yayınlanmalı |
| `inceleme-notu.txt` | **Comments to certification team** — Samsung test ekibi için not |

Ekran görüntüleri uygulamanın gerçek arayüzünden alındı; TV adları ve listeler örnek verilerdir.

## Yüklemeden önce yapmanız gerekenler

1. **Yer tutucuları doldurun**
   - `gizlilik-politikasi.html`: `[YAYINCI / ŞİRKET ADI]` ve `[DESTEK E-POSTA ADRESİ]` (2 yerde)
   - `inceleme-notu.txt`: `[DEMO VIDEO LINK]` / `[DEMO VİDEO BAĞLANTISI]`
2. **Gizlilik politikasını yayınlayın.** Mağaza, herkesin açabildiği bir adres ister. Seçenekler:
   - Şirketinizin web sitesine `gizlilik-politikasi.html` olarak koymak (en kolayı)
   - GitHub Pages: bu depo **gizli** olduğu için ücretsiz planda Pages açılmaz; dosyayı herkese açık ayrı bir depoya koymanız gerekir
3. **Kısa bir tanıtım videosu çekin** (30–60 sn): TV'yi bulma, eşleştirme, tuşlar ve telefonla TV'ye yazma.
   YouTube'a "Liste dışı" olarak yükleyip bağlantıyı test notuna yazın. Samsung'un test ekibinde uyumlu TV
   olmayabilir; video, "çalışmıyor" gerekçesiyle ret riskini azaltır.

## Seller Portal adımları (seller.samsungapps.com)

1. Hesap açın ve **ticari satıcı (commercial seller)** statüsünü alın. Samsung bunu ücretsiz uygulamalar için de istiyor.
2. **Add New Application → Android** · Varsayılan dil: **Türkçe** · Uygulama adı: `magaza-metni.md`
3. **Binary** sekmesi: `AkilliKumanda.apk` dosyasını yükleyin.
4. **App Information**: açıklama, simge, ekran görüntüleri, kategori, etiketler, destek e-postası, gizlilik politikası adresi.
5. **Age rating** anketini doldurun (şiddet / reklam / satın alma / kullanıcı içeriği yok → Herkes).
6. **Countries/Regions**: Türkiye · **Price**: Ücretsiz.
7. Test notunu "Comments to certification team" alanına yapıştırıp **Submit**.

## Güncellemeler için önemli

Galaxy Store, güncellemelerin **ilk yüklenen APK ile aynı anahtarla** imzalanmasını şart koşar.
İmza anahtarı (`android/imza-anahtari.pem`) depoda **yoktur**; güvenli bir yerde saklanmalıdır.
Anahtar kaybolursa uygulama mağazada güncellenemez, yeni bir uygulama olarak yeniden yüklenmesi gerekir.
Her güncellemede `android/build_apk.py` içindeki `VERSION_CODE` 1 artırılmalıdır.
