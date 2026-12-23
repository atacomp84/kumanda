// Android TV Remote v2; mesajlar protokolün .proto dosyalarıyla çözülür. sec: {tls: 'TLSv1.2'|'TLSv1.3'}
const crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), tls = require('tls');
const { spawn } = require('child_process');
const protobuf = require('../../web/node_modules/protobufjs');
const { uyu, SahteTv, sertifika } = require('./ortak');
const W = path.join(__dirname, '../../web');
const kumanda = protobuf.loadSync(W + '/server/drivers/remotemessage.proto');
const Mesaj = kumanda.lookupType('remote.RemoteMessage'), Tus = kumanda.lookupEnum('remote.RemoteKeyCode').valuesById;
const Eslesme = protobuf.loadSync(W + '/node_modules/androidtv-remote/dist/pairing/pairingmessage.proto').lookupType('pairing.PairingMessage');
const UYG = [[/youtube\.com/, 'YouTube'], [/netflix\.com/, 'Netflix'], [/primevideo\.com/, 'Prime Video'], [/disneyplus\.com/, 'Disney+'], [/^spotify:/, 'Spotify']];
const isaretsiz = (h) => Buffer.from(h.length % 2 ? '0' + h : h, 'hex');

function akis(c, tip, isle) {
  let b = Buffer.alloc(0);
  c.on('data', (d) => {
    b = Buffer.concat([b, d]);
    while (b.length) {
      const r = protobuf.Reader.create(b); let n;
      try { n = r.uint32(); } catch { return; }
      if (r.pos + n > b.length) return;
      const m = tip.decode(b.subarray(r.pos, r.pos + n)); b = b.subarray(r.pos + n);
      isle(m);
    }
  });
  return (o) => { if (!c.destroyed) c.write(tip.encodeDelimited(tip.fromObject(o)).finish()); };
}
class SahteAndroidTv extends SahteTv {
  constructor(ip, sec) { super(ip, sec); this.mac = '00:00:00:00:00:00'; this.taninan = []; this.istem = 0; }
  _tls() { return { ...sertifika(), requestCert: true, minVersion: this.sec.tls || 'TLSv1.2', maxVersion: this.sec.tls || 'TLSv1.3' }; }
  /**
   * Eşleşmeleri siler (ör. TV sıfırlandı). Gerçek TV tanımadığı sertifikayı TLS uyarısıyla (alert) reddeder; Node bunu
   * yapamadığı (bağlantıyı düz kestiği) için bu sürede 6466'yı openssl dinler.
   */
  async unut() {
    this.taninan = [];
    const s = this.s66; this.sunucular = this.sunucular.filter((x) => x !== s);
    const b = new Promise((r) => s.close(r)); this.kopar(); await b;
    const d = this.dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'sahte-atv-'));
    fs.writeFileSync(d + '/k', sertifika().key); fs.writeFileSync(d + '/c', sertifika().cert);
    this.reddeden = spawn('openssl', ['s_server', '-accept', this.ip + ':6466', '-key', d + '/k', '-cert', d + '/c', '-Verify', '1', '-verify_return_error', '-quiet',
      this.sec.tls === 'TLSv1.2' ? '-tls1_2' : '-tls1_3'], { stdio: 'ignore' });
    await uyu(300);
  }
  async _tani(pem) {
    this.taninan.push(pem);
    if (!this.reddeden) return;
    await this._reddetmeyiBirak(); await this._ac66();
  }
  async _reddetmeyiBirak() {
    const p = this.reddeden; if (!p) return; this.reddeden = null;
    await new Promise((r) => { p.once('exit', r); p.kill('SIGKILL'); }); fs.rmSync(this.dizin, { recursive: true });
  }
  async kapat() { await this._reddetmeyiBirak(); await super.kapat(); }
  _ac66() { this.s66 = tls.createServer({ ...this._tls(), rejectUnauthorized: false }, (c) => this._komut(c)); return this.dinle(this.s66, 6466); }
  portlar() { return Promise.all([this.dinle(tls.createServer({ ...this._tls(), rejectUnauthorized: false }, (c) => this._esles(c)), 6467), this._ac66()]); }
  _esles(c) {
    const pem = c.getPeerX509Certificate()?.toString();
    if (!pem) return c.destroy();
    const de = akis(c, Eslesme, (m) => {
      const ok = (o) => de({ protocolVersion: 2, status: 200, ...o });
      if (m.pairingRequest) ok({ pairingRequestAck: { serverName: 'sahte' } });
      else if (m.pairingOption) ok({ pairingOption: { inputEncodings: [{ type: 3, symbolLength: 6 }], preferredRole: 1 } });
      else if (m.pairingConfiguration) {
        if (m.pairingConfiguration.encoding.type !== 3 || m.pairingConfiguration.encoding.symbolLength !== 6 || m.pairingConfiguration.clientRole !== 1) return de({ protocolVersion: 2, status: 401 });
        const a = c.getPeerCertificate(), b = c.getCertificate(), ek = crypto.randomBytes(2);
        this.sir = crypto.createHash('sha256').update(isaretsiz(a.modulus)).update(isaretsiz(a.exponent.slice(2)))
          .update(isaretsiz(b.modulus)).update(isaretsiz(b.exponent.slice(2))).update(ek).digest();
        this.kod = (this.sir.subarray(0, 1).toString('hex') + ek.toString('hex')).toUpperCase();
        this.istem++;
        ok({ pairingConfigurationAck: {} });
      } else if (m.pairingSecret) {
        if (!Buffer.from(m.pairingSecret.secret).equals(this.sir)) return de({ protocolVersion: 2, status: 402 });
        this._tani(pem).then(() => ok({ pairingSecretAck: { secret: this.sir } }));
      }
    });
  }
  _komut(c) {
    if (!this.taninan.includes(c.getPeerX509Certificate()?.toString())) return c.destroy();
    const de = akis(c, Mesaj, (m) => {
      if (m.remoteConfigure) return de({ remoteSetActive: { active: 622 } });
      if (m.remoteSetActive) { de({ remoteStart: { started: this.ekran } }); return de({ remoteSetVolumeLevel: { playerModel: 'x', volumeMax: 20, volumeLevel: 5 } }); }
      if (m.remotePingResponse) return this.kayit('pong', { v: m.remotePingResponse.val1 });
      if (m.remoteKeyInject) {
        const ad = Tus[m.remoteKeyInject.keyCode].replace('KEYCODE_', '');
        this.kayit('tus', { ad, yon: m.remoteKeyInject.direction });
        const once = this.ekran;
        if (ad === 'POWER') this.ekran = !this.ekran; else if (ad === 'SLEEP') this.ekran = false; else if (ad === 'WAKEUP') this.ekran = true;
        else if (ad === 'ENTER') this.kayit('enter');
        else if (ad === 'DEL') this.yazi = this.yazi.slice(0, -1);
        else if (/^[A-Z0-9]$/.test(ad)) this.yazi += ad.toLowerCase();
        else if (ad === 'SPACE') this.yazi += ' ';
        if (once !== this.ekran) de({ remoteStart: { started: this.ekran } }); // bekleme modunda bağlantı AÇIK kalır
      } else if (m.remoteImeBatchEdit) {
        const b = m.remoteImeBatchEdit;
        if (this.odak && b.fieldCounter === this.alan) this.yazi = b.editInfo[0].textFieldStatus.value;
        else this.kayit('hata', { b });
      } else if (m.remoteAppLinkLaunchRequest) {
        const l = m.remoteAppLinkLaunchRequest.appLink;
        this.kayit('uygulama', { ad: UYG.find(([r]) => r.test(l))?.[1] || l, p: l });
      }
    });
    this.de = de;
    de({ remoteConfigure: { code1: 622, deviceInfo: { model: 'Sahte', vendor: 'TV', unknown1: 1, unknown2: '1', packageName: 'x', appVersion: '1' } } });
    const p = setInterval(() => de({ remotePingRequest: { val1: 7 } }), 1000); c.on('close', () => clearInterval(p));
  }
  odakla(v) { this.odak = v; this.alan = 3; if (v) this.de({ remoteImeShowRequest: { remoteTextFieldStatus: { counterField: 3, value: this.yazi } } }); }
}
module.exports = SahteAndroidTv;
