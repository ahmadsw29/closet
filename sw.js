const V='closet-1',F=['./','index.html','store.js','serif.woff2','sans.woff2','manifest.webmanifest','icon-180.png','icon-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('closet-')&&x!=V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Opens instantly from the phone, then refreshes the copy for next time.
addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;
e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true}),net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x});if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}))});
