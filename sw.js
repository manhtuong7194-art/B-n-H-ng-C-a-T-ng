// Lưu app vào máy để mở nhanh và chạy khi mất mạng. Mỗi lần sửa app thì tăng số phiên bản.
const V="sbh-v27";
const FILES=["./", "index.html", "app.js", "boot.js", "xuhuong.js", "hs-400.ttf", "hs-700.ttf", "hs-400i.ttf", "xlsx.full.min.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "anh-001.jpg", "anh-002.jpg", "anh-003.jpg", "anh-004.jpg", "anh-005.jpg", "anh-006.jpg", "anh-007.jpg", "anh-008.jpg", "anh-009.jpg", "anh-010.jpg", "anh-011.jpg", "anh-012.jpg", "anh-013.jpg", "anh-026.jpg", "anh-027.jpg", "anh-041.jpg", "anh-042.jpg", "anh-043.jpg", "anh-044.jpg", "anh-045.jpg", "anh-046.jpg", "anh-047.jpg", "anh-048.jpg", "anh-049.jpg", "font-latin-400.woff2", "font-latin-600.woff2", "font-latin-700.woff2", "font-latin-800.woff2", "font-vietnamese-400.woff2", "font-vietnamese-600.woff2", "font-vietnamese-700.woff2", "font-vietnamese-800.woff2", "ghe-xoay-co-tua-dau.jpg", "ghe-xoay-khong-tua-dau-l1.jpg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin||/\.mobileconfig$|xuhuong\.json/.test(e.request.url))return;
  e.respondWith(caches.open(V).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==="navigate"&&await c.match("index.html"))||fetch(e.request)));
});
