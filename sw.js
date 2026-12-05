// Çevrimdışı çalışma: önce önbellekten aç, arkada güncelle.
// Siteyi güncelleyince CACHE adını değiştir ki eski dosyalar temizlensin.
const CACHE = 'zincir-v61';
const ASSETS = [
  './', './index.html', './manifest.json',
  './css/style.css?v=61',
  './vendor/chart.umd.min.js',
  './js/data.js?v=61', './js/fyt.js?v=61', './js/chain.js?v=61', './js/log.js?v=61', './js/stats.js?v=61', './js/stats2.js?v=61',
  './js/gamify.js?v=61', './js/backup.js?v=61', './js/sync.js?v=61', './js/exedit.js?v=61', './js/app.js?v=61',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const fonts = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  // sayfanın kendisi: önce ağ (güncellemeler hemen gelsin), internet yoksa önbellek
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => fetch(e.request)
      .then(r => { if (r.ok) c.put('./', r.clone()); return r; })
      .catch(() => c.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: url.pathname.endsWith('/') || url.pathname.endsWith('index.html')});
    const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
