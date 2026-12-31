const CACHE = 'last-inn-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    } catch (e) { /* ignore cache cleanup failures */ }
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); }
  catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  // Same-origin GET, including /anim/*.glb and /models/*.glb, is runtime-cached for offline.
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok && fresh.type === 'basic') {
        try {
          const cache = await caches.open(CACHE);
          await cache.put(req, fresh.clone());
        } catch (e) { /* ignore quota or opaque-body failures */ }
      }
      return fresh;
    } catch (e) {
      try {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(req);
        if (hit) return hit;
      } catch (err) { /* ignore */ }
      throw e;
    }
  })());
});
