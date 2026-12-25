// Revisa las preguntas de opción múltiple de todo el Atlas: ¿la alternativa correcta se delata por ser la más larga?
// Uso (con el servidor local en el puerto 8766):  NODE_PATH=$(npm root -g) node scripts/revisar_alternativas.js [--lista]
// Opcional: THREE_DIR=/ruta/a/three@0.147.0/package si cdn.jsdelivr.net no está disponible.
// Meta: en cada banco, la correcta es la más larga en ~25 % de las preguntas y el cociente correcta/distractores ≈ 1.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();
if(process.env.THREE_DIR)await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.147\.0\/(.*)/,async r=>{const m=r.request().url().match(/three@0\.147\.0\/(.*)/);r.fulfill({path:path.join(process.env.THREE_DIR,m[1])})});
await p.route(/supabase/,r=>r.abort());
const U='http://localhost:8766/',out=[];
const go=async(u,w=1500)=>{await p.goto(U+u);await p.waitForTimeout(w)};
await go('fisiopatologia.html');out.push(...await p.evaluate(()=>Object.entries(D).flatMap(([id,d])=>(d.Q||[]).map((q,i)=>({bank:'fis',id:id+'_'+i,q:q[0],o:q[1],c:q[2]})))));
await go('farmacologia.html');out.push(...await p.evaluate(()=>TOPICS.flatMap(t=>(t.Q||[]).map((q,i)=>({bank:'farm',id:t.id+'_'+i,q:q[0],o:q[1],c:0})))));
await go('signos.html');out.push(...await p.evaluate(()=>INF.flatMap(t=>{const qs=Array.isArray(t.q[0])?t.q:[t.q];return qs.map((q,i)=>({bank:'inf',id:t.id+'_'+i,q:q[0],o:q[1],c:q[2]}))})));
await go('semiologia.html',2500);out.push(...await p.evaluate(()=>CASOS.map((c,i)=>({bank:'semio',id:'caso_'+i,q:c.t,o:[c.a,...c.d],c:0}))));
await go('procedimientos.html',2500);out.push(...await p.evaluate(()=>PR.flatMap(t=>(t.Q||[]).map((q,i)=>({bank:'proc',id:t.id+'_'+i,q:q[0],o:q[1],c:0})))));
await go('ecoe.html',2500);out.push(...await p.evaluate(()=>{const r=[];ST.forEach(s=>(s.q||[]).forEach((q,i)=>{if(q.t==='c')r.push({bank:'ecoe',id:s.id+'_'+i,q:q.q,o:q.o,c:0})}));Object.entries(QX).forEach(([k,a])=>a.forEach((q,i)=>{if(q.t==='c')r.push({bank:'ecoex',id:k+'_'+i,q:q.q,o:q.o,c:0})}));return r}));
// clínica: se captura lo que recibe quiz()
for(const r of ['pleuro/reto','lab/reto','ecg/reto','neuro/reto','ddx/reto','vitales/reto','guardia/reto','rxt/reto']){
 if(r==='pleuro/reto'){await p.goto(U+'clinica.html');await p.waitForTimeout(1500)}
 const got=await p.evaluate(r=>{let cap=null;const o=window.quiz;window.quiz=(el,qs)=>{cap=qs};const [m,sub]=r.split('/');try{openMod(m,sub)}catch(e){console.log(e)}window.quiz=o;return cap&&cap.map(q=>({q:q.q,o:q.o}))},r);
 if(got)out.push(...got.map((q,i)=>({bank:'cl_'+r.split('/')[0],id:i,q:String(q.q).replace(/<[^>]+>/g,''),o:q.o.map(x=>String(x).replace(/<[^>]+>/g,'')),c:0})));else console.log('sin captura',r)}
if(process.argv.includes('--lista'))for(const x of out){const L=x.o.map(s=>String(s).length),lc=L[x.c],oth=L.filter((_,i)=>i!==x.c);if(lc>Math.max(...oth)*1.12)console.log(`${x.bank}|${x.id}: `+x.o.map((o,i)=>(i===x.c?'*':'')+o).join(' / '))}
const S={};for(const x of out){if(!Array.isArray(x.o)||x.o.length<2)continue;const L=x.o.map(s=>String(s).length),lc=L[x.c],mx=Math.max(...L),oth=L.filter((_,i)=>i!==x.c),mo=oth.reduce((a,b)=>a+b,0)/oth.length;
 const s=S[x.bank]||(S[x.bank]={n:0,longest:0,ratio:0,bad:0});s.n++;if(lc===mx&&L.filter(v=>v===mx).length===1)s.longest++;s.ratio+=lc/mo;if(lc>1.4*mo&&lc===mx)s.bad++}
for(const k in S){const s=S[k];console.log(k.padEnd(10),String(s.n).padStart(4),'más larga',Math.round(100*s.longest/s.n)+'%','  ratio',(s.ratio/s.n).toFixed(2),'  muy delatora',s.bad)}
console.log('total',out.length);await b.close()})();
