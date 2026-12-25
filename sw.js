// 온라인이면 새 버전, 오프라인이면 저장해 둔 파일
const C="diary-v1",FILES=["./","index.html","app.js","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  // 2.5초 안에 정상 응답이 없으면 저장해 둔 파일을 쓴다
  const net=fetch(e.request.url,{cache:"no-cache"}).then(async r=>{if(!r.ok)throw r;const c=await caches.open(C);await c.put(e.request,r.clone());return r});
  const saved=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("./"));
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,2500))]).catch(async()=>(await saved())||net))});
