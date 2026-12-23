// Samsung Tizen. sec: {eski: yalnızca 8001 ve token yok, onay: 'kabul'|'red'}
const { SahteTv } = require('./ortak');
const UYG = { 111299001912: 'YouTube', 3201907018807: 'Netflix', 3201910019365: 'Prime Video', 3201901017640: 'Disney+', 3201606009684: 'Spotify' };
class SahteSamsung extends SahteTv {
  constructor(ip, sec) { super(ip, sec); this.mac = 'f8:3f:51:00:00:01'; this.tokenlar = new Set(); this.izinli = new Set(); this.istem = 0; }
  portlar() {
    const bilgi = (q, y) => { y.setHeader('Content-Type', 'application/json'); y.end(JSON.stringify({ device: { name: '[TV] Salon', type: 'Samsung SmartTV', wifiMac: this.mac, PowerState: 'on' } })); };
    return Promise.all([
      this.wsAc(8001, false, (w, q) => this.sec.eski ? this._baglan(w, q) : (w.send('{"event":"ms.channel.unauthorized"}'), w.close()), bilgi),
      ...(this.sec.eski ? [] : [this.wsAc(8002, true, (w, q) => this._baglan(w, q), bilgi)])]);
  }
  _baglan(w, q) {
    const u = new URL(q.url, 'http://x'), ad = Buffer.from(u.searchParams.get('name') || '', 'base64').toString();
    if (u.pathname !== '/api/v2/channels/samsung.remote.control') return w.close();
    let izin = false;
    const kabul = (token) => { izin = true; this.soket = w; w.send(JSON.stringify({ event: 'ms.channel.connect', data: { clients: [], id: '1', ...(token ? { token } : {}) } })); };
    const t = u.searchParams.get('token');
    if (this.tokenlar.has(t)) kabul();
    else if (this.sec.eski && this.izinli.has(ad)) kabul();
    else {
      this.istem++;
      setTimeout(() => {
        if (this.sec.onay === 'red') { w.send('{"event":"ms.channel.unauthorized"}'); return w.close(); }
        this.izinli.add(ad);
        if (this.sec.eski) return kabul();
        const y = String(10000000 + this.istem); this.tokenlar.add(y); kabul(y);
      }, 2000);
    }
    w.on('message', (b) => {
      if (!izin) return;
      const m = JSON.parse(b), p = m.params;
      if (m.method === 'ms.channel.emit' && p.event === 'ed.apps.launch') return this.kayit('uygulama', { ad: UYG[p.data.appId] || p.data.appId, p: p.data.metaTag });
      if (m.method !== 'ms.remote.control') return this.kayit('hata', { m });
      if (p.TypeOfRemote === 'SendRemoteKey') {
        this.kayit('tus', { ad: p.DataOfCmd, eylem: p.Cmd });
        if (p.DataOfCmd === 'KEY_POWER') setTimeout(() => this.kapat(), 100);
      } else if (p.TypeOfRemote === 'SendInputString') { if (this.odak && p.DataOfCmd === 'base64') this.yazi = Buffer.from(p.Cmd, 'base64').toString(); }
      else if (p.TypeOfRemote === 'SendInputEnd') this.kayit('enter');
    });
  }
  odakla(v) { this.odak = v; this.soket?.send(JSON.stringify({ event: v ? 'ms.remote.imeStart' : 'ms.remote.imeEnd', data: 'text' })); }
}
module.exports = SahteSamsung;
