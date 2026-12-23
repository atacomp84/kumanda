// LG webOS (SSAP). sec: {eski: yalnızca 3000, onay: 'kabul'|'red'}
const { SahteTv } = require('./ortak');
const UYG = { 'youtube.leanback.v4': 'YouTube', netflix: 'Netflix', amazon: 'Prime Video', 'com.disney.disneyplus-prod': 'Disney+', 'spotify-beehive': 'Spotify' };
class SahteLg extends SahteTv {
  constructor(ip, sec) { super(ip, sec); this.mac = 'a8:23:fe:00:00:01'; this.anahtarlar = new Set(); this.ses = 12; this.sessiz = false; this.istem = 0; }
  portlar() {
    const b = (w, q) => q.url.startsWith('/imlec') ? this._imlec(w) : this._ana(w);
    return Promise.all([this.wsAc(3000, false, b), ...(this.sec.eski ? [] : [this.wsAc(3001, true, b)])]);
  }
  _imlec(w) {
    w.on('message', (b) => {
      const o = Object.fromEntries(String(b).trim().split('\n').map((s) => s.split(':')));
      if (!String(b).endsWith('\n\n')) return this.kayit('hata', { b: String(b) });
      if (o.type === 'button') this.kayit('tus', { ad: o.name }); else this.kayit('imlec', o);
    });
  }
  odakla(v) { this.odak = v; this.klavye?.({ subscribed: true, currentWidget: { focus: v, contentType: 'text' } }); }
  _ana(w) {
    let kayitli = false;
    w.on('message', (b) => {
      const m = JSON.parse(b);
      const de = (type, payload, error) => w.readyState === 1 && w.send(JSON.stringify({ type, id: m.id, payload, error }));
      const tamam = (p) => de('response', { returnValue: true, ...p });
      if (m.type === 'register') {
        const k = m.payload['client-key'];
        const ok = (x) => { kayitli = true; this.anahtarlar.add(x); de('registered', { 'client-key': x }); };
        if (!m.payload.manifest?.permissions?.includes('CONTROL_POWER')) return de('error', {}, '400 manifest');
        if (this.anahtarlar.has(k)) return ok(k);
        this.istem++;
        de('response', { pairingType: 'PROMPT', returnValue: true });
        return setTimeout(() => this.sec.onay === 'red' ? de('error', {}, '403 User denied access') : ok('anahtar-' + this.istem), 400);
      }
      if (!kayitli) return de('error', {}, '401 insufficient permissions (not registered)');
      const uri = m.uri.replace('ssap://', ''), p = m.payload || {};
      const ime = () => this.klavye && this.odak;
      this.kayit('istek', { uri, p });
      switch (uri) {
        case 'com.webos.service.ime/registerRemoteKeyboard': this.klavye = (x) => de('response', x); return tamam({ subscribed: true });
        case 'com.webos.service.ime/insertText': if (ime()) this.yazi = p.replace ? p.text : this.yazi + p.text; return tamam();
        case 'com.webos.service.ime/deleteCharacters': if (ime()) this.yazi = [...this.yazi].slice(0, -p.count).join(''); return tamam();
        case 'com.webos.service.ime/sendEnterKey': this.kayit('enter'); return tamam();
        case 'audio/getVolume': return tamam({ volumeStatus: { volume: this.ses, muteStatus: this.sessiz } });
        case 'audio/setVolume': this.ses = p.volume; return tamam();
        case 'audio/setMute': this.sessiz = p.mute; return tamam();
        case 'tv/getExternalInputList': return tamam({ devices: [{ id: 'HDMI_1', label: 'PlayStation', connected: true }] });
        case 'tv/switchInput': this.kayit('kaynak', { id: p.inputId }); return tamam();
        case 'tv/getChannelList': return tamam({ channelList: [{ channelId: 'k1', channelNumber: '1', channelName: 'TRT 1' }] });
        case 'tv/openChannel': this.kayit('kanal', { id: p.channelId }); return tamam();
        case 'com.webos.applicationManager/listLaunchPoints': return tamam({ launchPoints: Object.entries(UYG).map(([id, title]) => ({ id, title })) });
        case 'system.launcher/launch': if (!UYG[p.id]) return de('error', {}, '404 no such app'); this.kayit('uygulama', { ad: UYG[p.id], p: p.params }); return tamam();
        case 'com.webos.service.networkinput/getPointerInputSocket': return tamam({ socketPath: this.sec.eski ? `ws://${this.ip}:3000/imlec` : `wss://${this.ip}:3001/imlec` });
        case 'com.webos.service.connectionmanager/getinfo': return tamam({ wifiInfo: { macAddress: this.mac }, wiredInfo: { macAddress: 'a8:23:fe:00:00:02', state: 'disconnected' } });
        case 'com.webos.service.tvpower/power/getPowerState': return tamam({ state: this.ekran ? 'Active' : 'Active Standby' });
        case 'media.viewer/open': this.kayit('medya', { url: p.target, mime: p.mimeType }); return tamam({ sessionId: 'm1' });
        case 'media.viewer/close': this.kayit('medyaDur'); return tamam();
        case 'media.controls/play': case 'media.controls/pause': case 'media.controls/fastForward': case 'media.controls/rewind': case 'system.notifications/createToast': return tamam();
        case 'system/turnOff': tamam(); return setTimeout(() => this.kapat(), 100);
        default: return de('error', {}, '404 no such service or method');
      }
    });
  }
}
module.exports = SahteLg;
