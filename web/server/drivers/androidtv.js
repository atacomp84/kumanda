// Android TV / Google TV (Sony, Philips, TCL, Xiaomi, Hisense Android, Chromecast GTV...)
// "Android TV Remote v2" protokolü: TLS 6467 eşleştirme (TV'de 6 haneli kod), 6466 komut.
// Klavye: TV'de bir metin alanı açıkken IME BatchEdit ile tam Unicode (Türkçe dahil) yazılır;
// IME bilgisi gelmemişse tuş kodlarıyla (ASCII) yazmaya düşer.
const path = require('path');
const protobuf = require('protobufjs');
const { AndroidRemote, RemoteKeyCode, RemoteDirection } = require('androidtv-remote');
const { BaseDriver, diffText } = require('./base');

const root = protobuf.loadSync(path.join(__dirname, 'remotemessage.proto'));
const RemoteMessage = root.lookupType('remote.RemoteMessage');

const K = RemoteKeyCode;
const KEYS = {
  POWER: K.KEYCODE_POWER, UP: K.KEYCODE_DPAD_UP, DOWN: K.KEYCODE_DPAD_DOWN, LEFT: K.KEYCODE_DPAD_LEFT,
  RIGHT: K.KEYCODE_DPAD_RIGHT, OK: K.KEYCODE_DPAD_CENTER, BACK: K.KEYCODE_BACK, HOME: K.KEYCODE_HOME,
  MENU: K.KEYCODE_MENU, EXIT: K.KEYCODE_BACK, SETTINGS: K.KEYCODE_SETTINGS, INFO: K.KEYCODE_INFO,
  GUIDE: K.KEYCODE_GUIDE, INPUT: K.KEYCODE_TV_INPUT, SEARCH: K.KEYCODE_SEARCH,
  VOL_UP: K.KEYCODE_VOLUME_UP, VOL_DOWN: K.KEYCODE_VOLUME_DOWN, MUTE: K.KEYCODE_VOLUME_MUTE,
  CH_UP: K.KEYCODE_CHANNEL_UP, CH_DOWN: K.KEYCODE_CHANNEL_DOWN,
  PLAY: K.KEYCODE_MEDIA_PLAY, PAUSE: K.KEYCODE_MEDIA_PAUSE, PLAY_PAUSE: K.KEYCODE_MEDIA_PLAY_PAUSE,
  STOP: K.KEYCODE_MEDIA_STOP, REW: K.KEYCODE_MEDIA_REWIND, FF: K.KEYCODE_MEDIA_FAST_FORWARD,
  NEXT: K.KEYCODE_MEDIA_NEXT, PREV: K.KEYCODE_MEDIA_PREVIOUS,
  RED: K.KEYCODE_PROG_RED, GREEN: K.KEYCODE_PROG_GREEN, YELLOW: K.KEYCODE_PROG_YELLOW, BLUE: K.KEYCODE_PROG_BLUE,
  BACKSPACE: K.KEYCODE_DEL, ENTER: K.KEYCODE_ENTER,
};
for (let i = 0; i <= 9; i++) KEYS['NUM_' + i] = K['KEYCODE_' + i];

const CHAR_KEYS = {
  ' ': K.KEYCODE_SPACE, '.': K.KEYCODE_PERIOD, ',': K.KEYCODE_COMMA, '@': K.KEYCODE_AT, '-': K.KEYCODE_MINUS,
  '/': K.KEYCODE_SLASH, '=': K.KEYCODE_EQUALS, '+': K.KEYCODE_PLUS, ';': K.KEYCODE_SEMICOLON,
  "'": K.KEYCODE_APOSTROPHE, '*': K.KEYCODE_STAR, '#': K.KEYCODE_POUND, '\\': K.KEYCODE_BACKSLASH,
  '[': K.KEYCODE_LEFT_BRACKET, ']': K.KEYCODE_RIGHT_BRACKET, '`': K.KEYCODE_GRAVE, '\n': K.KEYCODE_ENTER,
};
// Türkçe karakterleri tuş moduna düşüldüğünde en yakın ASCII'ye çevir
const TR = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };

const APPS = {
  youtube: 'https://www.youtube.com', netflix: 'https://www.netflix.com/title',
  prime: 'https://app.primevideo.com', disney: 'https://www.disneyplus.com', spotify: 'spotify://',
};

class AndroidTVDriver extends BaseDriver {
  constructor(device) {
    super(device);
    this.textMode = 'replace';
    this.ime = { imeCounter: null, fieldCounter: null };
    this.rx = Buffer.alloc(0);
  }

  async connect() {
    this.setState('connecting');
    const opts = { pairing_port: 6467, remote_port: 6466, service_name: 'Akilli Kumanda' };
    if (this.device.cert) opts.cert = this.device.cert;
    const r = new AndroidRemote(this.device.host, opts);
    this.remote = r;
    r.on('secret', () => this.setState('pairing', { pair: { kind: 'pin', message: 'TV ekranında görünen 6 haneli kodu girin.' } }));
    r.on('ready', () => {
      if (!this.device.cert) this.persist({ cert: r.getCertificate() });
      this._attachIme();
      this.setState('connected');
    });
    r.on('unpaired', () => {
      this.persist({ cert: null });
      this.setState('error', { message: 'Eşleşme TV tarafından iptal edildi. Tekrar eşleştirin.' });
    });
    this.screenOn = true;
    r.on('powered', (on) => { this.screenOn = Boolean(on); }); // TV bekleme modunda da bağlı kalabilir
    r.on('volume', (v) => this.emit('info', { volume: v }));
    r.on('current_app', (app) => this.emit('info', { app }));
    r.on('error', () => {});
    this._watchdog();
    r.start().then((ok) => {
      if (ok === undefined && this.state !== 'connected') this.setState('error', { message: 'Android TV\'ye bağlanılamadı (6466/6467 portları).' });
    }).catch((e) => this.setState('error', { message: e.message }));
  }

