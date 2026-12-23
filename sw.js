// Lets Android install the remote and open it fast. Fresh files win; the saved copy is only for no internet.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open('bk').then(x => x.put(u.pathname, c)); } return r; }).catch(async () => await caches.match(u.pathname) || Response.error()));
});
