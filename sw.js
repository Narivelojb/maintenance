/* SW V6 - OFFLINE A VIE - Releve - corrige V5 */
const CACHE='maintenance-v6-a-vie';
const CORE=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(CACHE).then(async c=>{
      // Ajout un par un : si l'icone manque, l'install ne plante plus
      for(const f of CORE){ try{ await c.add(f); }catch(err){ console.log('SW Maintenance: fichier ignore', f); } }
    }).then(()=>self.skipWaiting())
  );
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  const isNav=e.request.mode==='navigate';
  // Donnees Firestore : ne jamais les mettre en cache, laisser Firestore gerer l'offline
  if(url.hostname.includes('firestore.googleapis.com') || (url.hostname.includes('firebase') && url.pathname.includes('firestore'))) return;
  // Librairies Firebase / Google : reseau d'abord, sinon cache, jamais de blocage offline
  if(url.hostname.includes('firebase')||url.hostname.includes('gstatic')||url.hostname.includes('googleapis')){
    e.respondWith(fetch(e.request).then(r=>{
      if(r.ok){ const c=r.clone(); caches.open(CACHE).then(cache=>cache.put(e.request,c)); }
      return r;
    }).catch(()=>caches.match(e.request)));
    return;
  }
  // Fichiers locaux : cache d'abord + mise a jour en arriere-plan quand en ligne
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(r=>{
      if(r.ok && url.origin===location.origin){ const c=r.clone(); caches.open(CACHE).then(cache=>cache.put(e.request,c)); }
      return r;
    }).catch(()=>hit);
    if(isNav) return hit || net.catch(()=>caches.match('./index.html'));
    return hit||net;
  }));
});
