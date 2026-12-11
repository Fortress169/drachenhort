// Service Worker: speichert alle Dateien für den Offline-Betrieb.
// Bei jeder Veröffentlichung VERSION erhöhen (muss zu js/config/version.js passen).
const VERSION = '0.39.3';
const CACHE = 'drachenhort-' + VERSION;
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/ui/art.js', './js/ui/spell-fx.js', './js/ui/icons.js',
  './js/config/art.js',
  './assets/sprites/baer.png',
  './assets/sprites/dinge-friedhof.png',
  './assets/sprites/dinge-frost.png',
  './assets/sprites/dinge-glut.png',
  './assets/sprites/dinge-steppe.png',
  './assets/sprites/baer2.png',
  './assets/sprites/fizzwick2.png',
  './assets/sprites/linde2.png',
  './assets/sprites/nyx2.png',
  './assets/sprites/pip2.png',
  './assets/sprites/theo.png',
  './assets/sprites/theo2.png',
  './assets/sprites/wren2.png',
  './assets/sprites/dinge-hoehlen1.png',
  './assets/sprites/dinge-hoehlen2.png',
  './assets/sprites/fledermaus.png',
  './assets/sprites/lagerfeuer.png',
  './assets/sprites/pilzling.png',
  './assets/sprites/schleim.png',
  './assets/sprites/steingolem.png',
  './assets/icons/abenteuer.png',
  './assets/icons/angeschlagen.png',
  './assets/icons/aufgaben.png',
  './assets/icons/aufsteigen.png',
  './assets/icons/boss.png',
  './assets/icons/dorf.png',
  './assets/icons/einstellungen.png',
  './assets/icons/elite.png',
  './assets/icons/ereignis.png',
  './assets/icons/erfahrung.png',
  './assets/icons/erfolg.png',
  './assets/icons/glutschuppe.png',
  './assets/icons/gold.png',
  './assets/icons/helden.png',
  './assets/icons/kampf.png',
  './assets/icons/karte.png',
  './assets/icons/kraeuter.png',
  './assets/icons/krit.png',
  './assets/icons/lp.png',
  './assets/icons/rast.png',
  './assets/icons/schaden.png',
  './assets/icons/schutz.png',
  './assets/icons/staerke.png',
  './assets/icons/steckbrief.png',
  './assets/icons/tasche.png',
  './assets/icons/tempo.png',
  './assets/icons/truhe.png',
  './js/ui/ico.js',
  './assets/sprites/haus-truhe.png',
  './assets/sprites/haus-taverne.png',
  './assets/sprites/haus-tempel.png',
  './assets/sprites/haus-kraeuter.png',
  './assets/sprites/haus-schmiede.png',
  './assets/sprites/haus-turm.png',
  './assets/sprites/bauplatz.png',
  './assets/bg/dorf1.jpg',
  './assets/bg/dorf2.jpg',
  './assets/bg/dorf3.jpg',
  './assets/bg/weltkarte.jpg',
  './assets/sprites/klapperskelett.png',
  './assets/sprites/skelettBogner.png',
  './assets/sprites/irrlicht.png',
  './assets/sprites/grabwichtel.png',
  './assets/sprites/orkRaufbold.png',
  './assets/sprites/wargReiter.png',
  './assets/sprites/orkSchamane.png',
  './assets/sprites/eiskobold.png',
  './assets/sprites/frostwolf.png',
  './assets/sprites/yeti.png',
  './assets/sprites/frostgeist.png',
  './assets/sprites/glutsalamander.png',
  './assets/sprites/feuerkobold.png',
  './assets/sprites/lavagolem.png',
  './assets/sprites/aschegeist.png',
  './assets/sprites/truhe.png',
  './assets/sprites/wren.png',
  './assets/sprites/brockenbauch.png',
  './assets/sprites/bruno.png',
  './assets/sprites/bruno2.png',
  './assets/sprites/fizzwick.png',
  './assets/sprites/glitzerkralle.png',
  './assets/sprites/glutmaul.png',
  './assets/sprites/goblin.png',
  './assets/sprites/goblinKrieger.png',
  './assets/sprites/grimmzahn.png',
  './assets/sprites/hortdrache.png',
  './assets/sprites/linde.png',
  './assets/sprites/nyx.png',
  './assets/sprites/pip.png',
  './assets/sprites/rasselbein.png',
  './assets/sprites/schamane.png',
  './assets/sprites/sela.png',
  './assets/sprites/sela2.png',
  './assets/bg/hoehlen.jpg',
  './assets/bg/drachenhort.jpg',
  './assets/bg/friedhof.jpg',
  './assets/bg/frostgipfel.jpg',
  './assets/bg/glutschlund.jpg',
  './assets/bg/steppe.jpg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './js/main.js',
  './js/config/content.js',
  './js/config/tactics.js',
  './js/config/version.js',
  './js/core/save.js',
  './js/core/state.js',
  './js/game/heroes.js',
  './js/game/items.js',
  './js/game/tactics.js',
  './js/game/auto.js',
  './js/ui/event-props.js',
  './js/game/village.js',
  './js/game/quests.js',
  './js/game/world.js',
  './js/ui/area-bg.js',
  './js/ui/dom.js',
  './js/ui/format.js',
  './js/ui/heroes-ui.js',
  './js/ui/hints.js',
  './js/ui/home.js',
  './js/ui/modal.js',
  './js/ui/skill-text.js',
  './js/ui/sprites.js',
  './js/ui/tactics-ui.js',
  './js/ui/village-scene.js',
  './js/ui/village-ui.js',
  './js/ui/quests-ui.js',
  './js/ui/widgets.js',
  './js/ui/world-map.js',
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
