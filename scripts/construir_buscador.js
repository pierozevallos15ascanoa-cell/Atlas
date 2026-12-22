// Índice del buscador (buscar.json): recorre las páginas del sitio en un navegador sin ventana y saca
// los nombres de enfermedades, signos, infecciones, temas, fármacos, estructuras 3D, recorridos e imágenes.
// Uso (con el sitio servido en local):  python3 -m http.server 8766 &  node scripts/construir_buscador.js
// Necesita Playwright. Three.js no hace falta (THREE_DIR=<paquete three@0.147.0> lo sirve en local si se quiere).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const BASE=process.env.ATLAS_URL||'http://localhost:8766/';
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 if(process.env.THREE_DIR)await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**',r=>r.fulfill({path:path.join(process.env.THREE_DIR,r.request().url().split('three@0.147.0/')[1]),contentType:'application/javascript'}));
 const out=[];const get=async(u,fn)=>{await p.goto('about:blank');await p.goto(BASE+u);await p.waitForTimeout(700);out.push(...await p.evaluate(fn))};
 await p.addInitScript(()=>sessionStorage.setItem('atlas_menu','1'));
 // index.html: SYS no es global, se lee del texto del archivo
 {const t=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');const a=t.indexOf('const SYS=[')+10;let d=0,e=a;for(;e<t.length;e++){const c=t[e];if(c==='[')d++;else if(c===']'&&--d===0)break}
  const SYS=Function('return '+t.slice(a,e+1))();SYS.forEach(s=>(s.views||[{name:s.name}]).forEach((v,i)=>out.push({t:v.name,k:'Anatomía 3D',s:s.name,u:'index.html#s-'+s.id+'-'+i})))}
 await get('fisiopatologia.html',()=>[...Object.entries(D).map(([id,d])=>({t:d.n,k:'Fisiopatología',s:(SYS.find(x=>x.id===d.s)||{}).n||'',u:'fisiopatologia.html#'+id})),...(typeof CALC!=='undefined'?CALC:[]).map(c=>({t:c[2],k:'Calculadora',s:D[c[0]].n,u:'fisiopatologia.html#'+c[0]+'/'+c[1]}))]);
 await get('signos.html',()=>[...SIG.map(s=>({t:s.n,k:'Signo 3D',s:s.cat,u:'signos.html#'+s.id})),...INF.map(i=>({t:i.n,k:'Infección',s:i.g,u:'signos.html#inf-'+i.id})),...(typeof HCS!=='undefined'?[{t:'Historia clínica (partes y práctica)',k:'Semiología',s:'Introducción a la clínica',u:'signos.html#historia'},...HCS.map(h=>({t:h[1].replace(/^\S+ /,''),k:'Historia clínica',s:'Partes de la historia',u:'signos.html#historia'}))]:[])]);
 await get('semiologia.html',()=>GR.flatMap(g=>[{t:g.name+': '+g.title,k:'Semiología',s:g.sub,u:'semiologia.html#'+g.id},...g.pts.map(k=>({t:P[k].n,k:'Semiología',s:g.name,u:'semiologia.html#'+g.id}))]));
 await get('farmacologia.html',()=>{const r=[];const top=id=>TOPICS.find(t=>t.id===id);
  TOPICS.forEach(t=>{r.push({t:t.name,k:'Farmacología',s:'Unidad '+t.u,u:'farmacologia.html#'+t.id});
   (t.farmacos||[]).forEach(f=>r.push({t:f[0],k:'Fármaco',s:f[1]+' · '+t.name,u:'farmacologia.html#'+t.id}))});
  Object.entries(TMOL).forEach(([tid,ids])=>ids.forEach(id=>{if(MOLINFO[id])r.push({t:MOLINFO[id].n,k:'Estructura 3D',s:'PDB '+id+' · '+top(tid).name,u:'farmacologia.html#'+tid+'/3d/'+id})}));
  const seen=new Set();Object.entries(TREC).forEach(([tid,ids])=>ids.forEach(j=>{if(seen.has(j)||!JRN[j])return;seen.add(j);r.push({t:JRN[j].n,k:'Recorrido 3D',s:'del fármaco por el cuerpo',u:'farmacologia.html#'+tid+'/rec/'+j})}));return r});
 await get('imagenes.html',()=>[...CASES.map(c=>({t:c.name,k:'Imagen',s:c.g+' · '+c.sub,u:'imagenes.html#'+c.id})),...CASES.filter(c=>c.mod==='mic'&&c.views&&Object.keys(c.views).length>1).flatMap(c=>Object.entries(c.views).map(([k,v])=>({t:v.n,k:'Microscopía',s:c.name,u:'imagenes.html#'+c.id+'/'+k})))]);
 // sin repetidos (mismo nombre y destino)
 const seen=new Set(),L=out.filter(x=>{const k=x.t+'|'+x.u;if(seen.has(k))return false;seen.add(k);return true}).map(x=>({...x,t:x.t.replace(/<[^>]+>/g,''),s:(x.s||'').replace(/<[^>]+>/g,'')}));
 fs.writeFileSync(path.join(__dirname,'..','buscar.json'),JSON.stringify(L));console.log(L.length,'entradas');await b.close()})();
