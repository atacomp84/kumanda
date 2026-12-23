// Akıllı Kumanda — yerel ağ sunucusu.
// Telefon/PC tarayıcısı bu sunucuya bağlanır, sunucu TV'lerle kendi protokolleriyle konuşur.
const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');
const store = require('./store');
const { DRIVERS, LABELS, detectType } = require('./drivers');
const { discover } = require('./discovery');

const PORT = Number(process.env.PORT) || 8787;
const app = express();
app.use(express.static(path.join(__dirname, '..', 'public')));
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const live = new Map(); // id -> { driver, status, text, busy, pending }

const pub = (d) => ({
  id: d.id, name: d.name, host: d.host, type: d.type, typeLabel: LABELS[d.type], mac: d.mac || null,
  paired: Boolean(d.token || d.clientKey || d.cert || d.psk || d.samAllowed || d.type === 'roku'),
  pointer: Boolean(DRIVERS[d.type]?.supportsPointer),
  status: live.get(d.id)?.status || { state: 'disconnected' },
});

function broadcast(msg) {
  const s = JSON.stringify(msg);
  wss.clients.forEach((c) => c.readyState === 1 && c.send(s));
}
const sendDevices = () => broadcast({ t: 'devices', devices: store.all().map(pub) });

function ensure(id) {
  const dev = store.get(id);
  if (!dev) throw new Error('Cihaz bulunamadı');
  let l = live.get(id);
  if (!l) {
    const Driver = DRIVERS[dev.type];
    if (!Driver) throw new Error('Desteklenmeyen tür: ' + dev.type);
    const driver = new Driver(dev);
    l = { driver, status: { state: 'disconnected' }, text: '', busy: false, pending: null };
    driver.on('status', (st) => { l.status = st; broadcast({ t: 'status', id, ...st }); });
    driver.on('update', (fields) => { store.patch(id, fields); sendDevices(); });
    driver.on('ime', (ev) => { if (ev.text !== undefined) l.text = ev.text; broadcast({ t: 'ime', id, ...ev }); });
    driver.on('info', (info) => broadcast({ t: 'info', id, ...info }));
    live.set(id, l);
  }
  return l;
}

async function connect(id) {
  const l = ensure(id);
  if (['connected', 'connecting', 'pairing'].includes(l.status.state)) return;
  await l.driver.connect();
}

// Metin senkronu: en son metni uygula, ara değerleri atla (hızlı yazımda gecikmeyi önler)
async function pumpText(l) {
  if (l.busy) return;
  l.busy = true;
  try {
    while (l.pending !== null) {
      const next = l.pending; l.pending = null;
      if (next === l.text) continue;
      const prev = l.text;
      l.text = next;
      await l.driver.applyText(next, prev);
    }
  } finally { l.busy = false; }
}

const handlers = {
  async list() { return { t: 'devices', devices: store.all().map(pub) }; },
  async discover() {
    const items = await discover();
    const known = new Set(store.all().map((d) => d.host));
    return { t: 'discovered', items: items.map((i) => ({ ...i, typeLabel: LABELS[i.type], known: known.has(i.host) })) };
  },
  async add({ host, type, name }) {
    host = String(host || '').trim();
    if (!host) throw new Error('IP adresi gerekli');
    if (!type || type === 'auto') type = await detectType(host);
    if (!type) throw new Error('TV türü algılanamadı. Türü elle seçin.');
    const existing = store.all().find((d) => d.host === host);
    const id = existing?.id || 'tv_' + Date.now().toString(36);
    const typeChanged = existing && existing.type !== type;
    if (typeChanged) { live.get(id)?.driver.disconnect(); live.delete(id); }
    const keepName = existing && !typeChanged ? existing.name : null;
    store.upsert({ id, host, type, name: name || keepName || `${LABELS[type]} (${host})`, ...(typeChanged ? { token: null, clientKey: null, cert: null, psk: null, samAllowed: null, nameLocked: false } : {}) });
    sendDevices();
    connect(id).catch(() => {});
    return { t: 'added', id };
  },
  async connect({ id }) { const l = live.get(id); if (l?.status.state === 'error') l.status = { state: 'disconnected' }; await connect(id); },
  async pin({ id, pin }) { await ensure(id).driver.submitPin(pin); },
  async remove({ id }) { live.get(id)?.driver.disconnect(); live.delete(id); store.remove(id); sendDevices(); },
  async rename({ id, name }) { store.patch(id, { name, nameLocked: true }); sendDevices(); },
  async setMac({ id, mac }) { store.patch(id, { mac }); sendDevices(); },
  async unpair({ id }) {
    live.get(id)?.driver.disconnect(); live.delete(id);
    store.patch(id, { token: null, clientKey: null, cert: null, psk: null, samAllowed: null }); sendDevices();
  },
  async key({ id, key, action }) {
    const l = ensure(id);
    if (l.status.state !== 'connected' && key === 'POWER') return l.driver.powerOn();
    await l.driver.key(key, action);
  },
  async text({ id, text }) { const l = ensure(id); l.pending = String(text); await pumpText(l); },
  async textReset({ id, text = '' }) { ensure(id).text = text; },
  async enter({ id }) { const l = ensure(id); await l.driver.enter(); l.text = ''; },
  async launch({ id, app: a }) { await ensure(id).driver.launch(a); },
  async pointer({ id, action, dx, dy }) { await ensure(id).driver.pointer({ action, dx, dy }); },
};

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ t: 'devices', devices: store.all().map(pub) }));
  ws.on('message', async (raw) => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    const h = handlers[msg.t];
    if (!h) return;
    try {
      const res = await h(msg);
      if (res) ws.send(JSON.stringify({ ...res, rid: msg.rid }));
      else if (msg.rid) ws.send(JSON.stringify({ t: 'ok', rid: msg.rid }));
    } catch (e) {
      ws.send(JSON.stringify({ t: 'error', rid: msg.rid, message: e.message || String(e) }));
    }
  });
});

// Kayıtlı ve eşleşmiş TV'lere açılışta otomatik bağlan, kopanları yeniden dene
function autoConnect() {
  store.all().forEach((d) => {
    const st = live.get(d.id)?.status.state;
    if (pub(d).paired && (!st || st === 'disconnected')) connect(d.id).catch(() => {});
  });
}
setInterval(autoConnect, 15000);

process.on('unhandledRejection', (e) => console.error('[hata]', e?.message || e));
process.on('uncaughtException', (e) => console.error('[hata]', e?.message || e));

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  const url = `http://${ips[0] || 'localhost'}:${PORT}`;
  console.log('\n  📺  Akıllı Kumanda çalışıyor\n');
  console.log(`  Bu bilgisayarda : http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  Telefondan      : http://${ip}:${PORT}`));
  console.log('\n  Telefonun kamerasıyla okutun:\n');
  try { require('qrcode-terminal').generate(url, { small: true }); } catch { /* */ }
  autoConnect();
});
