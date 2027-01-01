/* Riceve le notifiche a gioco chiuso e fa aprire il gioco senza rete. Con la rete il gioco si scarica sempre fresco: le copie (le prepara src/offline.js, lì c'è scritto come sono fatte) valgono solo se la rete manca o non risponde entro ATT. */
const ATT=7e3,QUI=registration.scope;let daCopia=0;
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
async function copia(u){const k=(await caches.keys()).filter(n=>n.startsWith('pz-gioco:')).sort().reverse();for(const n of k){const c=await caches.open(n);if(await c.match(QUI+'_ok'))return c.match(u,{ignoreSearch:true})}}
const da=async(s,u)=>await caches.has(s)?(await caches.open(s)).match(u):undefined;
/* chi suona un file ne chiede un pezzo per volta: senza 206 l'iPhone non suona niente */
async function pezzo(req,r){const g=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');if(!g||!g[1]&&!g[2])return r;const b=await r.blob(),n=b.size,a=g[1]?+g[1]:Math.max(0,n-g[2]),z=g[1]&&g[2]?Math.min(+g[2],n-1):n-1;
  if(a>z)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+n}});return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Range':`bytes ${a}-${z}/${n}`,'Content-Length':String(z-a+1)}})}
/* rete, e se manca o tarda la copia */
async function rete(req,trova){let t;const r=fetch(req),c=new Promise(s=>{t=setTimeout(()=>s(trova().catch(()=>null)),ATT)});
  try{const x=await Promise.race([r,c]);if(x){if(x.status>=500){const k=await trova();if(k)return k}return x}return await r}catch(e){const k=await trova();if(k)return k;throw e}finally{clearTimeout(t);r.catch(()=>{})}}
addEventListener('fetch',e=>{const q=e.request;if(q.method!='GET'||!q.url.startsWith(QUI)||q.headers.has('x-pz'))return;const u=q.url.split('#')[0],p=u.slice(QUI.length).split('?')[0];
  if(p==''||p=='index.html')return e.respondWith((async()=>{let k=0;const r=await rete(q,async()=>{const c=await copia(QUI);if(c)k=1;return c});daCopia=k?Date.now():0;return r})());
  if(/^(config|ponte|jolt|recast)\.js$|^app\.webmanifest$|^icona\.png$/.test(p))return e.respondWith((async()=>{/* pagina presa dalla copia: anche il resto, così le versioni non si mescolano */if(Date.now()-daCopia<6e4){const c=await copia(u);if(c)return c}return rete(q,()=>copia(u))})());
  if(/^suoni\/[^/]+\.mp3$/.test(p))return e.respondWith((async()=>{let k=0;const r=await rete(q,()=>{k=1;return da('pz-suoni',u)});if(!k&&r.status==200&&await caches.has('pz-suoni')){const c=r.clone();e.waitUntil(caches.open('pz-suoni').then(s=>s.put(u,c)).catch(()=>{}))}return r})());
  /* modelli delle feste: il numero di versione è nell'indirizzo, quindi la copia va sempre bene */if(/^feste\/\w+\.js$/.test(p))return e.respondWith((async()=>{const s=await caches.open('pz-feste').catch(()=>null),c=s&&await s.match(u);if(c)return c;const r=await fetch(q);if(s&&r.status==200){const k=r.clone();e.waitUntil(s.delete(u,{ignoreSearch:true}).then(()=>s.put(u,k)).catch(()=>{}))}return r})());
  if(p=='voci/indice.json')return e.respondWith(rete(q,()=>da('pz-voci',u)));
  if(/^(voci|radio)\/[^/]+\.mp3$/.test(p))return e.respondWith((async()=>{const c=await da(p[0]=='v'?'pz-voci':'pz-radio',u).catch(()=>null);return c?pezzo(q,c):fetch(q)})())});
addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(registration.showNotification(d.t||'Piazzale',{body:d.b||'Un collega ha bisogno di te.',tag:d.g||'piazzale',renotify:true,icon:'icona.png',badge:'icona.png',vibrate:[80,70,80],data:{i:d.i?1:0}}))});
addEventListener('notificationclick',e=>{const i=(e.notification.data||{}).i;e.notification.close();e.waitUntil((async()=>{const l=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of l)if(c.url.startsWith(registration.scope)){try{if(i)c.postMessage({ingresso:1});return await c.focus()}catch(x){}}return clients.openWindow(registration.scope+(i?'?ingresso':''))})())});
