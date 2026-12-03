// English
window.I18N = window.I18N || {};
I18N.en = {
  name: 'English',
  locale: 'en-GB',
  ui: {
    'app.name': 'Smart Remote',
    'close': 'Close', 'cancel': 'Cancel', 'save': 'Save', 'del': 'Delete', 'add': 'Add', 'ok': 'OK', 'loading': 'Loading…',
    'aria.device': 'Choose device',
    'dev.none': 'No TV selected', 'dev.tapToPair': 'Tap to pair a TV',
    'st.connected': 'Connected', 'st.connecting': 'Connecting…', 'st.pairing': 'Waiting for pairing', 'st.disconnected': 'Not connected — tap',
    'st.error': 'Error', 'st.waking': 'TV is turning on…', 'st.off': 'Off', 'st.noServer': 'No server connection', 'st.retrying': 'Retrying…',
    'err.noServer': 'Not connected to the server', 'err.timeout': 'Timed out',
    'aria.power': 'Power', 'btn.source': 'Source', 'btn.settings': 'Settings', 'btn.mute': 'Mute',
    'aria.mode': 'Control mode', 'mode.dpad': 'D-pad', 'mode.swipe': 'Swipe', 'mode.mouse': 'Mouse',
    'aria.up': 'Up', 'aria.down': 'Down', 'aria.left': 'Left', 'aria.right': 'Right',
    'tp.swipe': 'Swipe = direction · Tap = OK<br><small>Swipe and hold = scroll fast</small>',
    'tp.mouse': 'Mouse mode: swipe = pointer · tap = click<br><small>Two-finger swipe = scroll page</small>',
    'btn.back': 'Back', 'btn.home': 'Home', 'btn.menu': 'Menu', 'btn.more': 'More',
    'aria.volUp': 'Volume up', 'aria.volDown': 'Volume down', 'aria.chUp': 'Channel up', 'aria.chDown': 'Channel down',
    'aria.rew': 'Rewind', 'aria.ff': 'Fast forward',
    'vol.label': 'VOL', 'vol.labelN': 'VOL {n}', 'vol.labelMuted': 'MUTED', 'ch.label': 'CH',
    'apps.all': 'All…', 'apps.scAdd': '＋ Scene', 'app.opening': 'Opening {name}…',
    'tv.offPressPower': 'TV is off — press power first',
    'kbd.open': 'Type with keyboard', 'kbd.title': 'Type on TV', 'kbd.ph': "Type here — letters appear instantly in the TV's text box.",
    'kbd.clear': 'Clear', 'kbd.paste': 'Paste', 'kbd.mic': 'Voice typing', 'kbd.send': 'Send ↵',
    'sync.live': 'Live', 'sync.sending': 'Sending…', 'sync.error': 'Error', 'kbd.sent': 'Sent ✓',
    'kbd.focusOk': 'A text field is open on the TV ✓ — what you type goes there.',
    'kbd.focusNone': 'No system text field detected on the TV. Select a text box on the TV. Apps like YouTube and Netflix use their own keyboard, so typing does not reach them.',
    'kbd.noReg': 'The TV did not answer the remote keyboard registration. Please send the diagnostic log.',
    'kbd.pasteFail': 'Could not read the clipboard — long-press to paste', 'mic.none': 'No speech recognition found on this phone',
    'dev.title': 'TVs', 'dev.saved': 'Saved', 'dev.selected': 'Selected', 'dev.connect': 'Connect', 'dev.select': 'Select',
    'dev.scan': 'Search for TVs', 'dev.scanAgain': 'Search again', 'dev.searching': 'Searching…', 'dev.found': 'Found on the network', 'dev.pair': 'Pair',
    'dev.noneNew': 'No new TV found.', 'dev.noneFound': 'No TV found. Is the TV on and on the same Wi-Fi network? You can also add it by IP address.',
    'dev.manual': 'Add by IP address', 'dev.addPair': 'Add and pair', 'dev.guide': '📘 Setup guide', 'dev.appSettings': '⚙ App settings',
    'type.auto': 'Detect automatically', 'type.samsung': 'Samsung (Tizen)', 'type.lg': 'LG (webOS)', 'type.androidtv': 'Android TV / Google TV',
    'type.roku': 'Roku', 'type.sony': 'Sony Bravia (IP control)', 'type.philips': 'Philips (JointSpace)',
    'pair.connecting': 'Connecting…', 'pair.confirmTitle': 'Confirm on the TV', 'pair.pskTitle': 'Enter the key', 'pair.pinTitle': 'Enter the code',
    'pair.defaultMsg': 'Contacting the TV. Make sure the TV is on and on the same network.',
    'pair.confirm': 'Confirm', 'pair.help': 'Help', 'pair.verifying': 'Verifying…', 'pair.connected': 'Connected ✓', 'pair.error': 'Connection error',
    'more.title': 'Numbers and more keys', 'key.info': 'Info', 'key.guide': 'Guide', 'key.prev': 'Previous', 'key.stop': 'Stop',
    'key.next': 'Next', 'key.exit': 'Exit', 'key.home': 'Home', 'key.back': 'Back', 'key.playPause': 'Play/Pause', 'key.mute': 'Mute',
    'aria.red': 'Red', 'aria.green': 'Green', 'aria.yellow': 'Yellow', 'aria.blue': 'Blue',
    'cast.btn': 'Show photo / video from phone', 'cast.sending': 'Sending to TV…', 'cast.opened': 'Opened on TV: {name}',
    'cast.showing': 'Showing on TV', 'cast.stop': 'Stop', 'cast.stopped': 'Stopped showing', 'share.opening': 'Opening on TV ✓',
    'timer.title': 'Sleep timer', 'timer.info': 'The TV turns itself off when the time is up.',
    'timer.infoActive': '{name} will turn off at {time} ({left} left)', 'timer.infoFade': '; the volume is lowered gently in the last minutes',
    'unit.min': 'min', 'unit.hour': 'hours', 'unit.oneHalf': '1.5', 'time.m': '{m}m', 'time.h': '{h}h', 'time.hm': '{h}h {m}m',
    'timer.customPh': 'Custom time (minutes)', 'timer.set': 'Set', 'timer.fade': 'Gently lower the volume in the last 5 minutes before turning off',
    'timer.cancel': 'Cancel timer', 'timer.setFlash': 'Turning off in {left}', 'timer.badMin': 'Enter a time between 1 and 720 minutes',
    'timer.cancelled': 'Timer cancelled', 'timer.fired': 'Timer: TV turned off',
    'sched.title': 'Daily schedule', 'sched.on': 'On', 'sched.off': 'Off', 'sched.daily': 'Every day', 'sched.enabled': 'Enabled',
    'sched.noteOn': '"On" needs the TV\'s turn-on-over-network setting enabled (LG: Settings → General → Mobile TV On).',
    'sched.noteWifi': 'At the set time the phone must be on the same Wi-Fi as the TV. If the phone is asleep, it may happen a few minutes late.',
    'vol.title': 'Volume', 'vol.mute': 'Mute', 'vol.unmute': 'Unmute',
    'src.title': 'Sources and apps', 'src.inputs': 'Sources', 'src.apps': 'Apps', 'src.filterPh': 'Search apps…',
    'src.noMatch': 'No matching app.', 'src.noList': 'Could not get the app list.', 'src.selected': '{name} selected',
    'ch.title': 'Channels', 'ch.filterPh': 'Channel name or number…', 'ch.name': 'Channel {n}', 'ch.fav': 'Favourite',
    'ch.none': "No channels found. The list only includes the TV's own antenna/satellite channels.",
    'sc.title': 'Scene', 'sc.name': 'Name', 'sc.namePh': 'Movie mode',
    'sc.t.on': 'Turn TV on', 'sc.t.app': 'Open app', 'sc.t.volume': 'Set volume', 'sc.t.input': 'Switch source', 'sc.t.key': 'Press key',
    'sc.t.wait': 'Wait (seconds)', 'sc.t.off': 'Turn TV off',
    'sc.l.on': 'Turn TV on', 'sc.l.off': 'Turn TV off', 'sc.l.app': 'App: {v}', 'sc.l.input': 'Source: {v}', 'sc.l.key': 'Key: {v}',
    'sc.l.volume': 'Volume: {v}', 'sc.l.wait': 'Wait: {v} s',
    'sc.stepAdd': 'Add step', 'sc.saveRun': 'Save and run', 'sc.pin': 'Add to home screen', 'sc.noSteps': 'No steps yet. Add steps below; they run in order.',
    'sc.needName': 'Give the scene a name', 'sc.needStep': 'Add at least one step', 'sc.needValue': 'Choose a value for this step',
    'sc.noInput': 'No sources', 'sc.running': 'Running {name}…', 'sc.done': '{name} done ✓', 'sc.saved': 'Scene saved ✓',
    'sc.confirmDel': 'Delete this scene?', 'pin.sent': 'Shortcut request sent', 'pin.unsupported': 'Your home screen does not support adding shortcuts',
    'shortcut.toggle': 'TV On/Off',
    'edit.title': 'Device settings', 'edit.mac': 'MAC address', 'edit.macNote': '(to turn on the TV when it is off)', 'edit.unpair': 'Reset pairing',
    'edit.notif': 'Show remote in notification shade', 'edit.pin': 'Add "On/Off" shortcut to home screen', 'edit.saved': 'Saved ✓',
    'edit.unpaired': 'Pairing reset. The TV will ask for confirmation again when you reconnect.', 'edit.confirmDel': 'Delete this TV?',
    'diag.title': 'Diagnostic log', 'diag.note': 'Open this right after the problem happens and send a screenshot or the copied text.',
    'diag.refresh': 'Refresh', 'diag.copy': 'Copy', 'diag.empty': '(log is empty)', 'diag.copied': 'Copied ✓', 'diag.copyFail': 'Could not copy; long-press the text to select it',
    'set.title': 'App settings', 'set.lang': 'Language', 'set.langAuto': 'Phone language ({lang})', 'set.awake': 'Keep screen on',
    'set.aw0': 'No (phone setting)', 'set.aw1': 'Turn off 1 minute after last touch', 'set.aw3': 'Turn off 3 minutes after last touch (recommended)',
    'set.aw10': 'Turn off 10 minutes after last touch', 'set.awAlways': 'Always on while the app is open',
    'set.volKeys': "Phone volume buttons change the TV's volume", 'set.haptics': 'Vibrate on key press',
    'guide.title': 'Setup guide',
  },
  native: [
    [`Philips TV yanıt verdi ama kumanda arayüzü (JointSpace) bulunamadı.`, `The Philips TV responded, but its remote control interface (JointSpace) was not found.`],
    [`WebSocket el sıkışması başarısız`, `WebSocket handshake failed`],
    [`TV eşleştirmeyi kesti (%s). TV'de "Android TV Remote Service" uygulaması eski olabilir; Philips ise bu TV'yi "Philips (JointSpace)" türüyle ekleyin.`, `The TV interrupted pairing (%s). The TV's "Android TV Remote Service" app may be out of date; for Philips, add this TV as "Philips (JointSpace)".`],
    [`TV eşleşmeyi tanımıyor. Tekrar bağlanınca yeni kod istenecek.`, `The TV no longer recognises the pairing. A new code will be requested when you reconnect.`],
    [`Android TV kumanda servisi kapalı (6467). TV açık mı? TV'de "Android TV Remote Service" yüklü ve güncel olmalı. Philips ise "Philips (JointSpace)" türünü deneyin.`, `The Android TV remote service is closed (6467). Is the TV on? "Android TV Remote Service" must be installed and up to date on the TV. For Philips, try the "Philips (JointSpace)" type.`],
    [`Android TV'ye bağlanılamadı (6467): %s`, `Could not connect to the Android TV (6467): %s`],
    [`Kod hatalı`, `Wrong code`],
    [`TV eşleştirmeyi reddetti (%s)`, `The TV rejected pairing (%s)`],
    [`TV ekranında görünen 6 haneli kodu girin.`, `Enter the 6-character code shown on the TV.`],
    [`Kod girilmedi (zaman aşımı)`, `No code entered (timed out)`],
    [`Şu an kod beklenmiyor`, `No code is expected right now`],
    [`Kod hatalı, TV'deki kodu tekrar girin`, `Wrong code, enter the code on the TV again`],
    [`Android TV yanıt vermedi`, `The Android TV did not respond`],
    [`TV bağlı değil`, `TV not connected`],
    [`Bilinmeyen tuş: %s`, `Unknown key: %s`],
    [`Cihaz bulunamadı`, `Device not found`],
    [`Desteklenmeyen tür: %s`, `Unsupported type: %s`],
    [`Bilinmeyen komut: %s`, `Unknown command: %s`],
    [`TV açılmadı veya bağlanılamadı`, `The TV did not turn on or could not be reached`],
    [`IP adresi gerekli`, `IP address required`],
    [`TV türü algılanamadı. Türü elle seçin.`, `Could not detect the TV type. Choose the type manually.`],
    [`TV medyayı reddetti (%s)`, `The TV rejected the media (%s)`],
    [`TV'ye %s adresinde ulaşılamıyor. TV kapalı olabilir ya da ağ adresi değişmiş olabilir; uygulama TV'yi ağda arıyor…`, `Cannot reach the TV at %s. The TV may be off or its network address may have changed; the app is searching the network for it…`],
    [`Bu TV PIN istemiyor`, `This TV does not ask for a PIN`],
    [`Bu uygulama TV'de bulunamadı`, `This app was not found on the TV`],
    [`TV uygulamayı açmadı (DIAL %s)`, `The TV did not open the app (DIAL %s)`],
    [`Bu TV için uygulama başlatma desteklenmiyor`, `Launching apps is not supported on this TV`],
    [`Bu TV ses seviyesini bildirmiyor`, `This TV does not report its volume`],
    [`Bu TV'de ses seviyesi doğrudan ayarlanamıyor`, `The volume cannot be set directly on this TV`],
    [`Bu TV'de kaynak listesi desteklenmiyor`, `The source list is not supported on this TV`],
    [`Bu TV'de kanal listesi desteklenmiyor`, `The channel list is not supported on this TV`],
    [`Bu TV'ye bağlantı gönderilemiyor`, `Links cannot be sent to this TV`],
    [`Bu TV ağdan medya oynatmayı (DLNA) desteklemiyor ya da bu özellik TV'de kapalı.`, `This TV does not support network media playback (DLNA), or the feature is turned off on the TV.`],
    [`TV'nin MAC adresi bilinmiyor. TV açıkken uygulamayla bir kez bağlanın ya da TV'de Ayarlar → Genel → Bu TV hakkında bölümündeki MAC adresini cihaz ayarlarına (⋯) girin.`, `The TV's MAC address is unknown. Connect once with the app while the TV is on, or enter the MAC address from the TV's Settings → General → About this TV into the device settings (⋯).`],
    [`Geçersiz MAC adresi: %s`, `Invalid MAC address: %s`],
    [`Geçersiz MAC adresi`, `Invalid MAC address`],
    [`Önce bir TV seçin`, `Choose a TV first`],
    [`Yalnızca fotoğraf ve video gönderilebilir`, `Only photos and videos can be sent`],
    [`Dosya seçici açılamadı`, `Could not open the file picker`],
    [`Telefonun ağ adresi bulunamadı`, `Could not find the phone's network address`],
    [`LG eşleştirme hatası: %s`, `LG pairing error: %s`],
    [`LG TV kumanda bağlantısını kabul etmiyor. TV'de şunu açın: Ayarlar → Ağ → "LG Connect Apps" = Açık (yeni modellerde: Ayarlar → Genel → Cihazlar → "Mobil TV Açık" / harici cihaz bağlantısı). TV tamamen açık olmalı.`, `The LG TV does not accept the remote connection. On the TV, turn on: Settings → Network → "LG Connect Apps" = On (newer models: Settings → General → Devices → "Mobile TV On" / external device connection). The TV must be fully on.`],
    [`LG TV'ye bağlanılamadı — %s`, `Could not connect to the LG TV — %s`],
    [`TV ekranındaki bağlantı isteğini "Kabul Et" ile onaylayın.`, `Confirm the connection request on the TV screen with "Accept".`],
    [`Eşleştirme zaman aşımı`, `Pairing timed out`],
    [`TV yanıt vermedi`, `The TV did not respond`],
    [`TV bu komuta izin vermiyor (%s). Cihaz ayarlarından eşleşmeyi sıfırlayıp tekrar eşleştirin.`, `The TV does not allow this command (%s). Reset the pairing in the device settings and pair again.`],
    [`İmleç bağlantısı yok`, `No pointer connection`],
    [`Tuş gönderilemedi`, `Could not send the key`],
    [`Philips eşleşmesi geçersiz. Cihaz ayarlarından eşleşmeyi sıfırlayın.`, `The Philips pairing is invalid. Reset the pairing in the device settings.`],
    [`Philips hata %s`, `Philips error %s`],
    [`Philips TV'ye ulaşılamadı (1925/1926). TV açık mı? Eski modellerde TV'de JointSpace'i açmak gerekebilir.`, `Could not reach the Philips TV (1925/1926). Is the TV on? Older models may need JointSpace enabled on the TV.`],
    [`Philips eşleştirme isteği reddedildi (%s)`, `The Philips pairing request was rejected (%s)`],
    [`TV ekranında görünen 4 haneli PIN'i girin.`, `Enter the 4-digit PIN shown on the TV.`],
    [`PIN girilmedi (zaman aşımı)`, `No PIN entered (timed out)`],
    [`Şu an PIN beklenmiyor`, `No PIN is expected right now`],
    [`PIN kabul edilmedi, TV'deki PIN'i tekrar girin`, `PIN not accepted, enter the PIN on the TV again`],
    [`Uygulama bulunamadı`, `App not found`],
    [`Philips JointSpace yazı göndermeyi desteklemiyor. Klavye için bu TV'yi "Android TV" türüyle de ekleyin.`, `Philips JointSpace does not support sending text. For the keyboard, also add this TV as "Android TV".`],
    [`Roku'da "Mobil uygulamalarla kontrol" kapalı`, `"Control by mobile apps" is turned off on the Roku`],
    [`Roku'ya yalnızca YouTube bağlantısı gönderilebilir`, `Only YouTube links can be sent to a Roku`],
    [`Samsung TV kumanda bağlantısını kabul etmiyor. TV tamamen açık mı? Ayarlar → Genel → Harici Cihaz Yöneticisi → Cihaz Bağlantı Yöneticisi'nde erişimi açın.`, `The Samsung TV does not accept the remote connection. Is the TV fully on? Allow access in Settings → General → External Device Manager → Device Connection Manager.`],
    [`Samsung TV'ye bağlanılamadı — %s`, `Could not connect to the Samsung TV — %s`],
    [`TV ekranındaki "İzin Ver" istemini onaylayın.`, `Confirm the "Allow" prompt on the TV screen.`],
    [`Onay zaman aşımı`, `Confirmation timed out`],
    [`Bağlantı kapandı`, `Connection closed`],
    [`TV bağlantıyı reddetti (TV ayarlarından izin verin)`, `The TV refused the connection (allow it in the TV settings)`],
    [`PSK hatalı`, `Wrong PSK`],
    [`Sony hata`, `Sony error`],
    [`TV'de IP kontrolü için belirlediğiniz Ön Paylaşımlı Anahtarı (PSK) girin.`, `Enter the Pre-Shared Key (PSK) you set for IP control on the TV.`],
    [`PSK hatalı, tekrar girin.`, `Wrong PSK, enter it again.`],
    [`Bu TV'de bu tuş yok`, `This TV does not have this key`],
    [`Geçersiz yanıt`, `Invalid response`],
    [`WebSocket reddedildi: %s`, `WebSocket rejected: %s`],
    [`Bağlantı kapalı`, `Connection closed`],
    [`Bağlantı koptu`, `Connection lost`],
    [`TV açılıyor…`, `TV is turning on…`],
    [`TV açılmadı. TV'de Ayarlar → Genel → Mobil TV Açık ayarı açık mı? (%s)`, `The TV did not turn on. Is Settings → General → Mobile TV On enabled on the TV? (%s)`],
    [`TV açılmadı. TV'de Ayarlar → Genel → Mobil TV Açık ayarı açık mı?`, `The TV did not turn on. Is Settings → General → Mobile TV On enabled on the TV?`],
  ],
  frag: [
    ['(şifreli)', '(encrypted)'], ['kapalı (bağlantı reddedildi)', 'closed (connection refused)'], ["TV'ye ulaşılamıyor", 'TV unreachable'],
    ['zaman aşımı', 'timed out'], ['güvenli bağlantı kurulamadı', 'secure connection failed'], [', hata ', ', error '],
  ],
  guide: `
      <p class="muted small">TV menu names vary slightly by model and year; look for the closest option.</p>
      <details class="guide-sec" data-g="genel" open>
        <summary>🚀 Quick start (all TVs)</summary>
        <ol>
          <li><b>Turn the TV on</b> and make sure it is on the <b>same Wi-Fi network</b> as your phone. Don't use a guest network or VPN.</li>
          <li>Open your <b>TV brand's</b> section below and turn on the setting it describes once on the TV.</li>
          <li>In the app, tap the TV name at the top → <b>Search for TVs</b>. When your TV appears, tap <b>Pair</b>.</li>
          <li>If the TV isn't found, use <b>Add by IP address</b>. The TV's IP address is shown in the TV's network settings (e.g. 192.168.1.35).</li>
          <li><b>Accept the prompt</b> on the TV screen, or type the <b>code</b> shown on the screen into the app.</li>
          <li>After connecting once while the TV is on, the app remembers it. Next time it <b>connects automatically</b> and can turn the TV on (if the TV supports it). If the TV's network address changes, the app finds it on the network by itself.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="lg">
        <summary>LG (webOS)</summary>
        <ol>
          <li>Enable the remote connection: <span class="path">Settings → Network → LG Connect Apps → On</span><br><small>On newer models: <span class="path">Settings → General → Devices → External device connection</span></small></li>
          <li>To turn it on while off: <span class="path">Settings → General → Mobile TV On (Turn on via Wi-Fi) → On</span>. It is more reliable with <span class="path">Quick Start+</span> also on.</li>
          <li>Pairing: confirm the request on the TV screen by pressing <b>Accept</b> on the TV remote.</li>
          <li><b>Keyboard:</b> works in the TV's own text fields (settings, Wi-Fi password, browser, search). Apps like YouTube and Netflix use their own keyboard, so typing doesn't reach them.</li>
          <li><b>Mouse mode</b> (Magic Remote pointer) is LG-only: the <b>Mouse</b> tab on the remote.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="samsung">
        <summary>Samsung (Tizen, 2016 and later)</summary>
        <ol>
          <li>Pairing: on the first connection, confirm the <b>Allow</b> prompt on the TV screen.</li>
          <li>If you denied it by mistake: allow the app in <span class="path">Settings → General → External Device Manager → Device Connection Manager → Device List</span>.</li>
          <li>To turn it on while off: <span class="path">Settings → General → Network → Expert Settings → Power On with Mobile → On</span></li>
          <li><b>Keyboard:</b> while a text field is open on the TV, everything you type is sent in full.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="androidtv">
        <summary>Android TV / Google TV (Sony, Philips, TCL, Xiaomi, Hisense, Chromecast…)</summary>
        <ol>
          <li><b>Android TV Remote Service</b> (built into Google TV) must be up to date on the TV: Google Play on the TV → My apps → update.</li>
          <li>Pairing: type the <b>6-character code</b> shown on the TV screen into the app (letters and numbers).</li>
          <li><b>Keyboard:</b> while a text field is open on the TV, full text (including accented letters) is sent. If no field is detected, it types letter by letter.</li>
          <li>Turning on while off depends on the TV's network standby setting. E.g. Sony: <span class="path">Settings → Network → Remote start</span>, Philips: <span class="path">Wireless and networks → Switch on with Wi-Fi (WoWLAN)</span>.</li>
          <li>If you get a "remote service is closed" error, restart the TV and update the Remote Service.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="philips">
        <summary>Philips</summary>
        <ol>
          <li>Add an Android-based Philips first with the <b>Android TV</b> type (the keyboard works this way).</li>
          <li>If it doesn't connect, add it with the <b>Philips (JointSpace)</b> type and enter the <b>4-digit PIN</b> shown on the TV. Keys, power, volume and apps work this way; <b>text cannot be sent</b>.</li>
          <li>To turn it on while off: <span class="path">Settings → Wireless and networks → Wired or Wi-Fi → Switch on with Wi-Fi (WoWLAN) → On</span></li>
          <li><b>Philips without Android</b> (e.g. PFS/PUS series, Saphi): no PIN needed, the app connects by itself. Keys, volume, channels and power work; apps like YouTube and Netflix open through the TV's "open from phone" (DIAL) feature; the home screen shows only the ones the TV allows. <b>Mouse and sending text are not available</b> on these TVs (the TV does not allow them over the network).</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="sony">
        <summary>Sony Bravia (IP control)</summary>
        <ol>
          <li>For an Android-based Bravia, adding it as <b>Android TV</b> is recommended (for the keyboard).</li>
          <li>For IP control: <span class="path">Settings → Network → Home network setup → IP control → Authentication → Normal and Pre-Shared Key</span></li>
          <li>In the same menu, set a <b>Pre-Shared Key</b> (e.g. 1234) and type this key into the app when pairing.</li>
          <li>To turn it on while off: <span class="path">Settings → Network → Remote start → On</span></li>
        </ol>
      </details>
      <details class="guide-sec" data-g="roku">
        <summary>Roku (Roku TV, TCL/Hisense Roku, Roku Stick)</summary>
        <ol>
          <li><span class="path">Settings → System → Advanced system settings → Control by mobile apps → Network access → Default</span></li>
          <li>No pairing needed; it connects as soon as the TV is found.</li>
          <li><b>Keyboard:</b> full text is sent while a search box is open.</li>
        </ol>
      </details>
      <details class="guide-sec" data-g="ozellik">
        <summary>✨ How to use the features</summary>
        <ul>
          <li><b>Type with keyboard:</b> the blue button at the bottom. Text reaches the TV as you type; <b>Send</b> = Enter. The panel opens by itself when a text field opens on the TV. You can also type by voice with the microphone.</li>
          <li><b>D-pad · Swipe · Mouse:</b> the tabs above the arrow keys. In Swipe, slide your finger; tap for OK.</li>
          <li><b>Volume and channels:</b> tap <b>VOL</b> in the middle → volume slider. <b>CH</b> → channel list and favourites (the TV's own channels).</li>
          <li><b>Phone volume buttons</b> change the TV's volume (can be turned off in App settings).</li>
          <li><b>Source:</b> HDMI inputs and all apps installed on the TV.</li>
          <li><b>Timer</b> (clock at the top right): turn off after a set time (volume is lowered gently in the last 5 minutes) and turn on/off at a set time every day.</li>
          <li><b>Scene:</b> <b>＋ Scene</b> in the app row. E.g. "Movie mode": turn TV on → Netflix → volume 20. Tap = run, press and hold = edit.</li>
          <li><b>Photo / video:</b> <b>123 · More</b> → "Show photo / video from phone", or <b>Share → Smart Remote</b> in the gallery. While it is showing, tap <b>Stop</b> in the bar at the top.</li>
          <li><b>YouTube link:</b> in YouTube, <b>Share → Smart Remote</b> → the video opens on the TV.</li>
          <li><b>Shortcut and notification:</b> <b>⋯</b> in the TV list → On/Off shortcut on the home screen, remote in the notification shade.</li>
          <li><b>Language:</b> the app opens in your phone's language; change it in <b>⚙ App settings → Language</b>.</li>
        </ul>
      </details>
      <details class="guide-sec" data-g="sorun">
        <summary>🛠 Troubleshooting</summary>
        <ul>
          <li><b>TV not found:</b> are the phone and TV on the same network? "Guest network / AP isolation" must be off on the router, and VPN must be off. Add the TV by IP address.</li>
          <li><b>Can't connect although the TV is on:</b> the router may have given the TV a new network address; the app searches for the TV and finds it by itself. To prevent this, give the TV a fixed IP (DHCP reservation) in the router settings.</li>
          <li><b>"Does not accept the connection" / "refused":</b> turn on the remote setting in your brand's section and turn the TV fully on (not standby). If needed, unplug the TV for 1 minute.</li>
          <li><b>Doesn't turn on while off:</b> the "turn on remotely" setting for your brand must be on, the TV must be plugged in, and you must have connected with the app at least once while the TV was on.</li>
          <li><b>Connecting takes a while after turning on:</b> the TV itself needs 15–25 seconds to start; this is normal. "TV is turning on…" is shown meanwhile, and keys you press are sent when the TV is ready.</li>
          <li><b>Keyboard doesn't type:</b> a system text field must be open on the TV. Text cannot be sent to apps' own on-screen keyboards (YouTube, Netflix).</li>
          <li><b>Pairing broken:</b> in the TV list, <b>⋯ → Reset pairing</b>, then connect again.</li>
          <li><b>Security warning (Play Protect / antivirus):</b> it appears because the app was installed from outside Google Play. Choose "Install anyway" and add the app to your antivirus exceptions.</li>
          <li><b>Still not working:</b> in the TV list, <b>⋯ → Diagnostic log → Copy</b> and share the log; the cause shows up there.</li>
        </ul>
      </details>`,
};
