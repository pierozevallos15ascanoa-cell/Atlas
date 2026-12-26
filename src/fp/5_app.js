let DEEP=location.hash.includes('/')?location.hash.slice(1).split('/'):null;
/* ===== aplicación ===== */
const UNITS=[[1,'Fundamentos en la farmacología'],[2,'Farmacocinética y farmacodinámica'],[3,'Mecanismo de acción'],[4,'Vías de administración y reacciones adversas'],[5,'Complemento: antimicrobianos, digestivo y respiratorio']];
const H0=location.hash.slice(1).split('/');let ti=Math.max(0,TOPICS.findIndex(t=>t.id===H0[0])),sc=null,ctx=null,playing=true,slow=false,lastT=0,dirty=true;
const stepsOf=()=>{const s=sc.steps;return typeof s==='function'?s(ctx):s||null};
try{if(localStorage.atlas_fp_min==='1')document.documentElement.classList.add('fpmin')}catch(_){}
function renderRail(){const mn=document.documentElement.classList.contains('fpmin');let h=`<button class="railx" id="b-railx" title="${mn?'Mostrar los temas':'Ocultar los temas (más espacio al centro)'}" aria-label="${mn?'Mostrar los temas':'Ocultar los temas'}">‹</button><button class="studybtn" id="b-study"><span class="ico">◎</span><span><b>Modo estudio</b><small>10 preguntas · suma puntos</small></span></button>`;
 const cu=TOPICS[ti]&&TOPICS[ti].u;window._uo=window._uo||{};if(cu!==window._ul){window._uo={[cu]:true};window._ul=cu}
 UNITS.forEach(([n,name])=>{h+=`<div class="unit${window._uo[n]?' open':''}${n===cu?' cur':''}"><button data-u="${n}" aria-expanded="${!!window._uo[n]}" title="Unidad ${n}: ${name}"><span class="n">${n}</span><span><small>Unidad ${n}</small><b>${name}</b></span></button><div class="tl">`;
  TOPICS.forEach((t,i)=>{if(t.u!==n)return;const st=stars(PT.best['farm_'+t.id]||0);h+=`<button data-i="${i}" aria-current="${i===ti}">${t.name}<em class="${st?'':'z'}">${starStr(st)}</em></button>`});h+='</div></div>'});
 $('rail').innerHTML=h;
 $('rail').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>setTopic(+b.dataset.i));
 $('rail').querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const n=+b.dataset.u;if(n===(TOPICS[ti]&&TOPICS[ti].u)||window._uo[n]){window._uo[n]=!window._uo[n];renderRail()}else setTopic(TOPICS.findIndex(t=>t.u===n))});
 $('b-study').onclick=studyPick;
 $('b-railx').onclick=()=>{const on=document.documentElement.classList.toggle('fpmin');try{localStorage.atlas_fp_min=on?'1':'0'}catch(_){}renderRail();setTimeout(()=>dispatchEvent(new Event('resize')),280)};
 if(mn)$('rail').querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{document.documentElement.classList.remove('fpmin');try{localStorage.atlas_fp_min='0'}catch(_){}const n=+b.dataset.u;window._uo={[n]:true};if(n!==cu)setTopic(TOPICS.findIndex(t=>t.u===n));else renderRail();setTimeout(()=>dispatchEvent(new Event('resize')),280)});
 const cur=$('rail').querySelector('.tl [aria-current=true]');if(cur&&innerWidth<860){const r=cur.parentElement.parentElement.parentElement;r.scrollLeft=Math.max(0,cur.offsetLeft-r.clientWidth/2+cur.clientWidth/2)}}
