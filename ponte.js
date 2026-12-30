/* ===== PONTE: fa le veci di Claude quando il gioco sta su un sito =====
   Archivio: tre funzioni su Supabase, protette da una parola d'ordine.
   Giocatori: i telefoni si parlano direttamente (WebRTC). Supabase serve a farli incontrare e, se due non si raggiungono,
   passa un collega collegato a entrambi; come ultima strada si usa il canale di Supabase, a ritmo ridotto per restare nei limiti gratuiti. */
(()=>{const C=window.PIAZZALE||{},U=String(C.url||'').trim().replace(/^.*\/project\/([a-z0-9]{15,30}).*$/,'https://$1.supabase.co').replace(/\/+(rest\/v1\/?)?$/,''),K=String(C.chiave||'').trim();window.PONTE=1;/* modalità prova: niente rete */if(window.COLLAUDO){window.PONTE_KO=1;return}if(!/^https?:\/\//.test(U)||!K){window.PONTE_KO=1;return}
const LS={g:k=>{try{return localStorage.getItem(k)}catch(e){return null}},s:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}},att=ms=>new Promise(r=>setTimeout(r,ms));
let parola=LS.g('piazzale-parola')||'',stanza='';
async function rpc(f,o,keep){const s=JSON.stringify({p:parola,...o}),c=new AbortController(),x=setTimeout(()=>c.abort(),12e3);try{const r=await fetch(U+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:K,'Content-Type':'application/json',...(K.startsWith('eyJ')?{Authorization:'Bearer '+K}:{})},body:s,keepalive:!!keep&&s.length<5e4,signal:c.signal});if(!r.ok)throw{code:'http '+r.status};return await r.json()}finally{clearTimeout(x)}}
/* --- ingresso con la parola d'ordine --- */
let entrato;const dentro=new Promise(r=>entrato=r);
const prova=async()=>{const s=await rpc('pz_entra',{});if(typeof s!='string'||s.length<8)return false;stanza=s;LS.s('piazzale-parola',parola);entrato();return true};
function chiedi(msg){if(document.getElementById('pzp'))return;const d=document.createElement('div');d.id='pzp';d.setAttribute('role','dialog');d.setAttribute('aria-label','Parola d’ordine');
  d.innerHTML='<style>#pzp{position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#14181b;padding:20px;touch-action:auto}#pzp form{width:min(360px,100%)}#pzp h2{margin:0 0 6px;font-size:26px}#pzp p{margin:0 0 14px;color:#ffffffc4}#pzp input{display:block;width:100%;height:56px;font:600 18px system-ui;border-radius:14px;border:2px solid #ffffff40;background:#0f1316;color:#fff;padding:0 14px;user-select:text;-webkit-user-select:text}#pzp input:focus{border-color:#ff7a1a;outline:0}#pzp button{display:block;width:100%;height:52px;border-radius:14px;margin-top:10px;background:#ffffff1c}#pzp .e{background:#ff7a1a;color:#1a0d02}</style><form><h2>Piazzale</h2><p>Scrivi la parola d’ordine dei colleghi. Serve solo la prima volta.</p><input id="pzi" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Parola d’ordine"><p id="pzm" role="status" style="min-height:1.4em;margin:10px 0 0"></p><button class="e" type="submit">Entra</button><button type="button" id="pzs">Gioca da solo, senza collegarti</button></form>';
  document.body.append(d);const i=d.querySelector('#pzi'),m=d.querySelector('#pzm');m.textContent=msg||'';for(const t of['keydown','keyup'])i.addEventListener(t,e=>e.stopPropagation());d.querySelector('#pzs').onclick=()=>{d.remove();window.dispatchEvent(new Event('piazzale-solo'))};
  d.querySelector('form').onsubmit=async e=>{e.preventDefault();parola=i.value.trim().replace(/\s+/g,' ').toLowerCase();if(!parola){m.textContent='Scrivi la parola d’ordine.';return}m.textContent='Controllo...';try{if(await prova()){d.remove();return}m.textContent='Non è quella giusta. Riprova.'}catch(e){m.textContent='Non riesco a collegarmi ('+(e&&e.code||'rete')+'). Riprova tra poco.'}}}
