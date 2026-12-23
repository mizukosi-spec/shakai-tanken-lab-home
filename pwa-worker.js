"use strict";
// Scope is limited to this one home app path. Never cache school, auth, sync or learning data.
const scope=new URL(self.registration.scope), NAME='nanzan-home-pwa-v1:'+scope.pathname;
const eligible=url=>url.origin===scope.origin&&url.pathname.startsWith(scope.pathname)&&!url.search&&!url.hash;
const staticType=/\.(?:html|js|css|png|webp|jpg|jpeg|gif|svg|woff2?|mp3|ogg|wav|webmanifest)$/i;
const allowed=url=>eligible(url)&&(url.pathname===scope.pathname||staticType.test(url.pathname))&&!/(?:\/|^)(?:api|auth|sync|save|backup|teacher|classroom)(?:[.\/-]|$)/i.test(url.pathname);
self.addEventListener('install',event=>{event.waitUntil(caches.open(NAME).then(c=>c.addAll([new URL('pwa-offline.html',scope)])));});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||!allowed(u)||req.headers.has('authorization')||req.headers.has('range'))return;
 event.respondWith((async()=>{
  const c=await caches.open(NAME);
  try{
   const r=await fetch(req,{cache:'no-cache'});
   if(r.ok&&r.type==='basic'){try{await c.put(req,r.clone());}catch(e){console.warn('PWA cache unavailable',e);}}
   return r;
  }catch(e){
   const hit=await c.match(req);if(hit)return hit;
   if(req.mode==='navigate'){
    if(u.pathname===scope.pathname){const home=await c.match(new URL('index.html',scope));if(home)return home;}
    const fallback=await c.match(new URL('pwa-offline.html',scope));if(fallback)return fallback;
   }
   return new Response('オフラインです。ネットに接続して開いてください。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
