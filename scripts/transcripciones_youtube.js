/* Saca de una vez las transcripciones de los videos de YouTube que usa el Atlas.  (versión 3)
   Se pega en la consola (F12 → Consola) estando en https://www.youtube.com.
   Lo hace la propia página de YouTube: pasa de un video a otro sin recargar (como al hacer clic en otro video),
   silencia el video, toca «Mostrar transcripción» y copia el texto. No descarga videos.
   Guarda el avance: si algo se corta, se vuelve a pegar y sigue donde quedó.
   Al terminar baja «transcripciones_atlas.json» para pasárselo a Claude. */
(async()=>{
const IDS=['31ILRucGeQA','3DP0ro1-CVE','3kj36UukWhE','AdYjAgEA52o','BmsGay2y7qk','Dtw2Zzjhdaw','G6fUImZKNPA','GqxsMYkvVxA','LFJabHDRndU','LdotzLj_69I','Ltt0VS2Lyps','NCXfFTW_s_I','OpH-_4ACrjk','SqnKNhqHerU','T1fFGXnXgH0','YofkY_LsaEY','aM_pKUGPbxA','bW0em6i0i1E','e1gMvOAGDv8','egcIQLotnFg','quG5Qp-_UDE'];
const KEY='atlas_transcripciones',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const out=JSON.parse(localStorage.getItem(KEY)||'{}');
const seg=t=>{const a=[];(function f(o){if(!o||typeof o!=='object')return;if(o.transcriptSegmentRenderer){const r=o.transcriptSegmentRenderer;a.push([+r.startMs/1000,+r.endMs/1000,((r.snippet&&r.snippet.runs)||[]).map(x=>x.text).join('')]);return}for(const k in o)f(o[k])})(t);return a};
// escucha la respuesta que recibe la propia página al abrir la transcripción
let cap=null;
if(!window.__atlasHook){window.__atlasHook=1;const of=window.fetch;window.fetch=async function(...a){const r=await of.apply(this,a);try{const u=String(a[0]&&a[0].url||a[0]);if(/get_transcript/.test(u))r.clone().json().then(j=>{window.__atlasCap=j}).catch(()=>{})}catch(e){}return r}}
const toSec=t=>t.trim().split(':').reduce((a,b)=>a*60+(+b||0),0);
const quiet=()=>document.querySelectorAll('video').forEach(v=>{v.muted=true;v.pause()});
async function ir(id){
  if(new URLSearchParams(location.search).get('v')===id)return true;
  const d={endpoint:{watchEndpoint:{videoId:id},commandMetadata:{webCommandMetadata:{url:'/watch?v='+id,webPageType:'WEB_PAGE_TYPE_WATCH',rootVe:3832}}}};
  (document.querySelector('ytd-app')||document.body).dispatchEvent(new CustomEvent('yt-navigate',{bubbles:true,composed:true,detail:d}));
  for(let k=0;k<40;k++){await sleep(400);if(new URLSearchParams(location.search).get('v')===id&&document.querySelector('ytd-watch-flexy[video-id="'+id+'"]'))return true}
  return false;
}
function leerDom(){
  const els=[...document.querySelectorAll('ytd-transcript-segment-renderer, transcript-segment-view-model')];
  const L=els.map(s=>{const ts=s.querySelector('.segment-timestamp,[class*=timestamp]');const tx=s.querySelector('.segment-text,[class*=segment-text],[role=text]');
    let t=ts?ts.textContent:'',x=tx?tx.textContent:'';if(!x){const ln=s.innerText.split('\n').map(z=>z.trim()).filter(Boolean);const i=ln.findIndex(z=>/^\d+:\d+/.test(z));if(i>=0){t=ln[i];x=ln.filter((_,j)=>j!==i).join(' ')}}
    return[toSec(t||'0'),0,(x||'').trim()]}).filter(l=>l[2]);
  L.forEach((l,i)=>l[1]=L[i+1]?L[i+1][0]:l[0]+4);return L;
}
for(const [i,id] of IDS.entries()){
  if(out[id]&&out[id].lineas&&out[id].lineas.length){console.log(`(${i+1}/${IDS.length}) ${id} ya estaba`);continue}
  console.log(`(${i+1}/${IDS.length}) ${id}…`);
  let lines=[],nota='';
  try{
    if(!await ir(id)){nota='no abrió el video';}
    else{
      window.__atlasCap=null;await sleep(1500);quiet();
      // cierra una transcripción abierta del video anterior
      const exp=document.querySelector('#description-inline-expander #expand, ytd-text-inline-expander #expand');if(exp&&exp.offsetParent)exp.click();await sleep(700);quiet();
      let b=document.querySelector('ytd-watch-flexy[video-id="'+id+'"] ytd-video-description-transcript-section-renderer button')||document.querySelector('ytd-video-description-transcript-section-renderer button');
      if(!b)b=[...document.querySelectorAll('ytd-watch-flexy button, ytd-watch-flexy tp-yt-paper-button')].find(x=>/transcrip/i.test(x.textContent)&&x.offsetParent);
      if(!b){nota='sin botón «Mostrar transcripción» (el video quizá no tiene subtítulos)'}
      else{b.click();
        for(let k=0;k<30;k++){await sleep(500);quiet();if(window.__atlasCap){lines=seg(window.__atlasCap);if(lines.length)break}const L=leerDom();if(L.length>3){await sleep(800);lines=leerDom();break}}
        if(!lines.length)nota='el panel se abrió pero vino vacío';}
    }
  }catch(e){nota='error: '+e}
  const title=(document.querySelector('ytd-watch-metadata h1')||{}).textContent;
  out[id]={title:title&&title.trim(),lineas:lines,nota};
  localStorage.setItem(KEY,JSON.stringify(out));
  console.log(lines.length?`   ✔ ${lines.length} líneas`:'   ✖ '+nota);
  const cl=document.querySelector('ytd-engagement-panel-section-list-renderer[target-id*=transcript] #visibility-button button');if(cl)cl.click();
  await sleep(800);
}
quiet();
const ok=Object.values(out).filter(v=>v.lineas&&v.lineas.length).length;
const bl=new Blob([JSON.stringify(out,null,1)],{type:'application/json'}),a=document.createElement('a');
a.href=URL.createObjectURL(bl);a.download='transcripciones_atlas.json';document.body.appendChild(a);a.click();
console.log(`%cListo: ${ok} de ${IDS.length} videos con texto. Se bajó transcripciones_atlas.json`,'font-size:15px;color:#2a7');
})();
