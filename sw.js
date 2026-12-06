// TOUTES APPLIS - hors-ligne V6 LONGUE DUREE, sans modifier les donnees
// Corrige : "ca marche 2-3 min en avion, puis ca coupe"
// Cause : Opera endort l'onglet + la synchro qui reessaie toutes les 5 sec casse le cache.
// V6 : 1) Cache d'abord TOUJOURS pour l'appli, meme apres des heures. 2) Les echecs de synchro ne cassent plus l'appli. 3) Stockage persistant.
const CACHE='offline-v6';
const FILES=['./','./index.html','./manifest.json','./manifest.webmanifest','./icon.png','./icon-192.png','./icon-512.png','./icon-dollar.png'];
async function demanderPersistant(){ try{ if(navigator.storage && navigator.storage.persist){ await navigator.storage.persist(); } }catch(e){} }
self.addEventListener('install',e=>{ e.waitUntil((async()=>{ const c=await caches.open(CACHE); for(const f of FILES){ try{ await c.add(f); }catch(err){} } await demanderPersistant(); await self.skipWaiting(); })()); });
self.addEventListener('activate',e=>{ e.waitUntil((async()=>{ const ks=await caches.keys(); await Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))); await demanderPersistant(); await self.clients.claim(); })()); });
// Garde le Service Worker vivant quand l'appli est ouverte
self.addEventListener('message',e=>{ if(e.data==='ping'){ e.source && e.source.postMessage('pong'); } });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const u=e.request.url;
  // Synchro Supabase / Firebase : JAMAIS bloquante. Si offline, repond vide, l'appli garde le local et reessaiera plus tard.
  if(u.includes('/rest/v1/')||u.includes('/auth/v1/')||u.includes('supabase.co')||u.includes('firestore')||u.includes('firebase')||u.includes('googleapis')){
    e.respondWith(fetch(e.request).catch(()=>new Response('[]',{status:200,headers:{'Content-Type':'application/json'}})));
    return;
  }
  // Bibliotheque Supabase (esm.sh / jsdelivr) : CACHE D'ABORD, sinon reseau. C'est ce qui faisait couper apres 2-3 min.
  if(u.includes('esm.sh')||u.includes('jsdelivr')||u.includes('supabase-js')||u.includes('gstatic')){
    e.respondWith(caches.match(e.request).then(cached=>{
      const net=fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return res;}).catch(()=>cached);
      return cached||net;
    }));
    return;
  }
  // Ouvrir l'appli : CACHE D'ABORD, TOUJOURS. Meme apres des heures en avion, meme apres veille.
  if(e.request.mode==='navigate'){
    e.respondWith(caches.match('./index.html').then(r=>r||fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put('./index.html',c));return res;}).catch(()=>caches.match('./index.html'))));
    return;
  }
  // Tout le reste : cache d'abord, reseau en fond pour mettre a jour sans casser
  e.respondWith(caches.match(e.request).then(cached=>{
    const net=fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return res;}).catch(()=>null);
    return cached||net;
  }));
});
