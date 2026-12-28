// Guardado en el propio dispositivo.
{
const KEY='alvaro-te-cuida',DRAFT=KEY+'-borrador';
const read=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return {}}};
let docs=read();const subs=new Set();
const tell=()=>subs.forEach(f=>f());
function save(next){localStorage.setItem(KEY,JSON.stringify(next));docs=next;tell()} // si no cabe, lanza y no cambia nada
const copy=x=>JSON.parse(JSON.stringify(x));
const snap=(id,v)=>({id,exists:true,data:()=>copy(v),metadata:{fromCache:false}});
function collection(path,filters=[]){
  const deep=path.split('/').length+1;
  const get=()=>{const l=Object.keys(docs).filter(k=>k.startsWith(path+'/')&&k.split('/').length===deep&&filters.every(([f,v])=>docs[k][f]>=v)).map(k=>snap(k.split('/').pop(),docs[k]));return {docs:l,size:l.length,empty:!l.length,metadata:{fromCache:false}}};
  return {
    where:(f,op,v)=>collection(path,[...filters,[f,v]]), // la app solo usa >=
    get:async()=>get(),
    onSnapshot(next){const f=()=>next(get());subs.add(f);setTimeout(()=>subs.has(f)&&f());return()=>subs.delete(f)},
    doc:id=>({set:async v=>save({...read(),[path+'/'+id]:copy(v)}),delete:async()=>{const n=read();delete n[path+'/'+id];save(n)}})
  };
}
addEventListener('storage',e=>{if(e.key===KEY){docs=read();tell()}});
// El cuestionario a medias sobrevive si el móvil cierra la app.
let state=null;
const keep=()=>{try{const {ui}=state?.()||{};ui?.draft?localStorage.setItem(DRAFT,JSON.stringify({ui:{draft:ui.draft,step:ui.step}})):localStorage.removeItem(DRAFT)}catch{}};
addEventListener('pagehide',keep);document.addEventListener('visibilitychange',()=>document.hidden&&keep());
window.Store={
  use:async n=>n==='db'?{collection}:n==='user'?{id:async()=>'yo'}:null,
  hot:{snapshot:f=>{state=f},ready:f=>{let d;try{d=JSON.parse(localStorage.getItem(DRAFT)||'null')}catch{}f(d||undefined)}}
};
const parse=t=>{try{const x=JSON.parse(t);return x?.app===KEY&&x.docs&&typeof x.docs==='object'&&!Array.isArray(x.docs)&&Object.entries(x.docs).every(([k,v])=>/^data\/users\/yo\/[\w-]+(\/(meals|measures|train|checks)\/[\w-]+)?$/.test(k)&&v&&typeof v==='object')?x.docs:null}catch{return null}};
window.LocalData={dump:()=>JSON.stringify({app:KEY,v:1,docs:read()}),valid:t=>!!parse(t),load(t){const d=parse(t);if(!d)return false;try{save(d);localStorage.removeItem(DRAFT);return true}catch{return false}}};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker' in navigator&&location.protocol==='https:'||location.hostname==='localhost')navigator.serviceWorker?.register('sw.js').catch(()=>{});
}
