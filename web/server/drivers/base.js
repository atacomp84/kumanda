// Tüm TV sürücülerinin ortak tabanı + yardımcılar (Wake-on-LAN, MAC bulma, HTTP).
const EventEmitter = require('events');
const dgram = require('dgram');
const { execFile } = require('child_process');

class BaseDriver extends EventEmitter {
  constructor(device) {
    super();
    this.device = device;
    this.state = 'disconnected';
    // 'incremental' -> sürücü insert/delete alır; 'replace' -> tüm metni alır
    this.textMode = 'incremental';
  }
  setState(state, extra = {}) {
    this.state = state;
    this.emit('status', { state, ...extra });
  }
  persist(fields) { Object.assign(this.device, fields); this.emit('update', fields); }
  async connect() {}
  async disconnect() {}
  async submitPin() { throw new Error('Bu TV PIN istemiyor'); }
  async key() {}
  async insertText() {}
  async deleteChars() {}
  async setText() {}
  async enter() { return this.key('OK'); }
  // İstemciden gelen tam metni TV'ye uygular (fark hesaplayarak)
  async applyText(next, prev) {
    if (this.textMode === 'replace') return this.setText(next);
    const { del, ins } = diffText(prev, next);
    if (del) await this.deleteChars(del);
    if (ins) await this.insertText(ins);
  }
  async launch() { throw new Error('Bu TV için uygulama başlatma desteklenmiyor'); }
  async pointer() {} // dokunmatik fare (yalnızca destekleyen TV'ler)
  async powerOn() {
    if (!this.device.mac) throw new Error('TV kapalıyken açmak için MAC adresi gerekli');
    await wakeOnLan(this.device.mac, this.device.host);
  }
}

function diffText(prev, next) {
  const a = [...prev], b = [...next];
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return { del: a.length - i, ins: b.slice(i).join('') };
}

// Genel yayın bazı ağlarda takılır: alt ağ yayınına ve TV'nin kendi adresine de gönder
function wakeOnLan(mac, host) {
  const hex = mac.replace(/[^0-9a-f]/gi, '');
  if (hex.length !== 12) return Promise.reject(new Error('Geçersiz MAC'));
  const macBuf = Buffer.from(hex, 'hex');
  const pkt = Buffer.alloc(102, 0xff);
  for (let i = 0; i < 16; i++) macBuf.copy(pkt, 6 + i * 6);
  const targets = ['255.255.255.255'];
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host || '')) targets.push(host.replace(/\d+$/, '255'), host);
  return new Promise((resolve) => {
    const s = dgram.createSocket('udp4');
    s.on('error', () => {});
    s.bind(() => {
      s.setBroadcast(true);
      let n = 0;
      const send = () => {
        targets.forEach((t) => s.send(pkt, 9, t, () => {}));
        setTimeout(() => { if (++n < 3) send(); else { s.close(); resolve(); } }, 100);
      };
      send();
    });
  });
}

// İşletim sisteminin ARP tablosundan IP -> MAC
function lookupMac(ip) {
  return new Promise((resolve) => {
    const parse = (out) => {
      const line = out.split('\n').find((l) => l.includes(ip + ' ') || l.includes(`(${ip})`) || l.trim().startsWith(ip));
      const m = line && line.match(/([0-9a-f]{1,2}[:-]){5}[0-9a-f]{1,2}/i);
      resolve(m ? m[0].replace(/-/g, ':').toLowerCase() : null);
    };
    execFile('ip', ['neigh'], (err, out) => {
      if (!err && out.includes(ip)) return parse(out);
      execFile('arp', ['-a'], (e2, out2) => parse(e2 ? '' : out2));
    });
  });
}

async function http(url, opts = {}, timeout = 4000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); } finally { clearTimeout(t); }
}

module.exports = { BaseDriver, diffText, wakeOnLan, lookupMac, http };
