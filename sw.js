const C = 'oiseaux-v18', F = ['./', 'index.html', 'style.css', 'oiseaux.js', 'reconnaitre.js', 'app.js', 'carte.js', 'hls.min.js', 'ciel.js', 'young-serif.woff2', 'mulish.woff2', 'manifest.webmanifest', 'icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('oiseaux-v') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  // Capture partagée depuis une autre appli
  if (e.request.method === 'POST' && u.pathname.endsWith('/partage')) {
    e.respondWith((async () => {
      const f = (await e.request.formData()).get('photo');
      if (f) await (await caches.open('oiseaux-partage')).put('photo', new Response(f));
      return Response.redirect('./?partage=1', 303);
    })());
  } else if (e.request.method === 'GET') {
    e.respondWith((/\.(webp|mp3|wasm|onnx|bin|woff2)$/.test(u.pathname) ? caches.match(e.request).then(r => r || fetch(e.request)) : fetch(e.request, { cache: 'no-cache' })).then(r => {
      if (r.status === 200) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
