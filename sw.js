const VER='2.1.0',CACHE='myilmu-'+VER,PRE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(PRE.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(!r.ok)throw 0;return c.put(u,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('myilmu-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data&&e.data.t==='ver'&&e.source)e.source.postMessage({t:'ver',v:VER})});
const key=r=>r.mode==='navigate'?'index.html':r;
const nf=async r=>{try{const res=await fetch(r.mode==='navigate'?new Request(r.url,{cache:'no-cache'}):r,{cache:'no-cache'});if(res.ok){const c=res.clone();caches.open(CACHE).then(h=>h.put(key(r),c))}return res}catch(x){return(await caches.match(key(r),{ignoreSearch:true}))||Response.error()}};
const swr=async r=>{const c=await caches.open(CACHE),m=await c.match(r),f=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>m);return m||f};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;e.respondWith(/\.(png|jpe?g|svg|webp|ico|woff2?)$/i.test(u.pathname)?swr(r):nf(r))});
