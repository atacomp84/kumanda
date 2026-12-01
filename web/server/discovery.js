// Ağdaki TV'leri bulur: SSDP (Samsung, LG, Roku, Sony) + mDNS (Android/Google TV).
const dgram = require('dgram');
const { Bonjour } = require('bonjour-service');
const { http } = require('./drivers/base');

function classify(headers, text) {
  const all = (Object.values(headers).join(' ') + ' ' + text).toLowerCase();
  if (all.includes('roku')) return 'roku';
  if (all.includes('webos') || all.includes('lge')) return 'lg';
  if (all.includes('samsung')) return 'samsung';
  if (all.includes('sony') && all.includes('scalarwebapi')) return 'sony';
  return null;
}

function ssdp(timeout) {
  return new Promise((resolve) => {
    const found = new Map();
    const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    const targets = ['ssdp:all', 'roku:ecp', 'urn:lge-com:service:webos-second-screen:1',
      'urn:samsung.com:device:RemoteControlReceiver:1', 'urn:schemas-sony-com:service:ScalarWebAPI:1'];
    sock.on('message', (buf, rinfo) => {
      const lines = buf.toString().split(/\r?\n/);
      const h = {};
      lines.slice(1).forEach((l) => { const i = l.indexOf(':'); if (i > 0) h[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); });
      const type = classify(h, '');
      const prev = found.get(rinfo.address);
      if (!prev || (!prev.type && type)) found.set(rinfo.address, { host: rinfo.address, type, location: h.location });
    });
    sock.on('error', () => {});
    sock.bind(() => {
      targets.forEach((st) => {
        const msg = Buffer.from(`M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\nST: ${st}\r\n\r\n`);
        sock.send(msg, 1900, '239.255.255.250');
      });
    });
    setTimeout(() => { try { sock.close(); } catch { /* */ } resolve([...found.values()]); }, timeout);
  });
}

async function describe(dev) {
  if (!dev.location) return dev;
  try {
    const xml = await (await http(dev.location, {}, 2000)).text();
    const name = xml.match(/<friendlyName>(.*?)<\/friendlyName>/)?.[1];
    if (name) dev.name = name.replace(/&amp;/g, '&');
    if (!dev.type) dev.type = classify({}, xml);
  } catch { /* yok say */ }
  return dev;
}

function mdns(timeout) {
  return new Promise((resolve) => {
    const out = [];
    let bonjour;
    try { bonjour = new Bonjour(); } catch { return resolve(out); }
    const b = bonjour.find({ type: 'androidtvremote2' }, (svc) => {
      const host = (svc.addresses || []).find((a) => a.includes('.')) || svc.referer?.address;
      if (host) out.push({ host, type: 'androidtv', name: svc.name });
    });
    setTimeout(() => { b.stop(); bonjour.destroy(); resolve(out); }, timeout);
  });
}

async function discover(timeout = 3500) {
  const [a, b] = await Promise.all([ssdp(timeout), mdns(timeout)]);
  const ssdpTvs = await Promise.all(a.map(describe));
  const map = new Map();
  [...ssdpTvs, ...b].forEach((d) => {
    if (!d.type) return; // TV olmayan SSDP cihazları (modem, yazıcı...) gizle
    const prev = map.get(d.host);
    // Android TV olan Sony/Philips vb. için Android TV protokolünü tercih et (klavye desteği daha iyi)
    if (!prev || d.type === 'androidtv') map.set(d.host, { ...prev, ...d, name: d.name || prev?.name || d.host });
  });
  return [...map.values()];
}

module.exports = { discover };
