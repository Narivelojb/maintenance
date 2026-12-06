// SUPABASE APPS - hors-ligne V5, sans modifier les donnees
// V5 : met en cache LA BIBLIOTHEQUE Supabase (esm.sh / jsdelivr) pour qu'elle s'ouvre meme en mode avion.
// Avant, en avion, l'import Supabase echouait et toute l'appli restait bloquee.
// Maintenant : appli d'abord en local, Supabase en arriere-plan, synchro des que la connexion revient.
const CACHE='supabase-offline-v5';
const FILES=['./','./index.html','./manifest.json','./manifest.webmanifest','./icon.png','./icon-192.png','./icon-512.png','./icon-dollar.png'];
async function demanderPersistant(){ try{ if(navigator.storage && navigator.storage.persist){ await navigator.storage.persist(); } }catch(e){} }
self.addEventListener('install',e=>{ e.waitUntil((async()=>{ const c=await caches.open(CACHE); for(const f of FILES){ try{ await c.add(f); }catch(err){} } await demanderPersistant(); await self.skipWaiting(); })()); });
self.addEventListener('activate',e=>{ e.waitUntil((async()=>{ const ks=await caches.keys(); await Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))); await demanderPersistant(); await self.clients.claim(); })()); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const u=e.request.url;
  // 1. Appels API Supabase (donnees) : reseau, jamais cache. Si offline, repond vide pour ne pas bloquer, l'appli garde le local.
  if(u.includes('/rest/v1/')||u.includes('/auth/v1/')||u.includes('supabase.co')){
    e.respondWith(fetch(e.request).catch(()=>new Response('[]',{status:200,headers:{'Content-Type':'application/json'}})));
    return;
  }
  // 2. Bibliotheque Supabase (esm.sh / jsdelivr) : CACHE D'ABORD, sinon reseau. C'est LA correction pour le mode avion.
  if(u.includes('esm.sh')||u.includes('jsdelivr')||u.includes('supabase-js')){
    e.respondWith(caches.match(e.request).then(cached=>{
      const net=fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return res;}).catch(()=>cached);
      return cached||net;
    }));
    return;
  }
  // 3. Firebase / gstatic : reseau, sinon vide, ne bloque pas
  if(u.includes('firestore')||u.includes('firebase')||u.includes('gstatic')||u.includes('googleapis')){e.respondWith(fetch(e.request).catch(()=>new Response('',{status:503})));return;}
  // 4. Ouvrir l'appli : CACHE D'ABORD
  if(e.request.mode==='navigate'){ e.respondWith(caches.match('./index.html').then(r=>r||fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put('./index.html',c));return res;}).catch(()=>caches.match('./index.html')))); return; }
  e.respondWith(fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return res;}).catch(()=>caches.match(e.request)));
});
