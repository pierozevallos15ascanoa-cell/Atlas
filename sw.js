/* Atlas clínico como app instalable: guarda en el equipo lo que ya se abrió y solo vuelve a bajar lo que cambió.
   archivos.json (lo escribe el flujo de publicación con scripts/mapa_archivos.py) = {ruta: huella} de cada archivo publicado.
   Páginas (.html): primero la red (siempre la última versión) y, sin internet, la copia guardada.
   Modelos, imágenes, sonidos, videos: primero la copia guardada; si su huella cambió, se borra y se vuelve a bajar. */
const CACHE='atlas-app',MAPA='__mapa__',BASE=new URL('./',self.registration.scope).href;
const ext=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const rel=u=>u.startsWith(BASE)?decodeURIComponent(u.slice(BASE.length).split(/[?#]/)[0])||'index.html':null;
async function avisar(m){(await self.clients.matchAll({includeUncontrolled:true})).forEach(c=>c.postMessage(m))}
let ult=0,enCurso=null;
async function revisar(forzar){
  if(enCurso)return enCurso;if(!forzar&&Date.now()-ult<30000)return;
  enCurso=(async()=>{try{
    const r=await fetch(BASE+'archivos.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const nuevo=await r.json();
    const c=await caches.open(CACHE),vr=await c.match(BASE+MAPA),viejo=vr?await vr.json():null;let n=0;
    if(viejo){for(const k in viejo)if(viejo[k]!==nuevo[k]){if(await c.delete(BASE+k))n++}}
    else{for(const q of await c.keys()){const k=rel(q.url);if(k&&!k.endsWith('.html')&&k!==MAPA)await c.delete(q)}}
    await c.put(BASE+MAPA,new Response(JSON.stringify(nuevo),{headers:{'Content-Type':'application/json'}}));ult=Date.now();
    if(n)avisar({atlas:'actualizado',n});
  }catch(e){}finally{enCurso=null}})();return enCurso;
}
const conLimite=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
async function pagina(req){
  const c=await caches.open(CACHE);
  try{const [r]=await Promise.all([fetch(req),conLimite(revisar(),3000)]);if(r.ok&&r.type==='basic'){const k=new URL(req.url);k.search='';k.hash='';c.put(k.href,r.clone())}return r}
  catch(e){const k=new URL(req.url);k.search='';return (await c.match(k.href))||(await c.match(BASE+'index.html'))||Response.error()}
}
const bajando={};
function bajarCompleto(url){if(bajando[url])return bajando[url];return bajando[url]=(async()=>{try{const r=await fetch(url);if(r.status===200){const c=await caches.open(CACHE);await c.put(url,r)}}catch(e){}finally{delete bajando[url]}})()}
async function recurso(req){
  const c=await caches.open(CACHE),url=req.url.split('#')[0],rg=req.headers.get('range');
  const hit=await c.match(url,{ignoreSearch:false});
  if(hit){if(!rg)return hit;const b=await hit.blob(),m=/bytes=(\d*)-(\d*)/.exec(rg)||[],ini=+m[1]||0,fin=m[2]?Math.min(+m[2],b.size-1):b.size-1;
    return new Response(b.slice(ini,fin+1),{status:206,headers:{'Content-Type':hit.headers.get('Content-Type')||'video/mp4','Content-Range':`bytes ${ini}-${fin}/${b.size}`,'Content-Length':String(fin-ini+1),'Accept-Ranges':'bytes'}})}
  if(rg){bajarCompleto(url);return fetch(req)}
  const r=await fetch(req);if((r.status===200&&(r.type==='basic'||r.type==='cors'))||r.type==='opaque')c.put(url,r.clone());return r;
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
  if(u.href.startsWith(BASE)){
    const k=rel(u.href);if(k==='archivos.json'||k==='sw.js')return;
    if(req.mode==='navigate'||k.endsWith('.html')){e.respondWith(pagina(req));return}
    e.respondWith(recurso(req).catch(()=>fetch(req)));return;
  }
  if(ext.includes(u.hostname))e.respondWith(recurso(req).catch(()=>fetch(req)));
});
/* «Descargar todo el Atlas» (Ajustes): baja lo que falte y avisa el avance */
let todoEnCurso=false;
self.addEventListener('message',e=>{const d=e.data||{};
  if(d.atlas==='revisar')e.waitUntil(revisar(true));
  if(d.atlas==='estado')e.waitUntil((async()=>{const c=await caches.open(CACHE),m=await c.match(BASE+MAPA);if(!m)await revisar(true);const mapa=await (await c.match(BASE+MAPA)||new Response('{}')).json();const ks=new Set((await c.keys()).map(q=>rel(q.url)));const L=Object.keys(mapa);avisar({atlas:'estado',total:L.length,guardados:L.filter(k=>ks.has(k)).length,bajando:todoEnCurso})})());
  if(d.atlas==='todo'&&!todoEnCurso)e.waitUntil((async()=>{todoEnCurso=true;try{await revisar(true);const c=await caches.open(CACHE),mapa=await (await c.match(BASE+MAPA)).json();
    const ks=new Set((await c.keys()).map(q=>rel(q.url)));const falta=Object.keys(mapa).filter(k=>!ks.has(k));let i=0,err=0;
    const una=async()=>{while(falta.length){const k=falta.shift();try{const r=await fetch(BASE+k);if(r.ok)await c.put(BASE+k,r);else err++}catch(_){err++}i++;if(i%3===0||!falta.length)avisar({atlas:'progreso',hechos:i,total:i+falta.length,err})}};
    await Promise.all([una(),una(),una(),una()]);avisar({atlas:'listo',err});}catch(_){avisar({atlas:'listo',err:1})}finally{todoEnCurso=false}})());
});
