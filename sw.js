// sw.js : service worker versionné, écrit à la main. Changer VERSION à chaque publication.
const VERSION = '0.8.2';
// ARCHIVE FIGÉE v0.8.2 (depuis b6b6c0c) : cache distinct, ne nettoie que ses propres anciens caches.
const CACHE = `entite-mallette-v082-${VERSION}`;
const MEDIA = ['./fonts/chakra-petch-latin-500-normal.woff2', './fonts/chakra-petch-latin-700-normal.woff2', './fonts/jetbrains-mono-latin-500-normal.woff2'];
const V08 = ['case', 'case-views', 'case-hw', 'core', 'views', 'hints', 'rng', 'wordlock-sets',
  'ep-codebreaker', 'ep-liar', 'ep-nextinline', 'ep-jacklogic', 'ep-wordlock', 'ep-barflip',
  'ep-safecracker', 'ep-simon', 'ep-gaze', 'ep-clocklock', 'ep-lastcut', 'ep-handshake'];
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  `./css/app.css?v=${VERSION}`, `./css/case08.css?v=${VERSION}`,
  './strings/en.json',
  `./js/eye.js?v=${VERSION}`, `./js/eye-config.js?v=${VERSION}`,
  `./js/v08/case.js?v=${VERSION}`,
  ...V08.map((m) => `./js/v08/${m}.js`),
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all([
    c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))),
    c.addAll(MEDIA),
  ])));
});
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // archive : ne supprime que ses propres anciens caches entite-mallette-v082-*, jamais ceux de l'app principale ni des autres archives
    await Promise.all(keys.filter((k) => k.startsWith('entite-mallette-v082-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname;
  if (/\.(js|css|json|webmanifest)$/.test(path)) { e.respondWith(networkFirst(req)); return; }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
function networkFirst(req) {
  return fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then((hit) => hit || Response.error()));
}
