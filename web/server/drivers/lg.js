// LG webOS — SSAP WebSocket protokolü.
// Eşleştirme: TV ekranında "Kabul et" istemi çıkar, onaylanınca client-key kaydedilir.
const WebSocket = require('ws');
const { BaseDriver, lookupMac } = require('./base');

const PERMISSIONS = ['LAUNCH', 'LAUNCH_WEBAPP', 'APP_TO_APP', 'CLOSE', 'TEST_OPEN', 'TEST_PROTECTED',
  'CONTROL_AUDIO', 'CONTROL_DISPLAY', 'CONTROL_INPUT_JOYSTICK', 'CONTROL_INPUT_MEDIA_RECORDING',
  'CONTROL_INPUT_MEDIA_PLAYBACK', 'CONTROL_INPUT_TV', 'CONTROL_POWER', 'READ_APP_STATUS',
  'READ_CURRENT_CHANNEL', 'READ_INPUT_DEVICE_LIST', 'READ_NETWORK_STATE', 'READ_RUNNING_APPS',
  'READ_TV_CHANNEL_LIST', 'WRITE_NOTIFICATION_TOAST', 'READ_POWER_STATE', 'READ_COUNTRY_INFO',
  'READ_SETTINGS', 'CONTROL_TV_SCREEN', 'CONTROL_TV_STANBY', 'CONTROL_FAVORITE_GROUP',
  'CONTROL_USER_INFO', 'CHECK_BLUETOOTH_DEVICE', 'CONTROL_BLUETOOTH', 'CONTROL_TIMER_INFO',
  'STB_INTERNAL_CONNECTION', 'CONTROL_RECORDING', 'READ_RECORDING_STATE', 'WRITE_RECORDING_LIST',
  'READ_RECORDING_LIST', 'READ_RECORDING_SCHEDULE', 'WRITE_RECORDING_SCHEDULE',
  'READ_STORAGE_DEVICE_LIST', 'READ_TV_PROGRAM_INFO', 'CONTROL_BOX_CHANNEL',
  'READ_TV_ACR_AUTH_TOKEN', 'READ_TV_CONTENT_STATE', 'READ_TV_CURRENT_TIME',
  'ADD_LAUNCHER_CHANNEL', 'SET_CHANNEL_SKIP', 'RELEASE_CHANNEL_SKIP', 'CONTROL_CHANNEL_BLOCK',
  'DELETE_SELECT_CHANNEL', 'CONTROL_CHANNEL_GROUP', 'SCAN_TV_CHANNELS', 'CONTROL_TV_POWER', 'CONTROL_WOL'];

const MANIFEST = {
  manifestVersion: 1,
  appVersion: '1.1',
  signed: {
    created: '20140509',
    appId: 'com.lge.test',
    vendorId: 'com.lge',
    localizedAppNames: { '': 'LG Remote App', 'ko-KR': '리모컨 앱', 'zxx-XX': 'ЛГ Rэмotэ AПП' },
    localizedVendorNames: { '': 'LG Electronics' },
    permissions: ['TEST_SECURE', 'CONTROL_INPUT_TEXT', 'CONTROL_MOUSE_AND_KEYBOARD', 'READ_INSTALLED_APPS',
      'READ_LGE_SDX', 'READ_NOTIFICATIONS', 'SEARCH', 'WRITE_SETTINGS', 'WRITE_NOTIFICATION_ALERT',
      'CONTROL_POWER', 'READ_CURRENT_CHANNEL', 'READ_RUNNING_APPS', 'READ_UPDATE_INFO',
      'UPDATE_FROM_REMOTE_APP', 'READ_LGE_TV_INPUT_EVENTS', 'READ_TV_CURRENT_TIME'],
    serial: '2f930e2d2cfe083771f68e4fe7bb07',
  },
  permissions: PERMISSIONS,
  signatures: [{
    signatureVersion: 1,
    signature: 'eyJhbGdvcml0aG0iOiJSU0EtU0hBMjU2Iiwia2V5SWQiOiJ0ZXN0LXNpZ25pbmctY2VydCIsInNpZ25hdHVyZVZlcnNpb24iOjF9.hrVRgjCwXVvE2OOSpDZ58hR+59aFNwYDyjQgKk3auukd7pcegmE2CzPCa0bJ0ZsRAcKkCTJrWo5iDzNhMBWRyaMOv5zWSrthlf7G128qvIlpMT0YNY+n/FaOHE73uLrS/g7swl3/qH/BGFG2Hu4RlL48eb3lLKqTt2xKHdCs6Cd4RMfJPYnzgvI4BNrFUKsjkcu+WD4OO2A27Pq1n50cMchmcaXadJhGrOqH5YmHdOCj5NSHzJYrsW0HPlpuAx/ECMeIZYDh6RMqaFM2DXzdKX9NmmyqzJ3o/0lkk/N97gfVRLW5hA29yeAwaCViZNCP8iC9aO0q9fQojoa7NQnAtw==',
  }],
};

