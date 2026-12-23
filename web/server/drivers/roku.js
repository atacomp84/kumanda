// Roku (Roku TV, TCL/Hisense Roku, Roku Stick) — External Control Protocol (HTTP 8060).
// Eşleştirme gerekmez. TV'de: Ayarlar > Sistem > Gelişmiş > Mobil uygulamalarla kontrol = Etkin.
const { BaseDriver, http } = require('./base');

const KEYS = {
  POWER: 'Power', UP: 'Up', DOWN: 'Down', LEFT: 'Left', RIGHT: 'Right', OK: 'Select', BACK: 'Back',
  HOME: 'Home', MENU: 'Info', SETTINGS: 'Info', INFO: 'Info', EXIT: 'Home', INPUT: 'InputHDMI1',
  VOL_UP: 'VolumeUp', VOL_DOWN: 'VolumeDown', MUTE: 'VolumeMute', CH_UP: 'ChannelUp', CH_DOWN: 'ChannelDown',
  PLAY: 'Play', PAUSE: 'Play', PLAY_PAUSE: 'Play', STOP: 'Back', REW: 'Rev', FF: 'Fwd',
  NEXT: 'Fwd', PREV: 'InstantReplay', SEARCH: 'Search', BACKSPACE: 'Backspace', ENTER: 'Enter',
};
const APPS = { youtube: '837', netflix: '12', prime: '13', disney: '291097', spotify: '22297' };

class RokuDriver extends BaseDriver {
  base() { return `http://${this.device.host}:8060`; }

  async connect() {
    this.setState('connecting');
    try {
      const r = await http(this.base() + '/query/device-info');
      const xml = await r.text();
      const name = xml.match(/<user-device-name>(.*?)<\/user-device-name>/)?.[1];
      const mac = xml.match(/<wifi-mac>(.*?)<\/wifi-mac>/)?.[1] || xml.match(/<ethernet-mac>(.*?)<\/ethernet-mac>/)?.[1];
      if (mac && !this.device.mac) this.persist({ mac });
      if (name && !this.device.nameLocked) this.persist({ name });
      this.setState('connected');
    } catch (e) {
      this.setState('error', { message: 'Roku\'ya ulaşılamadı: ' + e.message });
    }
  }

  async _post(p) {
    const r = await http(this.base() + p, { method: 'POST' });
    if (r.status === 403) throw new Error('Roku "Mobil uygulamalarla kontrol" kapalı');
    if (r.status >= 400) throw new Error(p.startsWith('/launch/') ? 'Uygulama bulunamadı' : 'Bu TV\'de bu tuş yok');
  }

  // Roku TV'ler bekleme modunda da ağda kalır; ekranın açık olup olmadığını power-mode söyler
  async _isOn() {
    const xml = await (await http(this.base() + '/query/device-info')).text();
    return !/<power-mode>(DisplayOff|Ready|PowerOff)<\/power-mode>/i.test(xml);
  }

  async key(name, action) {
    if (name === 'POWER') {
      let on;
      try { on = await this._isOn(); } catch { return this.powerOn(); } // ağdan düşmüş: Wake-on-LAN
      return this._post(on ? '/keypress/PowerOff' : '/keypress/PowerOn');
    }
    const k = KEYS[name] || name;
    const verb = action === 'Press' ? 'keydown' : action === 'Release' ? 'keyup' : 'keypress';
    return this._post(`/${verb}/${k}`);
  }

  async insertText(text) {
    for (const ch of text) await this._post('/keypress/Lit_' + encodeURIComponent(ch));
  }

  async deleteChars(n) { for (let i = 0; i < n; i++) await this._post('/keypress/Backspace'); }
  async enter() { return this._post('/keypress/Enter'); }
  async launch(app) { return this._post('/launch/' + (APPS[app] || app)); }
}

module.exports = RokuDriver;
