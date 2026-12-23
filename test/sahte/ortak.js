// Sahte TV'lerin ortak parçaları: sertifika, port açma/kapama, SSDP, Wake-on-LAN.
const { execFileSync } = require('child_process');
const dgram = require('dgram'), fs = require('fs'), os = require('os'), path = require('path');
const http = require('http'), https = require('https');
const { WebSocketServer } = require('../../web/node_modules/ws');

const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
async function bekle(kosul, ms = 5000, mesaj = 'beklenen olmadı') {
  const son = Date.now() + ms;
  for (;;) {
    if (await kosul()) return;
    if (Date.now() > son) throw new Error(typeof mesaj === 'function' ? mesaj() : mesaj);
    await uyu(25);
  }
}
let _s;
function sertifika() {
  if (_s) return _s;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sahte-tv-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '30', '-subj', '/CN=sahte-tv', '-keyout', d + '/k', '-out', d + '/c'], { stdio: 'ignore' });
  _s = { key: fs.readFileSync(d + '/k'), cert: fs.readFileSync(d + '/c') };
  fs.rmSync(d, { recursive: true });
  return _s;
}
const govde = (req) => new Promise((r) => { const p = []; req.on('data', (c) => p.push(c)).on('end', () => r(Buffer.concat(p).toString())); });

class SahteTv {
  constructor(ip, sec = {}) { this.ip = ip; this.sec = sec; this.log = []; this.ekran = true; this.yazi = ''; this.sunucular = []; this.soketler = new Set(); }
  kayit(tur, ek) { this.log.push({ tur, ...ek }); }
  tuslar() { return this.log.filter((x) => x.tur === 'tus').map((x) => x.ad); }
  son(tur) { return this.log.filter((x) => x.tur === tur).at(-1); }
  temizle() { this.log = []; }
  dinle(s, port) {
    s.on('connection', (c) => { this.soketler.add(c); c.on('error', () => {}); c.on('close', () => this.soketler.delete(c)); });
    s.on('secureConnection', (c) => c.on('error', () => {}));
    s.on('tlsClientError', () => {});
    this.sunucular.push(s);
    return new Promise((r, h) => { s.once('error', h); s.listen(port, this.ip, r); });
  }
  http(port, isle, tls) {
    const f = (q, y) => Promise.resolve(isle(q, y)).catch((e) => { y.statusCode = 500; y.end(String(e)); });
    return this.dinle(tls ? https.createServer(sertifika(), f) : http.createServer(f), port);
  }
  async wsAc(port, tls, isle, httpIsle) {
    const s = tls ? https.createServer(sertifika(), httpIsle) : http.createServer(httpIsle);
    new WebSocketServer({ server: s }).on('connection', (w, q) => { w.on('error', () => {}); isle(w, q); });
    await this.dinle(s, port);
  }
  async ac() {
    this.acik = true; this.ekran = true;
    await this.portlar();
    if (!this.wol) { // ağ kartı kapalıyken de dinler
      this.wol = dgram.createSocket('udp4');
      this.wol.on('message', (b) => {
        const mac = Buffer.from((this.mac || '').replace(/:/g, ''), 'hex');
        if (b.length === 102 && b.subarray(0, 6).every((x) => x === 255) && b.subarray(6, 12).equals(mac)) {
          this.kayit('wol'); if (!this.acik) this.ac(); else this.ekran = true;
        }
      });
      await new Promise((r) => this.wol.bind(9, this.ip, r));
    }
  }
  kopar() { for (const c of this.soketler) c.destroy(); }
  /** Ağdan tamamen düşer (portlar kapanır), Wake-on-LAN ile açılabilir */
  async kapat() {
    this.acik = false; this.ekran = false;
    const l = this.sunucular; this.sunucular = [];
    const b = l.map((s) => new Promise((r) => s.close(r)));
    this.kopar();
    await Promise.all(b);
  }
  async bitir() { await this.kapat(); this.wol?.close(); this.wol = null; }
}

/** Ağdaki tüm sahte TV'ler adına SSDP aramalarını yanıtlar. duyurular: {ip: [{st, location, server}]} */
class Ssdp {
  constructor() { this.duyurular = {}; this.tek = new Map(); }
  async ac(ipler) {
    this.grup = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    this.grup.on('message', (b, r) => { for (const ip of ipler) this._yanit(ip, b, r); });
    await new Promise((r) => this.grup.bind(1900, '239.255.255.250', r));
    this.grup.addMembership('239.255.255.250', '192.168.77.1');
    for (const ip of ipler) {
      const s = dgram.createSocket({ type: 'udp4', reuseAddr: true });
      s.on('message', (b, r) => this._yanit(ip, b, r));
      await new Promise((r) => s.bind(1900, ip, r));
      this.tek.set(ip, s);
    }
  }
  _yanit(ip, b, r) {
    const st = /^ST:\s*(.*)$/mi.exec(b.toString())?.[1].trim();
    for (const d of this.duyurular[ip] || []) {
      if (st !== 'ssdp:all' && st !== d.st) continue;
      this.tek.get(ip).send(`HTTP/1.1 200 OK\r\nLOCATION: ${d.location}\r\nSERVER: ${d.server || 'Linux UPnP/1.0'}\r\nST: ${d.st}\r\nUSN: uuid:${ip}::${d.st}\r\n\r\n`, r.port, r.address);
    }
  }
  kapat() { this.grup.close(); this.tek.forEach((s) => s.close()); }
}
module.exports = { uyu, bekle, sertifika, govde, SahteTv, Ssdp };