function setTopic(i){ti=i;const t=TOPICS[i];try{history.replaceState(null,'','#'+t.id)}catch(_){}
 renderRail();$('kick').textContent=`Unidad ${t.u} · ${UNITS[t.u-1][1]}`;$('title').textContent=t.title||t.name;
 sc=SC[t.scene];ctx={t:0,k:0,u:0,view:sc.views?sc.views[0][0]:null,v:{},sc,topic:t};if(DEEP&&DEEP[0]===t.id){if(DEEP[1]==='rec'){recMode=true;mode3d=false;ctx.rec=DEEP[2]}else if(DEEP[1]==='3d'){mode3d=true;recMode=false;ctx.mol=DEEP[2]}DEEP=null}
 buildScene();renderCards();if(innerWidth<860&&ctx.fromRail)scrollTo({top:0,behavior:'smooth'})}
function buildScene(){const host=$('sc');
 if(recMode&&recList().length){stop3D();buildRec();return}stopRec();
 if(mode3d&&molList().length){build3D();return}stop3D();
 $('views').innerHTML=modeChips()+(sc.views?sc.views.map(([k,n])=>`<button class="chip" data-v="${k}" aria-pressed="${k===ctx.view}">${n}</button>`).join(''):'');bindMode();
 $('views').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{ctx.view=b.dataset.v;ctx.t=0;ctx.k=0;ctx.v={};buildScene()});
 const ctl=typeof sc.ctl==='function'?sc.ctl(ctx):sc.ctl||'';$('ctl').innerHTML=ctl;$('ctl').hidden=!ctl;
 $('ctl').querySelectorAll('[data-k]').forEach(el=>{const rd=()=>{ctx.v[el.dataset.k]=el.type==='range'?+el.value:el.value;const o=$('ctl').querySelector(`output[data-o="${el.dataset.k}"]`);if(o&&sc.fmt)o.textContent=sc.fmt(el.dataset.k,ctx.v[el.dataset.k],ctx);dirty=true;if(sc.onctl)sc.onctl(ctx,el.dataset.k)};
  el.addEventListener('input',rd);el.addEventListener('change',rd);rd()});
 $('ctl').querySelectorAll('[data-b]').forEach(b=>{const grp=b.dataset.b,val=b.dataset.val;if(ctx.v[grp]==null&&b.hasAttribute('data-def'))ctx.v[grp]=val;
  b.setAttribute('aria-pressed',ctx.v[grp]===val);b.onclick=()=>{ctx.v[grp]=ctx.v[grp]===val&&b.hasAttribute('data-tog')?null:val;$('ctl').querySelectorAll(`[data-b="${grp}"]`).forEach(x=>x.setAttribute('aria-pressed',ctx.v[grp]===x.dataset.val));ctx.t=0;ctx.k=0;dirty=true;if(sc.onctl)sc.onctl(ctx,grp)}});
 if(sc.html){host.innerHTML=`<div class="htmlsc" id="hs"></div>`;sc.build($('hs'),ctx)}
 else{host.innerHTML=`<svg viewBox="0 0 800 470" role="img" aria-label="${esc(ctx.topic.name)}">${DEFS}<g id="st"></g><g id="dy"></g></svg>${sc.tag===false?'':`<span class="tag">${sc.tag||'esquema'}</span>`}`;
  ctx.st=host.querySelector('#st');ctx.dy=host.querySelector('#dy');ctx.st.innerHTML=sc.bg?sc.bg(ctx):''}
 renderSteps();dirty=true;frame(performance.now(),true)}
function renderSteps(){const S=stepsOf();$('ctl').hidden=!$('ctl').innerHTML;$('steps').innerHTML=S?S.map((s,i)=>`<button data-k="${i}" aria-current="${i===ctx.k}" title="${esc(s[0])}">${i+1}</button>`).join(''):'';
 $('steps').querySelectorAll('button').forEach(b=>b.onclick=()=>{ctx.k=+b.dataset.k;ctx.u=0;ctx.ts=0;renderSteps();dirty=true});
 $('b-play').hidden=!S&&!sc.anim;$('b-slow').hidden=!S;cap()}
function cap(){const S=stepsOf();let h='';
 if(S){const s=S[ctx.k];h=`<span class="st">Paso ${ctx.k+1} de ${S.length} · ${s[0]}</span>${s[1]}`}
 else if(sc.cap)h=sc.cap(ctx);else h=ctx.topic.cap||'';
 if($('cap').innerHTML!==h)$('cap').innerHTML=h}
