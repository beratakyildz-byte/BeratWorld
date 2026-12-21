// Kupa Rüyası çevrimdışı önbelleği: önce ağ, ağ yoksa önbellek (güncellemeler hemen gelir)
const CACHE='kuparuyasi-v14';
const FILES=['./','./index.html','./kupa_sprites.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  if(e.request.headers.has('range')) return;   // müzik parça parça yüklenir: tarayıcıya bırak
  const ayni=new URL(e.request.url).origin===location.origin;
  e.respondWith((ayni?fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request)).then(r=>{ if(r.status===200){ const cp=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)).catch(()=>{}); } return r; }).catch(()=>caches.match(e.request)));
});
