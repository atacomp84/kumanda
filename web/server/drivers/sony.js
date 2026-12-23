// Sony Bravia — REST + IRCC (Ön Paylaşımlı Anahtar / PSK).
// TV'de: Ayarlar > Ağ > Ev ağı > IP kontrolü > Kimlik doğrulama = "Normal ve Ön Paylaşımlı Anahtar",
// bir anahtar belirleyin (ör. 0000) ve eşleştirirken girin.
// Not: Android tabanlı Bravia modelleri "Android TV" olarak da eklenebilir.
const { BaseDriver, http, lookupMac } = require('./base');

const NAMES = {
  POWER: 'PowerOff', UP: 'Up', DOWN: 'Down', LEFT: 'Left', RIGHT: 'Right', OK: 'Confirm', BACK: 'Return',
  HOME: 'Home', MENU: 'Options', SETTINGS: 'ActionMenu', INFO: 'Display', EXIT: 'Exit', GUIDE: 'GGuide',
  INPUT: 'Input', VOL_UP: 'VolumeUp', VOL_DOWN: 'VolumeDown', MUTE: 'Mute', CH_UP: 'ChannelUp',
  CH_DOWN: 'ChannelDown', PLAY: 'Play', PAUSE: 'Pause', PLAY_PAUSE: 'Play', STOP: 'Stop', REW: 'Rewind',
  FF: 'Forward', NEXT: 'Next', PREV: 'Prev', RED: 'Red', GREEN: 'Green', YELLOW: 'Yellow', BLUE: 'Blue',
};
for (let i = 0; i <= 9; i++) NAMES['NUM_' + i] = 'Num' + i;

class SonyDriver extends BaseDriver {
  constructor(device) { super(device); this.textMode = 'replace'; this.codes = {}; }

  async _api(service, method, params = [], version = '1.0') {
    const r = await http(`http://${this.device.host}/sony/${service}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Auth-PSK': this.device.psk || '' },
      body: JSON.stringify({ method, id: 1, params, version }),
    });
    const j = await r.json();
    if (j.error) { const e = new Error(j.error[1] || 'Sony hata ' + j.error[0]); e.code = j.error[0]; throw e; }
    return j.result;
  }

  async connect() {
    this.setState('connecting');
    if (!this.device.psk) {
      return this.setState('pairing', { pair: { kind: 'psk', message: 'TV\'de IP kontrolü için belirlediğiniz Ön Paylaşımlı Anahtarı (PSK) girin.' } });
    }
    try {
      const [, list] = await this._api('system', 'getRemoteControllerInfo');
      list.forEach((c) => { this.codes[c.name] = c.value; });
      if (!this.device.mac) {
        try { const [info] = await this._api('system', 'getNetworkSettings', [{ netif: 'wlan0' }]); if (info?.[0]?.hwAddr) this.persist({ mac: info[0].hwAddr }); } catch { /* yok */ }
        if (!this.device.mac) { const mac = await lookupMac(this.device.host); if (mac) this.persist({ mac }); }
      }
      this.setState('connected');
    } catch (e) {
      if (e.code === 401 || e.code === 403) { this.persist({ psk: null }); return this.setState('pairing', { pair: { kind: 'psk', message: 'PSK hatalı, tekrar girin.' } }); }
      this.setState('error', { message: 'Sony TV\'ye bağlanılamadı: ' + e.message });
    }
  }

  async submitPin(psk) { this.persist({ psk: String(psk).trim() }); return this.connect(); }

  async key(name) {
    if (name === 'POWER') {
      let on = true;
      try { const [s] = await this._api('system', 'getPowerStatus'); on = s.status === 'active'; } catch { on = false; }
      if (!on) { try { return await this._api('system', 'setPowerStatus', [{ status: true }]); } catch { return this.powerOn(); } }
      return this._api('system', 'setPowerStatus', [{ status: false }]);
    }
    const code = this.codes[NAMES[name] || name];
    if (!code) throw new Error('Bu TV\'de tuş yok: ' + name);
    const body = `<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:X_SendIRCC xmlns:u="urn:schemas-sony-com:service:IRCC:1"><IRCCCode>${code}</IRCCCode></u:X_SendIRCC></s:Body></s:Envelope>`;
    const r = await http(`http://${this.device.host}/sony/IRCC`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=UTF-8', SOAPACTION: '"urn:schemas-sony-com:service:IRCC:1#X_SendIRCC"', 'X-Auth-PSK': this.device.psk },
      body,
    });
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'PSK hatalı' : 'Sony hata ' + r.status);
  }

  async setText(text) { return this._api('appControl', 'setTextForm', [text]); }
  async enter() { return this.key('OK'); }

  async launch(app) {
    const [apps] = await this._api('appControl', 'getApplicationList');
    const want = { youtube: 'youtube', netflix: 'netflix', prime: 'prime video', disney: 'disney', spotify: 'spotify' }[app] || app;
    const hit = apps.find((a) => a.uri === app || a.title.toLowerCase().includes(want));
    if (!hit) throw new Error('Uygulama bulunamadı');
    return this._api('appControl', 'setActiveApp', [{ uri: hit.uri }]);
  }
}

module.exports = SonyDriver;
