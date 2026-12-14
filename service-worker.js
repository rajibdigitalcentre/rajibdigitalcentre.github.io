const version='rdc-tools-1.0.1';
const scope=self.registration.scope;
const name=version+'@'+scope;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('rdc-tools-')&&key.endsWith('@'+scope)&&key!==name)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  url.hash='';
  if(e.request.mode==='navigate')url.search='';
  if(e.request.method!=='GET'||!url.href.startsWith(scope)||url.search||e.request.headers.has('Range'))return;
  const file=url.href.slice(scope.length)||'index.html';
  if(!/^(index\.html|manifest\.json|offline\.json|docs\/(calibration.pdf|user-guide.md)|(?:assets|libraries|models|workers|css|tools|js)\/[\w./-]+)$/.test(file))return;
  e.respondWith((async()=>{
    const cache=await caches.open(name);
    const key=scope+file;
    const stored=await cache.match(key);
    if(stored)return stored;
    const res=await fetch(e.request);
    if(res.ok&&res.status===200&&!new URL(e.request.url).search)try{await cache.put(key,res.clone())}catch{}
    return res;
  })());
});
