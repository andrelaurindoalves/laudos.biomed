/* Guarda os arquivos do site (nunca os dados) para ele abrir sem internet. Gerado por src/montar.py: não edite o sw.js da raiz. */
const V='laudos-@@VERSAO@@',LISTA=@@LISTA@@;
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(LISTA.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('laudos-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 const guardado=()=>caches.open(V).then(async c=>await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?c.match('./'):undefined));
 e.respondWith(new Promise((ok,no)=>{let feito=false;const t=setTimeout(async()=>{const g=await guardado();if(g&&!feito){feito=true;ok(g)}},5000);
  fetch(r).then(x=>{clearTimeout(t);if(!feito){feito=true;ok(x)}},async er=>{clearTimeout(t);if(feito)return;feito=true;const g=await guardado();g?ok(g):no(er)})}))});
