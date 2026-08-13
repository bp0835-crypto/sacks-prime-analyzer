
const CACHE="sacks-v5-6-1-hotfix-1";
const ASSETS=[
 "./?v=5.6.1",
 "./index.html?v=5.6.1",
 "./styles.css?v=5.6.1",
 "./app.js?v=5.6.1",
 "./analysis-worker-v54.js?v=5.6.1",
 "./manifest.webmanifest?v=5.6.1",
 "./icon.svg?v=5.6.1"
];
self.addEventListener("install",event=>{
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));
});
self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.map(k=>k===CACHE?Promise.resolve():caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(url.origin===location.origin){
    event.respondWith(
      fetch(event.request).then(resp=>{
        const clone=resp.clone();
        caches.open(CACHE).then(c=>c.put(event.request,clone)).catch(()=>{});
        return resp;
      }).catch(()=>caches.match(event.request))
    );
  }
});
