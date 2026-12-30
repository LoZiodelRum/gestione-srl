const CACHE = 'gestione-srl-v28-standalone-handoff';
const SHELL = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(SHELL, { cache: 'no-store' });
    if (!response.ok) throw new Error('Migration page unavailable');
    await (await caches.open(CACHE)).put(SHELL, response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      !request.url.startsWith(self.registration.scope)) return;

  // Never run the obsolete cloud client or cache authenticated API responses.
  // LocalStorage and older caches remain untouched for controlled recovery.
  event.respondWith((async () => {
    try {
      const response = await fetch(SHELL, { cache: 'no-store' });
      if (!response.ok) throw new Error('Migration page unavailable');
      const cache = await caches.open(CACHE);
      await cache.put(SHELL, response.clone());
      return response;
    } catch (error) {
      const saved = await (await caches.open(CACHE)).match(SHELL);
      if (saved) return saved;
      throw error;
    }
  })());
});
