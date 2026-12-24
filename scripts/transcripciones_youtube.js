/* Saca de una vez las transcripciones de los videos de YouTube que usa el Atlas.
   Se pega en la consola del navegador (F12 → Consola) estando en https://www.youtube.com (con la página abierta normal).
   Lo hace el navegador de la persona, con su sesión normal; no descarga videos.
   Al terminar baja el archivo «transcripciones_atlas.json» (texto con tiempos) para pasárselo a Claude. */
(async()=>{
const IDS=['31ILRucGeQA','3DP0ro1-CVE','3kj36UukWhE','AdYjAgEA52o','BmsGay2y7qk','Dtw2Zzjhdaw','G6fUImZKNPA','GqxsMYkvVxA','LFJabHDRndU','LdotzLj_69I','Ltt0VS2Lyps','NCXfFTW_s_I','OpH-_4ACrjk','SqnKNhqHerU','T1fFGXnXgH0','YofkY_LsaEY','aM_pKUGPbxA','bW0em6i0i1E','e1gMvOAGDv8','egcIQLotnFg','quG5Qp-_UDE'];
const out={},cfg=window.ytcfg&&ytcfg.data_||{};
const key=cfg.INNERTUBE_API_KEY,ctx=cfg.INNERTUBE_CONTEXT;
const pb=id=>{const e=s=>[...new TextEncoder().encode(s)];const v=[0x0a,0x0b,...e(id)];const p=[0x0a,v.length,...v];return btoa(String.fromCharCode(...p))};
const seg=t=>{const a=[];(function f(o){if(!o||typeof o!=='object')return;if(o.transcriptSegmentRenderer){const r=o.transcriptSegmentRenderer;a.push([+r.startMs/1000,+r.endMs/1000,(r.snippet.runs||[]).map(x=>x.text).join('')]);return}for(const k in o)f(o[k])})(t);return a};
for(const [i,id] of IDS.entries()){
  console.log(`(${i+1}/${IDS.length}) ${id}…`);
  try{
    const h=await (await fetch('/watch?v='+id,{credentials:'include'})).text();
    const m=h.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});(?:var|<\/script)/s);const pr=m?JSON.parse(m[1]):{};
    const title=pr.videoDetails&&pr.videoDetails.title,tracks=(pr.captions&&pr.captions.playerCaptionsTracklistRenderer&&pr.captions.playerCaptionsTracklistRenderer.captionTracks)||[];
    let lines=[];
    if(key&&ctx){ // mismo pedido que hace el botón «Mostrar transcripción»
      const r=await fetch('/youtubei/v1/get_transcript?prettyPrint=false&key='+key,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({context:ctx,params:pb(id)})});
      if(r.ok)lines=seg(await r.json());
    }
    if(!lines.length&&tracks.length){ // respaldo: pista de subtítulos
      const t=tracks.find(x=>/^en/.test(x.languageCode))||tracks[0];
      const j=await (await fetch(t.baseUrl+'&fmt=json3',{credentials:'include'})).json().catch(()=>null);
      if(j&&j.events)lines=j.events.filter(e=>e.segs).map(e=>[e.tStartMs/1000,(e.tStartMs+(e.dDurationMs||0))/1000,e.segs.map(s=>s.utf8).join('').trim()]).filter(l=>l[2]);
    }
    out[id]={title,idiomas:tracks.map(t=>t.languageCode),lineas:lines};
    console.log(lines.length?`   ✔ ${lines.length} líneas`:'   ✖ sin transcripción');
  }catch(e){out[id]={error:String(e)};console.log('   ✖ error',e)}
  await new Promise(r=>setTimeout(r,1200));
}
const b=new Blob([JSON.stringify(out,null,1)],{type:'application/json'}),a=document.createElement('a');
a.href=URL.createObjectURL(b);a.download='transcripciones_atlas.json';a.click();
console.log('Listo: se bajó transcripciones_atlas.json');
})();
