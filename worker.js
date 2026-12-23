self.addEventListener('install', (event) => {
  const root = new URL('.', self.registration.scope)
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(assets.map((path) => new Request(new URL(path, root), { cache: 'reload' }))),
  ))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('sankalp-') && name !== cacheName) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  const root = new URL('.', self.registration.scope)
  const target = event.request.mode === 'navigate' ? new URL('index.html', root) : url
  const relative = target.pathname.slice(root.pathname.length)
  if (!assets.includes(relative)) return
  event.respondWith(caches.open(cacheName).then(async (cache) =>
    (await cache.match(target)) || fetch(event.request),
  ))
})
