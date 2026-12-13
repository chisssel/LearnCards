const prefix = 'learncards-';
const version = '__BUILD_VERSION__';
const cacheName = prefix + version;
const assets = '__BUILD_ASSETS__';
const scope = self.registration.scope;
const assetUrls = ['./', ...assets].map(path => new URL(path, scope).href);
const appPages = [scope, new URL('index.html', scope).href];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assetUrls.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const previous = names.filter(name => name.startsWith(prefix) && name !== cacheName);
    await Promise.all(previous.map(name => caches.delete(name)));
    await self.clients.claim();
    if (!previous.length) return;

    // Older pages only change the offline label when their controller changes.
    // Start the navigation without blocking activation on its own fetch handler.
    const tabs = await self.clients.matchAll({ type: 'window' });
    for (const tab of tabs) {
      const url = new URL(tab.url);
      url.search = url.hash = '';
      if (appPages.includes(url.href)) {
        tab.navigate(tab.url).catch(() => { /* The tab may have closed. */ });
      }
    }
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  url.search = '';
  if (!assetUrls.includes(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(url.href) ?? fetch(request);
  })());
});