function frame(now,force){const dt=Math.min(.1,(now-lastT)/1000||0);lastT=now;
 if(!sc||sc.html||(mode3d&&molList().length)||(recMode&&recList().length)){if(!force)requestAnimationFrame(frame);return}
 const S=stepsOf();
 if(playing){ctx.t+=dt;if(S){const dur=(S[ctx.k][2]||8)*(slow?1.6:1);ctx.ts=(ctx.ts||0)+dt;ctx.u=clamp(ctx.ts/dur);
   if(ctx.ts>=dur+.6){ctx.k=(ctx.k+1)%S.length;ctx.ts=0;ctx.u=0;renderSteps()}}dirty=true}
 if(dirty||force){dirty=false;const h=sc.draw(ctx);if(h!=null)ctx.dy.innerHTML=h;if(!S&&sc.cap)cap()}
 if(!force)requestAnimationFrame(frame)}
$('b-play').onclick=()=>{playing=!playing;$('b-play').textContent=playing?'❚❚':'▶';$('b-play').setAttribute('aria-label',playing?'Pausa':'Reproducir')};
$('b-slow').onclick=()=>{slow=!slow;$('b-slow').setAttribute('aria-pressed',slow)};
function renderCards(){const t=TOPICS[ti],st=stars(PT.best['farm_'+t.id]||0);
 $('card').innerHTML=`<div class="kick">Unidad ${t.u} · tema ${TOPICS.filter(x=>x.u===t.u).indexOf(t)+1}</div><h2>${t.name}</h2><p>${t.intro}</p>
 <h4>Conceptos clave</h4><ul>${t.claves.map(x=>`<li>${x}</li>`).join('')}</ul>
 ${t.clinica?`<h4>En la clínica</h4>${t.clinica.map(x=>`<div class="pearl">${x}</div>`).join('')}`:''}
 ${t.links?`<div class="links">${t.links.map(l=>`<a href="${l[0]}">${l[1]} →</a>`).join('')}</div>`:''}
 <p class="esq">Las escenas son esquemas docentes hechos para este atlas; las dosis y criterios exactos se confirman en la bibliografía del curso.</p>`;
 $('card2').innerHTML=`<div class="kick">Fármacos y datos para el examen</div><h2>${t.ftitle||'Fármacos clave'}</h2><div class="dt">${t.farmacos.map((f,i)=>`<details${i===0?' open':''}><summary><span>${f[0]}<br><small>${f[1]}</small></span></summary><dl><dt>Mecanismo</dt><dd>${f[2]}</dd><dt>Usos</dt><dd>${f[3]}</dd><dt>Adversos</dt><dd>${f[4]}</dd>${f[5]?`<dt>Ojo</dt><dd>${f[5]}</dd>`:''}</dl></details>`).join('')}</div>
 <button class="big" id="b-quiz">Ponte a prueba · ${t.Q.length} preguntas <span style="letter-spacing:2px">${starStr(st)}</span></button>`;
 $('b-quiz').onclick=()=>quizStart(t.Q.map(q=>[t,q]),{topic:t})}
