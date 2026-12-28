/* Riceve le notifiche a gioco chiuso. Non tiene copie delle pagine: il gioco si scarica sempre fresco. */
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(registration.showNotification(d.t||'Piazzale',{body:d.b||'Un collega ha bisogno di te.',tag:d.g||'piazzale',renotify:true,icon:'icona.png',badge:'icona.png',vibrate:[80,70,80],data:{i:d.i?1:0}}))});
addEventListener('notificationclick',e=>{const i=(e.notification.data||{}).i;e.notification.close();e.waitUntil((async()=>{const l=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of l)if(c.url.startsWith(registration.scope)){try{if(i)c.postMessage({ingresso:1});return await c.focus()}catch(x){}}return clients.openWindow(registration.scope+(i?'?ingresso':''))})())});
