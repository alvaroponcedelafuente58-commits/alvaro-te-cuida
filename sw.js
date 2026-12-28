// Primero la red, para que todos tengan siempre la última versión; sin conexión, la última guardada.
const CACHE='alvaro-te-cuida',FILES=['./','index.html','style.css','calc.js','foods.js','suggest.js','guide.js','local.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png',...['barlow-latin-400-normal','barlow-latin-500-normal','barlow-latin-600-normal','barlow-latin-700-normal','barlow-condensed-latin-700-italic','barlow-condensed-latin-800-italic'].map(f=>`fonts/${f}.woff2`)];
addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
// Borra de la caché lo que ya no se usa.
addEventListener('activate',e=>e.waitUntil(caches.open(CACHE).then(async c=>{for(const k of await c.keys())if(/\/ocr\/|scan\.js/.test(k.url))await c.delete(k)}).then(()=>clients.claim())));
addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
