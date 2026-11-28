const CACHE_NAME = 'bus-eta-v3';
const ASSETS = [
  '/bus-eta/',
  '/bus-eta/23m.html',
  '/bus-eta/bus_eta.html',
  '/bus-eta/manifest.json',
  '/bus-eta/icon-192.png',
  '/bus-eta/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      // 清除舊版快取
      const keys = await caches.keys();
      await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
      // 立即接管：新 SW 不用等下次 navigation 就生效
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', event => {
  // 只攔截 GET；跨域 API 請求不在快取內，會 fallback 到 network 拿最新數據
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});
