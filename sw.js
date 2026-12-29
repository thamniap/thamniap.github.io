const C="thamniap-b2620002", F=["./", "manifest.webmanifest", "icons/icon-192-d51cf6.png", "css/game.css?v=b2620002", "js/data.js?v=b2620002", "js/state.js?v=b2620002", "js/engine.js?v=b2620002", "js/ui.js?v=b2620002", "js/main.js?v=b2620002", "js/save.js?v=b2620002"];
/* ออนไลน์ใช้ตัวใหม่เสมอ ออฟไลน์ใช้ชุดที่เก็บไว้ */
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(k=>k.startsWith('thamniap-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  if(u.search.includes('v=')) return e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
  e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>caches.match(e.request.mode==='navigate'?'./':e.request).then(r=>r||Response.error()))); });
