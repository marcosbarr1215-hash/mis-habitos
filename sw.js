// Service worker de Mis Hábitos.
// IMPORTANTE: cada vez que cambies index.html, subí el número de VERSION para que el celu tome la versión nueva.
const VERSION = 'v1';
const CACHE = 'habitos-' + VERSION;

const LOCAL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const EXTERNAL = [
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(LOCAL);
    // Recursos externos: si alguno falla, la instalación igual sigue
    await Promise.all(EXTERNAL.map(async url => {
      try { await cache.put(url, await fetch(new Request(url, { mode: 'no-cors' }))); } catch (e) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('habitos-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Estrategia: caché primero, y se actualiza en segundo plano (stale-while-revalidate)
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: false });
    const network = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => null);

    if (cached) { event.waitUntil(network); return cached; }
    const res = await network;
    if (res) return res;
    // Sin red y sin caché: al navegar, devolvemos la app
    if (req.mode === 'navigate') return (await cache.match('index.html')) || (await cache.match('./'));
    return new Response('', { status: 504, statusText: 'Sin conexión' });
  })());
});