/* ===== preguntas ===== */
let QZ=null;
function quizStart(pool,o={}){QZ={items:o.topic?shuf(pool):shuf(pool).slice(0,10),i:0,ok:0,streak:0,pts:0,hist:[],o};QZ.items=QZ.items.map(([t,q])=>({t,q,opts:shuf(q[1].map((_,j)=>j)),ans:null}));$('quiz').hidden=false;qDraw()}
function qDraw(){const z=QZ,b=$('qbox');
 if(z.i>=z.items.length){const st=stars(z.ok/z.items.length);
  if(z.o.topic){const key='farm_'+z.o.topic.id;if(z.ok/z.items.length>(PT.best[key]||0)){PT.best[key]=z.ok/z.items.length;save()}}
  else{PT.sesiones=(PT.sesiones||0)+1;if(z.ok===z.items.length)award(40);save()}
  b.innerHTML=`<div class="kick"><span>${z.o.topic?z.o.topic.name:'Modo estudio'}</span><span>Resultado</span></div><div class="bigstars">${starStr(st)}</div><p class="q" style="text-align:center"><b>${z.ok} de ${z.items.length}</b> correctas · <b>+${z.pts} XP</b>${!z.o.topic&&z.ok===z.items.length?' (+40 por sesión perfecta)':''}</p><div class="row"><button class="ghost" id="q-out">Cerrar</button><button class="next" id="q-again">Otra vez</button></div>`;
  $('q-out').onclick=qClose;$('q-again').onclick=()=>z.o.topic?quizStart(z.o.topic.Q.map(q=>[z.o.topic,q]),z.o):studyGo(z.o.unit);renderRail();renderCards();return}
 const it=z.items[z.i],q=it.q,done=it.ans!=null;
 b.innerHTML=`<div class="kick"><span>${it.t.name}</span><span>${z.i+1} / ${z.items.length}${z.streak>1?' · 🔥'+z.streak:''}</span></div>
 <div class="pbar">${z.items.map((x,k)=>`<i class="${k<z.i||(k===z.i&&done)?(z.hist[k]?'ok':'bad'):k===z.i?'cur':''}"></i>`).join('')}</div>
 <p class="q">${q[0]}</p><div class="opts">${it.opts.map(j=>`<button data-j="${j}" ${done?'disabled':''} class="${done&&j===0?'ok':done&&j===it.ans?'bad':''}">${q[1][j]}</button>`).join('')}</div>
 ${done?`<div class="res">${it.ans===0?'<b class="g">¡Correcto!</b> ':'<b class="r">No.</b> '}${q[2]}</div>`:''}
 <div class="row"><button class="ghost" id="q-out">Salir</button>${done?`<button class="next" id="q-next">${z.i+1>=z.items.length?'Ver resultado':'Siguiente'} →</button>`:''}</div>`;
 b.querySelectorAll('.opts button').forEach(x=>x.onclick=()=>{if(it.ans!=null)return;it.ans=+x.dataset.j;const ok=it.ans===0;z.hist[z.i]=ok?1:0;
  if(ok){z.ok++;z.streak++;const n=10+Math.min(z.streak-1,5)*2;z.pts+=n;award(n,x)}else z.streak=0;qDraw()});
 $('q-out').onclick=qClose;const n=$('q-next');if(n){n.onclick=()=>{z.i++;qDraw()};n.focus()}}
function qClose(){QZ=null;$('quiz').hidden=true}
$('quiz').addEventListener('click',e=>{if(e.target.id==='quiz')qClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&QZ)qClose()});
function studyPick(){$('quiz').hidden=false;const n=u=>TOPICS.filter(t=>!u||t.u===u).reduce((a,t)=>a+t.Q.length,0);
 $('qbox').innerHTML=`<div class="kick"><span>Modo estudio</span><span>10 preguntas</span></div><p class="q">¿Qué quieres repasar?</p><div class="units"><button data-u="0"><b>Todo el curso mezclado</b><small>${n(0)} preguntas posibles</small></button>${UNITS.map(([u,name])=>`<button data-u="${u}"><b>Unidad ${u} · ${name}</b><small>${n(u)} preguntas posibles</small></button>`).join('')}</div>
 <div class="res">+10 XP por acierto, +2 por cada acierto seguido (hasta +10) y +40 si haces las 10 bien. Tu nivel es el mismo de Semiología e Imágenes.</div><div class="row"><button class="ghost" id="q-out">Cerrar</button></div>`;
 $('qbox').querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>studyGo(+b.dataset.u));$('q-out').onclick=qClose}
