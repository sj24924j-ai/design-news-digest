// オフラインでも遊べるようにする。通信できるときは常に最新版を使う。
const CACHE = 'toge-climb';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.startsWith('/scores/')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(e.request);
      if (response.ok || response.type === 'opaque') await cache.put(e.request, response.clone());
      return response;
    } catch (error) {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      throw error;
    }
  })());
});
