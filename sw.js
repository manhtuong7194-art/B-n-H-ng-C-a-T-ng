// Lưu app vào máy để mở nhanh và chạy khi mất mạng. Mỗi lần sửa app thì tăng số phiên bản.
const V="sbh-v4";
const FILES=["./", "index.html", "app.js", "boot.js", "xlsx.full.min.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "font-latin-400.woff2", "font-latin-600.woff2", "font-latin-700.woff2", "font-latin-800.woff2", "font-vietnamese-400.woff2", "font-vietnamese-600.woff2", "font-vietnamese-700.woff2", "font-vietnamese-800.woff2", "ghe-xoay-co-tua-dau.jpg", "ghe-xoay-khong-tua-dau-l1.jpg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin||/\.mobileconfig$/.test(e.request.url))return;
  e.respondWith(caches.open(V).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==="navigate"&&await c.match("index.html"))||fetch(e.request)));
});
