# 📺 Akıllı Kumanda

Evdeki tüm akıllı TV'leri tek bir yerden kontrol eden, **telefon veya bilgisayar klavyesiyle yazı yazabildiğiniz** kumanda.

| Marka / Platform | Bağlantı | Eşleştirme | Klavye ile yazma |
|---|---|---|---|
| **Samsung** (Tizen, 2016+) | WebSocket 8002/8001 | TV'de "İzin ver" | ✅ Tam metin (Türkçe dahil) |
| **LG** (webOS) | WebSocket 3001/3000 | TV'de "Kabul et" | ✅ Tam metin + **fare modu** (Magic Remote imleci) |
| **Android TV / Google TV** (Sony, Philips, TCL, Xiaomi, Hisense, Chromecast GTV…) | Android TV Remote v2 | TV'de çıkan 6 haneli kod | ✅ Metin kutusu açıkken tam metin, değilse tuş tuş |
| **Roku** (Roku TV, TCL/Hisense Roku) | HTTP 8060 | Gerekmez | ✅ Tam metin |
| **Sony Bravia** (IP kontrol) | REST + IRCC | Ön Paylaşımlı Anahtar (PSK) | ✅ Tam metin |

## Nasıl çalışır?

Tarayıcılar TV'lerle doğrudan konuşamaz; bu yüzden ev ağındaki bir bilgisayarda
(Windows/Mac/Linux veya Raspberry Pi) küçük bir sunucu çalışır. Telefonunuz bu sunucuya bağlanır,
sunucu da TV'ye o markanın kendi protokolüyle komut yollar.

```
Telefon / PC tarayıcısı  ──Wi-Fi──>  Akıllı Kumanda sunucusu  ──>  TV
```

## Kurulum (bir kerelik)

1. [Node.js 18+](https://nodejs.org) kurun.
2. Klasörde:
   ```bash
   npm install
   npm start
   ```
3. Terminalde çıkan **QR kodu telefonla okutun** (ya da `http://<bilgisayar-ip>:8787` adresini açın).
4. Tarayıcı menüsünden **"Ana ekrana ekle"** → uygulama gibi tam ekran açılır.

> Sunucunun sürekli çalışması için Raspberry Pi veya hep açık bir bilgisayar idealdir.
> Port değiştirmek için: `PORT=9000 npm start`

## Eşleştirme

1. Üstteki cihaz kutusuna dokunun → **Ağda TV ara**.
2. Bulunan TV'nin yanındaki **Eşleştir**'e basın.
3. TV'ye göre:
   - **Samsung / LG:** TV ekranındaki izin istemini kumandanızla onaylayın.
   - **Android/Google TV:** TV'de çıkan 6 haneli kodu uygulamaya girin.
   - **Sony (IP kontrol):** TV'de *Ayarlar > Ağ > Ev ağı > IP kontrolü* → Kimlik doğrulama: "Normal ve Ön Paylaşımlı Anahtar", bir anahtar belirleyin, uygulamada girin.
   - **Roku:** *Ayarlar > Sistem > Gelişmiş sistem ayarları > Mobil uygulamalarla kontrol* = Etkin.
4. Bulunamazsa **IP adresiyle elle ekle** (TV'nin IP'si: TV ağ ayarlarında yazar).

Eşleşme bilgileri `data/devices.json` içinde saklanır; bir sonraki açılışta otomatik bağlanır.

## Kullanım

- **Klavye ile yaz:** Alttaki mavi düğme. Yazdığınız her harf *anında* TV'deki arama kutusuna gider;
  silme, düzeltme, yapıştırma dahil. **Gönder** = Enter. Android TV'de metin kutusu açılınca panel kendiliğinden açılır.
- **Basılı tut = tekrar:** yön, ses, kanal, sarma tuşları.
- **Dokunmatik yüzey:** sağ üstteki düğme ile D-pad ↔ dokunmatik yüzey ↔ (LG'de) fare modu.
  Kaydır = yön, dokun = OK, kaydırıp basılı tut = hızlı ilerleme.
- **Uygulamalar:** YouTube, Netflix, Prime, Disney+, Spotify tek dokunuşla.
- **Kapalı TV'yi açma:** Wake-on-LAN ile (MAC adresi çoğu TV'de otomatik bulunur; bulunmazsa cihaz
  ayarlarından "⋯" ile girin. TV'de "Wi-Fi/LAN ile aç" ayarı açık olmalı).

### Bilgisayar klavyesi kısayolları

| Tuş | İşlev |
|---|---|
| Ok tuşları | Yön |
| Enter | OK |
| Esc / Backspace | Geri |
| H | Ana sayfa |
| + / − | Ses |
| M | Sessiz |
| Boşluk | Oynat/Duraklat |
| PageUp / PageDown | Kanal |
| T veya herhangi bir harf | Yazma modu (yazdığınız harf direkt TV'ye gider) |

## Sorun giderme

- **TV bulunamıyor:** Telefon, sunucu ve TV aynı Wi-Fi ağında olmalı; misafir ağı/AP izolasyonu kapalı olmalı.
- **Samsung sürekli izin istiyor:** TV'de *Ayarlar > Genel > Harici Cihaz Yöneticisi > Cihaz Bağlantı Yöneticisi*nde izni "İzin ver" yapın.
- **Android TV kod ekranı gelmiyor:** TV'de "Android TV Remote Service" / "Google TV" uygulaması güncel olmalı.
- **Eşleşmeyi sıfırlamak:** Cihaz listesinde "⋯" → *Eşleşmeyi sıfırla*.

## Proje yapısı

```
server/index.js          Web sunucusu + WebSocket API
server/discovery.js      SSDP + mDNS ile TV keşfi
server/drivers/*.js      Marka sürücüleri (samsung, lg, androidtv, roku, sony)
public/                  Mobil arayüz (PWA)
```
