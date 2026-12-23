// Samsung Tizen (2016+) — WebSocket uzaktan kumanda API'si.
// Eşleştirme: TV ekranında "İzin ver" istemi çıkar, onaylanınca token kaydedilir.
const WebSocket = require('ws');
const { BaseDriver, http, lookupMac } = require('./base');

const KEYS = {
  POWER: 'KEY_POWER', UP: 'KEY_UP', DOWN: 'KEY_DOWN', LEFT: 'KEY_LEFT', RIGHT: 'KEY_RIGHT',
  OK: 'KEY_ENTER', BACK: 'KEY_RETURN', HOME: 'KEY_HOME', MENU: 'KEY_MENU', EXIT: 'KEY_EXIT',
  VOL_UP: 'KEY_VOLUP', VOL_DOWN: 'KEY_VOLDOWN', MUTE: 'KEY_MUTE', CH_UP: 'KEY_CHUP', CH_DOWN: 'KEY_CHDOWN',
  PLAY: 'KEY_PLAY', PAUSE: 'KEY_PAUSE', PLAY_PAUSE: 'KEY_PLAY', STOP: 'KEY_STOP',
  REW: 'KEY_REWIND', FF: 'KEY_FF', NEXT: 'KEY_FF', PREV: 'KEY_REWIND',
  INPUT: 'KEY_SOURCE', INFO: 'KEY_INFO', SETTINGS: 'KEY_MENU', GUIDE: 'KEY_GUIDE',
  RED: 'KEY_RED', GREEN: 'KEY_GREEN', YELLOW: 'KEY_YELLOW', BLUE: 'KEY_CYAN',
  BACKSPACE: 'KEY_BACKSPACE',
};
for (let i = 0; i <= 9; i++) KEYS['NUM_' + i] = 'KEY_' + i;

const APPS = {
  youtube: '111299001912', netflix: '3201907018807', prime: '3201910019365',
  disney: '3201901017640', spotify: '3201606009684',
};

class SamsungDriver extends BaseDriver {
  constructor(device) {
    super(device);
    this.textMode = 'replace';
  }

  async connect() {
    this.setState('connecting');
    if (!this.device.mac) {
      try {
        const r = await http(`http://${this.device.host}:8001/api/v2/`);
        const j = await r.json();
        if (j.device?.wifiMac) this.persist({ mac: j.device.wifiMac });
      } catch { /* eski model veya kapalı */ }
      if (!this.device.mac) { const mac = await lookupMac(this.device.host); if (mac) this.persist({ mac }); }
    }
    const name = Buffer.from('Akilli Kumanda').toString('base64');
    const token = this.device.token ? `&token=${this.device.token}` : '';
    const urls = [
      `wss://${this.device.host}:8002/api/v2/channels/samsung.remote.control?name=${name}${token}`,
      `ws://${this.device.host}:8001/api/v2/channels/samsung.remote.control?name=${name}`,
    ];
    let lastErr;
    for (const url of urls) {
      try { await this._open(url); return; } catch (e) { lastErr = e; }
    }
    this.setState('error', { message: 'Samsung TV\'ye bağlanılamadı: ' + (lastErr?.message || '') });
  }

  _open(url) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url, { rejectUnauthorized: false, handshakeTimeout: 5000 });
      let opened = false;
      // Token yoksa TV onay istemi gösterir; kullanıcı onaylayana kadar bekleriz
      const pairTimer = setTimeout(() => {
        if (!opened) this.setState('pairing', { pair: { kind: 'confirm', message: 'TV ekranındaki "İzin Ver" istemini onaylayın.' } });
      }, 1200);
      ws.on('message', (raw) => {
        let msg; try { msg = JSON.parse(raw); } catch { return; }
        if (msg.event === 'ms.channel.connect') {
          opened = true; clearTimeout(pairTimer);
          if (msg.data?.token) this.persist({ token: msg.data.token });
          else if (!this.device.token && !this.device.samAllowed) this.persist({ samAllowed: true }); // eski modeller token vermez
          this.ws = ws;
          this.setState('connected');
          resolve();
        } else if (msg.event === 'ms.channel.unauthorized') {
          clearTimeout(pairTimer);
          reject(new Error('TV bağlantıyı reddetti'));
        } else if (msg.event === 'ms.remote.imeStart') {
          this.emit('ime', { open: true });
        } else if (msg.event === 'ms.remote.imeEnd') {
          this.emit('ime', { open: false });
        }
      });
      ws.on('error', (e) => { clearTimeout(pairTimer); if (!opened) reject(e); });
      ws.on('close', () => {
        clearTimeout(pairTimer);
        if (opened) { this.ws = null; this.setState('disconnected'); } else reject(new Error('Bağlantı kapandı'));
      });
    });
  }

  _send(obj) {
    if (!this.ws || this.ws.readyState !== 1) throw new Error('TV bağlı değil');
    this.ws.send(JSON.stringify(obj));
  }

  async key(name, action = 'Click') {
    const code = KEYS[name] || name;
    if (name === 'POWER' && this.state !== 'connected') return this.powerOn();
    this._send({ method: 'ms.remote.control', params: { Cmd: action, DataOfCmd: code, Option: 'false', TypeOfRemote: 'SendRemoteKey' } });
  }

  async setText(text) {
    this._send({ method: 'ms.remote.control', params: { Cmd: Buffer.from(text).toString('base64'), DataOfCmd: 'base64', TypeOfRemote: 'SendInputString' } });
  }

  async enter() {
    this._send({ method: 'ms.remote.control', params: { TypeOfRemote: 'SendInputEnd' } });
  }

  async launch(app) {
    const appId = APPS[app] || app;
    this._send({ method: 'ms.channel.emit', params: { event: 'ed.apps.launch', to: 'host', data: { appId, action_type: 'DEEP_LINK' } } });
  }

  async disconnect() { this.ws?.close(); this.ws = null; }
}

module.exports = SamsungDriver;