function studyGo(u){const pool=TOPICS.filter(t=>!u||t.u===u).flatMap(t=>t.Q.map(q=>[t,q]));quizStart(pool,{unit:u})}
xpUI();setTopic(ti);requestAnimationFrame(frame);
addEventListener('hashchange',()=>{const h=location.hash.slice(1).split('/'),i=TOPICS.findIndex(t=>t.id===h[0]);if(i>=0&&(i!==ti||h[1])){DEEP=h[1]?h:null;setTopic(i)}});
/* ===== fondo animado (igual al resto del sitio) ===== */
if(!(window.atlasFondo&&atlasFondo($('bgfx')))){const c=$('bgfx'),x=c.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let W,H,Q=[];
 const cols=['rgba(150,200,255,.7)','rgba(110,150,255,.6)','rgba(235,243,255,.8)','rgba(170,130,255,.55)'];
 function sz(){W=c.width=Math.round(innerWidth*1.12);H=c.height=Math.round(innerHeight*1.12);x.fillStyle='#070912';x.fillRect(0,0,W,H);Q=Array.from({length:innerWidth<760?160:320},()=>sp({}))}
 function sp(p){p.x=Math.random()*W;p.y=Math.random()*H;p.l=60+Math.random()*220;p.c=cols[Math.random()*cols.length|0];return p}
 const ang=(a,b,t)=>Math.sin(a*.0019+t*.00008)*1.9+Math.cos(b*.0024-t*.00006)*1.7+Math.sin((a-b)*.0009)*1.3-.6;
 function st(t){x.globalCompositeOperation='source-over';x.fillStyle='rgba(7,9,18,.05)';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';const B={};
  for(const p of Q){const a=ang(p.x,p.y,t),nx=p.x+Math.cos(a)*1.7,ny=p.y+Math.sin(a)*1.7;(B[p.c]||(B[p.c]=[])).push(p.x,p.y,nx,ny);p.x=nx;p.y=ny;if(--p.l<0||p.x<0||p.y<0||p.x>W||p.y>H)sp(p)}
  x.lineWidth=.7;for(const k in B){const a=B[k];x.strokeStyle=k;x.beginPath();for(let i=0;i<a.length;i+=4){x.moveTo(a[i],a[i+1]);x.lineTo(a[i+2],a[i+3])}x.stroke()}
  if(!still)requestAnimationFrame(st)}
 sz();addEventListener('resize',sz);requestAnimationFrame(st)}