  // Kütüphane bazı ağ hatalarında sessiz kalır; makul sürede bağlanamazsak hata göster
  _watchdog(ms = 9000) {
    clearTimeout(this._wd);
    this._wd = setTimeout(() => {
      if (this.state === 'connecting') {
        try { this.remote?.stop(); } catch { /* */ }
        this.setState('error', { message: 'Android TV yanıt vermiyor. TV açık mı, aynı ağda mı?' });
      }
    }, ms);
  }

  async submitPin(pin) {
    const ok = await this.remote.sendCode(String(pin).trim().toUpperCase());
    if (ok === false) throw new Error('Kod hatalı');
    this.setState('connecting');
    this._watchdog(15000);
  }

  // Kütüphanenin soketini dinleyip IME sayaçlarını yakala (metin alanı açıldı mı?)
  _attachIme() {
    const client = this.remote.remoteManager?.client;
    if (!client || client === this._client) return;
    this._client = client;
    this.rx = Buffer.alloc(0);
    client.on('data', (chunk) => {
      this.rx = Buffer.concat([this.rx, chunk]);
      for (;;) {
        const reader = protobuf.Reader.create(this.rx);
        let msg;
        try { msg = RemoteMessage.decodeDelimited(reader); } catch { break; }
        this.rx = this.rx.subarray(reader.pos);
        this._onMessage(msg);
        if (!this.rx.length) break;
      }
    });
  }

  _onMessage(msg) {
    if (msg.remoteImeBatchEdit) {
      this.ime.imeCounter = msg.remoteImeBatchEdit.imeCounter;
      this.ime.fieldCounter = msg.remoteImeBatchEdit.fieldCounter;
    }
    if (msg.remoteImeKeyInject?.textFieldStatus) {
      this.ime.fieldCounter = msg.remoteImeKeyInject.textFieldStatus.counterField;
      if (this.ime.imeCounter === null) this.ime.imeCounter = 0;
    }
    if (msg.remoteImeShowRequest) {
      const st = msg.remoteImeShowRequest.remoteTextFieldStatus;
      if (st) {
        this.ime.fieldCounter = st.counterField;
        if (this.ime.imeCounter === null) this.ime.imeCounter = 0;
        this.emit('ime', { open: true, text: st.value || '' });
      }
    }
  }

  _write(payload) {
    const c = this.remote?.remoteManager?.client;
    if (!c || c.destroyed) throw new Error('TV bağlı değil');
    c.write(RemoteMessage.encodeDelimited(RemoteMessage.create(payload)).finish());
  }

  // Kütüphane kopan bağlantıyı ~1 sn sonra kendisi yeniler; o sırada basılan tuş kaybolmasın
  async _waitLink(ms = 5000) {
    const end = Date.now() + ms;
    for (;;) {
      const c = this.remote?.remoteManager?.client;
      if (c && !c.destroyed && c === this._client) return;
      if (Date.now() > end) throw new Error('TV bağlı değil');
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  async key(name, direction) {
    await this._waitLink();
    if (name === 'POWER') return this.remote.sendKey(this.screenOn ? K.KEYCODE_SLEEP : K.KEYCODE_POWER, RemoteDirection.SHORT);
    const code = KEYS[name] ?? K[name];
    if (code === undefined) throw new Error('Bilinmeyen tuş: ' + name);
    const dir = direction === 'Press' ? RemoteDirection.START_LONG : direction === 'Release' ? RemoteDirection.END_LONG : RemoteDirection.SHORT;
    this.remote.sendKey(code, dir);
  }

  async applyText(next, prev) {
    await this._waitLink();
    if (this.ime.imeCounter !== null && this.ime.fieldCounter !== null) {
      const len = [...next].length;
      this._write({
        remoteImeBatchEdit: {
          imeCounter: this.ime.imeCounter,
          fieldCounter: this.ime.fieldCounter,
          editInfo: [{ insert: 1, textFieldStatus: { start: len - 1, end: len - 1, value: next } }],
        },
      });
      return;
    }
    // Yedek: tuş kodlarıyla yaz
    const { del, ins } = diffText(prev, next);
    for (let i = 0; i < del; i++) this.remote.sendKey(K.KEYCODE_DEL, RemoteDirection.SHORT);
    for (const raw of ins) {
      const ch = (TR[raw] || raw).toLowerCase();
      let code = CHAR_KEYS[ch];
      if (code === undefined && /[a-z]/.test(ch)) code = K['KEYCODE_' + ch.toUpperCase()];
      if (code === undefined && /[0-9]/.test(ch)) code = K['KEYCODE_' + ch];
      if (code !== undefined) this.remote.sendKey(code, RemoteDirection.SHORT);
      await new Promise((r) => setTimeout(r, 25));
    }
  }

  async enter() { await this._waitLink(); this.remote.sendKey(K.KEYCODE_ENTER, RemoteDirection.SHORT); }
  async launch(app) { await this._waitLink(); this.remote.sendAppLink(APPS[app] || app); }
  async disconnect() { try { this.remote?.stop(); } catch { /* yok */ } }
}

module.exports = AndroidTVDriver;
