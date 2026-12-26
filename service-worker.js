// RDC portal. Keep the v1 studio asset cache, never serve the old standalone
// home page. Never store API calls, credentials or user files here.
const scope = self.registration.scope;
const name = 'rdc-tools-1.0.3@' + scope;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  // Retire only this app's previous cache, not unrelated same-origin sites.
  await caches.delete('rdc-tools-1.0.1@'+scope);
  await caches.delete('rdc-tools-1.0.2@'+scope);
  const assets = await caches.open(name);
  await Promise.all(['index.html', 'login.html', '', 'workers/portrait-worker.js', 'workers/image-worker.js'].map(path => assets.delete(scope + path)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope) || req.headers.has('Range')) return;
  const url = new URL(req.url);
  url.hash = '';
  const file = url.href.slice(scope.length).split('?')[0] || 'index.html';
  if (file.startsWith('auth/') || file==='service-worker.js') {
    event.respondWith(fetch(req,{cache:'no-store'}));
    return;
  }
  if (/^(index|welcome|login|rdc-tools|rdc-print|rdc-pvc)(?:\.html)?$/.test(file)) {
    // Revalidate even after a GitHub Pages update. An offline cache is never
    // used as a substitute for an authenticated session.
    event.respondWith(fetch(req, {cache:'no-store'}).catch(() => new Response(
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
    if (hit && file!=='offline.json') return hit;
    const res = await fetch(req, file.startsWith('workers/') ? {cache:'no-store'} : {}).catch(e=>{if(hit)return hit;throw e});
    if(file==='offline.json' && res.ok){
      const manifest=await res.clone().json();
      manifest.paths=manifest.paths.filter(p=>!/^libraries\/ort[.-]|^models\/(human|face)\.onnx$/.test(p));
      for(const path of ['ort-runtime.js','ort-engine.js','ort-engine.wasm','human.bin','face.bin'])manifest.paths.push('workers/'+path);
      return Response.json(manifest);
    }
    if (res.status === 200 && !res.redirected && res.type==='basic' &&
        !/private|no-store/i.test(res.headers.get('cache-control')||'') &&
        !/text\/html/i.test(res.headers.get('content-type')||'')) {
      try { await cache.put(key, res.clone()); } catch {}
    }
    return res;
  })());
});
