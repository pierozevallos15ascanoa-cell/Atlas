/* ===== 1. Síndromes pleuropulmonares (textos originales; figura = esquema) ===== */
const PMAN=[['ins','👁️ Inspección'],['pal','✋ Palpación (vibraciones vocales)'],['per','🥁 Percusión'],['aus','🩺 Auscultación'],['med','↔️ Tráquea y mediastino'],['ext','➕ Otros hallazgos']];
const PS=[
 {id:'normal',n:'Pulmón normal',e:'✅',c:'#6ff0c0',
  ins:'Tórax simétrico, expansión igual en ambos lados, FR 12–20/min.',pal:'Vibraciones vocales <b>presentes y simétricas</b> (más marcadas en el vértice derecho y entre las escápulas).',per:'<b>Sonoridad</b> (resonante) en los campos pulmonares; matidez cardiaca y hepática en su sitio.',aus:'<b>Murmullo vesicular</b> suave, inspiratorio, sin ruidos agregados; en la tráquea, ruido bronquial.',med:'Tráquea centrada.',ext:'Es tu comparación: siempre explora de forma simétrica, un lado y luego el otro a la misma altura.',
  snd:[['ves.wav','Murmullo vesicular (real)']],ej:'Sano'},
 {id:'cond',n:'Condensación (neumonía)',e:'🧱',c:'#ffb36b',
  ins:'Expansión <b>disminuida</b> del lado afectado; taquipnea; puede haber aleteo nasal.',pal:'Vibraciones vocales <b>aumentadas</b>: el pulmón sólido conduce mejor el sonido (si el bronquio está libre).',per:'<b>Matidez</b> sobre la zona consolidada.',aus:'Murmullo vesicular reemplazado por <b>soplo tubario</b>; <b>crépitos</b>; broncofonía, egofonía y pectoriloquia áfona.',med:'Tráquea centrada (no hay cambio de volumen).',ext:'Fiebre, tos con expectoración, dolor pleurítico. En la radiografía: opacidad con <b>broncograma aéreo</b>.',
  snd:[['crep_finos.wav','Crépitos finos (real)'],['crep_gruesos.wav','Crépitos gruesos (real)']],fis:'nac',img:['covid','Neumonía bilateral'],ej:'Neumonía lobar'},
 {id:'derr',n:'Derrame pleural',e:'💧',c:'#5ad1ff',
  ins:'Expansión <b>disminuida</b>; si es masivo, abombamiento del hemitórax y borramiento de los espacios intercostales.',pal:'Vibraciones vocales <b>disminuidas o abolidas</b>: el líquido aleja el pulmón de la pared.',per:'<b>Matidez</b> que se desplaza con el decúbito (si el líquido es libre), con límite superior curvo (<b>curva de Damoiseau</b>, más alta hacia la axila).',aus:'Murmullo vesicular <b>abolido</b> en la base; en el borde superior, <b>soplo pleurítico</b> (espiratorio, suave) y egofonía.',med:'Si es masivo, la tráquea se desvía <b>al lado contrario</b>.',ext:'Causas: insuficiencia cardiaca, neumonía (paraneumónico), TBC, cáncer. Se estudia el líquido (criterios de Light).',
  snd:[],img:['derrame','Derrame pleural'],img2:['eco_derrame','Derrame en ecografía'],ej:'Derrame paraneumónico'},
 {id:'ntx',n:'Neumotórax',e:'🎈',c:'#b48cff',
  ins:'Hemitórax <b>aumentado</b> de tamaño y con expansión disminuida; disnea súbita; si es a tensión: hipotensión, ingurgitación yugular.',pal:'Vibraciones vocales <b>abolidas</b>.',per:'<b>Hipersonoridad / timpanismo</b>.',aus:'Murmullo vesicular <b>abolido</b>; sin ruidos agregados.',med:'A tensión: tráquea desviada <b>al lado contrario</b> (urgencia: descompresión inmediata).',ext:'Típico en varón joven, alto y fumador (espontáneo primario) o en EPOC. Radiografía: línea pleural sin trama pulmonar por fuera.',
  snd:[],fis:'ntx',ej:'Neumotórax espontáneo'},
 {id:'atel',n:'Atelectasia (obstructiva)',e:'🫥',c:'#ff8fc7',
  ins:'Hemitórax <b>retraído</b>, espacios intercostales hundidos, expansión disminuida.',pal:'Vibraciones vocales <b>disminuidas o abolidas</b> (el bronquio está tapado).',per:'<b>Matidez</b>.',aus:'Murmullo vesicular <b>abolido o disminuido</b>.',med:'Tráquea desviada <b>hacia el lado afectado</b> (el pulmón pierde volumen y "jala"); hemidiafragma elevado.',ext:'Causas: tapón de moco (posoperatorio), tumor bronquial, cuerpo extraño en niños.',
  snd:[],img:['atelectasia','Atelectasia del lóbulo medio'],ej:'Tapón mucoso'},
 {id:'enf',n:'Hiperinsuflación (enfisema / EPOC)',e:'🛢️',c:'#e9b949',
  ins:'Tórax <b>en tonel</b>, músculos accesorios, espiración prolongada con labios fruncidos, posición de trípode.',pal:'Vibraciones vocales <b>disminuidas</b> en ambos lados.',per:'<b>Hipersonoridad</b> bilateral; matidez cardiaca y hepática reducidas; diafragmas bajos y poco móviles.',aus:'Murmullo vesicular <b>disminuido</b> bilateral, espiración prolongada; sibilancias y roncus si hay bronquitis.',med:'Tráquea centrada; la distancia cricoides–esternón se acorta.',ext:'Fumador crónico. Espirometría: VEF₁/CVF &lt; 0,70 después del broncodilatador.',
  snd:[['sibilancias.wav','Sibilancias (real)'],['roncus.wav','Roncus (real)']],fis:'epoc',ej:'EPOC'},
 {id:'fib',n:'Fibrosis pulmonar (intersticial)',e:'🕸️',c:'#9fe0b0',
  ins:'Expansión <b>disminuida</b> en ambos lados, respiración rápida y superficial; <b>acropaquia</b> (dedos en palillo de tambor).',pal:'Vibraciones vocales normales o algo aumentadas.',per:'Normal o submate en las bases.',aus:'<b>Crépitos finos "tipo velcro"</b> al final de la inspiración, en ambas bases.',med:'Tráquea centrada (si es asimétrica, se desvía hacia el lado más fibrótico).',ext:'Fibrosis pulmonar idiopática, por amiodarona o metotrexato, asbestosis, enfermedades del tejido conectivo.',
  snd:[['crep_finos.wav','Crépitos finos (real)']],ej:'Fibrosis idiopática'}
];
/* figura esquemática del tórax: el paciente mira de frente (su derecha a tu izquierda) */
function chestSVG(id){const sh={derr:14,ntx:20,atel:-14}[id]||0;const cx=200+sh;
 const lungR=(s=1,dy=0)=>`<path d="M${185+sh} 70 C150 58 92 88 80 165 C72 228 78 ${282+dy} 86 ${306+dy} Q132 ${288+dy} ${178+sh} ${296+dy} C${184+sh} 220 ${182+sh} 130 ${185+sh} 70Z" transform="translate(${172+sh} 170) scale(${s}) translate(${-172-sh} -170)"/>`;
 const lungL=(s=1,dy=0)=>`<path d="M${215+sh} 70 C250 58 308 88 320 165 C328 228 322 ${282+dy} 314 ${306+dy} Q272 ${292+dy} ${250+sh} ${298+dy} C${238+sh} 262 ${222+sh} 240 ${220+sh} 200 C${218+sh} 150 ${216+sh} 110 ${215+sh} 70Z" transform="translate(${228+sh} 170) scale(${s}) translate(${-228-sh} -170)"/>`;
 const big=id==='enf'?1.08:id==='fib'?.93:1,dyR=id==='atel'?-34:id==='enf'?18:0,dyL=id==='enf'?18:0;
 let b=`<defs><clipPath id="cR">${lungR(big,dyR)}</clipPath><clipPath id="cL">${lungL(big,dyL)}</clipPath><pattern id="ret" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 5h10M5 0v10" stroke="#e9d9ff" stroke-width=".9" opacity=".55"/></pattern><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3a66"/><stop offset="1" stop-color="#1c2547"/></linearGradient></defs>`;
 // pared torácica y costillas
 b+=`<path d="M200 22 C120 24 52 70 44 170 C40 240 48 300 60 334 L340 334 C352 300 360 240 356 170 C348 70 280 24 200 22Z" fill="none" stroke="#5c5878" stroke-width="2"/>`;
 for(let k=0;k<7;k++){const y=74+k*34;b+=`<path d="M${196} ${y} C150 ${y-12} 86 ${y+4} 62 ${y+40}" fill="none" stroke="#4a4662" stroke-width="3" opacity=".5"/><path d="M${204} ${y} C250 ${y-12} 314 ${y+4} 338 ${y+40}" fill="none" stroke="#4a4662" stroke-width="3" opacity=".5"/>`}
 // pulmones
 const fillR=id==='ntx'?'none':'url(#lg)';
 if(id==='ntx'){b+=`<g fill="#0d0c16" stroke="#8f86b8" stroke-dasharray="4 4">${lungR(1)}</g><g fill="url(#lg)" stroke="#9fb0ff" stroke-width="1.5">${lungR(.55)}</g><text x="106" y="200" fill="#d7ccff" font-size="12">aire sin trama</text>`}
 else b+=`<g fill="${fillR}" stroke="#7f95e8" stroke-width="1.5">${lungR(big,dyR)}</g>`;
 b+=`<g fill="url(#lg)" stroke="#7f95e8" stroke-width="1.5">${lungL(big,dyL)}</g>`;
 // vasos/bronquios normales (trama)
 const tree=(x,y,dir)=>{let t='';[[-.9,90],[-.45,110],[.05,120],[.5,100],[.9,80]].forEach(([a,l])=>{const x2=x+dir*Math.cos(a)*l*.9,y2=y+Math.sin(a)*l+40;t+=`<path d="M${x} ${y} Q${(x+x2)/2} ${(y+y2)/2-10} ${x2} ${y2}" stroke="#a9b8ff" stroke-width="1.6" fill="none" opacity=".35"/>`});return t};
 if(id!=='ntx')b+=`<g clip-path="url(#cR)">${tree(172+sh,150,-1)}</g>`;else b+=`<g>${tree(172+sh,155,-.45)}</g>`;
 b+=`<g clip-path="url(#cL)">${tree(228+sh,150,1)}</g>`;
 // patología
 if(id==='cond')b+=`<g clip-path="url(#cR)"><rect x="60" y="190" width="140" height="140" fill="#f3e9da" opacity=".72"/><path d="M150 196 L124 232 L100 270 M124 232 L132 270 M134 218 L90 230" stroke="#2b3a66" stroke-width="4" fill="none" stroke-linecap="round"/></g><text x="74" y="186" fill="#ffd9a8" font-size="12">consolidación</text><text x="70" y="292" fill="#1b1430" font-size="11.5" font-weight="700">broncograma aéreo</text>`;
 if(id==='derr')b+=`<path clip-path="url(#cR)" d="M58 ${330} L58 222 Q100 232 138 262 Q160 280 ${180+sh} 300 L${180+sh} 330Z" fill="#7fd3ff" opacity=".7"/><text x="66" y="214" fill="#bfeeff" font-size="12">curva de Damoiseau</text>`;
 if(id==='atel')b+=`<g clip-path="url(#cR)"><path d="M${172+sh} 150 L70 200 L84 ${262} Z" fill="#f3e9da" opacity=".7"/></g><text x="66" y="240" fill="#ffd0e8" font-size="12">lóbulo colapsado</text>`;
 if(id==='fib')b+=`<g clip-path="url(#cR)"><rect x="60" y="210" width="140" height="120" fill="url(#ret)"/></g><g clip-path="url(#cL)"><rect x="200" y="210" width="140" height="120" fill="url(#ret)"/></g><text x="148" y="326" fill="#c9ffe0" font-size="12" font-weight="700">reticulado en las bases</text>`;
 // corazón y diafragma
 const hw=id==='enf'?.8:1;b+=`<path d="M${cx+4} 168 C${cx+80*hw} 160 ${cx+94*hw} 250 ${cx+72*hw} 292 C${cx+30} 306 ${cx-14} 302 ${cx-20} 282 C${cx-26} 240 ${cx-18} 190 ${cx+4} 168Z" fill="#7a2a3c" opacity=".75" stroke="#ff7a8a"/>`;
 if(id!=='derr')b+=`<path d="M62 ${306+dyR} Q120 ${(id==='enf'?300:270)+dyR} 190 ${300+dyR}" stroke="#d8c7a0" stroke-width="2.5" fill="none"/>`;b+=`<path d="M210 ${308+dyL} Q280 ${(id==='enf'?304:282)+dyL} 338 ${308+dyL}" stroke="#d8c7a0" stroke-width="2.5" fill="none"/>`;
 // tráquea
 b+=`<path d="M200 6 L200 60 Q${cx} 100 ${cx} 118 M${cx} 118 Q${cx-14} 132 ${172+sh} 150 M${cx} 118 Q${cx+14} 132 ${228+sh} 150" stroke="#cfe3ff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".85"/>`;
 if(sh)b+=`<path d="M200 40 L${200+sh*1.8} 40" stroke="#ffd27a" stroke-width="2.5" marker-end="url(#ar)"/><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ffd27a"/></marker></defs><text x="${sh>0?212:120}" y="34" fill="#ffd27a" font-size="12">${sh>0?'se desvía al lado contrario':'jalada hacia el lado afectado'}</text>`;
 b+=`<text x="40" y="354" fill="#9a96ad" font-size="11">derecha del paciente</text><text x="250" y="354" fill="#9a96ad" font-size="11">izquierda del paciente</text>`;
 return sv(400,360,b)}
