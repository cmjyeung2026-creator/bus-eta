const CACHE_NAME = 'bus-eta-v4';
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
  
  // 頁面導航：network-first（確保部署後開新頁就係最新），離線時 fallback 快取
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).then(resp => {
        // 顺带更新快取副本（離線時用）
        const copy = resp.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
        return resp;
      }).catch(() => caches.match(event.request))
    );
    return;
  }
  
  // 其他資源（icons、manifest、API）：cache-first，未命中先 network
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});