async function entra(){if(!parola)return chiedi('');for(let n=0;;n++){try{if(await prova())return;parola='';return chiedi('La parola d’ordine è cambiata.')}catch(e){await att(Math.min(60e3,4e3*2**n))}}}
if(document.body)entra();else addEventListener('DOMContentLoaded',entra);
/* --- archivio --- */
const db={doc:p=>{const k=String(p).split('/').pop();return{get:async()=>{const d=await rpc('pz_leggi',{k});return{exists:!!d,data:()=>d||undefined,metadata:{fromCache:false}}},set:async o=>{if(await rpc('pz_scrivi',{k,t:String(o.t),a:Math.round(+o.a||0)},1)!==true)throw{code:'rifiutato'}}}}};
/* --- notifiche vere: il programma "avvisi" su Supabase --- */
window.MERCATO_P=async o=>{await dentro;return rpc('pz_mercato',o,1)};
window.INGRESSO_P=async o=>{await dentro;return rpc('pz_ingresso',o)};
window.FOTO_P=async o=>{await dentro;return rpc('pz_foto',o)};
window.PERSONAGGI_P=async o=>{await dentro;return rpc('pz_personaggi',o)};
window.AVVISI_P=async o=>{await dentro;const c=new AbortController(),x=setTimeout(()=>c.abort(),15e3);try{const r=await fetch(U+'/functions/v1/avvisi',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({p:parola,...o}),signal:c.signal});return await r.json()}finally{clearTimeout(x)}};
/* --- stanza --- */
const ab='abcdefghijklmnopqrstuvwxyz0123456789',io=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>ab[b%36]).join(''),pres={},G=new Map(),ora=()=>performance.now();
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
let ws=null,giunto=false,rif=0,prv=0,cbC=[],cbP=[],ultB=0,ultC=0,errE=null;
const avvisa=()=>{for(const f of cbC)try{f(collegato())}catch(e){}},cambia=()=>{for(const f of cbP)try{f()}catch(e){}};
const collegato=()=>giunto||[...G.values()].some(aperto),aperto=g=>!!g.v&&g.v.readyState=='open'&&!!g.r&&g.r.readyState=='open';
const TOP=()=>'realtime:pz-'+stanza,invia=(event,payload,topic)=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify({topic:topic||TOP(),event,payload,ref:String(++rif),join_ref:topic?null:'1'}))};
/* al canale: m.a = a chi, senza = a tutti */
const grida=m=>{if(giunto)invia('broadcast',{type:'broadcast',event:'m',payload:{...m,da:io}})};
function apri(){if(ws&&ws.readyState<2)return;giunto=false;let w;try{w=ws=new WebSocket(U.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(K)+'&vsn=1.0.0')}catch(e){return riprova()}
  w.onopen=()=>{rif=0;invia('phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false,key:''},private:false}})};
  w.onmessage=e=>{if(w!==ws)return;let m;try{m=JSON.parse(e.data)}catch(_){return}if(!m)return;
    if(m.event=='phx_reply'&&m.topic==TOP()&&m.ref=='1'){if(m.payload&&m.payload.status=='ok'){giunto=true;prv=0;grida({t:'ciao'});avvisa()}else w.close()}
    else if((m.event=='phx_error'||m.event=='phx_close')&&m.topic==TOP())w.close();
    else if(m.event=='broadcast'&&m.payload&&m.payload.payload)try{sento(m.payload.payload)}catch(_){}};
  w.onclose=()=>{if(w===ws){ws=null;giunto=false;avvisa();riprova()}};w.onerror=()=>{}}
let tR=0;const riprova=()=>{clearTimeout(tR);tR=setTimeout(apri,Math.min(15e3,800*2**prv++))};
const nuovo=id=>{let g=G.get(id);if(!g){g={id,pres:{},vis:ora(),prova:0,pros:0,vic:[],q:0};G.set(id,g);cambia()}return g};
const chiudi=g=>{const p=g.pc;g.pc=g.v=g.r=g.tx=g.flu=null;g.inv=null;if(p)try{p.close()}catch(e){}};
const via=id=>{const g=G.get(id);if(g){chiudi(g);G.delete(id);cambia()}};
const valido=id=>typeof id=='string'&&/^[a-z0-9]{12}$/.test(id)&&id!==io;
function sento(m){if(!m||!valido(m.da)||m.a&&m.a!==io)return;if(m.t=='via')return via(m.da);if(!G.has(m.da)&&G.size>15)return;const g=nuovo(m.da);g.vis=ora();
  if(m.t=='ciao'){grida({t:'eco',a:m.da});g.pros=0;resto(g)}
  else if(m.t=='o')rispondi(g,m);
  else if(m.t=='r'){if(g.pc&&g.n===m.n&&g.pc.signalingState=='have-local-offer')g.pc.setRemoteDescription({type:'answer',sdp:m.s}).catch(()=>{})}
  else if(m.t=='p'&&!aperto(g))prendi(g,m.p)}
/* cambia solo le chiavi arrivate */
const prendi=(g,p)=>{if(!p||typeof p!='object')return;g.pres={...g.pres,...p};g.vis=ora()};
function canale(g,d){const v=d.label=='v';g[v?'v':'r']=d;d.onopen=()=>{if(aperto(g)){g.prova=0;resto(g);vicini();avvisa()}};d.onclose=()=>{if(g[v?'v':'r']===d){chiudi(g);g.pros=ora()+1500;vicini();avvisa()}};
  d.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}if(!m)return;g.vis=ora();if(m.p)prendi(g,m.p);if(Array.isArray(m.vic))g.vic=m.vic.filter(valido).slice(0,16);if(m.t=='via')via(g.id);
    /* passaggio tramite un collega */
    if(m.per===io&&valido(m.di)){const h=nuovo(m.di);h.vis=ora();if(!aperto(h))prendi(h,m.f)}else if(m.per){const h=G.get(m.per);if(h&&aperto(h))spedisci(h,JSON.stringify({per:m.per,di:g.id,f:m.f}),!m.f||!m.f.g)}}}
