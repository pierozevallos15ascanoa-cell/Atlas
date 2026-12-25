/* ===== app: inicio con tarjetas, barra con desplegables y rutas (#<módulo>/<subvista>) ===== */
let CUR=null;
const MDESC={rxt:'Lectura sistemática sobre placas reales y 22 casos para leer',guardia:'Goteos, dosis pediátricas, líquidos, sodio y potasio',pleuro:'Condensación, derrame, neumotórax, atelectasia… lado a lado',lab:'Hemograma, electrolitos, hígado, riñón y gasometría paso a paso',ecg:'Lectura en 8 pasos y 25 trazados de 12 derivaciones',neuro:'Pares craneales, fuerza, reflejos, Glasgow y pupilas',ddx:'Dolor torácico, abdomen agudo, disnea, fiebre, cefalea, síncope',vitales:'Signos vitales por edad y valores de laboratorio',pase:'Nota SOAP, presentación oral y pase de visita',casos:'Un paciente de principio a fin: preguntas, examen, exámenes y tratamiento',ecoe:'Simulador 3D: entra a los consultorios y resuelve cada estación'};
const MKEY={pleuro:'cl_pleuro',lab:'cl_lab',ecg:'cl_ecg',neuro:'cl_neuro',ddx:'cl_ddx',vitales:'cl_vit',pase:'cl_pase_0',casos:'cl_caso_cole',ecoe:'cl_ecoe',guardia:'cl_guardia',rxt:'cl_rxt'};
function barUI(){const t=$('tabs');t.innerHTML='';$('subslot').innerHTML='';const h=document.createElement('button');h.className='home';h.innerHTML='📋 Clínica';h.onclick=()=>home();t.appendChild(h);
 if(CUR){t.insertAdjacentHTML('beforeend','<span class="sep">›</span>');t.appendChild(ddMenu(CUR,[[null,MOD.map(m=>[m.id,m.ico+' '+m.n,MDESC[m.id]])]],id=>openMod(id)))}}
function anim(v){v.innerHTML='';v.style.animation='none';void v.offsetWidth;v.style.animation='rise .35s both'}
function home(){CUR=null;barUI();setHash('');const v=$('view');anim(v);
 v.innerHTML=`<div class="chero"><div class="kick">Introducción a la clínica</div><h1>¿Qué te pueden preguntar hoy?</h1><p>Elige un tema. Dentro, cambia de sección con el menú de arriba y pon a prueba lo aprendido con el reto.</p></div><div class="mgrid">${MOD.map((m,i)=>`<button class="mcard" style="--i:${i}" data-m="${m.id}"><span class="e">${m.ico}</span><span><b>${m.n}</b><small>${MDESC[m.id]}</small><span class="s">${starStr(PT.best[MKEY[m.id]]||0)}</span></span></button>`).join('')}</div>`;
 v.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>openMod(b.dataset.m));scrollTo({top:0})}
function openMod(id,sub){const m=MOD.find(x=>x.id===id)||MOD[0];CUR=m.id;barUI();setHash(m.id+(sub?'/'+sub:''));const v=$('view');anim(v);m.build(v,sub);if(!sub)scrollTo({top:0})}
function setHash(h){try{history.replaceState(null,'',h?'#'+h:location.pathname)}catch(_){}}
xpUI();
{const [a,b]=decodeURIComponent(location.hash.slice(1)).split('/');if(a&&MOD.some(m=>m.id===a))openMod(a,b);else home()}
