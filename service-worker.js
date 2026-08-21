const CACHE="sacks-v6-viewerlock-2-1787313009";
const ASSETS=["./", "./index.html", "./styles.css?v=6.0.1", "./app.js?v=6.0.1", "./manifest.webmanifest?v=6.0.1", "./icon.svg?v=6.0.1"];

self.addEventListener("install",event=>{
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));
});

self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET") return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin) return;

  // HTML/JS/CSS: network first so GitHub Pages updates appear immediately.
  if(event.request.mode==="navigate" || /\.(?:js|css|html)$/.test(url.pathname)){
    event.respondWith(
      fetch(event.request)
        .then(resp=>{
          const copy=resp.clone();
          caches.open(CACHE).then(c=>c.put(event.request,copy));
          return resp;
        })
        .catch(()=>caches.match(event.request).then(r=>r||caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached=>cached||fetch(event.request).then(resp=>{
      const copy=resp.clone();
      caches.open(CACHE).then(c=>c.put(event.request,copy));
      return resp;
    }))
  );
});
