const net = require('net');
const { http } = require('./base');

const DRIVERS = {
  samsung: require('./samsung'),
  lg: require('./lg'),
  androidtv: require('./androidtv'),
  roku: require('./roku'),
  sony: require('./sony'),
};

const LABELS = {
  samsung: 'Samsung (Tizen)', lg: 'LG (webOS)', androidtv: 'Android TV / Google TV',
  roku: 'Roku', sony: 'Sony Bravia (IP kontrol)',
};

function portOpen(host, port, timeout = 1200) {
  return new Promise((resolve) => {
    const s = net.connect({ host, port });
    const done = (ok) => { s.destroy(); resolve(ok); };
    s.setTimeout(timeout, () => done(false));
    s.once('connect', () => done(true));
    s.once('error', () => done(false));
  });
}

// IP adresinden TV markasını tahmin et (manuel ekleme için)
async function detectType(host) {
  const [roku, sam, lg1, lg2, atv] = await Promise.all([
    portOpen(host, 8060), portOpen(host, 8001), portOpen(host, 3000), portOpen(host, 3001), portOpen(host, 6466),
  ]);
  if (roku) return 'roku';
  if (sam) return 'samsung';
  if (lg1 || lg2) return 'lg';
  if (atv) return 'androidtv';
  try {
    const r = await http(`http://${host}/sony/system`, { method: 'POST', body: '{"method":"getInterfaceInformation","id":1,"params":[],"version":"1.0"}' }, 1500);
    if (r.ok) return 'sony';
  } catch { /* değil */ }
  return null;
}

module.exports = { DRIVERS, LABELS, detectType };
