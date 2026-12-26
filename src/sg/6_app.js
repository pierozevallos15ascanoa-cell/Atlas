/* ===== app ===== */
const loadScript=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s)});
function loadThree(){const B='https://cdn.jsdelivr.net/npm/three@0.147.0/';if(window.THREE&&THREE.OrbitControls)return Promise.resolve();return loadScript(B+'build/three.min.js').then(()=>Promise.all([loadScript(B+'examples/js/controls/OrbitControls.js'),loadScript(B+'examples/js/environments/RoomEnvironment.js')]))}
const CATI={'Meníngeos':'#b48cff','Neurológicos':'#5ad1ff','Abdominales':'#ff9f5a','Vasculares':'#ff6b8a','Osteoarticulares':'#6ff0c0','Metabólicos':'#e9b949'};
const CSG={'Meníngeos':'Signo meníngeo','Neurológicos':'Examen neurológico','Abdominales':'Signo abdominal','Vasculares':'Signo vascular','Osteoarticulares':'Examen osteoarticular','Metabólicos':'Signo metabólico'};SIG.sort((a,b)=>Object.keys(CATI).indexOf(a.cat)-Object.keys(CATI).indexOf(b.cat));
/* menús desplegables: cada título h3 del riel abre o cierra su grupo; el grupo del elemento actual se abre solo */
function foldRail(r){if(!r)return;window._fo=window._fo||{};let g=null;const G=[];for(const el of r.children){if(el.tagName==='H3'){g={h:el,it:[]};G.push(g)}else if(g)g.it.push(el)}
 const cu=r.querySelector('button[aria-current=true]'),cid=cu?cu.textContent:'';
 G.forEach(g=>{const k=g.h.dataset.k||g.h.textContent.trim();g.h.dataset.k=k;const has=g.it.some(e=>e.matches('[aria-current=true]')||e.querySelector('[aria-current=true]'));
  if(has&&r._fc!==cid)_fo[k]=true;const op=!!_fo[k];g.h.classList.add('fh');g.h.setAttribute('role','button');g.h.tabIndex=0;g.h.setAttribute('aria-expanded',op);g.h.dataset.n=g.it.filter(e=>e.matches('button')).length;g.it.forEach(e=>e.classList.toggle('fz',!op));
  if(!g.h._f){g.h._f=1;const tg=()=>{_fo[k]=!_fo[k];foldRail(r)};g.h.onclick=tg;g.h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}}}});r._fc=cid}
const norm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function railSearch(r,ph,val){const inp=document.createElement('input');inp.className='rq';inp.type='search';inp.placeholder=ph;inp.setAttribute('aria-label',ph);inp.value=val||'';r.prepend(inp);
 const f=()=>{const q=norm(inp.value.trim());r.classList.toggle('qon',!!q);let n=0;r.querySelectorAll('button').forEach(b=>{const m=!q||norm(b.textContent).includes(q);b.classList.toggle('nm',!m);if(m)n++});let z=r.querySelector('.nada');if(q&&!n){if(!z){z=document.createElement('div');z.className='nada';z.textContent='Nada coincide.';r.appendChild(z)}}else if(z)z.remove();r._q=inp.value};
 inp.oninput=f;if(val)f();return inp}
function renderRail(){let h='',last='';SIG.forEach((s,i)=>{if(s.cat!==last){h+=`<h3><s style="--c:${CATI[s.cat]}"></s><span>${s.cat}</span></h3>`;last=s.cat}h+=`<button data-i="${i}" aria-current="${i===cur}"><i class="${PT.best['sig_'+s.id]?'ok':''}">${PT.best['sig_'+s.id]?'✓':i+1}</i>${s.n}</button>`});const r=$('rail'),qv=r._q;r.innerHTML=h;
 r.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{if(window.RETO)retoEnd(true);go(+b.dataset.i)});foldRail(r);railSearch(r,'Buscar signo…',qv)}
