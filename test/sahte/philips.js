// Philips JointSpace. sec: {android: v6 HTTPS 1926 + PIN + Digest, imza: 'hex'|'ham'} / varsayılan: Android'siz, HTTP 1925, eşleştirmesiz + DIAL
const crypto = require('crypto');
const { SahteTv, govde } = require('./ortak');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const ANAHTAR = Buffer.from('ZmVay1EQVFOaZhwQ4Kv81ypLAZNczV9sG4KkseXWn1NEk6cXmPKO/MCa9sryslvLCFMnNe4Z4CPXzToowvhHvA==', 'base64');
const TUS = 'Standby CursorUp CursorDown CursorLeft CursorRight Confirm Back Home Options Adjust Info Source VolumeUp VolumeDown Mute ChannelStepUp ChannelStepDown Play Pause PlayPause Stop Rewind FastForward Next Previous RedColour GreenColour YellowColour BlueColour Digit0 Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9'.split(' ');
class SahtePhilips extends SahteTv {
  constructor(ip, sec = {}) { super(ip, sec); this.mac = '70:af:24:00:00:01'; this.ses = 15; this.sessiz = false; this.kullanicilar = {}; this.istem = 0; this.sur = sec.surum || 6; }
  async portlar() {
    await this.http(this.sec.android ? 1926 : 1925, (q, y) => this._api(q, y), this.sec.android);
    if (this.sec.android) return;
    await this.http(56789, async (q, y) => {
      const b = await govde(q), son = (k, x = '') => { y.statusCode = k; y.end(x); };
      if (q.url === '/dd.xml') { y.setHeader('Application-URL', `http://${this.ip}:56789/apps`); return son(200, `<root><friendlyName>Philips Mutfak</friendlyName><UDN>uuid:ABC-1</UDN><service><serviceType>urn:schemas-upnp-org:service:AVTransport:1</serviceType><controlURL>/avt</controlURL></service></root>`); }
      if (q.url === '/avt') { const a = /#(\w+)"/.exec(q.headers.soapaction)[1]; if (a === 'SetAVTransportURI') this.kayit('medya', { url: /<CurrentURI>(.*?)</.exec(b)[1] }); this.kayit('dlna', { a }); return son(200); }
      const ad = q.url.replace('/apps/', '');
      if (!['YouTube', 'Netflix'].includes(ad)) return son(404);
      if (q.method === 'GET') return son(200, '<service/>');
      if (ad === 'YouTube' && !q.headers.origin) return son(403); // v2.6.6'da düzeltilen gerçek TV davranışı
      this.kayit('uygulama', { ad, p: b }); son(201);
    });
  }
  _digest(q) {
    const o = Object.fromEntries([...(q.headers.authorization || '').matchAll(/(\w+)="?([^",]+)"?/g)].map((m) => [m[1], m[2]]));
    const s = this.kullanicilar[o.username];
    return s && o.nonce === 'n1' && o.uri === q.url && o.response === md5(`${md5(`${o.username}:XTV:${s}`)}:n1:${o.nc}:${o.cnonce}:auth:${md5(`${q.method}:${q.url}`)}`);
  }
  async _api(q, y) {
    const b = await govde(q), son = (k, x = '') => { y.statusCode = k; y.end(typeof x === 'string' ? x : JSON.stringify(x)); };
    const [, v, ...y2] = q.url.split('/'), yol = y2.join('/'), j = b ? JSON.parse(b) : null;
    if (Number(v) !== this.sur) return son(404);
    if (yol === 'system') return son(200, { name: 'Mutfak', model: 'x' });
    const cagri = () => { y.setHeader('WWW-Authenticate', 'Digest realm="XTV", nonce="n1", qop="auth"'); son(401); };
    if (yol.startsWith('pair/')) {
      if (!this.sec.android) return son(405);
      if (yol === 'pair/request') { this.istem++; this.pin = '4821'; this.aday = { id: j.device.id, k: 'gizli' + this.istem, ts: 12345 }; return son(200, { error_id: 'SUCCESS', auth_key: this.aday.k, timestamp: this.aday.ts, timeout: 60 }); }
      this.kullanicilar[this.aday.id] = this.aday.k; const iyi = this._digest(q); delete this.kullanicilar[this.aday.id];
      if (!iyi) return cagri();
      const h = crypto.createHmac('sha1', ANAHTAR).update(this.aday.ts + this.pin), im = this.sec.imza === 'ham' ? h.digest('base64') : Buffer.from(h.digest('hex')).toString('base64');
      if (j.auth.pin !== this.pin || j.auth.auth_signature !== im) return son(403, { error_id: 'INVALID_PIN' });
      this.kullanicilar[this.aday.id] = this.aday.k; return son(200, { error_id: 'SUCCESS' });
    }
    if (this.sec.android && !this._digest(q)) return cagri();
    const post = q.method === 'POST';
    if (yol === 'audio/volume') { if (post) { this.ses = j.current; this.sessiz = j.muted; return son(200); } return son(200, { muted: this.sessiz, current: this.ses, min: 0, max: 60 }); }
    if (yol === 'powerstate') { if (this.sur < 6) return son(404); if (post) { this.ekran = j.powerstate === 'On'; this.kayit('guc', { v: this.ekran }); return son(200); } return son(200, { powerstate: this.ekran ? 'On' : 'Standby' }); }
    if (yol === 'input/key') { if (!TUS.includes(j.key)) { this.kayit('hata', { k: j.key }); return son(400); } this.kayit('tus', { ad: j.key }); if (j.key === 'Standby') this.ekran = !this.ekran; return son(200); }
    if (yol === 'applications' && this.sec.android) return son(200, { applications: ['YouTube', 'Netflix', 'Prime Video', 'Disney+', 'Spotify'].map((label) => ({ label, intent: { component: { packageName: label } } })) });
    if (yol === 'activities/launch' && this.sec.android) { this.kayit('uygulama', { ad: j.label }); return son(200); }
    son(404);
  }
  odakla(v) { this.odak = v; }
}
module.exports = SahtePhilips;
