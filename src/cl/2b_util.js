/* ===== utilidades de Clínica ===== */
const MOD=[];
const sv=(w,h,body,cls='fig')=>`<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`;
const SND={};function play(f){try{Object.values(SND).forEach(a=>a.pause());const a=SND[f]||(SND[f]=new Audio('snd/'+f));a.currentTime=0;a.play()}catch(_){}}
/* reto genérico: qs=[{q,o:[correcta,...],x}] · key para la mejor marca */
function quiz(el,qs,key,title,n=8,onDone){const Q=shuf(qs).slice(0,n).map(q=>({...q,ops:shuf(q.o.map((t,i)=>({t,ok:i===0})))}));let i=0,ok=0,res=[];
 function draw(){if(i>=Q.length){const p=ok/Q.length,st=stars(p);const prev=PT.best[key]||0;if(st>prev){PT.best[key]=st;save()}
   el.innerHTML=`<div class="pan glass q"><div class="kick">${esc(title)}</div><h2>${ok} de ${Q.length} correctas</h2><p style="font-size:26px;color:var(--gold);margin:6px 0">${starStr(st)}</p><p>${p>=.9?'¡Excelente! Así se responde en el pase de visita.':p>=.6?'Bien: repasa las que fallaste.':'Vuelve a leer la teoría y reinténtalo.'}</p>${res.filter(r=>!r.ok).map(r=>`<div class="res p"><b>Repasa</b>${r.q}<br><span style="color:var(--mute)">${r.x||''}</span></div>`).join('')}<div class="nav2"><button class="btn" id="qz-a">↻ Otra ronda</button><span class="sp"></span>${onDone?'<button class="btn ghost" id="qz-b">← Volver</button>':''}</div></div>`;
   $('qz-a').onclick=()=>quiz(el,qs,key,title,n,onDone);if(onDone)$('qz-b').onclick=onDone;return}
  const q=Q[i];el.innerHTML=`<div class="pan glass q"><div class="kick">${esc(title)} · ${i+1}/${Q.length}</div><div class="rbar">${Q.map((_,j)=>`<s class="${j<i?(res[j].ok?'ok':'bad'):j===i?'cur':''}"></s>`).join('')}</div><p style="font-size:17px">${q.q}</p><div class="opts">${q.ops.map((o,j)=>`<button data-j="${j}">${o.t}</button>`).join('')}</div><div id="qz-x"></div></div>`;
  if(q.after)q.after(el);el.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{if(el.querySelector('.opts button.ok'))return;const o=q.ops[+b.dataset.j];
   el.querySelectorAll('.opts button').forEach((c,j)=>{if(q.ops[j].ok)c.classList.add('ok')});if(!o.ok)b.classList.add('bad');else{ok++;award(5,b)}
   res.push({ok:o.ok,q:q.q,x:q.x});$('qz-x').innerHTML=`<div class="res ${o.ok?'n':'p'}" style="margin-top:12px"><b>${o.ok?'Correcto':'No exactamente'}</b>${q.x||''}</div><div class="nav2"><span class="sp"></span><button class="btn" id="qz-n">${i+1<Q.length?'Siguiente →':'Ver resultado'}</button></div>`;$('qz-n').onclick=()=>{i++;draw()};$('qz-n').focus()})}
 draw()}
function subnav(el,items,cur,on){el.innerHTML=items.map(([k,t])=>`<button data-k="${k}" aria-current="${k===cur}" class="${k==='reto'?'reto':''}">${t}</button>`).join('');el.querySelectorAll('button').forEach(b=>b.onclick=()=>on(b.dataset.k))}
function setHash(h){try{history.replaceState(null,'','#'+h)}catch(_){}}