function renderSide(){if(window.RETO){retoCard();return}const s=SIG[cur];$('gk').textContent=CSG[s.cat];$('gt').textContent=s.n;
 const mis={nuca:'men',kernig:'men',brudz:'men',babinski:'acv',giordano:'itu',murphy:'cole',blumberg:'apen',rovsing:'apen',psoas:'apen',obturador:'apen',asterixis:'cir',dedonariz:'acv',godet:'ic',homans:'tvp',romberg:'ameg'}[s.id];
 $('gcard').innerHTML=`<h2>Técnica</h2><p>${s.tech}</p><div class="res p"><b>Si es positivo</b>${s.yes}</div><div class="res n"><b>Si es negativo</b>${s.no}</div>
 ${(s.cat==='Meníngeos'||s.id==='giordano'||mis)?'<div class="rel"><h3>Relacionado</h3>':''}${s.cat==='Meníngeos'?'<a class="lnk" href="#inf-meningitis" data-gi="meningitis">Meningitis en Infecciones →</a>':''}${s.id==='giordano'?'<a class="lnk" href="#inf-pielo" data-gi="pielo">Pielonefritis →</a>':''}${mis?`<a class="lnk" href="fisiopatologia.html#${mis}">Misión: ${{men:'meningitis bacteriana',acv:'ACV',itu:'infección urinaria',cole:'colecistitis aguda',apen:'apendicitis aguda',cir:'cirrosis',ic:'insuficiencia cardiaca',tvp:'TVP y TEP',ameg:'déficit de vitamina B12'}[mis]} →</a>`:''}${(s.cat==='Meníngeos'||s.id==='giordano'||mis)?'</div>':''}`;
 $('gcard').querySelectorAll('[data-gi]').forEach(a=>a.onclick=e=>{e.preventDefault();openInf(a.dataset.gi)});
 if(!PT.best['sig_'+s.id]){PT.best['sig_'+s.id]=1;save();award(5,$('gt'))}renderRail()}
function go(i){if(!G)return;setSign(i);try{history.replaceState(null,'','#'+SIG[i].id)}catch(_){}if(innerWidth<1180)$('g3').scrollIntoView({behavior:'smooth',block:'center'})}
$('b-pos').onclick=()=>{posMode=true;$('b-pos').setAttribute('aria-pressed',true);$('b-neg').setAttribute('aria-pressed',false);G&&(G.t=0)};
$('b-neg').onclick=()=>{posMode=false;$('b-pos').setAttribute('aria-pressed',false);$('b-neg').setAttribute('aria-pressed',true);G&&(G.t=0)};
$('b-play').onclick=()=>{playing=!playing;$('b-play').textContent=playing?'❚❚':'▶'};
$('b-slow').setAttribute('aria-pressed',slow);addEventListener('atlascfg',e=>{const k=e.detail;if(k==='lento'){slow=ATLAS_CFG.lento==='1';$('b-slow').setAttribute('aria-pressed',slow)}if(G&&(k==='subs'||k==='son'||k==='prim'))vidUI(SIG[cur])});
$('b-slow').onclick=()=>{slow=!slow;$('b-slow').setAttribute('aria-pressed',slow)};$('b-rep').onclick=()=>{if(G)G.t=0};
function tab(w){window._tab=w;['sig','inf','hc'].forEach(k=>{$('t-'+k).setAttribute('aria-selected',w===k);$('v-'+k).hidden=w!==k});
 $('b-pracl').textContent=w==='sig'?'Reto: ¿qué signo es?':w==='inf'?'Reto de esta infección':'Practicar con un caso';
 if(w==='hc')hcView();if(w==='inf')openInf(window._inf||INF[0].id,window._inft);if(w==='sig')gsize()}
