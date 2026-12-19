// Keeps clothes and photos on this phone (IndexedDB). Nothing is uploaded.
{
const open=new Promise((ok,no)=>{const r=indexedDB.open('closet',1);r.onupgradeneeded=()=>{r.result.createObjectStore('items');r.result.createObjectStore('photos')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await open;return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
const urls={},subs=[],id=p=>p.split('/').pop();
const all=()=>tx('items','readonly',s=>s.getAll());
const fire=async()=>{const docs=(await all()).map(v=>({exists:true,data:()=>v}));subs.forEach(f=>f({docs,metadata:{fromCache:false}}))};
// Photos are stored as bytes: older iPhones can lose stored Blobs.
const addPhoto=async(k,b)=>{const buf=await b.arrayBuffer();await tx('photos','readwrite',s=>s.put(buf,k));urls[k]=URL.createObjectURL(b)};
const ready=(async()=>{const d=await open;await new Promise((ok,no)=>{const q=d.transaction('photos').objectStore('photos').openCursor();q.onerror=no;q.onsuccess=()=>{const c=q.result;if(!c)return ok();urls[c.key]=URL.createObjectURL(new Blob([c.value],{type:'image/jpeg'}));c.continue()}})})();
const dropPhoto=async k=>{await tx('photos','readwrite',s=>s.delete(k));if(urls[k])URL.revokeObjectURL(urls[k]);delete urls[k]};
const db={doc:p=>({set:async v=>{await tx('items','readwrite',s=>s.put(v,id(p)));await fire()},delete:async()=>{await tx('items','readwrite',s=>s.delete(id(p)));await fire()}}),
collection:()=>({onSnapshot:(f,e)=>{subs.push(f);ready.then(async()=>{const used=new Set((await all()).map(x=>x.photo));for(const k of Object.keys(urls))if(!used.has(k))await dropPhoto(k);await fire()}).catch(e)}})};
const assets={upload:async b=>{const k='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);await addPhoto(k,b);navigator.storage?.persist?.();return{id:k}}};
window.photoUrl=k=>urls[k]||'';
window.claude={use:async k=>({db,assets,user:{id:async()=>'me'}})[k]??null};
const b64=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
window.backup={
async make(){const items=await all(),photos={};for(const x of items)if(x.photo&&urls[x.photo])photos[x.photo]=await b64(await(await fetch(urls[x.photo])).blob());return new File([JSON.stringify({app:'closet',v:1,items,photos})],'closet-backup.json',{type:'application/json'})},
async load(file,ok){const d=JSON.parse(await file.text());if(d?.app!='closet'||!Array.isArray(d.items))throw 0;let n=0;for(const[k,v]of Object.entries(d.photos||{}))if(/^[\w-]+$/.test(k))await addPhoto(k,new Blob([Uint8Array.from(atob(v),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
for(const x of d.items){const y=ok(x);if(y){await tx('items','readwrite',s=>s.put(y,y.id));n++}}await fire();return n}};
}
