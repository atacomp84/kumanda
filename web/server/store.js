// Eşleştirilmiş cihazları (token, sertifika, PSK vb.) diskte saklar.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'devices.json');

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; }
}

let devices = load();

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(devices, null, 2));
}

module.exports = {
  all: () => devices,
  get: (id) => devices.find((d) => d.id === id),
  upsert(dev) {
    const i = devices.findIndex((d) => d.id === dev.id);
    if (i >= 0) devices[i] = { ...devices[i], ...dev }; else devices.push(dev);
    save();
    return this.get(dev.id);
  },
  patch(id, fields) {
    const d = this.get(id);
    if (d) { Object.assign(d, fields); save(); }
    return d;
  },
  remove(id) { devices = devices.filter((d) => d.id !== id); save(); },
};
