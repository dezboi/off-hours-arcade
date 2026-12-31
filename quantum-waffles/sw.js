// Offline play for this game. Made by tools/offline.mjs from tools/sw-template.js: edit that file, not this one.
// Online, the phone always asks for the newest files and keeps a copy; with no signal (or a very slow one) it plays from the copy.
const FILES = [
  './',
  'apple-touch-icon.png',
  'art/bolt.webp',
  'art/brute.webp',
  'art/cutaway.webp',
  'art/flyer.webp',
  'art/frankie-arm.webp',
  'art/frankie-pistol.webp',
  'art/frankie-shin.webp',
  'art/frankie-thigh.webp',
  'art/frankie-torso.webp',
  'art/logo.webp',
  'art/lyra.webp',
  'art/ship-fly.webp',
  'art/ship-land.webp',
  'art/soldier.webp',
  'art/sparks.webp',
  'art/sterling.webp',
  'art/vance.webp',
  'art/wing.webp',
  'art/zeke.webp',
  'fonts/barlow.woff2',
  'fonts/oswald.woff2',
  'icon.svg',
  'js/art.js',
  'js/audio.js',
  'js/diner.js',
  'js/input.js',
  'js/levels.js',
  'js/main.js',
  'js/planet.js',
  'js/ship.js',
  'js/space.js',
  'js/terrain.js',
  'style.css',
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
