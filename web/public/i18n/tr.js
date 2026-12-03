// Türkçe (ana dil)
window.I18N = window.I18N || {};
I18N.tr = {
  name: 'Türkçe',
  locale: 'tr-TR',
  ui: {
    'app.name': 'Akıllı Kumanda',
    // genel
    'close': 'Kapat', 'cancel': 'Vazgeç', 'save': 'Kaydet', 'del': 'Sil', 'add': 'Ekle', 'ok': 'Tamam', 'loading': 'Yükleniyor…',
    // üst çubuk ve durum
    'aria.device': 'Cihaz seç',
    'dev.none': 'TV seçilmedi', 'dev.tapToPair': 'Eşleştirmek için dokunun',
    'st.connected': 'Bağlı', 'st.connecting': 'Bağlanıyor…', 'st.pairing': 'Eşleştirme bekleniyor', 'st.disconnected': 'Bağlı değil — dokunun',
    'st.error': 'Hata', 'st.waking': 'TV açılıyor…', 'st.off': 'Kapalı', 'st.noServer': 'Sunucu bağlantısı yok', 'st.retrying': 'Yeniden deneniyor…',
    'err.noServer': 'Sunucuya bağlı değil', 'err.timeout': 'Zaman aşımı',
    // kumanda
    'aria.power': 'Güç', 'btn.source': 'Kaynak', 'btn.settings': 'Ayarlar', 'btn.mute': 'Sessiz',
    'aria.mode': 'Kontrol modu', 'mode.dpad': 'Yön tuşları', 'mode.swipe': 'Kaydırma', 'mode.mouse': 'Fare',
    'aria.up': 'Yukarı', 'aria.down': 'Aşağı', 'aria.left': 'Sol', 'aria.right': 'Sağ',
    'tp.swipe': 'Kaydır = yön · Dokun = OK<br><small>Kaydırıp basılı tut = hızlı ilerleme</small>',
    'tp.mouse': 'Fare modu: kaydır = imleç · dokun = tıkla<br><small>İki parmakla kaydır = sayfa kaydırma</small>',
    'btn.back': 'Geri', 'btn.home': 'Ana Sayfa', 'btn.menu': 'Menü', 'btn.more': 'Diğer',
    'aria.volUp': 'Ses aç', 'aria.volDown': 'Ses kıs', 'aria.chUp': 'Kanal yukarı', 'aria.chDown': 'Kanal aşağı',
    'aria.rew': 'Geri sar', 'aria.ff': 'İleri sar',
    'vol.label': 'SES', 'vol.labelN': 'SES {n}', 'vol.labelMuted': 'SESSİZ', 'ch.label': 'KANAL',
    'apps.all': 'Tümü…', 'apps.scAdd': '＋ Senaryo', 'app.opening': '{name} açılıyor…',
    'tv.offPressPower': 'TV kapalı — önce güç tuşuna basın',
    // klavye
    'kbd.open': 'Klavye ile yaz', 'kbd.title': "TV'ye yaz", 'kbd.ph': "Buraya yazın, harfler anında TV'deki yazı kutusuna gider.",
    'kbd.clear': 'Temizle', 'kbd.paste': 'Yapıştır', 'kbd.mic': 'Sesle yaz', 'kbd.send': 'Gönder ↵',
    'sync.live': 'Canlı', 'sync.sending': 'Gönderiliyor…', 'sync.error': 'Hata', 'kbd.sent': 'Gönderildi ✓',
    'kbd.focusOk': "TV'de yazı alanı açık ✓ — yazdıklarınız oraya gidiyor.",
    'kbd.focusNone': "TV'de sistem yazı alanı algılanmadı. TV'de bir yazı kutusunu seçin. YouTube, Netflix gibi uygulamalar kendi klavyesini kullanır, oralara yazı gitmez.",
    'kbd.noReg': 'TV uzak klavye kaydına cevap vermedi. Tanılama günlüğünü gönderin.',
    'kbd.pasteFail': 'Pano okunamadı — uzun basıp yapıştırın', 'mic.none': 'Bu telefonda konuşma tanıma bulunamadı',
    // televizyonlar
    'dev.title': 'Televizyonlar', 'dev.saved': 'Kayıtlı', 'dev.selected': 'Seçili', 'dev.connect': 'Bağlan', 'dev.select': 'Seç',
    'dev.scan': 'Ağda TV ara', 'dev.scanAgain': 'Tekrar ara', 'dev.searching': 'Aranıyor…', 'dev.found': 'Ağda bulunanlar', 'dev.pair': 'Eşleştir',
    'dev.noneNew': 'Yeni TV bulunamadı.', 'dev.noneFound': 'TV bulunamadı. TV açık ve aynı Wi-Fi ağında mı? IP ile elle de ekleyebilirsiniz.',
    'dev.manual': 'IP adresiyle elle ekle', 'dev.addPair': 'Ekle ve eşleştir', 'dev.guide': '📘 Kurulum rehberi', 'dev.appSettings': '⚙ Uygulama ayarları',
    'type.auto': 'Otomatik algıla', 'type.samsung': 'Samsung (Tizen)', 'type.lg': 'LG (webOS)', 'type.androidtv': 'Android TV / Google TV',
    'type.roku': 'Roku', 'type.sony': 'Sony Bravia (IP kontrol)', 'type.philips': 'Philips (JointSpace)',
    // eşleştirme
    'pair.connecting': 'Bağlanıyor…', 'pair.confirmTitle': "TV'de onaylayın", 'pair.pskTitle': 'Anahtarı girin', 'pair.pinTitle': 'Kodu girin',
    'pair.defaultMsg': "TV ile iletişim kuruluyor. TV'nin açık ve aynı ağda olduğundan emin olun.",
    'pair.confirm': 'Onayla', 'pair.help': 'Yardım', 'pair.verifying': 'Doğrulanıyor…', 'pair.connected': 'Bağlandı ✓', 'pair.error': 'Bağlantı hatası',
    // diğer tuşlar
    'more.title': 'Rakamlar ve diğer tuşlar', 'key.info': 'Bilgi', 'key.guide': 'Rehber', 'key.prev': 'Önceki', 'key.stop': 'Durdur',
    'key.next': 'Sonraki', 'key.exit': 'Çıkış', 'key.home': 'Ana sayfa', 'key.back': 'Geri', 'key.playPause': 'Oynat/Duraklat', 'key.mute': 'Sessiz',
    'aria.red': 'Kırmızı', 'aria.green': 'Yeşil', 'aria.yellow': 'Sarı', 'aria.blue': 'Mavi',
    // fotoğraf / video
    'cast.btn': 'Telefondan fotoğraf / video göster', 'cast.sending': "TV'ye gönderiliyor…", 'cast.opened': "TV'de açıldı: {name}",
    'cast.showing': "TV'de gösteriliyor", 'cast.stop': 'Durdur', 'cast.stopped': 'Gösterim durduruldu', 'share.opening': "TV'de açılıyor ✓",
    // zamanlayıcı
    'timer.title': 'Kapanma zamanlayıcısı', 'timer.info': 'Seçtiğiniz süre dolunca TV kendiliğinden kapanır.',
    'timer.infoActive': '{name}, {time} saatinde kapanacak ({left} kaldı)', 'timer.infoFade': '; son dakikalarda ses yavaşça kısılacak',
    'unit.min': 'dakika', 'unit.hour': 'saat', 'unit.oneHalf': '1,5', 'time.m': '{m}dk', 'time.h': '{h}s', 'time.hm': '{h}s {m}dk',
    'timer.customPh': 'Özel süre (dakika)', 'timer.set': 'Kur', 'timer.fade': 'Kapanmadan önceki son 5 dakikada sesi yavaşça kıs',
    'timer.cancel': 'Zamanlayıcıyı iptal et', 'timer.setFlash': '{left} sonra kapanacak', 'timer.badMin': '1 ile 720 dakika arasında bir süre girin',
    'timer.cancelled': 'Zamanlayıcı iptal edildi', 'timer.fired': 'Zamanlayıcı: TV kapatıldı',
    'sched.title': 'Her gün tekrarlayan zamanlama', 'sched.on': 'Aç', 'sched.off': 'Kapat', 'sched.daily': 'Her gün', 'sched.enabled': 'Etkin',
    'sched.noteOn': '"Aç" için TV\'de ağ üzerinden açma ayarı açık olmalı (LG: Ayarlar → Genel → Mobil TV Açık).',
    'sched.noteWifi': 'Süre dolduğunda telefon TV ile aynı Wi-Fi ağında olmalı. Telefon uykudaysa kapanma birkaç dakika gecikebilir.',
    // ses, kaynak, kanal
    'vol.title': 'Ses seviyesi', 'vol.mute': 'Sessiz', 'vol.unmute': 'Sesi aç',
    'src.title': 'Kaynaklar ve uygulamalar', 'src.inputs': 'Kaynaklar', 'src.apps': 'Uygulamalar', 'src.filterPh': 'Uygulama ara…',
    'src.noMatch': 'Eşleşen uygulama yok.', 'src.noList': 'Uygulama listesi alınamadı.', 'src.selected': '{name} seçildi',
    'ch.title': 'Kanallar', 'ch.filterPh': 'Kanal adı veya numarası…', 'ch.name': 'Kanal {n}', 'ch.fav': 'Favori',
    'ch.none': "Kanal bulunamadı. Liste yalnızca TV'nin kendi anten/uydu kanalları için gelir.",
    // senaryolar
    'sc.title': 'Senaryo', 'sc.name': 'Ad', 'sc.namePh': 'Film modu',
    'sc.t.on': "TV'yi aç", 'sc.t.app': 'Uygulama aç', 'sc.t.volume': 'Sesi ayarla', 'sc.t.input': 'Kaynağa geç', 'sc.t.key': 'Tuşa bas',
    'sc.t.wait': 'Bekle (saniye)', 'sc.t.off': "TV'yi kapat",
    'sc.l.on': "TV'yi aç", 'sc.l.off': "TV'yi kapat", 'sc.l.app': 'Uygulama: {v}', 'sc.l.input': 'Kaynak: {v}', 'sc.l.key': 'Tuş: {v}',
    'sc.l.volume': 'Ses: {v}', 'sc.l.wait': 'Bekle: {v} sn',
    'sc.stepAdd': 'Adım ekle', 'sc.saveRun': 'Kaydet ve çalıştır', 'sc.pin': 'Ana ekrana ekle', 'sc.noSteps': 'Henüz adım yok. Aşağıdan adım ekleyin; adımlar sırayla çalışır.',
    'sc.needName': 'Senaryoya bir ad verin', 'sc.needStep': 'En az bir adım ekleyin', 'sc.needValue': 'Bu adım için bir değer seçin',
    'sc.noInput': 'Kaynak yok', 'sc.running': '{name} çalışıyor…', 'sc.done': '{name} tamamlandı ✓', 'sc.saved': 'Senaryo kaydedildi ✓',
    'sc.confirmDel': 'Bu senaryo silinsin mi?', 'pin.sent': 'Kısayol isteği gönderildi', 'pin.unsupported': 'Ana ekranınız kısayol eklemeyi desteklemiyor',
    'shortcut.toggle': 'TV Aç/Kapat',
    // cihaz ayarları, tanılama
    'edit.title': 'Cihaz ayarları', 'edit.mac': 'MAC adresi', 'edit.macNote': "(kapalı TV'yi açmak için)", 'edit.unpair': 'Eşleşmeyi sıfırla',
    'edit.notif': 'Bildirim çubuğunda kumanda göster', 'edit.pin': 'Ana ekrana "Aç/Kapat" kısayolu ekle', 'edit.saved': 'Kaydedildi ✓',
    'edit.unpaired': 'Eşleşme sıfırlandı. Yeniden bağlanınca TV tekrar onay isteyecek.', 'edit.confirmDel': 'Bu TV silinsin mi?',
    'diag.title': 'Tanılama günlüğü', 'diag.note': 'Sorunu yaşadıktan hemen sonra açın, ekran görüntüsünü veya kopyaladığınız metni gönderin.',
    'diag.refresh': 'Yenile', 'diag.copy': 'Kopyala', 'diag.empty': '(günlük boş)', 'diag.copied': 'Kopyalandı ✓', 'diag.copyFail': 'Kopyalanamadı; metni uzun basıp seçin',
    // uygulama ayarları
    'set.title': 'Uygulama ayarları', 'set.lang': 'Dil', 'set.langAuto': 'Telefonun dili ({lang})', 'set.awake': 'Ekran açık kalsın',
    'set.aw0': 'Hayır (telefonun kendi ayarı)', 'set.aw1': 'Son dokunuştan 1 dakika sonra kapansın', 'set.aw3': 'Son dokunuştan 3 dakika sonra kapansın (önerilen)',
    'set.aw10': 'Son dokunuştan 10 dakika sonra kapansın', 'set.awAlways': 'Uygulama açıkken hep açık',
    'set.volKeys': "Telefonun ses tuşları TV'nin sesini değiştirsin", 'set.haptics': 'Tuşlara basınca titreşim',
    'guide.title': 'Kurulum rehberi',
  },
  native: [],
  guide: `
      <p class="muted small">TV menülerinin adları modele ve yıla göre biraz değişebilir; en yakın seçeneği arayın.</p>
      <details class="guide-sec" data-g="genel" open>
        <summary>🚀 Hızlı başlangıç (tüm TV'ler)</summary>
        <ol>
          <li><b>TV'yi açın</b> ve telefonla <b>aynı Wi-Fi ağına</b> bağlı olduğundan emin olun. Misafir ağı veya VPN kullanmayın.</li>
          <li>Aşağıdan <b>TV markanızın</b> bölümünü açıp oradaki ayarı TV'de bir kez açın.</li>
          <li>Uygulamada üstteki TV adına dokunun → <b>Ağda TV ara</b>. TV listede çıkınca <b>Eşleştir</b>'e basın.</li>
          <li>TV bulunamazsa <b>IP adresiyle elle ekle</b>'yi kullanın. TV'nin IP adresi TV'nin ağ ayarlarında yazar (ör. 192.168.1.35).</li>
          <li>TV ekranındaki <b>onay istemini kabul edin</b> ya da ekranda çıkan <b>kodu</b> uygulamaya yazın.</li>
          <li>TV açıkken bir kez bağlandıktan sonra uygulama TV'yi tanır. Sonraki açılışlarda <b>kendiliğinden bağlanır</b>, TV kapalıyken açabilir (TV destekliyorsa). TV'nin ağ adresi değişirse uygulama onu ağda kendisi bulur.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="lg">
        <summary>LG (webOS)</summary>
        <ol>
          <li>Kumanda bağlantısını açın: <span class="path">Ayarlar → Ağ → LG Connect Apps → Açık</span><br><small>Yeni modellerde: <span class="path">Ayarlar → Genel → Cihazlar → Harici cihaz bağlantısı</span></small></li>
          <li>Kapalıyken açabilmek için: <span class="path">Ayarlar → Genel → Mobil TV Açık (Wi-Fi ile aç) → Açık</span>. <span class="path">Hızlı Başlangıç+</span> da açıksa daha güvenilir çalışır.</li>
          <li>Eşleştirme: TV ekranında çıkan isteği kumandayla <b>Kabul Et</b>'e basarak onaylayın.</li>
          <li><b>Klavye:</b> TV'nin kendi yazı alanlarında (ayarlar, Wi-Fi şifresi, tarayıcı, arama) çalışır. YouTube, Netflix gibi uygulamalar kendi klavyesini kullanır; oralara yazı gitmez.</li>
          <li><b>Fare modu</b> (Magic Remote imleci) yalnızca LG'de var: kumandada <b>Fare</b> sekmesi.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="samsung">
        <summary>Samsung (Tizen, 2016 ve sonrası)</summary>
        <ol>
          <li>Eşleştirme: ilk bağlantıda TV ekranında çıkan <b>İzin Ver</b> istemini onaylayın.</li>
          <li>Yanlışlıkla reddettiyseniz: <span class="path">Ayarlar → Genel → Harici Cihaz Yöneticisi → Cihaz Bağlantı Yöneticisi → Cihaz Listesi</span> içinde uygulamaya izin verin.</li>
          <li>Kapalıyken açabilmek için: <span class="path">Ayarlar → Genel → Ağ → Uzman Ayarları → Mobil ile Aç → Açık</span></li>
          <li><b>Klavye:</b> TV'de bir yazı alanı açıkken yazdıklarınız tamamen (Türkçe dahil) gider.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="androidtv">
        <summary>Android TV / Google TV (Sony, Philips, TCL, Xiaomi, Hisense, Chromecast…)</summary>
        <ol>
          <li>TV'de <b>Android TV Remote Service</b> (Google TV'lerde yerleşik) güncel olmalı: TV'de Google Play → Uygulamalarım → güncelle.</li>
          <li>Eşleştirme: TV ekranında çıkan <b>6 haneli kodu</b> uygulamaya yazın (harf ve rakam olabilir).</li>
          <li><b>Klavye:</b> TV'de bir yazı alanı açıkken Türkçe dahil tam metin gider. Alan algılanmazsa harf harf yazılır.</li>
          <li>Kapalıyken açma TV'nin ağ bekleme ayarına bağlıdır. Ör. Sony: <span class="path">Ayarlar → Ağ → Uzaktan başlatma</span>, Philips: <span class="path">Kablosuz ve ağlar → Wi-Fi ile aç (WoWLAN)</span>.</li>
          <li>"Kumanda servisi kapalı" hatası alırsanız TV'yi yeniden başlatın ve Remote Service'i güncelleyin.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="philips">
        <summary>Philips</summary>
        <ol>
          <li>Android tabanlı Philips'i önce <b>Android TV</b> türüyle ekleyin (klavye bu yolla çalışır).</li>
          <li>Bağlanmazsa türü <b>Philips (JointSpace)</b> seçerek ekleyin. TV ekranında çıkan <b>4 haneli PIN</b>'i girin. Bu yolda tuşlar, açma/kapama, ses ve uygulamalar çalışır; <b>yazı gönderilemez</b>.</li>
          <li>Kapalıyken açabilmek için: <span class="path">Ayarlar → Kablosuz ve ağlar → Kablolu veya Wi-Fi → Wi-Fi ile aç (WoWLAN) → Açık</span></li>
          <li><b>Android'siz Philips</b> (ör. PFS/PUS serisi, Saphi): PIN istemez, uygulama kendiliğinden bağlanır. Tuşlar, ses, kanal ve güç çalışır; YouTube, Netflix gibi uygulamalar TV'nin "telefondan aç" (DIAL) özelliğiyle açılır; ana ekranda yalnızca TV'nin açılmasına izin verdikleri görünür. <b>Fare ve yazı gönderme bu TV'lerde yoktur</b> (TV ağ üzerinden izin vermez).</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="sony">
        <summary>Sony Bravia (IP kontrol)</summary>
        <ol>
          <li>Android tabanlı Bravia'yı <b>Android TV</b> türüyle eklemeniz önerilir (klavye için).</li>
          <li>IP kontrol için: <span class="path">Ayarlar → Ağ → Ev ağı kurulumu → IP kontrolü → Kimlik doğrulama → Normal ve Ön Paylaşımlı Anahtar</span></li>
          <li>Aynı menüde <b>Ön Paylaşımlı Anahtar</b> belirleyin (ör. 1234), eşleştirirken uygulamaya bu anahtarı yazın.</li>
          <li>Kapalıyken açabilmek için: <span class="path">Ayarlar → Ağ → Uzaktan başlatma → Açık</span></li>
        </ol>
      </details>
      <details class="guide-sec" data-g="roku">
        <summary>Roku (Roku TV, TCL/Hisense Roku, Roku Stick)</summary>
        <ol>
          <li><span class="path">Ayarlar → Sistem → Gelişmiş sistem ayarları → Mobil uygulamalarla kontrol → Ağ erişimi → Varsayılan</span></li>
          <li>Eşleştirme gerekmez; TV bulununca hemen bağlanır.</li>
          <li><b>Klavye:</b> arama kutusu açıkken tam metin gider.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="ozellik">
        <summary>✨ Özellikler nasıl kullanılır?</summary>
        <ul>
          <li><b>Klavye ile yaz:</b> alttaki mavi düğme. Yazdıkça TV'ye anında gider; <b>Gönder</b> = Enter. TV'de yazı alanı açılınca panel kendiliğinden açılır. Mikrofonla sesle de yazabilirsiniz.</li>
          <li><b>Yön tuşları · Kaydırma · Fare:</b> yön tuşlarının üstündeki sekmeler. Kaydırmada parmağınızı kaydırın, dokununca OK.</li>
          <li><b>Ses ve kanal:</b> ortadaki <b>SES</b> yazısına dokunun → ses çubuğu. <b>KANAL</b> → kanal listesi ve favoriler (TV'nin kendi kanalları).</li>
          <li><b>Telefonun ses tuşları</b> TV'nin sesini değiştirir (Uygulama ayarlarından kapatılabilir).</li>
          <li><b>Kaynak:</b> HDMI girişleri ve TV'de kurulu tüm uygulamalar.</li>
          <li><b>Zamanlayıcı</b> (sağ üstteki saat): belirli süre sonra kapat (son 5 dakikada ses yavaşça kısılır) ve her gün belirli saatte aç/kapat.</li>
          <li><b>Senaryo:</b> uygulama satırında <b>＋ Senaryo</b>. Ör. "Film modu": TV'yi aç → Netflix → ses 20. Dokun = çalıştır, basılı tut = düzenle.</li>
          <li><b>Fotoğraf / video:</b> <b>123 · Diğer</b> → "Telefondan fotoğraf / video göster" ya da galeride <b>Paylaş → Akıllı Kumanda</b>. Gösterim sürerken üstteki çubuktan <b>Durdur</b>'a basın.</li>
          <li><b>YouTube bağlantısı:</b> YouTube'da <b>Paylaş → Akıllı Kumanda</b> → video TV'de açılır.</li>
          <li><b>Kısayol ve bildirim:</b> TV listesinde <b>⋯</b> → ana ekrana Aç/Kapat kısayolu, bildirim çubuğunda kumanda.</li>
          <li><b>Dil:</b> uygulama telefonun dilinde açılır; <b>⚙ Uygulama ayarları → Dil</b>'den değiştirebilirsiniz.</li>
        </ul>
      </details>
      <details class="guide-sec" data-g="sorun">
        <summary>🛠 Sorun giderme</summary>
        <ul>
          <li><b>TV bulunamıyor:</b> telefon ve TV aynı ağda mı? Modemde "misafir ağı / AP izolasyonu" kapalı olmalı, VPN kapalı olmalı. IP adresiyle elle ekleyin.</li>
          <li><b>TV açıkken bağlanamıyor:</b> modem TV'ye yeni bir ağ adresi vermiş olabilir; uygulama TV'yi ağda arayıp kendisi bulur. Bunun hiç olmaması için modem ayarlarında TV'ye sabit IP (DHCP rezervasyonu) tanımlayın.</li>
          <li><b>"Bağlantıyı kabul etmiyor" / "reddedildi":</b> markanızın bölümündeki kumanda ayarını açın, TV'yi tamamen açın (bekleme modunda değil). Gerekirse TV'nin fişini 1 dakika çekin.</li>
          <li><b>Kapalıyken açılmıyor:</b> markanızdaki "uzaktan açma" ayarı açık olmalı, TV fişte olmalı, TV açıkken uygulamayla en az bir kez bağlanmış olmalısınız.</li>
          <li><b>Açtıktan sonra bağlanması sürüyor:</b> TV'nin kendi açılışı 15–25 saniye sürer, bu normaldir. Bu sırada "TV açılıyor…" görünür, bastığınız tuşlar TV hazır olunca gönderilir.</li>
          <li><b>Klavye yazmıyor:</b> TV'de sistem yazı alanı açık olmalı. Uygulamaların kendi ekran klavyelerine (YouTube, Netflix) yazı gönderilemez.</li>
          <li><b>Eşleşme bozuldu:</b> TV listesinde <b>⋯ → Eşleşmeyi sıfırla</b>, sonra tekrar bağlanın.</li>
          <li><b>Güvenlik uyarısı (Play Protect / antivirüs):</b> uygulama Google Play dışından kurulduğu için çıkar. Kurulumda "Yine de yükle" deyin, antivirüste uygulamayı istisnalara ekleyin.</li>
          <li><b>Hâlâ olmuyorsa:</b> TV listesinde <b>⋯ → Tanılama günlüğü → Kopyala</b> ve günlüğü paylaşın; sorunun nedeni orada görünür.</li>
        </ul>
      </details>`,
};