</script>
<!-- buscador del atlas (mismo bloque en todas las páginas; índice en buscar.json, scripts/construir_buscador.js) -->
<style>
.srchb{flex:none;width:40px;height:40px;border-radius:12px;border:1px solid rgba(155,123,255,.35);background:rgba(155,123,255,.1);color:#e6e1f7;font-size:17px;cursor:pointer;display:grid;place-items:center;margin-left:auto;margin-right:10px}
.srchb:hover{background:rgba(155,123,255,.22)}
#srch{position:fixed;inset:0;z-index:9000;background:rgba(5,6,14,.78);backdrop-filter:blur(6px);display:flex;justify-content:center;align-items:flex-start;padding:8vh 14px 14px}
#srch[hidden]{display:none}
#srch .bx{width:min(680px,100%);max-height:84vh;display:flex;flex-direction:column;background:#0d0f1f;border:1px solid rgba(155,123,255,.35);border-radius:20px;box-shadow:0 30px 80px rgba(0,0,0,.6);overflow:hidden}
#srch input{all:unset;box-sizing:border-box;width:100%;padding:18px 20px;font:500 18px Manrope,system-ui,sans-serif;color:#fff;border-bottom:1px solid rgba(255,255,255,.08)}
#srch input::placeholder{color:#7d7894}
#srch ul{list-style:none;margin:0;padding:6px;overflow:auto}
#srch li a{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;text-decoration:none;color:#e6e1f7}
#srch li a:hover,#srch li a.on{background:rgba(155,123,255,.16)}
#srch li b{font-weight:600;font-size:15px}#srch li small{display:block;color:#8f8aa8;font-size:12.5px;margin-top:1px}
#srch li i{flex:none;font-style:normal;font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding:4px 8px;border-radius:999px;border:1px solid currentColor;min-width:92px;text-align:center}
#srch .hint{padding:14px 20px;color:#8f8aa8;font-size:13.5px}
</style>
<div id="srch" hidden role="dialog" aria-modal="true" aria-label="Buscar en el atlas"><div class="bx"><input id="srch-q" type="search" placeholder="Buscar: enfermedad, signo, fármaco, imagen…" autocomplete="off" aria-label="Buscar"><ul id="srch-r"></ul><div class="hint" id="srch-h">Escribe al menos 2 letras. Ejemplos: amoxicilina, Murphy, neumonía, riñón.</div></div></div>
<script>
(function(){const KC={'Clínica':'#ffcf80','Anatomía 3D':'#5ad1ff','Fisiopatología':'#b48cff','Signo 3D':'#ffcf80','Infección':'#9fe0b0','Semiología':'#7fd3ff','Farmacología':'#e9b949','Fármaco':'#e9b949','Estructura 3D':'#ff9fbf','Recorrido 3D':'#ff8f6b','Imagen':'#8fd3ff'};
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');let IX=null,on=0,res=[];const $s=id=>document.getElementById(id);
 const hd=document.querySelector('header');if(hd){const b=document.createElement('button');b.className='srchb';b.type='button';b.title='Buscar en el atlas (tecla /)';b.setAttribute('aria-label','Buscar en el atlas');b.textContent='🔍';
  const xp=hd.querySelector('.xp');hd.insertBefore(b,xp||null);b.onclick=open}
 function open(){$s('srch').hidden=false;$s('srch-q').value='';draw();setTimeout(()=>$s('srch-q').focus(),30);
  if(!IX)fetch('buscar.json').then(r=>r.json()).then(j=>{IX=j.map(x=>({...x,n:norm(x.t+' '+x.s)}));draw()}).catch(()=>{$s('srch-h').textContent='No se pudo cargar el índice.'})}
 function close(){$s('srch').hidden=true}
 window.atlasBuscar=open;
 function draw(){const q=norm($s('srch-q').value.trim());const ul=$s('srch-r'),h=$s('srch-h');
  if(q.length<2||!IX){ul.innerHTML='';h.hidden=false;return}
  const ws=q.split(/\s+/);res=IX.filter(x=>ws.every(w=>x.n.includes(w))).map(x=>[x,norm(x.t).startsWith(ws[0])?0:norm(x.t).includes(ws[0])?1:2]).sort((a,b)=>a[1]-b[1]).slice(0,40).map(a=>a[0]);on=0;
  h.hidden=res.length>0;if(!res.length)h.textContent='Sin resultados. Prueba con otra palabra.';
  ul.innerHTML=res.map((x,i)=>`<li><a href="${x.u}" class="${i===0?'on':''}"><i style="color:${KC[x.k]||'#cfc6ff'}">${x.k}</i><span><b>${x.t}</b><small>${x.s}</small></span></a></li>`).join('');
  ul.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{const same=a.getAttribute('href').split('#')[0]===location.pathname.split('/').pop();close();if(same)setTimeout(()=>location.reload(),0)}))}
 $s('srch-q').addEventListener('input',draw);
 $s('srch').addEventListener('click',e=>{if(e.target.id==='srch')close()});
 addEventListener('keydown',e=>{const sh=!$s('srch').hidden;
  if(!sh&&e.key==='/'&&!/input|textarea/i.test(document.activeElement.tagName)){e.preventDefault();open();return}
  if(!sh)return;if(e.key==='Escape')close();
  const as=$s('srch-r').querySelectorAll('a');if(!as.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();as[on].classList.remove('on');on=(on+(e.key==='ArrowDown'?1:as.length-1))%as.length;as[on].classList.add('on');as[on].scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'){e.preventDefault();as[on].click()}});
})();
</script>
</body>
</html>
