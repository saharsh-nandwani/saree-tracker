// App shell: answer from the cache at once, so it opens fast. A new version installs in the background and the page reloads itself. Never touches Supabase calls.
const C='st-shell-v47';
const fresh=u=>new Request(u,{cache:'reload'}); // skip the browser's own 10-minute copy, or an old page could be saved as the new version
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon-192.png'].map(fresh))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const old=(await caches.keys()).filter(k=>k!==C);
  await Promise.all(old.map(k=>caches.delete(k)));await self.clients.claim();
  // pages from v44 and earlier can't reload themselves, so do it for them, once
  if(old.some(k=>+(k.match(/^st-shell-v(\d+)$/)||[])[1]<=44))for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:e.request.mode==='navigate'});if(hit)return hit;
    try{const r=await fetch(e.request);if(r.ok&&e.request.mode!=='navigate')c.put(e.request,r.clone());return r}
    catch(x){return (await c.match('./index.html'))||Response.error()}
  }));
});
