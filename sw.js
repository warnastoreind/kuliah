/* Aset: cache dulu + segarkan di latar. API Apps Script tidak pernah di-cache. Naikkan VERSI tiap rilis. */
const VERSI = 'tt-1.0.0';
const ASET = ['./', './index.html', './css/app.css?v=1.0.0', './js/config.js?v=1.0.0', './js/vendor/qrcode.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/belajar.js?v=1.0.0', './js/kelola.js?v=1.0.0', './js/mulai.js?v=1.0.0', './manifest.json', './icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSI).then(async c => {
    const lama = await c.match(r);
    const baru = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => lama || c.match('./index.html'));
    if (r.mode === 'navigate' || u.pathname.endsWith('config.js')) return baru;
    return lama || baru;
  }));
});
