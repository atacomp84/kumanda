# Sahte TV testleri

LG, Samsung, Android TV, Roku, Sony ve Philips'i ağ düzeyinde taklit eden sahte TV'lere karşı uygulamanın gerçek
kodu çalıştırılır: Java çekirdeği (APK'daki kod) ve Node sunucusu.

```bash
test/calistir.sh              # hepsi (~5 dk)
test/calistir.sh java         # yalnızca APK'daki kod
test/calistir.sh java roku    # tek marka
GUNLUK=1 test/calistir.sh java sony   # kalan testte tanılama günlüğünü de yaz
```

Gerekenler: Linux, Node 20+, JDK 17+, openssl, iproute2. Yalıtılmış bir sanal ağ kurar; gerçek ağa ve TV'lere dokunmaz.

**Neyi kanıtlar:** protokol mesajlarının doğru kurulduğunu; eşleştirme, kopma, kapatma/açma ve hata yollarının çalıştığını.
**Neyi kanıtlamaz:** gerçek bir TV modelinin sahte TV gibi davrandığını, Android'e özgü kısımları (arayüz, bildirim, mDNS).
Bunlar için: [GERCEK-TV-TESTI.md](GERCEK-TV-TESTI.md). Gerçek TV'de farklı bir davranış görülürse önce `sahte/` altındaki TV'ye eklenir,
sonra kod düzeltilir.
