/* Service worker: fa funzionare l'app senza internet e conserva le mappe già viste */
const VERSION = 'diario-v1.0.2';
const TILES = 'diario-tiles';
const MAX_TILES = 6000;
const SHELL = ['./', './index.html', './style.css', './app.js', './manifest.webmanifest',
  './vendor/leaflet.js', './vendor/leaflet.css', './vendor/images/layers.png', './vendor/images/layers-2x.png',
  './vendor/images/marker-icon.png', './vendor/images/marker-icon-2x.png', './vendor/images/marker-shadow.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const TILE_HOSTS = ['tile.openstreetmap.org', 'tile.opentopomap.org', 'server.arcgisonline.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function trimTiles() {
  const c = await caches.open(TILES); const keys = await c.keys();
  if (keys.length > MAX_TILES) for (const k of keys.slice(0, keys.length - MAX_TILES)) await c.delete(k);
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (TILE_HOSTS.some(h => url.hostname.endsWith(h))) {
    // Mappe: prima la copia salvata, altrimenti scarica e salva
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      try { const res = await fetch(req); if (res.ok) { c.put(req, res.clone()); if (Math.random() < 0.02) trimTiles(); } return res; }
      catch (err) { return new Response('', {status:504}); }
    }));
    return;
  }
  if (url.origin === location.origin) {
    // App: con rete prende sempre la versione aggiornata (max 4 s), senza rete usa la copia salvata
    e.respondWith(caches.open(VERSION).then(async c => {
      const net = fetch(req, {cache:'no-cache'}).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
      const timeout = new Promise(r => setTimeout(() => r(null), 4000));
      try { const res = await Promise.race([net, timeout]); if (res) return res; } catch (err) {}
      return (await c.match(req, {ignoreSearch:true})) || (await c.match('./index.html')) || net;
    }));
  }
});
