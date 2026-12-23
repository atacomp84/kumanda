// Sony Bravia REST + IRCC. Bekleme modunda da API yanıt verir.
const { SahteTv, govde } = require('./ortak');
const ADLAR = 'Num1 Num2 Num3 Num4 Num5 Num6 Num7 Num8 Num9 Num0 Confirm Up Down Left Right VolumeUp VolumeDown Mute ChannelUp ChannelDown Home Return Options ActionMenu Display Exit GGuide Input Play Pause Stop Rewind Forward Next Prev Red Green Yellow Blue PowerOff'.split(' ');
const KOD = Object.fromEntries(ADLAR.map((n, i) => ['AAAA' + String(i).padStart(3, '0') + 'Aw==', n]));
class SahteSony extends SahteTv {
  constructor(ip, sec) { super(ip, sec); this.mac = '04:5d:4b:00:00:01'; this.psk = '0000'; this.ses = 10; this.sessiz = false; }
  portlar() {
    return this.http(80, async (q, y) => {
      const b = await govde(q), son = (k, x) => { y.statusCode = k; y.end(typeof x === 'string' ? x : JSON.stringify(x)); };
      const yetki = q.headers['x-auth-psk'] === this.psk;
      if (q.url === '/sony/IRCC') {
        if (!yetki) return son(403, '');
        const k = KOD[/<IRCCCode>(.*?)<\/IRCCCode>/.exec(b)?.[1]];
        if (!k || !/X_SendIRCC/.test(q.headers.soapaction || '')) return son(500, '');
        if (this.irccHata) return son(500, '<errorCode>800</errorCode>');
        this.kayit('tus', { ad: k }); return son(200, '');
      }
      const m = JSON.parse(b), p = m.params[0], r = (...x) => son(200, { result: x, id: m.id }), h = (k, s) => son(k === 403 ? 403 : 200, { error: [k, s], id: m.id });
      const ad = q.url.replace('/sony/', '') + '.' + m.method;
      if (ad === 'system.getInterfaceInformation') return r({ modelName: 'KD-55X', productCategory: 'tv' });
      if (ad === 'system.getPowerStatus') return r({ status: this.ekran ? 'active' : 'standby' });
      if (!yetki) return h(403, 'Forbidden');
      switch (ad) {
        case 'system.getRemoteControllerInfo': return r({ bundled: true }, Object.entries(KOD).map(([value, name]) => ({ name, value })));
        case 'system.getNetworkSettings': return r([{ netif: 'wlan0', hwAddr: this.mac }]);
        case 'system.setPowerStatus': this.ekran = p.status; this.kayit('guc', { v: p.status }); return r();
        case 'audio.getVolumeInformation': return r([{ target: 'speaker', volume: this.ses, mute: this.sessiz, maxVolume: 100, minVolume: 0 }]);
        case 'audio.setAudioVolume': if (typeof p.volume !== 'string') return h(3, 'Illegal Argument'); this.ses = Number(p.volume); return r(0);
        case 'audio.setAudioMute': this.sessiz = p.status; return r(0);
        case 'avContent.getCurrentExternalInputsStatus': return r([{ uri: 'extInput:hdmi?port=1', title: 'HDMI 1', label: 'PS5', connection: true }]);
        case 'avContent.setPlayContent': this.kayit('kaynak', { id: p.uri }); return r();
        case 'appControl.getApplicationList': return r(['YouTube', 'Netflix', 'Prime Video', 'Disney+', 'Spotify'].map((t) => ({ title: t, uri: 'com.sony.dtv.' + t })));
        case 'appControl.setActiveApp': this.kayit('uygulama', { ad: p.uri.replace('com.sony.dtv.', '') }); return r();
        case 'appControl.setTextForm': if (!this.odak) return h(7, 'Illegal State'); this.yazi = p; return r(0);
        default: return h(12, 'No Such Method');
      }
    });
  }
  odakla(v) { this.odak = v; }
}
module.exports = SahteSony;
