// Test edilen uygulama: Java çekirdeği (APK'daki kod) ya da Node sunucusu. İkisi de aynı JSON mesajlarını konuşur.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), readline = require('readline');
const WebSocket = require('../web/node_modules/ws');
const { bekle } = require('./sahte/ortak');
const KOK = path.join(__dirname, '..');

class Istemci {
  constructor(tur) {
    this.tur = tur; this.n = 0; this.bekleyen = new Map(); this.olaylar = []; this.cihazlar = [];
    this.dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kumanda-test-'));
    if (tur === 'node') { // sunucu kendi klasörüne kayıt yazar; gerçek kayıtlara dokunmamak için kopyası çalıştırılır
      fs.cpSync(path.join(KOK, 'web/server'), path.join(this.dizin, 'server'), { recursive: true });
      fs.symlinkSync(path.join(KOK, 'web/node_modules'), path.join(this.dizin, 'node_modules'));
      fs.symlinkSync(path.join(KOK, 'web/public'), path.join(this.dizin, 'public'));
    }
  }
  async ac() {
    if (this.tur === 'java') {
      const cp = ['classes', 'json.jar'].map((x) => path.join(__dirname, 'build', x)).join(':');
      this.p = spawn('java', ['-Dfile.encoding=UTF-8', '-cp', cp, 'com.akilli.kumanda.TestKoprusu', path.join(this.dizin, 'tv.json')], { stdio: ['pipe', 'pipe', 'pipe'] });
      readline.createInterface({ input: this.p.stdout }).on('line', (s) => this._al(s));
      this.yaz = (s) => this.p.stdin.write(s + '\n');
    } else {
      this.p = spawn(process.execPath, [path.join(this.dizin, 'server/index.js')], { env: { ...process.env, PORT: '8787' }, stdio: ['ignore', 'pipe', 'pipe'] });
      this.p.stdout.resume();
      await bekle(() => new Promise((r) => {
        const w = new WebSocket('ws://127.0.0.1:8787/ws');
        w.on('message', (m) => this._al(String(m)));
        w.on('open', () => { this.ws = w; r(true); }).on('error', () => r(false));
      }), 8000, 'Node sunucusu açılmadı');
      this.yaz = (s) => this.ws.send(s);
    }
    this.hata = ''; this.p.stderr.on('data', (d) => { this.hata += d; });
    await this.iste({ t: 'list' }, 10000);
  }
  _al(s) {
    let m; try { m = JSON.parse(s); } catch { return; }
    if (m.t === 'devices') this.cihazlar = m.devices;
    if (m.t === 'status') { const c = this.cihazlar.find((x) => x.id === m.id); if (c) c.status = m; }
    this.olaylar.push(m);
    const b = this.bekleyen.get(m.rid);
    if (b) { this.bekleyen.delete(m.rid); m.t === 'error' ? b.red(new Error(m.message)) : b.tamam(m); }
  }
  iste(m, ms = 20000) {
    const rid = ++this.n;
    return new Promise((tamam, red) => {
      const z = setTimeout(() => { this.bekleyen.delete(rid); red(new Error(`yanıt yok: ${JSON.stringify(m)}`)); }, ms);
      this.bekleyen.set(rid, { tamam: (x) => { clearTimeout(z); tamam(x); }, red: (x) => { clearTimeout(z); red(x); } });
      this.yaz(JSON.stringify({ ...m, rid }));
    });
  }
  cihaz(id) { return this.cihazlar.find((c) => c.id === id); }
  durum(id) { return this.cihaz(id)?.status; }
  bekleDurum(id, st, ms = 15000) {
    return bekle(() => this.durum(id)?.state === st, ms, () => `durum "${st}" olmadı, şu an: ${JSON.stringify(this.durum(id))}`);
  }
  async gunluk() { return this.tur === 'java' ? (await this.iste({ t: 'diag' }, 3000)).text : this.hata; }
  async kapat() {
    if (!this.p) return;
    const p = this.p; this.p = null;
    const bitti = new Promise((r) => p.once('exit', r));
    p.kill('SIGKILL'); await bitti;
    this.ws?.terminate(); this.ws = null;
  }
  async yenidenAc() { await this.kapat(); this.olaylar = []; this.cihazlar = []; await this.ac(); }
  async sil() { await this.kapat(); fs.rmSync(this.dizin, { recursive: true, force: true }); }
}
module.exports = { Istemci };
