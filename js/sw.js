// Self-destructing Service Worker stub: retires any legacy cache-first SW
// registration and clears stale CacheStorage entries so users always get updates.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.map(key => caches.delete(key))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then(clients => {
        clients.forEach(client => {
          if (client && 'navigate' in client) {
            client.navigate(client.url);
          }
        });
      })
      .catch(() => {})
  );
});