function spedisci(g,s,sicuro){const d=sicuro?g.r:g.v;if(!d||d.readyState!='open'||!sicuro&&d.bufferedAmount>24e3)return;try{d.send(s)}catch(e){}}
const pronto=pc=>new Promise(r=>{if(pc.iceGatheringState=='complete')return r();const t=setTimeout(r,1800);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState=='complete'){clearTimeout(t);r()}})});
function crea(g){chiudi(g);const pc=g.pc=new RTCPeerConnection(ICE);pc.ontrack=e=>{if(g.pc===pc&&e.track.kind=='audio')g.flu=new MediaStream([e.track])};pc.onconnectionstatechange=()=>{if(g.pc===pc&&(pc.connectionState=='failed'||pc.connectionState=='closed')){chiudi(g);g.pros=ora()+2500;vicini();avvisa()}};return pc}
/* chiama chi ha l'etichetta più bassa */
async function chiama(g){g.pros=ora()+Math.min(60e3,9e3*1.6**g.prova++);g.n=(g.q=g.q+1)+Math.random();const n=g.n;try{const pc=crea(g);canale(g,pc.createDataChannel('v',{ordered:true,maxRetransmits:0}));canale(g,pc.createDataChannel('r'));try{g.tx=pc.addTransceiver('audio',{direction:'sendrecv'})}catch(e){}await pc.setLocalDescription(await pc.createOffer());await pronto(pc);if(g.pc===pc)grida({t:'o',a:g.id,n,s:pc.localDescription.sdp})}catch(e){errE=e;chiudi(g)}}
async function rispondi(g,m){try{const pc=crea(g);pc.ondatachannel=e=>canale(g,e.channel);await pc.setRemoteDescription({type:'offer',sdp:String(m.s)});try{const t=pc.getTransceivers().find(t=>t.receiver.track.kind=='audio');if(t){t.direction='sendrecv';g.tx=t}}catch(e){}await pc.setLocalDescription(await pc.createAnswer());await pronto(pc);if(g.pc===pc)grida({t:'r',a:g.id,n:m.n,s:pc.localDescription.sdp})}catch(e){errE=e;chiudi(g)}}
const vicini=()=>{const s=JSON.stringify({vic:[...G.values()].filter(aperto).map(g=>g.id)});for(const g of G.values())if(aperto(g))spedisci(g,s,1)};
const ponteDi=g=>[...G.values()].filter(c=>aperto(c)&&c.vic.includes(g.id)).sort((a,b)=>a.id<b.id?-1:1)[0];
/* tutta la mia presenza a uno solo, quando arriva o torna */
function resto(g){if(aperto(g))spedisci(g,JSON.stringify({p:pres}),1);else{const c=ponteDi(g);if(c)spedisci(c,JSON.stringify({per:g.id,f:pres}),1);else ultB=0}}
let sporche={};
function presence(o){for(const k in o)if(o[k]===null)delete pres[k];else pres[k]=o[k];let soli=false,s=null;const sicuro=!o.g;
  for(const g of G.values()){if(aperto(g))spedisci(g,s=s||JSON.stringify({p:o}),sicuro);else{const c=ponteDi(g);if(c){const t=ora();if(sicuro||t-(g.ub||0)>140){g.ub=t;spedisci(c,JSON.stringify({per:g.id,f:o}),sicuro)}}else soli=true}}
  if(soli){Object.assign(sporche,o);canaleLento()}return Promise.resolve()}
