// Nicht von Hand ändern: Beim Veröffentlichen (scripts/build-site.js) und lokal (scripts/serve.js)
// wird der Name automatisch durch eine Version ersetzt, die sich mit jeder Änderung ändert.
const CACHE = 'trackday-dev';
const ASSETS = [
  '/TrackdayManager/TrackdayManager.html',
  '/TrackdayManager/manifest.json',
  '/TrackdayManager/icon.svg',
  '/TrackdayManager/icon-180.png',
  '/TrackdayManager/icon-192.png',
  '/TrackdayManager/icon-512.png',
  '/TrackdayManager/css/app.css',
  '/TrackdayManager/js/sw-register.js',
  '/TrackdayManager/js/utils.js',
  '/TrackdayManager/js/data.js',
  '/TrackdayManager/js/screen-fahrzeuge.js',
  '/TrackdayManager/js/screen-wizard.js',
  '/TrackdayManager/js/screen-setup.js',
  '/TrackdayManager/js/screen-zeiten.js',
  '/TrackdayManager/js/export-import.js',
  '/TrackdayManager/js/app.js'
];

// cache: 'reload' holt jede Datei frisch vom Server. Ohne das nimmt addAll die Kopie aus dem
// HTTP-Cache des Browsers (GitHub Pages: bis 10 Minuten) — der neue Cache enthielte dann alte Dateien.
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).catch(() => caches.match('/TrackdayManager/TrackdayManager.html')))
  );
});
