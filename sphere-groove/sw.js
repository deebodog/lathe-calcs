const C='sphere-groove-v9',F=['./','index.html','manifest.json','icon-192.png','icon-512.png','icon.svg','dti-dial.svg','app.css'];
self.addEventListener('install',e=>e.waitUntil(
 caches.open(C).then(c=>c.addAll(F.map(f=>new Request(new URL(f,self.location.href),{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 const old=keys.filter(x=>x.startsWith('sphere-groove-')&&x!==C);
 await Promise.all(old.map(x=>caches.delete(x)));
 await self.clients.claim();
 if(old.length){
  // Refresh pages opened by the previous worker, which may have loaded cached HTML.
  const pages=await self.clients.matchAll({type:'window'});
  setTimeout(()=>{for(const p of pages){try{Promise.resolve(p.navigate(p.url)).catch(()=>{})}catch(err){}}},0);
 }
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 const page=req.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html');
 const network=page?fetch(req.url,{cache:'no-store',credentials:'same-origin'}):fetch(req);
 e.respondWith(network.then(async r=>{
  if(r.ok){
   const copy=r.clone();
   try{const c=await caches.open(C);await c.put(req,copy)}catch(err){}
   return r;
  }
  if(r.status>=500){
   const hit=await caches.match(req,{ignoreSearch:true});
   if(hit)return hit;
  }
  return r;
 }).catch(async()=>{
  const c=await caches.open(C);
  const hit=await c.match(req,{ignoreSearch:true});
  if(hit)return hit;
  if(page){const root=await c.match('./');if(root)return root}
  return (await caches.match(req,{ignoreSearch:true}))||Response.error();
 }));
});