$('t-sig').onclick=()=>{tab('sig');try{history.replaceState(null,'','#'+SIG[cur].id)}catch(_){}};$('t-inf').onclick=()=>{tab('inf');try{history.replaceState(null,'','#infecciones')}catch(_){}};$('t-hc').onclick=()=>{tab('hc');try{history.replaceState(null,'','#historia')}catch(_){}};
$('b-prac').onclick=()=>{const w=window._tab||'sig';if(w==='sig')retoStart();else if(w==='inf')openInf(window._inf||INF[0].id,'q');else{const i=(window._hc&&_hc.c!=null)?_hc.c:HCQ.findIndex((c,k)=>PT.best['hc_'+k]!==c.t.length);_hc={c:Math.max(0,i)};hcView()}};
/* --- reto: adivina el signo --- */
/* viñetas docentes originales para las rondas de caso clínico del reto */
const VIG={dedonariz:'Varón de 66 años hipertenso con vértigo, vómitos y marcha inestable desde hace 3 horas; tiende a caerse hacia la derecha.',nuca:'Joven de 19 años con fiebre de 39 °C, cefalea intensa y vómitos desde ayer. Le molesta la luz.',kernig:'Universitario con fiebre, cefalea y petequias en las piernas. Quieres buscar irritación meníngea con el paciente acostado, estirando la rodilla con la cadera flexionada.',
 brudz:'Niño de 6 años con fiebre y somnolencia. Al flexionarle el cuello quieres ver si dobla las caderas y las rodillas.',babinski:'Varón de 70 años, hipertenso, con debilidad súbita del brazo y la pierna derechos hace 2 horas.',
 lasegue:'Cargador de 40 años con dolor lumbar que baja por la cara posterior de la pierna hasta el pie después de levantar un saco.',romberg:'Adulta mayor vegetariana estricta con hormigueo en los pies; se cae en la ducha al cerrar los ojos para lavarse el cabello.',
 rotuliano:'Paciente con hipotiroidismo no tratado: quieres ver si la relajación del reflejo es lenta.',blumberg:'Joven de 22 años con dolor que empezó alrededor del ombligo y ahora está en la fosa ilíaca derecha, con fiebre baja y anorexia.',
 rovsing:'Mujer de 25 años con sospecha de apendicitis. Presionas la fosa ilíaca izquierda y preguntas dónde le duele.',psoas:'Varón de 30 años con dolor en fosa ilíaca derecha que aumenta al caminar; sospechas un apéndice retrocecal.',
 obturador:'Mujer con dolor pélvico derecho y fiebre: sospechas un apéndice pélvico. Rotas la cadera flexionada hacia adentro.',murphy:'Mujer de 45 años, obesa, con dolor en hipocondrio derecho después de una comida grasosa, fiebre y náuseas.',
 clonus:'Mujer de 35 años que empezó tramadol junto con su antidepresivo (sertralina): está agitada, sudorosa, con temblor y reflejos muy vivos.',ola:'Varón de 58 años con cirrosis alcohólica: abdomen muy distendido, ombligo evertido y edema en las piernas.',matidez:'Paciente con hepatopatía crónica y aumento progresivo del perímetro abdominal: quieres saber si hay líquido libre.',mcburney:'Varón de 19 años con dolor que empezó en el epigastrio y a las 10 horas se fue a la fosa ilíaca derecha; tiene náuseas y 37,9 °C.',lachman:'Futbolista de 23 años que giró con el pie fijo, oyó un "pop" en la rodilla y a las pocas horas estaba hinchada.',mcmurray:'Joven de 27 años que al levantarse de cuclillas sintió dolor en la cara interna de la rodilla; desde entonces a veces se le "traba".',spurling:'Oficinista de 45 años con dolor de cuello que baja por el brazo derecho hasta el pulgar, con hormigueo.',hoffmann:'Varón de 62 años con torpeza progresiva de las manos y marcha inestable; la resonancia muestra estenosis cervical.',chvostek:'Mujer operada de tiroidectomía total hace 2 días: refiere hormigueo alrededor de la boca y en los dedos.',trousseau:'Misma paciente tiroidectomizada: quieres un signo más específico de hipocalcemia mientras llega el calcio sérico.',giordano:'Mujer de 28 años con fiebre de 39 °C, escalofríos, disuria y dolor lumbar derecho.',homans:'Paciente en el 4.º día después de una cirugía de cadera con la pantorrilla izquierda hinchada y dolorosa.',
 cajon:'Futbolista que sintió un "crac" en la rodilla al girar con el pie apoyado; la rodilla se hinchó en pocas horas.',godet:'Adulto mayor con insuficiencia cardiaca que nota los tobillos hinchados al final del día.',
 patrick:'Varón de 60 años con dolor en la ingle al ponerse las medias; quieres diferenciar la cadera de la sacroilíaca.',tinel:'Costurera de 50 años que se despierta de noche con adormecimiento del pulgar, el índice y el medio.',
 phalen:'Embarazada de 32 semanas con hormigueo en los tres primeros dedos de ambas manos, peor de noche.',asterixis:'Varón de 58 años con cirrosis por alcohol, confuso y somnoliento desde ayer, tras un sangrado digestivo.'};
