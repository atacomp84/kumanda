// Arayüzü çevrimdışı da açılabilsin diye önbelleğe alır (komutlar yine sunucu gerektirir).
const C = 'kumanda-v2';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'i18n.js', 'i18n/tr.js', 'i18n/en.js', 'i18n/de.js', 'i18n/fr.js', 'i18n/es.js', 'i18n/ru.js', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