// Pointer soketi üzerinden gönderilen buton isimleri
const BUTTONS = {
  UP: 'UP', DOWN: 'DOWN', LEFT: 'LEFT', RIGHT: 'RIGHT', OK: 'ENTER', BACK: 'BACK', HOME: 'HOME',
  MENU: 'MENU', EXIT: 'EXIT', SETTINGS: 'QMENU', INFO: 'INFO', GUIDE: 'GUIDE',
  RED: 'RED', GREEN: 'GREEN', YELLOW: 'YELLOW', BLUE: 'BLUE',
  VOL_UP: 'VOLUMEUP', VOL_DOWN: 'VOLUMEDOWN', MUTE: 'MUTE', CH_UP: 'CHANNELUP', CH_DOWN: 'CHANNELDOWN',
  PLAY: 'PLAY', PAUSE: 'PAUSE', STOP: 'STOP', REW: 'REWIND', FF: 'FASTFORWARD', INPUT: 'INPUT_HUB',
};
for (let i = 0; i <= 9; i++) BUTTONS['NUM_' + i] = String(i);

// SSAP üzerinden gönderilen komutlar
const SSAP = {
  PLAY_PAUSE: null, // aşağıda özel
  NEXT: 'ssap://media.controls/fastForward',
  PREV: 'ssap://media.controls/rewind',
};

const APPS = {
  youtube: 'youtube.leanback.v4', netflix: 'netflix', prime: 'amazon',
  disney: 'com.disney.disneyplus-prod', spotify: 'spotify-beehive',
};

class LGDriver extends BaseDriver {
  constructor(device) {
    super(device);
    this.seq = 0;
    this.pending = new Map();
    this.playing = false;
  }

  async connect() {
    this.setState('connecting');
    if (!this.device.mac) { const mac = await lookupMac(this.device.host); if (mac) this.persist({ mac }); }
    const urls = [`wss://${this.device.host}:3001`, `ws://${this.device.host}:3000`];
    let lastErr;
    for (const url of urls) {
      try { await this._open(url); } catch (e) { lastErr = e; continue; } // bağlantı kurulamadı: diğer port
      try {
        const first = !this.device.clientKey;
        await this._register();
        this._subscribeKeyboard();
        await this._openPointer();
        if (first) this._toast('Akıllı Kumanda bağlandı');
        await this._fetchMac();
        return;
      } catch (e) { // TV reddetti: diğer portta ikinci kez onay isteme
        lastErr = e;
        const ws = this.ws; this.ws = null; ws?.terminate();
        break;
      }
    }
    this.setState('error', { message: 'LG TV\'ye bağlanılamadı: ' + (lastErr?.message || '') });
  }