window.RETO=null;
function retoStart(){if(!G)return;const ids=SIG.map((_,i)=>i).sort(()=>Math.random()-.5).slice(0,6);RETO={ids,k:0,ok:[],ans:null,ty:ids.map((i,k)=>VIG[SIG[i].id]&&k%2===1?'caso':'ver')};posMode=true;$('b-pos').setAttribute('aria-pressed',true);$('b-neg').setAttribute('aria-pressed',false);retoRound()}
function retoRound(){const R=RETO,i=R.ids[R.k];R.ans=null;const others=SIG.map((_,j)=>j).filter(j=>j!==i).sort(()=>Math.random()-.5).slice(0,3);R.opts=[i,...others].sort(()=>Math.random()-.5);const caso=R.ty[R.k]==='caso';if(caso)renderSide();else setSign(i);$('gk').textContent='🎮 Reto · ronda '+(R.k+1)+' de '+R.ids.length;$('gt').textContent=caso?'¿Qué maniobra harías?':'¿Qué signo es?';if(innerWidth<1180)$('g3').scrollIntoView({behavior:'smooth',block:'center'})}
function retoCard(){const R=RETO,i=R.ids[R.k],s=SIG[i];
 const caso=R.ty[R.k]==='caso';
 $('gcard').innerHTML=`<h2>${caso?'Caso clínico':'Mira la maniobra'}</h2><div class="rbar">${R.ids.map((_,j)=>`<s class="${j<R.ok.length?(R.ok[j]?'ok':'bad'):j===R.k?'cur':''}"></s>`).join('')}</div>
 ${caso?`<p style="font-size:15px">${VIG[s.id]}</p><p style="font-size:13px;color:var(--mute)">¿Qué signo o maniobra buscarías? Al responder verás la maniobra animada.</p>`:`<p style="font-size:14px;color:var(--mute)">Observa qué hace el médico y cómo responde el paciente (la maniobra está en su forma <b>positiva</b>).</p>`}
 <div class="q"><div class="opts">${R.opts.map(j=>`<button data-o="${j}">${SIG[j].n}</button>`).join('')}</div></div><div id="rw"></div>`;
 $('gcard').querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{if(R.ans!==null)return;const j=+b.dataset.o,ok=j===i;R.ans=j;R.ok.push(ok);
  $('gcard').querySelectorAll('[data-o]').forEach(z=>{if(+z.dataset.o===i)z.classList.add('ok')});if(!ok)b.classList.add('bad');if(ok)award(5,b);
  if(caso){const keep=$('gcard').innerHTML;setSign(i);window.RETO=R;$('gcard').innerHTML=keep}
  $('gt').textContent=s.n;$('rw').innerHTML=`<div class="res ${ok?'n':'p'}" style="margin-top:12px"><b>${ok?'¡Correcto!':'Era: '+s.n}</b>${s.yes}</div><button class="btn" id="rn" style="width:100%">${R.k<R.ids.length-1?'Siguiente ▶':'Ver resultado'}</button>`;
  $('rn').onclick=()=>{if(R.k<R.ids.length-1){R.k++;retoRound()}else retoEnd()}})}
function retoEnd(quiet){const R=RETO;window.RETO=null;if(quiet||!R){renderSide();return}const n=R.ok.filter(Boolean).length,st=n>=R.ids.length?3:n>=R.ids.length-2?2:n>=2?1:0;
 if(st>(PT.best.sig_reto||0)){PT.best.sig_reto=st;save()}$('gk').textContent='Reto terminado';$('gt').textContent=n+' de '+R.ids.length+' correctas';
 $('gcard').innerHTML=`<h2>${'★'.repeat(st)}${'☆'.repeat(3-st)}</h2><p>${st===3?'¡Perfecto! Reconoces todas las maniobras.':st>=2?'Muy bien. Repasa las que fallaste.':'Repasa las maniobras una por una y vuelve a intentarlo.'}</p><button class="btn" id="ra" style="width:100%;margin-top:8px">Jugar otra vez</button><button class="btn ghost" id="rb" style="width:100%;margin-top:8px">Volver a los signos</button>`;
 $('ra').onclick=retoStart;$('rb').onclick=()=>{setSign(cur)}}
