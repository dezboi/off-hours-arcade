// Offline play for this game. Made by tools/offline.mjs from tools/sw-template.js: edit that file, not this one.
// Online, the phone always asks for the newest files and keeps a copy; with no signal (or a very slow one) it plays from the copy.
const FILES = [
  './',
  'apple-touch-icon.png',
  'fonts/fredoka.woff2',
  'guide.html',
  'guide/axes.webp',
  'guide/climbing-gear.webp',
  'guide/gear-that-is-always-on.webp',
  'guide/gems-and-upgrades-in-weapons.webp',
  'guide/monsters-of-the-alien-worlds.webp',
  'guide/monsters-of-the-city.webp',
  'guide/monsters-of-the-desert.webp',
  'guide/monsters-of-the-moon-base.webp',
  'guide/monsters-of-the-moon.webp',
  'guide/monsters-of-the-mountains.webp',
  'guide/monsters-of-the-plain.webp',
  'guide/monsters-of-the-skyscraper.webp',
  'guide/monsters-of-the-suburbs.webp',
  'guide/monsters-of-the-volcanic-lands.webp',
  'guide/potions-and-the-candle.webp',
  'guide/the-fight.webp',
  'guide/the-tougher-creatures-of-the-wild-worlds.webp',
  'guide/things-to-use-in-the-moon-base.webp',
  'guide/weapons.webp',
  'icon.svg',
  'js/arms.js',
  'js/armshapes.js',
  'js/audio.js',
  'js/baselife.js',
  'js/beams.js',
  'js/beasts.js',
  'js/catches.js',
  'js/chunk.js',
  'js/citylife.js',
  'js/cliffs.js',
  'js/controls.js',
  'js/endshapes.js',
  'js/endstage.js',
  'js/explorer.js',
  'js/flora.js',
  'js/game.js',
  'js/gear.js',
  'js/gearshapes.js',
  'js/guard.js',
  'js/homeshapes.js',
  'js/homestage.js',
  'js/homeware.js',
  'js/house.js',
  'js/items.js',
  'js/kaiwan.js',
  'js/kinds.js',
  'js/land.js',
  'js/looks.js',
  'js/main.js',
  'js/maker.js',
  'js/models.js',
  'js/moonshapes.js',
  'js/noise.js',
  'js/player.js',
  'js/pools.js',
  'js/powers.js',
  'js/roomlife.js',
  'js/rooms.js',
  'js/save.js',
  'js/scope.js',
  'js/selves.js',
  'js/shotshapes.js',
  'js/sites.js',
  'js/spots.js',
  'js/stage.js',
  'js/street.js',
  'js/streetlife.js',
  'js/themes.js',
  'js/towershapes.js',
  'js/town.js',
  'js/ui.js',
  'js/view.js',
  'js/wildlife.js',
  'js/wilds.js',
  'js/wildsites.js',
  'js/worker.js',
  'js/world.js',
  'js/yardlife.js',
  'lib/three.core.min.js',
  'lib/three.module.min.js',
  'style.css',
  'title.webp',
];
const SCOPE = self.registration.scope;
const CACHE = 'offline:' + new URL(SCOPE).pathname; // each game has its own store: they all share one web address
const NAV_WAIT = 4000, FILE_WAIT = 8000;            // ms to wait for the network before playing from the copy
const offlinePages = new Set();                     // pages opened from the copy take all their files from it, so versions don't mix

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map((f) => new Request(new URL(f, SCOPE), { cache: 'no-cache' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE), keep = new Set(FILES.map((f) => new URL(f, SCOPE).href));
    for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(SCOPE)) return;
  const nav = e.request.mode === 'navigate';
  url.search = ''; url.hash = '';
  if (url.pathname.endsWith('/index.html')) url.pathname = url.pathname.slice(0, -10);
  const page = nav ? e.resultingClientId : e.clientId;

  const saved = async () => (await caches.open(CACHE)).match(url.href);
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async (res) => {
    if (res.status === 200) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(url.href, copy)).catch(() => {}));
    }
    return res;
  });
  fresh.catch(() => {});

  e.respondWith((async () => {
    if (!nav && offlinePages.has(page)) { const hit = await saved(); if (hit) return hit; }
    let timer;
    const late = new Promise((r) => { timer = setTimeout(r, nav ? NAV_WAIT : FILE_WAIT); });
    const res = await Promise.race([fresh.catch(() => null), late]);
    clearTimeout(timer);
    if (res && res.status < 500) return res;
    const hit = await saved();
    if (!hit) return res || fresh;
    if (nav && page) offlinePages.add(page);
    return hit;
  })());
});
