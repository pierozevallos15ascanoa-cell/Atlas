/* Saca de una vez las transcripciones de los videos de YouTube que usa el Atlas.
   Se pega en la consola del navegador (F12 → Consola) estando en https://www.youtube.com (con la página abierta normal).
   Lo hace el navegador de la persona, con su sesión normal; no descarga videos.
   Al terminar baja el archivo «transcripciones_atlas.json» (texto con tiempos) para pasárselo a Claude.
   Método 1: toma de la página de cada video el mismo pedido que usa el botón «Mostrar transcripción».
   Método 2 (si el 1 falla): abre el video en un cuadro oculto y silenciado, toca «Mostrar transcripción» y lee el texto. */
(async()=>{
const IDS=['31ILRucGeQA','3DP0ro1-CVE','3kj36UukWhE','AdYjAgEA52o','BmsGay2y7qk','Dtw2Zzjhdaw','G6fUImZKNPA','GqxsMYkvVxA','LFJabHDRndU','LdotzLj_69I','Ltt0VS2Lyps','NCXfFTW_s_I','OpH-_4ACrjk','SqnKNhqHerU','T1fFGXnXgH0','YofkY_LsaEY','aM_pKUGPbxA','bW0em6i0i1E','e1gMvOAGDv8','egcIQLotnFg','quG5Qp-_UDE'];
const out={},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cfg=(window.ytcfg&&ytcfg.data_)||{},key=cfg.INNERTUBE_API_KEY,ctx=cfg.INNERTUBE_CONTEXT;
const seg=t=>{const a=[];(function f(o){if(!o||typeof o!=='object')return;if(o.transcriptSegmentRenderer){const r=o.transcriptSegmentRenderer;a.push([+r.startMs/1000,+r.endMs/1000,((r.snippet&&r.snippet.runs)||[]).map(x=>x.text).join('')]);return}for(const k in o)f(o[k])})(t);return a};
const grab=(h,name)=>{const i=h.indexOf(name);if(i<0)return null;const s=h.indexOf('{',i);let d=0;for(let j=s;j<h.length;j++){const c=h[j];if(c==='"'){j++;while(j<h.length&&h[j]!=='"'){if(h[j]==='\\')j++;j++}}else if(c==='{')d++;else if(c==='}'){d--;if(!d){try{return JSON.parse(h.slice(s,j+1))}catch(e){return null}}}}return null};
const findP=o=>{let p=null;(function f(x){if(p||!x||typeof x!=='object')return;if(x.getTranscriptEndpoint&&x.getTranscriptEndpoint.params){p=x.getTranscriptEndpoint.params;return}for(const k in x)f(x[k])})(o);return p};
const toSec=t=>t.trim().split(':').reduce((a,b)=>a*60+(+b||0),0);
async function viaFrame(id){
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;left:-3000px;top:0;width:1280px;height:900px;opacity:0';fr.src='/watch?v='+id;document.body.appendChild(fr);
  try{
    for(let k=0;k<40;k++){await sleep(500);const d=fr.contentDocument;if(d&&d.querySelector('ytd-watch-metadata'))break}
    const d=fr.contentDocument;if(!d)return[];
    const quiet=()=>d.querySelectorAll('video').forEach(v=>{v.muted=true;v.pause()});quiet();await sleep(1500);quiet();
    const exp=d.querySelector('#description-inline-expander #expand, tp-yt-paper-button#expand');if(exp)exp.click();await sleep(800);
    let b=d.querySelector('ytd-video-description-transcript-section-renderer button');
    if(!b)b=[...d.querySelectorAll('button')].find(x=>/transcrip/i.test(x.textContent));
    if(!b)return[];b.click();
    let segs=[];for(let k=0;k<30;k++){await sleep(500);quiet();segs=[...d.querySelectorAll('ytd-transcript-segment-renderer')];if(segs.length)break}
    const L=segs.map(s=>[toSec((s.querySelector('.segment-timestamp')||{}).textContent||'0'),0,((s.querySelector('.segment-text')||{}).textContent||'').trim()]).filter(l=>l[2]);
    L.forEach((l,i)=>l[1]=L[i+1]?L[i+1][0]:l[0]+4);return L;
  }catch(e){return[]}finally{fr.remove()}
}
for(const [i,id] of IDS.entries()){
  console.log(`(${i+1}/${IDS.length}) ${id}…`);
  let title=null,lines=[],idiomas=[];
  try{
    const h=await (await fetch('/watch?v='+id,{credentials:'include'})).text();
    const pr=grab(h,'ytInitialPlayerResponse =')||grab(h,'ytInitialPlayerResponse')||{},data=grab(h,'ytInitialData =')||grab(h,'ytInitialData')||{};
    title=pr.videoDetails&&pr.videoDetails.title;
    idiomas=((pr.captions&&pr.captions.playerCaptionsTracklistRenderer&&pr.captions.playerCaptionsTracklistRenderer.captionTracks)||[]).map(t=>t.languageCode);
    const params=findP(data);
    if(params&&ctx){
      const r=await fetch('/youtubei/v1/get_transcript?prettyPrint=false'+(key?'&key='+key:''),{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({context:ctx,params})});
      if(r.ok)lines=seg(await r.json());
    }
  }catch(e){}
  if(!lines.length){console.log('   … probando con el botón de la página');lines=await viaFrame(id)}
  out[id]={title,idiomas,lineas:lines};
  console.log(lines.length?`   ✔ ${lines.length} líneas`:'   ✖ sin transcripción');
  await sleep(1000);
}
const ok=Object.values(out).filter(v=>v.lineas&&v.lineas.length).length;
const b=new Blob([JSON.stringify(out,null,1)],{type:'application/json'}),a=document.createElement('a');
a.href=URL.createObjectURL(b);a.download='transcripciones_atlas.json';a.click();
console.log(`Listo: ${ok} de ${IDS.length} videos con texto. Se bajó transcripciones_atlas.json`);
})();