/* limiti gratuiti: ogni messaggio conta una volta per chi spedisce e una per ciascuno che riceve */
function canaleLento(){const n=G.size+1,m=Math.max(2,1+[...G.values()].filter(g=>!aperto(g)&&!ponteDi(g)).length),r=Math.min(5,45/(n*m)),t=ora();if(!giunto||t-ultB<1e3/r)return;ultB=t;const p=sporche;sporche={};grida({t:'p',p})}
setInterval(()=>{const t=ora();if(!stanza)return;if(!ws&&!tR)apri();if(giunto&&t-ultC>25e3){ultC=t;invia('heartbeat',{},'phoenix');grida({t:'ciao'})}
  for(const g of[...G.values()]){if(t-g.vis>(aperto(g)?15e3:60e3)){via(g.id);continue}if(!aperto(g)&&giunto&&io<g.id&&t>g.pros)chiama(g);else if(!aperto(g)&&!g.pc&&!giunto&&t-g.vis>2e4)via(g.id)}},500);
const saluta=()=>{const s=JSON.stringify({t:'via'});for(const g of G.values())spedisci(g,s,1);grida({t:'via'})};addEventListener('pagehide',saluta);
const torna=()=>{if(!stanza||document.hidden)return;prv=0;if(!ws)apri();else if(giunto)grida({t:'ciao'})};addEventListener('online',torna);document.addEventListener('visibilitychange',torna);addEventListener('pageshow',torna);
const room={peers:()=>[{peer:io,sameTab:true,kind:'human',presence:pres},...[...G.values()].map(g=>({peer:g.id,sameTab:false,kind:'human',presence:g.pres}))],presence,connected:collegato,onConnection:f=>{cbC.push(f);f(collegato())},onPeers:f=>{cbP.push(f)}};
/* --- voce: il posto per l'audio c'è già in ogni collegamento diretto, il microfono si attacca e si stacca senza rifarlo --- */
let mic=null;window.VOCE_P={microfono:t=>{mic=t},diretto:id=>{const g=G.get(id);return!!g&&aperto(g)&&!!g.tx},flusso:id=>{const g=G.get(id);return g&&aperto(g)?g.flu:null},manda:(id,si)=>{const g=G.get(id);if(!g||!g.tx||!aperto(g))return;const t=si?mic:null;if(g.inv===t)return;g.inv=t;const x=g.tx;x.sender.replaceTrack(t).catch(()=>{if(g.tx===x)g.inv=undefined})}};
window.PONTE_D={io,G,aperto,ponteDi,stato:()=>[giunto,[...G.values()].map(g=>g.id.slice(0,3)+(aperto(g)?' diretto':ponteDi(g)?' tramite':' canale'))]};
window.claude={use:async n=>{if(n=='user'||n=='permissions')return null;await dentro;if(n=='db')return db;if(n=='room'){if(!ws)apri();return room}return null}}})();
