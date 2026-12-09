// Service Worker: speichert alle Dateien für den Offline-Betrieb.
// Bei jeder Veröffentlichung VERSION erhöhen (muss zu js/config/version.js passen).
const VERSION = '0.14.0';
const CACHE = 'drachenhort-' + VERSION;
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './js/main.js',
  './js/config/balance.js',
  './js/config/content.js',
  './js/config/version.js',
  './js/core/events.js',
  './js/core/save.js',
  './js/core/state.js',
  './js/game/combat.js',
  './js/game/hero.js',
  './js/game/items.js',
  './js/game/offline.js',
  './js/game/village.js',
  './js/ui/dom.js',
  './js/ui/format.js',
  './js/ui/loot-panel.js',
  './js/ui/modal.js',
  './js/ui/panels.js',
  './js/ui/scene.js',
  './js/ui/sprites.js',
  './js/ui/village-scene.js',
  './js/ui/widgets.js',
  './js/ui/spec-ui.js',
  './js/game/dmgmeter.js',
  './js/core/roster.js',
  './js/ui/party-ui.js',
  './js/ui/tactics-ui.js',
  './js/game/tactics.js',
  './js/config/tactics.js',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' umgeht den HTTP-Cache, damit wirklich die neue Version geladen wird
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      return (await cache.match('./index.html')) || fetch(req);
    }
    return (await cache.match(req, { ignoreSearch: true })) || fetch(req);
  })());
});
