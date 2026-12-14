// RDC portal. Keep the v1 studio asset cache, never serve the old standalone
// home page. Never store API calls, credentials or user files here.
const scope = self.registration.scope;
const name = 'rdc-tools-1.0.1@' + scope;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const assets = await caches.open(name);
  await Promise.all(['index.html', 'login.html', ''].map(path => assets.delete(scope + path)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope) || req.headers.has('Range')) return;
  const url = new URL(req.url);
  url.hash = '';
  const file = url.href.slice(scope.length).split('?')[0] || 'index.html';
  if (/^(index|login|rdc-tools|rdc-print|rdc-pvc)\.html$/.test(file)) {
    // Revalidate even after a GitHub Pages update. An offline cache is never
    // used as a substitute for a Firebase session.
    event.respondWith(fetch(req, {cache:'no-cache'}).catch(() => new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RDC · Offline</title><main style="font:16px/1.6 system-ui;color:#173764;max-width:36em;margin:12vh auto;padding:20px"><h1>Rajib Digital Centre</h1><p>Connect to the internet to check your sign-in and open the dashboard.</p><a href="">Try again</a></main>',
      {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
    )));
    return;
  }
  if (url.search || !/^(manifest\.json|offline\.json|docs\/(calibration\.pdf|user-guide\.md)|(?:assets|libraries|models|workers|css|tools|js)\/[\w./-]+)$/.test(file)) return;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    const key = scope + file;
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.status === 200 && !res.redirected) {
      try { await cache.put(key, res.clone()); } catch {}
    }
    return res;
  })());
});
