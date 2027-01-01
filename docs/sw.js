// 画面のファイルを端末に置き、圏外でも開けるようにする。
// docs/ の中身を変えたら VERSION も変えること（変えないとスマホに届かない）。
const VERSION = 'v3-oauth-1';
const FILES = ['./', 'columns.js','sheets.js','google.js', 'details.html', 'mobile.css', 'goblet.js', 'workout.js', 'food.js', 'metrics.js', 'review.js', 'coach.js', 'activities.js', 'stretch.js', 'preferences.js', 'forms.js', 'records.js', 'main.js', 'index.html', 'app.css', 'core.js', 'store.js', 'ui.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
const CACHE = `kintore-${VERSION}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', (e) => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kintore-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