/* --- infecciones --- */
const IGC={'Urinarias':'#e9b949','Respiratorias':'#5ad1ff','Digestivas':'#ff9f5a','Sistema nervioso':'#b48cff','Piel':'#ff6fd8','Transmitidas por vectores':'#6ff0c0','Transmisión sexual y sangre':'#ff5a7a'};
function infList(){openInf(window._inf||INF[0].id)}
function infRail(){const gs=[...new Set(INF.map(x=>x.g))],r=$('irail'),qv=r._q;let k=0;
 r.innerHTML=gs.map(g=>`<h3><s style="--c:${IGC[g]}"></s><span>${g}</span></h3>`+INF.filter(x=>x.g===g).map(x=>{k++;const d=PT.best['inf_'+x.id];return `<button data-f="${x.id}" aria-current="${x.id===window._inf}"><i class="${d?'ok':''}">${d?'✓':k}</i>${x.n}</button>`}).join('')).join('');
 r.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>openInf(b.dataset.f));foldRail(r);railSearch(r,'Buscar infección…',qv)}
const ITB=[['ag','Agente y contagio'],['sx','Síntomas'],['ex','Examen físico'],['dx','Diagnóstico'],['tx','Tratamiento'],['q','Reto']];
function infSide(x){const t=s=>s.replace(/<[^>]+>/g,''),one=s=>{const z=t(s);const k=z.search(/(?<!\b[A-Z])[.;](\s|$)/);return k>0?z.slice(0,k+1):z};
 const sg=(x.sg||[]).map(s=>{const k=SIG.findIndex(z=>z.id===s);return k<0?'':`<button class="lnk" data-s="${k}" style="cursor:pointer">${SIG[k].n} en 3D →</button>`}).join('');
 $('icard').innerHTML=`<h2>En resumen</h2><p><b>Agente:</b> ${one(x.ag)}</p><p><b>Contagio:</b> ${one(x.tr)}</p>${x.al?`<div class="res p"><b>Signos de alarma</b>${x.al}</div>`:''}
 <p style="font-size:13.5px;color:var(--mute);margin-top:8px">${PT.best['inf_'+x.id]?'Dominada: respondiste bien su reto.':'Responde el reto (4 preguntas, última parte); con 3 aciertos o más queda dominada (+5 XP por acierto).'}</p>
 ${(sg||x.mis)?`<div class="rel"><h3>Relacionado</h3>${sg}${x.mis?`<a class="lnk" href="fisiopatologia.html#${x.mis}">Misión de fisiopatología →</a>`:''}</div>`:''}`;
 $('icard').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{tab('sig');go(+b.dataset.s)})}
