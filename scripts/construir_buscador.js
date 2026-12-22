// Índice del buscador (buscar.json): recorre las páginas del sitio en un navegador sin ventana y saca
// los nombres de enfermedades, signos, infecciones, temas, fármacos, estructuras 3D, recorridos e imágenes.
// Uso (con el sitio servido en local):  python3 -m http.server 8766 &  node scripts/construir_buscador.js
// Necesita Playwright. Three.js no hace falta: solo se leen los datos de cada página.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const BASE=process.env.ATLAS_URL||'http://localhost:8766/';
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());
 const out=[];const get=async(u,fn)=>{await p.goto('about:blank');await p.goto(BASE+u);await p.waitForTimeout(700);out.push(...await p.evaluate(fn))};
 await get('fisiopatologia.html',()=>Object.entries(D).map(([id,d])=>({t:d.n,k:'Fisiopatología',s:(SYS.find(x=>x.id===d.s)||{}).n||'',u:'fisiopatologia.html#'+id})));
 await get('signos.html',()=>[...SIG.map(s=>({t:s.n,k:'Signo 3D',s:s.cat,u:'signos.html#'+s.id})),...INF.map(i=>({t:i.n,k:'Infección',s:i.g,u:'signos.html#inf-'+i.id}))]);
 await get('semiologia.html',()=>GR.flatMap(g=>[{t:g.name+': '+g.title,k:'Semiología',s:g.sub,u:'semiologia.html#'+g.id},...g.pts.map(k=>({t:P[k].n,k:'Semiología',s:g.name,u:'semiologia.html#'+g.id}))]));
 await get('farmacologia.html',()=>{const r=[];const top=id=>TOPICS.find(t=>t.id===id);
  TOPICS.forEach(t=>{r.push({t:t.name,k:'Farmacología',s:'Unidad '+t.u,u:'farmacologia.html#'+t.id});
   (t.farmacos||[]).forEach(f=>r.push({t:f[0],k:'Fármaco',s:f[1]+' · '+t.name,u:'farmacologia.html#'+t.id}))});
  Object.entries(TMOL).forEach(([tid,ids])=>ids.forEach(id=>{if(MOLINFO[id])r.push({t:MOLINFO[id].n,k:'Estructura 3D',s:'PDB '+id+' · '+top(tid).name,u:'farmacologia.html#'+tid+'/3d/'+id})}));
  const seen=new Set();Object.entries(TREC).forEach(([tid,ids])=>ids.forEach(j=>{if(seen.has(j)||!JRN[j])return;seen.add(j);r.push({t:JRN[j].n,k:'Recorrido 3D',s:'del fármaco por el cuerpo',u:'farmacologia.html#'+tid+'/rec/'+j})}));return r});
 await get('imagenes.html',()=>CASES.map(c=>({t:c.name,k:'Imagen',s:c.g+' · '+c.sub,u:'imagenes.html#'+c.id})));
 // sin repetidos (mismo nombre y destino)
 const seen=new Set(),L=out.filter(x=>{const k=x.t+'|'+x.u;if(seen.has(k))return false;seen.add(k);return true}).map(x=>({...x,t:x.t.replace(/<[^>]+>/g,''),s:(x.s||'').replace(/<[^>]+>/g,'')}));
 fs.writeFileSync(path.join(__dirname,'..','buscar.json'),JSON.stringify(L));console.log(L.length,'entradas');await b.close()})();