let PSel='cond',PHl=null;
function pleuroView(el,sub){sub=sub||'sind';el.innerHTML=`<div class="sub" id="psub"></div><div id="pbody"></div>`;
 subnav($('psub'),[['sind','🫁 Por síndrome'],['tabla','📋 Tabla comparativa'],['reto','🎮 Reto: ¿qué síndrome es?']],sub,k=>{setHash('pleuro/'+k);pleuroView(el,k)});
 const B=$('pbody');
 if(sub==='tabla'){const sym=t=>t.replace(/<b>(aumentad[ao]s?|abolid[ao]s?|disminuid[ao]s?|Matidez|Hipersonoridad[^<]*|retraído|aumentado)<\/b>/gi,(m,w)=>`<b class="${/aument/i.test(w)?'up':/hiperson/i.test(w)?'up':'dn'}">${w}</b>`);
  B.innerHTML=`<div class="pan glass"><h2>Los síndromes lado a lado</h2><p>Lo que más preguntan: <b>vibraciones vocales</b> (aumentadas solo en la condensación), <b>percusión</b> (mate o hipersonora) y hacia dónde va la <b>tráquea</b>.</p><div class="tw"><table class="tb"><tr><th>Síndrome</th>${PMAN.slice(0,5).map(m=>`<th>${m[1]}</th>`).join('')}</tr>${PS.map(s=>`<tr><td>${s.e} ${s.n}</td>${PMAN.slice(0,5).map(m=>`<td>${sym(s[m[0]])}</td>`).join('')}</tr>`).join('')}</table></div>
  <h3>Truco para recordarlo</h3><div class="res n"><b>Más sólido = más vibración</b>Condensación: el pulmón lleno de exudado conduce la voz → vibraciones ↑. Todo lo que pone aire o líquido entre el pulmón y la mano (derrame, neumotórax) o tapa el bronquio (atelectasia) → vibraciones ↓.</div><div class="res p"><b>La tráquea</b>Se va <b>lejos</b> de lo que empuja (derrame masivo, neumotórax a tensión) y <b>hacia</b> lo que jala (atelectasia, fibrosis asimétrica, neumonectomía).</div></div>`;return}
 if(sub==='reto'){const qs=[];PS.filter(s=>s.id!=='normal').forEach(s=>{const others=PS.filter(o=>o.id!==s.id&&o.id!=='normal').map(o=>o.n);
   qs.push({q:`Vibraciones vocales: ${s.pal.replace(/<[^>]+>/g,'').split('.')[0].toLowerCase().replace(/^vibraciones vocales /,'')}. Percusión: ${s.per.replace(/<[^>]+>/g,'').split('.')[0].toLowerCase()}. Auscultación: ${s.aus.replace(/<[^>]+>/g,'').split(';')[0].toLowerCase()}. ¿Qué síndrome es?`,o:[s.n,...atlasParecidos(s.n,others)],x:`${s.n}: ${s.med.replace(/<[^>]+>/g,'')}`});
   qs.push({q:`${s.ins.replace(/<[^>]+>/g,'')} Tráquea y mediastino: ${s.med.replace(/<[^>]+>/g,'').toLowerCase()} ¿Qué síndrome sospechas?`,o:[s.n,...atlasParecidos(s.n,others)],x:s.ext.replace(/<[^>]+>/g,'')})});
  qs.push({q:'Varón de 70 años, fumador, con fiebre y tos. En la base derecha: matidez, vibraciones vocales <b>aumentadas</b> y soplo tubario. ¿Síndrome?',o:['Condensación','Derrame pleural','Atelectasia','Neumotórax'],x:'Vibraciones aumentadas + matidez + soplo tubario = condensación (neumonía).'},
   {q:'Mujer con insuficiencia cardiaca: matidez en ambas bases que cambia con el decúbito y murmullo abolido. ¿Síndrome?',o:['Derrame pleural bilateral','Condensación bilateral','Fibrosis pulmonar','Hiperinsuflación'],x:'La matidez que se desplaza es líquido libre: derrame (trasudado por IC).'},
   {q:'Posoperatorio de abdomen, día 2: fiebre baja, matidez en la base derecha, murmullo abolido y la tráquea desviada a la <b>derecha</b>. ¿Síndrome?',o:['Atelectasia','Derrame pleural masivo','Neumotórax a tensión','Condensación'],x:'Tráquea hacia el lado mate = pérdida de volumen: atelectasia (tapón de moco).'},
   {q:'¿Qué hallazgo distingue mejor una condensación de un derrame pleural?',o:['Las vibraciones vocales (aumentadas en la condensación, abolidas en el derrame)','La matidez a la percusión','La disminución de la expansión','La fiebre'],x:'Ambos son mates; las vibraciones vocales los separan.'});
  quiz(B,qs,'cl_pleuro','Reto: síndromes pleuropulmonares',8,()=>{setHash('pleuro/sind');pleuroView(el,'sind')});return}
 const s=PS.find(x=>x.id===PSel)||PS[1];
 B.innerHTML=`<div class="nav2" style="margin:0 0 12px;flex-wrap:wrap"><span style="color:var(--mute);font-size:14px">Síndrome:</span><span id="ppick"></span><span class="sp"></span><button class="chip" id="pprev"title="Anterior" aria-label="Anterior">←</button><button class="chip" id="pnext"title="Siguiente" aria-label="Siguiente">→</button></div>
 <div class="g2"><div class="pan glass"><div class="kick">Síndrome pleuropulmonar <span class="tagE">esquema</span></div><h2>${s.e} ${s.n}</h2>${chestSVG(s.id)}
  <p style="font-size:13px;color:var(--mute);margin-top:8px">Vista de frente, como en una radiografía PA: la derecha del paciente queda a tu izquierda. Toca una maniobra para resaltarla.</p>
  ${s.snd.length?`<h3>Escucha</h3>${s.snd.map(([f,t])=>`<button class="chip" data-snd="${f}">▶ ${t}</button>`).join(' ')}<p style="font-size:12.5px;color:var(--mute);margin-top:6px">Grabaciones reales pediátricas (SPRSound, CC BY 4.0).</p>`:''}</div>
 <div class="pan glass">${PMAN.map(([k,t],i)=>`<div class="mrow${PHl===k?' hl':''}" style="--i:${i}" data-m="${k}"><b>${t}</b><span>${s[k]}</span></div>`).join('')}
  <div style="margin-top:10px"><a class="lnk2" href="semiologia.html#torax">Practicar en el maniquí 3D →</a>${s.fis?`<a class="lnk2" href="fisiopatologia.html#${s.fis}">Misión de Fisiopatología →</a>`:''}${s.img?`<a class="lnk2" href="imagenes.html#${s.img[0]}">Radiografía real: ${s.img[1]} →</a>`:''}${s.img2?`<a class="lnk2" href="imagenes.html#${s.img2[0]}">${s.img2[1]} →</a>`:''}</div></div></div>`;
 {const go=id=>{PSel=id;pleuroView(el,'sind')},ix=PS.indexOf(s);$('ppick').appendChild(ddMenu(s.id,[[null,PS.map(x=>[x.id,x.e+' '+x.n])]],go));$('pprev').onclick=()=>go(PS[(ix+PS.length-1)%PS.length].id);$('pnext').onclick=()=>go(PS[(ix+1)%PS.length].id)}
 B.querySelectorAll('[data-snd]').forEach(b=>b.onclick=()=>play(b.dataset.snd));
 B.querySelectorAll('.mrow').forEach(r=>r.onclick=()=>{PHl=PHl===r.dataset.m?null:r.dataset.m;B.querySelectorAll('.mrow').forEach(x=>x.classList.toggle('hl',x.dataset.m===PHl))})}
MOD.push({id:'pleuro',ico:'🫁',n:'Síndromes pleuropulmonares',build:pleuroView});
