// Sokak Yarışçısı 3D önbelleği: önce ağ, ağ yoksa önbellek (güncellemeler hemen gelir; büyük modeller ilk oynamadan sonra çevrimdışı da açılır)
const CACHE='sokakyarisci-v1';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./lib/three.min.js','./lib/fflate.min.js','./lib/FBXLoader.js','./lib/GLTFLoader.js'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok||r.type==='opaque'){ const cp=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)); } return r; }).catch(()=>caches.match(e.request)));
});
