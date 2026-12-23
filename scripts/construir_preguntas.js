// Saca las preguntas de opción múltiple de Fisiopatología, Farmacología e Infecciones
// y escribe supabase/preguntas.sql (banco del modo clasificatorio; las respuestas quedan solo en el servidor).
// Uso: python3 -m http.server 8766 &  y  node scripts/construir_preguntas.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());
const out=[],U='http://localhost:8766/';
await p.goto(U+'fisiopatologia.html');await p.waitForTimeout(800);
out.push(...await p.evaluate(()=>Object.entries(D).flatMap(([id,d])=>(d.Q||[]).map((q,i)=>({id:'fis_'+id+'_'+i,modulo:'fisio',tema:d.n,q:q[0],o:q[1],c:q[2],e:q[3]})))));
await p.goto(U+'farmacologia.html');await p.waitForTimeout(1500);
out.push(...await p.evaluate(()=>TOPICS.flatMap(t=>(t.Q||[]).map((q,i)=>({id:'farm_'+t.id+'_'+i,modulo:'farma',tema:t.name,q:q[0],o:q[1],c:0,e:q[2]})))));
await p.goto(U+'signos.html');await p.waitForTimeout(1500);
out.push(...await p.evaluate(()=>INF.flatMap(t=>{const qs=Array.isArray(t.q[0])?t.q:[t.q];return qs.map((q,i)=>({id:'inf_'+t.id+'_'+i,modulo:'infec',tema:t.n,q:q[0],o:q[1],c:q[2],e:q[3]}))})));
await b.close();
const L=s=>"'"+String(s==null?'':s).replace(/'/g,"''")+"'";
const ok=out.filter(x=>x.q&&Array.isArray(x.o)&&x.o.length>=2&&x.c>=0&&x.c<x.o.length);
let sql='-- Banco del modo clasificatorio (generado por scripts/construir_preguntas.js; no editar a mano)\n-- '+ok.length+' preguntas. Se puede volver a correr: reemplaza las que ya existen.\n';
sql+='insert into public.preguntas (id,modulo,tema,enunciado,opciones,correcta,explicacion) values\n';
sql+=ok.map(x=>`(${L(x.id)},${L(x.modulo)},${L(x.tema)},${L(x.q)},${L(JSON.stringify(x.o))}::jsonb,${x.c},${L(x.e)})`).join(',\n');
sql+='\non conflict (id) do update set modulo=excluded.modulo,tema=excluded.tema,enunciado=excluded.enunciado,opciones=excluded.opciones,correcta=excluded.correcta,explicacion=excluded.explicacion;\n';
fs.writeFileSync(path.join(__dirname,'..','supabase','preguntas.sql'),sql);console.log(ok.length,'preguntas');
})();
