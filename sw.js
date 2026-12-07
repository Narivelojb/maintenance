/* Maintenance - SW V2 A VIE - corrige V1 */
const CACHE='maintenance-firebase-v2';
const FILES=['./','./index.html','./manifest.json','./icon-cle.png'];
self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(CACHE).then(async c=>{
      // Ne pas faire echouer toute l'install si une icone manque
      for(const f of FILES){ try{ await c.add(f); }catch(err){ console.log('SW: fichier ignore', f); } }
    }).then(()=>self.skipWaiting())
  );
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  // Firebase / gstatic : reseau d'abord, sinon cache, jamais renvoyer index.html comme JS
  if(url.hostname.includes('firebase')||url.hostname.includes('gstatic')||url.hostname.includes('googleapis')){
    e.respondWith(fetch(e.request).then(res=>{
      if(res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); }
      return res;
    }).catch(()=>caches.match(e.request)));
    return;
  }
  // Fichiers locaux : cache d'abord, puis reseau + mise a jour du cache
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(res=>{
      if(res.ok && url.origin===location.origin){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); }
      return res;
    }).catch(()=>hit);
    // Navigation : si vraiment rien, index.html
    if(e.request.mode==='navigate') return hit || net.catch(()=>caches.match('./index.html'));
    return hit || net;
  }));
});
