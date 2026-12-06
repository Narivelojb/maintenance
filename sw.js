// Gestion Maintenance - hors-ligne V4 PERSISTANT, sans modifier les donnees
// Mode avion : ouvre meme apres avoir quitte le navigateur.
// Synchro : des que la connexion revient, la synchro cloud deja dans l'appli envoie toute seule.
const CACHE='gestion-maintenance-v4';
const FILES=['./','./index.html','./manifest.json','./manifest.webmanifest','./icon.png','./icon-192.png','./icon-512.png'];
async function demanderPersistant(){ try{ if(navigator.storage && navigator.storage.persist){ await navigator.storage.persist(); } }catch(e){} }
self.addEventListener('install',e=>{ e.waitUntil((async()=>{ const c=await caches.open(CACHE); for(const f of FILES){ try{ await c.add(f); }catch(err){} } await demanderPersistant(); await self.skipWaiting(); })()); });
self.addEventListener('activate',e=>{ e.waitUntil((async()=>{ const ks=await caches.keys(); await Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))); await demanderPersistant(); await self.clients.claim(); })()); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const u=e.request.url;
  if(u.includes('/rest/v1/')||u.includes('/auth/v1/')||u.includes('supabase')||u.includes('firestore')||u.includes('firebase')){e.respondWith(fetch(e.request).catch(()=>new Response('',{status:503})));return;}
  if(e.request.mode==='navigate'){ e.respondWith(caches.match('./index.html').then(r=>r||fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put('./index.html',c));return res;}).catch(()=>caches.match('./index.html')))); return; }
  e.respondWith(fetch(e.request).then(res=>{let c=res.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return res;}).catch(()=>caches.match(e.request)));
});