function openInf(id,tb){const x=INF.find(z=>z.id===id);if(!x)return;tb=tb||'ag';window._inf=id;window._inft=tb;if(window._tab!=='inf'){tab('inf');return}try{history.replaceState(null,'','#inf-'+id)}catch(_){}
 const i=INF.indexOf(x);
 $('idet').style.setProperty('--c',IGC[x.g]);$('idet').innerHTML=`<div class="kick">${x.g}</div><h1>${x.n}</h1>
 <div class="itabs">${ITB.map(([k,n])=>`<button data-t="${k}" aria-current="${k===tb}">${n}</button>`).join('')}</div><div class="ibody" id="ibd"></div>
 <div class="nav2"><button class="btn ghost" id="ip">◀ ${INF[(i+INF.length-1)%INF.length].n}</button><span class="sp"></span><button class="btn" id="in">${ITB.findIndex(z=>z[0]===tb)<5?'Siguiente: '+ITB[ITB.findIndex(z=>z[0]===tb)+1][1]+' ▶':INF[(i+1)%INF.length].n+' ▶'}</button></div>`;infRail();infSide(x);
 $('ip').onclick=()=>openInf(INF[(i+INF.length-1)%INF.length].id);
 const ti=ITB.findIndex(z=>z[0]===tb);$('in').onclick=()=>ti<5?openInf(id,ITB[ti+1][0]):openInf(INF[(i+1)%INF.length].id);
 $('idet').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>openInf(id,b.dataset.t));
 const L=a=>`<ul>${a.map((t,j)=>`<li style="--i:${j}">${t}</li>`).join('')}</ul>`,bd=$('ibd');
 if(tb==='ag')bd.innerHTML=L([`<b>Agente:</b> ${x.ag}`,`<b>Contagio:</b> ${x.tr}`,`<b>Quién se enferma más:</b> ${x.ri}`]);
 if(tb==='sx')bd.innerHTML=L(x.sx)+(x.al?`<div class="alarm"><b>Signos de alarma:</b> ${x.al}</div>`:'');
 if(tb==='ex')bd.innerHTML=L(x.ex)+(x.sg?`<div style="margin-top:12px">${x.sg.map(s=>{const k=SIG.findIndex(z=>z.id===s);return `<button class="lnk" data-s="${k}" style="cursor:pointer">Ver ${SIG[k].n} en 3D</button>`}).join('')}</div>`:'');
 if(tb==='dx')bd.innerHTML=L(x.dx);
 if(tb==='tx')bd.innerHTML=L(x.tx)+(x.pe?`<div class="alarm" style="border-color:var(--gold);background:rgba(233,185,73,.07)"><b>Perla:</b> ${x.pe}</div>`:'')+(x.mis?`<a class="lnk" href="fisiopatologia.html#${x.mis}">Misión de fisiopatología →</a>`:'');
 if(tb==='q'){const Q=Array.isArray(x.q[0])?x.q:[x.q];let k=0,ok=0;
  const draw=()=>{if(k>=Q.length){const all=ok>=Q.length-1;if(all&&!PT.best['inf_'+id]){PT.best['inf_'+id]=1;save();infRail();infSide(x)}
    bd.innerHTML=`<div class="q"><h3 style="margin:0">Resultado: ${ok} de ${Q.length}</h3><p class="small" style="margin-top:8px">${all?'¡Bien! Dominas esta infección.':'Repasa las partes y vuelve a intentarlo.'}</p><button class="lnk" id="iqr" style="cursor:pointer;margin-top:10px">↻ Repetir el reto</button></div>`;$('iqr').onclick=()=>{k=0;ok=0;draw()};return}
   const q=Q[k],ord=q[1].map((t,j)=>[t,j]).sort(()=>Math.random()-.5);
   bd.innerHTML=`<div class="q"><p class="small" style="margin:0 0 6px;color:var(--mute)">Pregunta ${k+1} de ${Q.length}</p><h3 style="margin:0">${q[0]}</h3><div class="opts">${ord.map(([t,j])=>`<button data-j="${j}">${t}</button>`).join('')}</div><div id="iw"></div></div>`;
   bd.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{const r=+b.dataset.j===q[2];bd.querySelectorAll('[data-j]').forEach(z=>{z.disabled=true;if(+z.dataset.j===q[2])z.classList.add('ok')});if(!r)b.classList.add('bad');
    if(r){ok++;award(5,b)}$('iw').innerHTML=`<p class="res ${r?'n':'p'}" style="margin-top:12px">${r?'Correcto.':'No.'} ${q[3]}</p><button class="lnk" id="iqn" style="cursor:pointer">${k<Q.length-1?'Siguiente pregunta ▶':'Ver resultado ▶'}</button>`;$('iqn').onclick=()=>{k++;draw()}})};
  draw()}
 bd.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{tab('sig');go(+b.dataset.s)})}
/* --- inicio --- */
xpUI();renderRail();
const h0=location.hash.slice(1);
$('gpip').onclick=pipSwap;$('gpipx').onclick=e=>{e.stopPropagation();pipClose(false)};$('gpipx').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();pipClose(false)}};$('gpipon').onclick=()=>pipClose(true);$('gpip').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pipSwap()}};
loadThree().then(()=>{g3init();G.host=$('g3');G.host.insertBefore(G.r.domElement,G.host.firstChild);G.ro.observe(G.host);gsize();$('gld').remove();
 const k=SIG.findIndex(s=>s.id===h0);setSign(k>=0?k:0);gloop()}).catch(e=>{console.error(e);$('gld').textContent='No se pudo cargar el 3D. Revisa tu conexión.'});
window._tab='sig';if(h0==='historia')tab('hc');else if(h0==='infecciones')tab('inf');else if(h0.startsWith('inf-')){window._inf=h0.slice(4);tab('inf')}else tab('sig');