  _open(url) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url, { rejectUnauthorized: false, handshakeTimeout: 5000 });
      ws.once('open', () => { this.ws = ws; resolve(); });
      ws.once('error', reject);
      ws.on('message', (raw) => {
        let msg; try { msg = JSON.parse(raw); } catch { return; }
        const p = this.pending.get(msg.id);
        if (p) p(msg);
      });
      ws.on('close', () => {
        if (this.ws === ws) { this.ws = null; this.pointerWs?.close(); this.setState('disconnected'); }
      });
    });
  }

  _register() {
    return new Promise((resolve, reject) => {
      const id = 'register_' + ++this.seq;
      const payload = { forcePairing: false, pairingType: 'PROMPT', manifest: MANIFEST };
      if (this.device.clientKey) payload['client-key'] = this.device.clientKey;
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('Eşleştirme zaman aşımı')); }, 60000);
      this.pending.set(id, (msg) => {
        if (msg.type === 'response' && msg.payload?.pairingType === 'PROMPT') {
          this.setState('pairing', { pair: { kind: 'confirm', message: 'TV ekranındaki bağlantı isteğini "Kabul Et" ile onaylayın.' } });
        } else if (msg.type === 'registered') {
          clearTimeout(timer); this.pending.delete(id);
          this.persist({ clientKey: msg.payload['client-key'] });
          this.setState('connected');
          resolve();
        } else if (msg.type === 'error') {
          clearTimeout(timer); this.pending.delete(id);
          reject(new Error(msg.error || 'Eşleştirme reddedildi'));
        }
      });
      this.ws.send(JSON.stringify({ type: 'register', id, payload }));
    });
  }

  // webOS, "uzak klavye" olarak kaydolmayan istemcinin insertText/sendEnterKey komutlarını yok sayar
  _subscribeKeyboard() {
    const id = 'kbd_' + ++this.seq;
    let focus = false;
    this.pending.set(id, (msg) => {
      const w = msg.payload?.currentWidget;
      if (!w || Boolean(w.focus) === focus) return;
      focus = Boolean(w.focus);
      this.emit('ime', focus ? { open: true, text: '' } : { open: false });
    });
    this.ws.send(JSON.stringify({ type: 'subscribe', id, uri: 'ssap://com.webos.service.ime/registerRemoteKeyboard', payload: {} }));
  }

  // ARP tablosu her sistemde okunamaz; TV'nin kendisine sor (Wake-on-LAN için)
  async _fetchMac() {
    if (this.device.mac) return;
    try {
      const { wiredInfo: k, wifiInfo: w } = await this.request('ssap://com.webos.service.connectionmanager/getinfo');
      const mac = (k?.state === 'connected' && k.macAddress) || w?.macAddress || k?.macAddress;
      if (mac) this.persist({ mac });
    } catch { /* eski sürümlerde yok */ }
  }

  request(uri, payload = {}) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== 1) return reject(new Error('TV bağlı değil'));
      const id = 'req_' + ++this.seq;
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('Yanıt yok')); }, 5000);
      this.pending.set(id, (msg) => {
        clearTimeout(timer); this.pending.delete(id);
        if (msg.type === 'error') reject(new Error(msg.error)); else resolve(msg.payload);
      });
      this.ws.send(JSON.stringify({ type: 'request', id, uri, payload }));
    });
  }

  async _openPointer() {
    const { socketPath } = await this.request('ssap://com.webos.service.networkinput/getPointerInputSocket');
    await new Promise((resolve) => {
      const ws = new WebSocket(socketPath, { rejectUnauthorized: false });
      ws.once('open', () => { this.pointerWs = ws; resolve(); });
      ws.once('error', () => resolve()); // pointer yoksa SSAP ile devam
    });
  }

  _pointerSend(str) {
    if (!this.pointerWs || this.pointerWs.readyState !== 1) throw new Error('Pointer soketi yok');
    this.pointerWs.send(str + '\n\n');
  }

  _toast(message) { this.request('ssap://system.notifications/createToast', { message }).catch(() => {}); }

  async key(name) {
    if (name === 'POWER') {
      if (this.state !== 'connected') return this.powerOn();
      return this.request('ssap://system/turnOff');
    }
    if (name === 'PLAY_PAUSE') {
      this.playing = !this.playing;
      return this.request(this.playing ? 'ssap://media.controls/play' : 'ssap://media.controls/pause');
    }
    if (name === 'BACKSPACE') return this.deleteChars(1);
    if (SSAP[name]) return this.request(SSAP[name]);
    const btn = BUTTONS[name] || name;
    try { this._pointerSend(`type:button\nname:${btn}`); } catch {
      const fallback = { VOL_UP: 'ssap://audio/volumeUp', VOL_DOWN: 'ssap://audio/volumeDown', CH_UP: 'ssap://tv/channelUp', CH_DOWN: 'ssap://tv/channelDown' };
      if (fallback[name]) return this.request(fallback[name]);
      throw new Error('Tuş gönderilemedi');
    }
  }

  async insertText(text) { return this.request('ssap://com.webos.service.ime/insertText', { text, replace: 0 }); }
  async deleteChars(count) { return this.request('ssap://com.webos.service.ime/deleteCharacters', { count }); }
  async enter() { return this.request('ssap://com.webos.service.ime/sendEnterKey'); }
  async launch(app) { return this.request('ssap://system.launcher/launch', { id: APPS[app] || app }); }

  // Dokunmatik yüzey -> LG Magic Remote imleci
  async pointer({ action, dx = 0, dy = 0 }) {
    if (action === 'move') this._pointerSend(`type:move\ndx:${Math.round(dx)}\ndy:${Math.round(dy)}\ndown:0`);
    else if (action === 'click') this._pointerSend('type:click');
    else if (action === 'scroll') this._pointerSend(`type:scroll\ndx:0\ndy:${Math.round(dy)}`);
  }

  async disconnect() { this.pointerWs?.close(); this.ws?.close(); this.ws = null; }
}

LGDriver.supportsPointer = true;
module.exports = LGDriver;
