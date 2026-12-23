// Roku ECP. sec: {kisitli: "Mobil uygulamalarla kontrol" kapalı}. Bekleme modunda (hızlı açılış) ağda kalır.
const { SahteTv } = require('./ortak');
const UYG = { 837: 'YouTube', 12: 'Netflix', 13: 'Prime Video', 291097: 'Disney+', 22297: 'Spotify' };
const TUS = 'Home Rev Fwd Play Select Left Right Down Up Back InstantReplay Info Backspace Search Enter VolumeDown VolumeMute VolumeUp PowerOff PowerOn Power ChannelUp ChannelDown InputTuner InputHDMI1 InputHDMI2 InputHDMI3 InputHDMI4 InputAV1'.split(' ');
class SahteRoku extends SahteTv {
  constructor(ip, sec) { super(ip, sec); this.mac = 'd8:31:34:00:00:01'; }
  portlar() {
    return this.http(8060, (q, y) => {
      const son = (k, b = '') => { y.statusCode = k; y.end(b); }, [, a, b] = q.url.split('?')[0].split('/');
      if (q.url === '/query/device-info') return son(200, `<device-info><vendor-name>Roku</vendor-name><user-device-name>Oturma Odası</user-device-name><wifi-mac>${this.mac}</wifi-mac><is-tv>true</is-tv><power-mode>${this.ekran ? 'PowerOn' : 'DisplayOff'}</power-mode></device-info>`);
      if (q.url === '/query/apps') return son(200, `<apps>${Object.entries(UYG).map(([i, n]) => `<app id="${i}" type="appl" version="1">${n}</app>`).join('')}</apps>`);
      if (q.method !== 'POST') return son(404);
      if (this.sec.kisitli) return son(403);
      if (a === 'launch') { if (!UYG[b]) return son(404); this.kayit('uygulama', { ad: UYG[b], p: q.url }); return son(200); }
      if (!/^key(press|down|up)$/.test(a)) return son(404);
      const k = decodeURIComponent(b);
      if (k.startsWith('Lit_')) { if (this.odak) this.yazi += k.slice(4); return son(200); }
      if (!TUS.includes(k)) { this.kayit('hata', { k }); return son(400); }
      this.kayit('tus', { ad: k, eylem: a });
      if (k === 'Power') this.ekran = !this.ekran; if (k === 'PowerOff') this.ekran = false; if (k === 'PowerOn') this.ekran = true;
      if (k === 'Backspace') this.yazi = [...this.yazi].slice(0, -1).join('');
      if (k === 'Enter') this.kayit('enter');
      son(200);
    });
  }
  odakla(v) { this.odak = v; }
}
module.exports = SahteRoku;
