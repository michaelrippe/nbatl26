var CACHE="nba-tl-v1";
self.addEventListener("install",function(event){
 event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate",function(event){
 event.waitUntil(self.clients.claim());
});
self.addEventListener("fetch",function(event){
 var req=event.request;
 if(req.method!=="GET")return;
 var url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith(fetch(req).then(function(res){
  if(res&&res.ok){
   var copy=res.clone();
   caches.open(CACHE).then(function(cache){cache.put(req,copy)});
  }
  return res;
 }).catch(function(){
  return caches.match(req).then(function(hit){return hit||Response.error()});
 }));
});
