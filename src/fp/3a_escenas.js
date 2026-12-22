/* ===== escenas: unidad 1 y 2 ===== */
const SC={};
const B=(grp,val,txt,def)=>`<button class="chip" data-b="${grp}" data-val="${val}"${def?' data-def':''}>${txt}</button>`;
const G=(lbl,inner)=>`<div class="grp"><span>${lbl}</span>${inner}</div>`;
const SL=(k,lbl,min,max,step,val)=>`<label>${lbl} <input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${val}"><output data-o="${k}"></output></label>`;

/* 1. Interacción fármaco–receptor: ocupación y curva dosis–respuesta */
SC.receptor={anim:true,tag:'esquema · modelo de Emax',
 ctl:G('Situación',B('tp','full','Agonista completo',1)+B('tp','par','Agonista parcial')+B('tp','comp','+ antagonista competitivo')+B('tp','nc','+ antagonista no competitivo'))+SL('c','Dosis',-3,3,.05,0),
 fmt:(k,v)=>'×'+(Math.pow(10,v)).toPrecision(2).replace('.',','),
 model(tp,c){const C=Math.pow(10,c);if(tp==='par')return{E:.5*C/(1+C),occ:C/(1+C)};if(tp==='comp')return{E:C/(11+C),occ:C/(11+C),ant:10/(11+C)};if(tp==='nc')return{E:.4*C/(1+C),occ:C/(1+C),ant:.6};return{E:C/(1+C),occ:C/(1+C)}},
 bg(){let s=MEM(20,380,300,{th:38});s+=T(200,40,'Membrana celular con receptores',{fs:14,c:'#a9a4c0'});
  s+=AXES(450,60,310,270,'Dosis (escala logarítmica)','Efecto (% del máximo)');
  for(let i=0;i<=4;i++)s+=T(442,330-270*i/4+4,i*25,{fs:11,c:'#8f8aa8',a:'end'});
  s+=T(450+310*.5,348,'EC50',{fs:11,c:'#8f8aa8'});return s},
 draw(x){const tp=x.v.tp||'full',c=x.v.c??0,m=this.model(tp,c),t=x.t;let s='';
  const RX=[50,105,160,215,270,325],nOcc=Math.round(m.occ*6),nAnt=Math.round((m.ant||0)*6);
  RX.forEach((rx,i)=>{const on=i<nOcc,an=!on&&i<nOcc+nAnt&&tp==='comp',nc=tp==='nc'&&i%5!==4;
   s+=P(`M${rx-14} 330 Q${rx-16} 300 ${rx-12} 270 L${rx-8} 262 L${rx+8} 262 L${rx+12} 270 Q${rx+16} 300 ${rx+14} 330 Z`,'url(#gRec)','#bff0ff',{w:1});
   s+=P(`M${rx-8} 262 Q${rx} 252 ${rx+8} 262`,'none','#0b1630',{w:3});
   if(on)s+=HEX(rx,248+Math.sin(t*3+i)*1.2,10);
   if(an)s+=RR(rx-9,239,18,18,5,'#ff7a8a',{s:'#ffd0d6',f:1});
   if(nc)s+=C(rx+16,300,7,'#ff7a8a',{s:'#ffd0d6',f:1});
   const act=on?(tp==='par'?.5:tp==='nc'&&nc?0:1):0;
   if(act)s+=C(rx,348,10+8*act,'#5ad1ff',{op:.25+.35*act*(0.6+0.4*Math.sin(t*5+i)),f:1})});
  const free=Math.round(clamp((c+3)/6)*10);for(let i=0;i<free;i++){const fx=40+((i*73+t*14*(i%3+1))%320),fy=95+((i*47)%120)+Math.sin(t*1.5+i)*10;s+=HEX(fx,fy,8,'#e9b949',{op:.85})}
  if(tp==='comp')for(let i=0;i<4;i++)s+=RR(60+i*80+Math.sin(t+i)*12,170+Math.cos(t*1.3+i)*14,15,15,4,'#ff7a8a',{op:.85});
  s+=TAG(200,410,`Receptores ocupados por el agonista: ${Math.round(m.occ*100)} %`,'#5ad1ff');
  s+=TAG(200,446,`Respuesta de la célula: ${Math.round(m.E*100)} % del máximo`,'#e9b949');
  const X=v=>450+310*(v+3)/6,Y=e=>330-270*e;
  s+=P(curve(v=>{const C=Math.pow(10,v);return C/(1+C)},-3,3,80,X,Y),'none','rgba(233,185,73,.35)',{w:2,d:'6 6'});
  if(tp!=='full')s+=P(curve(v=>this.model(tp,v).E,-3,3,80,X,Y),'none','#5ad1ff',{w:3,f:1});
  else s+=P(curve(v=>this.model(tp,v).E,-3,3,80,X,Y),'none','#e9b949',{w:3,f:1});
  s+=L(X(c),330,X(c),Y(m.E),'rgba(255,255,255,.3)',{w:1,d:'3 4'})+C(X(c),Y(m.E),7,'#fff',{f:1});
  s+=T(760,80,tp==='full'?'':'– – agonista completo',{fs:12,c:'#e9b949',a:'end'});
  return s},
 cap(x){const tp=x.v.tp||'full';return {full:'<b>Agonista completo</b>: se une al receptor y lo activa por completo. Mientras más dosis, más receptores ocupados y más efecto, hasta un techo (<b>Emax</b>). La <b>EC50</b> es la concentración que da la mitad del efecto máximo: mide la <b>potencia</b>.',
  par:'<b>Agonista parcial</b>: ocupa los mismos receptores pero los activa a medias. Aun con el 100 % ocupado no llega al techo del agonista completo: tiene menor <b>eficacia</b> (ej.: buprenorfina en el receptor μ, aripiprazol en D2).',
  comp:'<b>Antagonista competitivo</b> (ej.: naloxona, atropina, propranolol): compite por el mismo sitio. La curva se corre a la <b>derecha</b> (hace falta más agonista), pero con dosis altas se recupera el mismo efecto máximo: es <b>reversible y superable</b>.',
  nc:'<b>Antagonista no competitivo</b> (se une en otro sitio o de forma irreversible, ej.: fenoxibenzamina): baja el <b>efecto máximo</b> y por más agonista que se agregue no se recupera.'}[tp]}};

/* 2. Metabolismo de los fármacos */
SC.metab={tag:'esquema',
 ctl:G('Situación',B('mod','n','Normal',1)+B('mod','ind','Con inductor (rifampicina)')+B('mod','inh','Con inhibidor (ketoconazol)')),
 steps:[['Llega el fármaco','El fármaco <b>lipofílico</b> llega al hepatocito por la sangre del sinusoide. Si es muy liposoluble, el riñón lo reabsorbe: primero hay que volverlo hidrosoluble.',7],
  ['Fase I: oxidación (CYP450)','En el retículo endoplásmico, las enzimas del <b>citocromo P450</b> (sobre todo CYP3A4, 2D6, 2C9) agregan o exponen un grupo polar (–OH). Otras reacciones de fase I: reducción e hidrólisis. El producto puede ser inactivo, activo o tóxico.',9],
  ['Fase II: conjugación','Se une una molécula grande y polar: <b>ácido glucurónico</b> (la más común), sulfato, glutatión, acetilo. El conjugado es <b>hidrosoluble</b> y casi siempre inactivo.',8],
  ['Excreción','Los conjugados salen por la <b>bilis</b> (y pueden reabsorberse: circulación enterohepática) o vuelven a la sangre para eliminarse por el <b>riñón</b>.',8],
  ['Inductores e inhibidores','Un <b>inductor</b> fabrica más CYP: el fármaco se elimina más rápido y baja su nivel (falla terapéutica). Un <b>inhibidor</b> frena la enzima: el fármaco se acumula (toxicidad). Toca los botones de arriba para compararlo.',10]],
 bg(){let s='';s+=P('M40 40 Q70 235 40 430 L120 430 Q150 235 120 40 Z','rgba(200,40,60,.22)','rgba(255,110,130,.5)',{w:1.5});s+=T(80,30,'Sinusoide (sangre)',{fs:12,c:'#ff9fb0'});
  s+=P('M190 70 Q400 40 610 70 Q650 235 610 400 Q400 430 190 400 Q160 235 190 70 Z','url(#gHep)','rgba(255,170,190,.45)',{w:2});
  s+=C(470,300,46,'rgba(140,90,200,.35)',{s:'rgba(200,170,255,.5)'})+T(470,305,'Núcleo',{fs:12,c:'#cdb8ff'});
  for(let i=0;i<4;i++)s+=P(`M250 ${120+i*22} q20 -10 40 0 t40 0 t40 0 t40 0`,'none','rgba(255,200,120,.45)',{w:3});
  s+=T(330,105,'Retículo endoplásmico',{fs:12,c:'#ffd7a0'});
  s+=P('M640 160 Q700 160 720 120 L760 120','none','rgba(120,230,150,.6)',{w:10});s+=T(735,105,'Bilis',{fs:12,c:'#9df0b0'});
  s+=P('M150 380 Q220 445 330 445 L560 445','none','rgba(255,120,140,.25)',{w:8});s+=T(566,449,'→ riñón',{fs:12,c:'#ff9fb0',a:'start'});return s},
 draw(x){const k=x.k,u=ease(x.u),md=x.v.mod||'n',t=x.t;let s='';
  const nC=md==='ind'?7:md==='inh'?3:4;for(let i=0;i<nC;i++){const cx=262+i*(150/Math.max(1,nC-1)),cy=196;s+=C(cx,cy,11,'#ffb347',{s:'#ffe2b0',op:.95})+T(cx,cy+4,'P450',{fs:7.5,c:'#3a2000',w:700});if(md==='inh')s+=L(cx-8,cy-8,cx+8,cy+8,'#ff4d6d',{w:3})+L(cx+8,cy-8,cx-8,cy+8,'#ff4d6d',{w:3})}
  s+=T(335,232,md==='ind'?'Más enzimas CYP (inducción)':md==='inh'?'Enzimas CYP bloqueadas':'Enzimas CYP450',{fs:12,c:md==='inh'?'#ff8fa0':'#ffd7a0'});
  const sp=md==='ind'?1.25:md==='inh'?.55:1;
  let p;if(k===0)p=ptOn([[80,120],[180,200],[250,250]],u);else if(k===1)p=ptOn([[250,250],[330,215]],Math.min(1,u*1.3*sp));else if(k===2)p=ptOn([[330,215],[420,300]],u);else if(k===3)p=null;else p=[330,215];
  if(p){s+=HEX(p[0],p[1],13);if(k>=1&&(k>1||u*sp>.6))s+=C(p[0]+15,p[1]-10,7,'#ff6b6b',{s:'#ffd0d0'})+T(p[0]+15,p[1]-7.5,'OH',{fs:7,c:'#fff',w:700});
   if(k>=2&&u>.5)s+=P(`M${p[0]-26} ${p[1]+4} q-10 -18 6 -22 q14 -2 12 16 q-2 14 -18 6z`,'#9b7bff','#e0d4ff',{w:1,f:1})}
  if(k===3){const a=ptOn([[420,300],[600,180],[700,140],[760,120]],u),b=ptOn([[420,300],[300,380],[200,420],[150,400]],u);
   [a,b].forEach(q=>{s+=HEX(q[0],q[1],11)+P(`M${q[0]-22} ${q[1]+4} q-8 -15 5 -18 q12 -2 10 13 q-2 12 -15 5z`,'#9b7bff','#e0d4ff',{w:1})})}
  if(k===4){s+=TAG(240,300,'Inductores: rifampicina, carbamazepina, fenitoína,','#6ff0c0',{fs:12})+TAG(240,326,'fenobarbital, alcohol crónico, hierba de San Juan','#6ff0c0',{fs:12});
   s+=TAG(240,362,'Inhibidores: ketoconazol, fluconazol, claritromicina,','#ff7a8a',{fs:12})+TAG(240,388,'ritonavir, cimetidina, jugo de toronja','#ff7a8a',{fs:12})}
  const lv=md==='ind'?.3:md==='inh'?.95:.6;s+=T(690,300,'Nivel en sangre',{fs:12,c:'#a9a4c0'});s+=RR(665,312,50,110,10,'rgba(255,255,255,.06)',{s:'rgba(255,255,255,.15)',sw:1});
  s+=RR(665,312+110*(1-lv),50,110*lv,10,md==='inh'?'#ff7a8a':md==='ind'?'#6ff0c0':'#e9b949',{f:1,op:.85});
  s+=T(690,438-0,md==='inh'?'↑ toxicidad':md==='ind'?'↓ efecto':'en rango',{fs:12,c:'#fff'});
  if(md!=='n')s+=T(690,295-12,'',{});return s}};

/* 3. Farmacología clínica: ventana terapéutica y fases */
SC.clinica={views:[['vt','Ventana terapéutica'],['fases','Fases de un fármaco nuevo']],tag:'esquema',
 ctl:x=>x.view==='vt'?G('Fármaco',B('m','amp','Margen amplio (amoxicilina)',1)+B('m','est','Margen estrecho (digoxina, litio)'))+SL('d','Dosis',0,100,1,40):'',
 fmt:(k,v)=>v+' %',anim:false,
 steps:x=>x.view==='fases'?[['Fase preclínica','Laboratorio y animales: mecanismo, farmacocinética, toxicidad, dosis inicial segura. La mayoría de moléculas se descarta aquí.',8],
  ['Fase I','Primera vez en humanos: <b>20–100 voluntarios sanos</b> (o pacientes en oncología). Objetivo: <b>seguridad</b>, tolerancia y farmacocinética.',8],
  ['Fase II','<b>100–300 pacientes</b> con la enfermedad. Objetivo: <b>eficacia</b> preliminar y dosis óptima.',8],
  ['Fase III','<b>Miles de pacientes</b>, ensayos controlados y aleatorizados frente a placebo o al tratamiento estándar. Confirma eficacia y seguridad: con esto se pide el <b>registro</b> (en Perú, DIGEMID).',9],
  ['Fase IV (farmacovigilancia)','Después de la comercialización, en la población real: aparecen las reacciones adversas raras. Se notifican al sistema de farmacovigilancia.',9]]:null,
 draw(x){let s='';if(x.view==='fases'){const k=x.k,u=x.u,N=['Preclínica','Fase I','Fase II','Fase III','Fase IV'],sub=['Animales','20–100 sanos','100–300 pacientes','Miles de pacientes','Población real'];
   N.forEach((n,i)=>{const cx=90+i*155,on=i===k,dn=i<k;s+=C(cx,190,on?44:36,on?'rgba(233,185,73,.25)':dn?'rgba(111,240,192,.15)':'rgba(255,255,255,.04)',{s:on?'#e9b949':dn?'#6ff0c0':'rgba(255,255,255,.2)',sw:2,f:on});
    s+=T(cx,186,n,{fs:on?15:13,c:on?'#fff':'#bdb8d2',w:600})+T(cx,205,sub[i],{fs:9.5,c:'#a9a4c0'});if(i<4)s+=L(cx+46,190,cx+108,190,dn?'#6ff0c0':'rgba(255,255,255,.2)',{w:2,m:1})});
   const pts=Array.from({length:40},(_,i)=>i);const alive=[40,16,8,3,1][k];
   pts.forEach(i=>{const a=i<alive;s+=C(80+(i%20)*33,300+(i/20|0)*30,7,a?'#e9b949':'rgba(255,255,255,.08)',{op:a?.9:.5})});
   s+=T(400,375,k<4?`De cada 40 moléculas que entran, siguen ${alive}`:'Llega 1 de cada ~40 (aprox.): se vigila en toda la población',{fs:13,c:'#d4d0e2'});
   s+=T(400,410,'(proporción ilustrativa)',{fs:11,c:'#8f8aa8'});return s}
  const amp=(x.v.m||'amp')==='amp',d=x.v.d??40,X=v=>90+620*v/100,Y=e=>360-280*e;
  const de50=30,dt50=amp?95:42,sig=(v,c50)=>1/(1+Math.exp(-(v-c50)/(amp?5:4)));
  s+=AXES(90,80,620,280,'Dosis','% de pacientes');
  s+=`<rect x="${X(de50+8)}" y="80" width="${Math.max(0,X(dt50-10)-X(de50+8))}" height="280" fill="rgba(111,240,192,.08)"/>`+T((X(de50+8)+X(dt50-10))/2,100,'ventana terapéutica',{fs:12,c:'#6ff0c0'});
  s+=P(curve(v=>sig(v,de50),0,100,100,X,Y),'none','#6ff0c0',{w:3,f:1})+P(curve(v=>sig(v,dt50),0,100,100,X,Y),'none','#ff7a8a',{w:3,f:1});
  s+=T(X(de50)-8,Y(.5)-10,'DE50',{fs:12,c:'#6ff0c0',a:'end'})+T(X(dt50)+8,Y(.5)-10,'DT50',{fs:12,c:'#ff7a8a',a:'start'});
  const e=sig(d,de50),tx=sig(d,dt50);s+=L(X(d),80,X(d),360,'#fff',{w:1.5,d:'4 4'})+C(X(d),Y(e),6,'#6ff0c0',{f:1})+C(X(d),Y(tx),6,'#ff7a8a',{f:1});
  s+=TAG(220,420,`Con efecto terapéutico: ${Math.round(e*100)} %`,'#6ff0c0')+TAG(560,420,`Con toxicidad: ${Math.round(tx*100)} %`,'#ff7a8a');
  s+=TAG(400,452,`Índice terapéutico (DT50 / DE50) ≈ ${(dt50/de50).toFixed(1).replace('.',',')}`,'#e9b949');return s},
 cap(x){return (x.v.m||'amp')==='amp'?'Con <b>margen amplio</b> hay mucha distancia entre la dosis que cura y la que intoxica: el índice terapéutico es alto y no hace falta medir niveles.':'Con <b>margen estrecho</b> (digoxina, litio, warfarina, fenitoína, aminoglucósidos, teofilina) un pequeño aumento de dosis o una interacción lleva a toxicidad: se miden <b>niveles plasmáticos</b> o efectos (INR).'}};

/* 4. Factores fisiológicos y patológicos (calculadora) */
SC.factores={html:true,
 build(h){h.innerHTML=`<div class="calc"><label>Edad (años)<input type="number" id="f-edad" value="78" min="18" max="110"></label><label>Peso (kg)<input type="number" id="f-peso" value="60" min="30" max="200"></label><label>Creatinina sérica (mg/dL)<input type="number" id="f-cr" value="1.2" step=".1" min=".3" max="15"></label><label>Sexo<select id="f-sexo"><option value="m">Masculino</option><option value="f">Femenino</option></select></label></div>
 <div class="score"><b id="f-cl">–</b><div><div id="f-cat" style="font-weight:600"></div><div id="f-aj" style="font-size:13.5px;color:#d4d0e2"></div></div></div>
 <div style="font-size:12.5px;color:var(--mute);margin:-4px 0 12px">Cockcroft-Gault: ClCr = (140 − edad) × peso / (72 × creatinina), × 0,85 en mujeres. Estima la depuración de creatinina en mL/min.</div>
 <div class="chips" id="f-sit">${[['am','Adulto mayor'],['rn','Recién nacido'],['emb','Embarazo'],['hep','Cirrosis']].map(([k,n],i)=>`<button class="chip" data-s="${k}" aria-pressed="${i===0}">${n}</button>`).join('')}</div><div id="f-met" style="margin-top:10px"></div><div id="f-txt" class="pearl"></div>`;
  const SIT={am:{m:[['Agua corporal',75],['Grasa corporal',140],['Albúmina',85],['Flujo hepático',65],['Filtración renal',60]],t:'En el <b>adulto mayor</b> hay menos agua y más grasa (los fármacos liposolubles como el diazepam duran más), menos función renal y más sensibilidad del SNC. Regla: <b>empezar con dosis bajas e ir subiendo despacio</b>; evitar los fármacos de los criterios de Beers (benzodiacepinas de vida larga, anticolinérgicos).'},
   rn:{m:[['Agua corporal',130],['Albúmina',80],['Actividad CYP',35],['Glucuronidación',30],['Filtración renal',35]],t:'El <b>recién nacido</b> tiene metabolismo inmaduro: el <b>cloranfenicol</b> se acumula (síndrome del niño gris) por falta de glucuronidación; las sulfonamidas desplazan bilirrubina de la albúmina (kernícterus). La dosis se calcula por kg o superficie corporal.'},
   emb:{m:[['Volumen plasmático',145],['Filtración renal',150],['Albúmina',85],['Vaciamiento gástrico',70],['Actividad CYP3A4',130]],t:'En el <b>embarazo</b> aumentan el volumen y la filtración renal (pueden bajar los niveles). Casi todos los fármacos cruzan la placenta; el periodo de mayor riesgo de malformaciones es la organogénesis (semanas 3 a 8). Teratógenos clásicos: isotretinoína, talidomida, warfarina, valproato, IECA/ARA II (2.º y 3.er trimestre), metotrexato.'},
   hep:{m:[['Actividad CYP',45],['Albúmina',55],['Flujo hepático',55],['Síntesis de factores',50],['Sensibilidad del SNC',150]],t:'En la <b>cirrosis</b> baja el metabolismo y la albúmina: más fármaco libre. Los de alta extracción hepática (propranolol, morfina) pierden el efecto de primer paso y su biodisponibilidad oral sube. Cuidado con sedantes (encefalopatía) y AINE (falla renal, sangrado). Se usa la escala de Child-Pugh.'}};
  const upd=()=>{const e=+$('f-edad').value,p=+$('f-peso').value,c=+$('f-cr').value,f=$('f-sexo').value==='f'?.85:1;const cl=Math.max(0,(140-e)*p/(72*c)*f);
   $('f-cl').textContent=Math.round(cl);const cat=cl>=90?['Función normal','#6ff0c0']:cl>=60?['Disminución leve','#c8f07a']:cl>=30?['Disminución moderada','#e9b949']:cl>=15?['Disminución grave','#ff9f6b']:['Falla renal','#ff7a8a'];
   $('f-cat').innerHTML=`mL/min · <span style="color:${cat[1]}">${cat[0]}</span>`;$('f-aj').innerHTML=cl>=60?'Por lo general no hace falta ajustar.':`Para un fármaco que se elimina por riñón, la dosis de mantenimiento se reduce a ≈ <strong>${Math.round(Math.min(100,cl/100*100))} %</strong> o se alarga el intervalo (ej.: aminoglucósidos, vancomicina, metformina si ClCr &lt; 30: contraindicada).`};
  ['f-edad','f-peso','f-cr','f-sexo'].forEach(id=>$(id).oninput=upd);upd();
  const sit=k=>{h.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===k));const S=SIT[k];
   $('f-met').innerHTML=S.m.map(([n,v])=>`<div class="meter"><span>${n}</span><i><s style="width:${Math.min(100,v/1.6)}%;${v<100?'background:linear-gradient(90deg,#ff7a8a,#e9b949)':''}"></s></i><b>${v>100?'↑':'↓'} ${v} %</b></div>`).join('')+'<div style="font-size:12px;color:var(--mute)">Valores aproximados respecto del adulto joven (100 %).</div>';$('f-txt').innerHTML=S.t};
  h.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>sit(b.dataset.s));sit('am')}};

/* 5. Farmacocinética: curva concentración–tiempo */
SC.pk={anim:true,tag:'modelo de un compartimiento',
 ctl:G('Vía',B('via','iv','IV',1)+B('via','im','IM')+B('via','vo','Oral'))+G('Dosis',B('rep','1','Única',1)+B('rep','n','Repetidas'))+SL('dose','Dosis',100,1000,50,500)+SL('th','Vida media',1,24,1,6)+SL('tau','Intervalo',4,24,2,8),
 fmt:(k,v)=>k==='dose'?v+' mg':v+' h',
 conc(t,o){const F={iv:1,im:.9,vo:.6}[o.via],ka={im:2.5,vo:1}[o.via],ke=Math.LN2/o.th,V=40;let c=0;const n=o.rep==='n'?Math.floor(t/o.tau)+1:1;
  for(let i=0;i<n;i++){const tt=t-i*o.tau;if(tt<0)continue;c+=o.via==='iv'?F*o.dose/V*Math.exp(-ke*tt):F*o.dose*ka/(V*(ka-ke))*(Math.exp(-ke*tt)-Math.exp(-ka*tt))}return c},
 opts(x){return{via:x.v.via||'iv',rep:x.v.rep||'1',dose:x.v.dose||500,th:x.v.th||6,tau:x.v.tau||8}},
 bg(){let s=AXES(80,40,670,310,'Tiempo (horas)','Concentración (mg/L)');for(let h=0;h<=72;h+=12)s+=T(80+670*h/72,368,h,{fs:11,c:'#8f8aa8'});for(let c=0;c<=30;c+=10)s+=T(72,350-310*c/30+4,c,{fs:11,c:'#8f8aa8',a:'end'});
  s+=`<rect x="80" y="${350-310*20/30}" width="670" height="${310*16/30}" fill="rgba(111,240,192,.07)"/>`;s+=L(80,350-310*20/30,750,350-310*20/30,'#ff7a8a',{w:1.2,d:'6 5'})+L(80,350-310*4/30,750,350-310*4/30,'#6ff0c0',{w:1.2,d:'6 5'});
  s+=T(745,350-310*20/30-6,'Concentración tóxica',{fs:11.5,c:'#ff9fb0',a:'end'})+T(745,350-310*4/30-6,'Concentración mínima eficaz',{fs:11.5,c:'#9df0c0',a:'end'})+T(745,350-310*12/30,'ventana terapéutica',{fs:11.5,c:'#6ff0c0',a:'end',op:.7});return s},
 draw(x){const o=this.opts(x),X=h=>80+670*h/72,Y=c=>350-310*Math.min(c,31)/30;const rev=Math.min(72,(x.t*14)%96);let s='',d='';
  for(let i=0;i<=360;i++){const h=72*i/360;if(h>rev)break;d+=(i?'L':'M')+R(X(h))+' '+R(Y(this.conc(h,o)))}
  s+=P(d,'none','#e9b949',{w:3,f:1});const cn=this.conc(rev,o);s+=C(X(rev),Y(cn),6,'#fff',{f:1});
  if(o.rep==='n')for(let h=0;h<72;h+=o.tau)s+=`<path d="M${R(X(h))} 350 l-5 10 h10z" fill="#9b7bff"/>`;
  let cm=0,tm=0;for(let i=0;i<=480;i++){const h=24*i/480,c=this.conc(h,{...o,rep:'1'});if(c>cm){cm=c;tm=h}}this._cm=cm;this._tm=tm;
  s+=TAG(200,420,`Cmáx ≈ ${cm.toFixed(1).replace('.',',')} mg/L`,'#e9b949')+TAG(400,420,`Tmáx ≈ ${tm.toFixed(1).replace('.',',')} h`,'#5ad1ff')+TAG(610,420,`Estado estable ≈ 5 × t½ = ${5*o.th} h`,'#9b7bff');
  s+=T(415,456,`Biodisponibilidad (F): ${o.via==='iv'?'100 %':o.via==='im'?'≈ 90 %':'≈ 60 % (primer paso hepático)'}`,{fs:12.5,c:'#d4d0e2'});return s},
 cap(x){const o=this.opts(x);return o.rep==='n'?`Con <b>dosis repetidas</b> el fármaco se acumula hasta un <b>estado estable</b> (entra lo mismo que sale) a las ~4–5 vidas medias. Si el intervalo es largo comparado con la t½, la curva sube y baja mucho (picos tóxicos y valles ineficaces). Una <b>dosis de carga</b> llega antes al nivel deseado.`:o.via==='iv'?'<b>IV</b>: la concentración máxima es inmediata (no hay absorción) y luego cae de forma exponencial: cada <b>vida media</b> baja a la mitad. Tras 4–5 vidas medias queda menos del 5 %.':`<b>${o.via==='vo'?'Oral':'IM'}</b>: primero hay absorción (sube la curva hasta el <b>Tmáx</b>) y luego predomina la eliminación. El área bajo la curva (ABC) comparada con la IV da la <b>biodisponibilidad</b>.`}};

/* 6. Farmacodinámica: las 4 familias de receptores */
SC.receptores={tag:'esquema',
 steps:[['Canal iónico (ionotrópico)','El ligando abre un <b>canal</b> y pasan iones en <b>milisegundos</b>. Ej.: receptor nicotínico (Na⁺, contracción muscular), GABA-A (Cl⁻, inhibición; ahí actúan benzodiacepinas).',9],
  ['Acoplado a proteína G','Receptor de <b>7 pasos transmembrana</b>: activa una proteína G que cambia un segundo mensajero (AMPc, IP3/Ca²⁺) en <b>segundos</b>. Es la familia más usada por los fármacos: adrenérgicos, muscarínicos, opioides, histamina.',10],
  ['Con actividad enzimática','Al unirse el ligando, dos receptores se juntan (<b>dimerizan</b>) y se fosforilan (tirosina-cinasa). Efecto en <b>minutos a horas</b>. Ej.: insulina, factores de crecimiento; los inhibidores de tirosina-cinasa (imatinib) bloquean esta vía.',10],
  ['Nuclear (intracelular)','Ligandos <b>liposolubles</b> cruzan la membrana, se unen a su receptor y en el núcleo cambian la <b>transcripción</b> de genes: efecto en <b>horas o días</b>. Ej.: corticoides, hormona tiroidea, estrógenos, vitamina D.',10]],
 bg(){return MEM(20,780,215,{th:40})+T(60,120,'Afuera',{fs:13,c:'#a9a4c0',a:'start'})+T(60,320,'Adentro (citoplasma)',{fs:13,c:'#a9a4c0',a:'start'})},
 draw(x){const k=x.k,u=x.u,t=x.t;let s='';const lig=(px,py)=>HEX(px,py,11);
  if(k===0){const op=u>.3;s+=P(`M360 170 Q350 215 360 260 L385 260 Q${op?378:392} 215 385 170Z`,'url(#gRec)','#bff0ff',{w:1})+P(`M440 170 Q450 215 440 260 L415 260 Q${op?422:408} 215 415 170Z`,'url(#gRec)','#bff0ff',{w:1});
   s+=lig(lerp(300,368,clamp(u*3)),lerp(80,160,clamp(u*3)));if(op)for(let i=0;i<6;i++){const yy=(150+((t*90+i*40)%150));s+=C(400+Math.sin(i+t*4)*4,yy,5,'#5ad1ff',{f:1})}
   s+=TAG(400,330,op?'Canal abierto: pasan iones':'Canal cerrado','#5ad1ff')+TAG(620,110,'milisegundos','#e9b949')}
  if(k===1){let d='M300 160';for(let i=0;i<7;i++){const x0=300+i*22;d+=` L${x0+6} ${i%2?160:270} Q${x0+11} ${i%2?150:280} ${x0+16} ${i%2?160:270}`}s+=P(d,'none','#9b7bff',{w:7,f:1});
   s+=lig(lerp(240,365,clamp(u*3)),lerp(80,150,clamp(u*3)));const g=clamp((u-.3)*3);
   s+=C(lerp(380,470,g),300,18,'#ff8fc7',{s:'#ffd0ea'})+T(lerp(380,470,g),304,'Gα',{fs:11,c:'#3a0020',w:700})+C(lerp(410,420,g),318,14,'#c78fff',{op:.9})+T(lerp(410,420,g),322,'βγ',{fs:10,c:'#20003a',w:700});
   s+=RR(520,285,80,36,12,'#5ad1ff',{op:.85})+T(560,308,'Efector',{fs:12,c:'#00202e',w:700});
   if(g>.8)for(let i=0;i<10;i++){const a=i*.63+t,r=30+((t*30+i*12)%60);s+=C(560+Math.cos(a)*r,330+Math.sin(a)*r*.6+30,4.5,'#e9b949',{f:1})}
   s+=TAG(640,400,'Segundo mensajero (AMPc, Ca²⁺)','#e9b949')+TAG(640,110,'segundos','#e9b949')}
  if(k===2){const j=clamp(u*2.2);[[360-30*(1-j),1],[440+30*(1-j),-1]].forEach(([cx])=>{s+=RR(cx-12,150,24,130,10,'url(#gRec2)',{s:'#eadcff',sw:1})+RR(cx-16,275,32,60,12,'#7b5cff',{op:.9})});
   s+=lig(400,lerp(60,135,clamp(u*2)));if(j>=1)for(let i=0;i<4;i++)s+=C(i<2?340:460,290+i%2*28,9,'#e9b949',{f:1})+T(i<2?340:460,294+i%2*28,'P',{fs:10,c:'#2a1a00',w:700});
   s+=TAG(400,380,j>=1?'Dimerización y autofosforilación':'Dos receptores separados','#c78fff')+TAG(640,110,'minutos a horas','#e9b949')}
  if(k===3){s+=C(600,360,70,'rgba(140,90,200,.25)',{s:'rgba(200,170,255,.6)',sw:2})+T(600,445,'Núcleo',{fs:12,c:'#cdb8ff'});
   const p=ptOn([[200,80],[260,215],[340,320],[420,330],[560,360]],u);s+=lig(p[0],p[1]);if(u>.45)s+=C(p[0]+16,p[1]+10,12,'#9b7bff',{op:.9});
   if(u>.85){s+=P('M560 380 q20 -14 40 0 t40 0','none','#6ff0c0',{w:4})+T(620,405,'ADN → ARNm → proteína',{fs:11,c:'#9df0c0'})}
   s+=TAG(240,110,'Ligando liposoluble (ej.: cortisol)','#e9b949')+TAG(640,110,'horas a días','#e9b949')}
  return s}};

/* 7. Interacciones */
const IPAR={war:{n:'Warfarina + fluconazol',k:'pk',up:1.9,a:'Warfarina',t:'<b>Inhibición enzimática</b>: el fluconazol frena el CYP2C9 que elimina la warfarina. Sube su nivel, sube el <b>INR</b> y aparece sangrado. Igual con amiodarona, metronidazol, cotrimoxazol.'},
 aco:{n:'Anticonceptivo oral + rifampicina',k:'pk',up:.35,a:'Etinilestradiol',t:'<b>Inducción enzimática</b>: la rifampicina aumenta el CYP3A4. Baja el nivel del anticonceptivo y hay riesgo de <b>embarazo</b>: se necesita un método de barrera.'},
 cip:{n:'Ciprofloxacino + antiácido (Al, Mg, Ca)',k:'pk',up:.45,a:'Ciprofloxacino',t:'<b>Interacción en la absorción</b>: los cationes forman quelatos con las quinolonas y las tetraciclinas en el intestino. Se separan las tomas (quinolona 2 h antes o 6 h después).'},
 pro:{n:'Penicilina + probenecid',k:'pk',up:1.8,long:1,a:'Penicilina',t:'<b>Interacción en la excreción</b> (útil): el probenecid bloquea la secreción tubular de la penicilina. Sube y se prolonga su nivel.'},
 iec:{n:'Enalapril + espironolactona',k:'pd',g:'Potasio sérico',u:'mmol/L',base:4.3,a1:.6,a2:.9,lim:5.5,t:'<b>Interacción farmacodinámica</b> (suma de efectos): ambos retienen potasio. Riesgo de <b>hiperpotasemia</b> y arritmias, sobre todo con falla renal. Se controla el K⁺.'},
 sil:{n:'Sildenafil + nitroglicerina',k:'pd',g:'Presión arterial sistólica',u:'mmHg',base:125,a1:-10,a2:-18,lim:90,low:1,t:'<b>Sinergia peligrosa</b>: ambos aumentan el GMPc y dilatan los vasos. La suma produce <b>hipotensión grave</b>: contraindicados juntos.'}};
SC.interac={anim:true,tag:'esquema',
 ctl:G('Pareja',Object.entries(IPAR).map(([k,p],i)=>B('par',k,p.n,i===0)).join('')),
 draw(x){const p=IPAR[x.v.par||'war'],t=x.t;let s='';
  if(p.k==='pk'){s+=AXES(90,50,620,300,'Tiempo','Nivel en sangre');const X=h=>90+620*h/24,Y=c=>350-300*Math.min(c,1.05);
   s+=`<rect x="90" y="${Y(.75)}" width="620" height="${Y(.3)-Y(.75)}" fill="rgba(111,240,192,.07)"/>`+T(700,Y(.75)+16,'rango terapéutico',{fs:11.5,c:'#6ff0c0',a:'end'});
   const f=(h,m)=>{const ke=p.long&&m!==1?.12:.22;return .55*m*1.0*(Math.exp(-ke*h)-Math.exp(-1.6*h))/.62};
   const rev=Math.min(24,(t*5)%32);let d1='',d2='';for(let i=0;i<=200;i++){const h=24*i/200;if(h>rev)break;d1+=(i?'L':'M')+R(X(h))+' '+R(Y(f(h,1)));d2+=(i?'L':'M')+R(X(h))+' '+R(Y(f(h,p.up)))}
   s+=P(d1,'none','rgba(233,185,73,.55)',{w:2.5,d:'7 6'})+P(d2,'none',p.up>1?'#ff7a8a':'#5ad1ff',{w:3.5,f:1});
   s+=TAG(240,410,`${p.a} sola`,'#e9b949')+TAG(540,410,p.up>1?'Con la interacción: ↑ nivel':'Con la interacción: ↓ nivel',p.up>1?'#ff7a8a':'#5ad1ff')}
  else{const v1=p.base+p.a1,v2=p.base+p.a1+p.a2,mn=p.low?70:3,mx=p.low?140:7,Y=v=>380-300*(v-mn)/(mx-mn);
   s+=T(400,40,p.g+' ('+p.u+')',{fs:15,c:'#d4d0e2'});const bars=[['Basal',p.base,'#9b7bff'],['Un fármaco',v1,'#e9b949'],['Los dos',v2,'#ff7a8a']];
   bars.forEach(([n,v],i)=>{const cx=220+i*180,g=clamp((t*.6-i*.4)%4);const vv=lerp(p.base,v,ease(clamp(g*1.5)));s+=RR(cx-40,Y(vv),80,380-Y(vv),12,n==='Los dos'?'url(#gRec2)':'rgba(155,123,255,.35)',{s:bars[i][2],sw:2});s+=T(cx,Y(vv)-10,vv.toFixed(p.low?0:1).replace('.',','),{fs:15,c:'#fff',w:700})+T(cx,404,n,{fs:13,c:'#bdb8d2'})});
   s+=L(110,Y(p.lim),690,Y(p.lim),'#ff7a8a',{w:1.5,d:'6 5'})+T(690,Y(p.lim)-8,p.low?'Hipotensión':'Hiperpotasemia',{fs:12,c:'#ff9fb0',a:'end'})}
  return s},
 cap(x){return IPAR[x.v.par||'war'].t}};

/* 8. Sinapsis adrenérgica y colinérgica */
SC.sinapsis={views:[['na','Noradrenérgica (simpática)'],['ach','Colinérgica']],tag:'esquema',
 steps:x=>x.view==='na'?[['Síntesis','En la terminal: <b>tirosina → DOPA</b> (tirosina hidroxilasa, paso limitante) <b>→ dopamina → noradrenalina</b> (dentro de la vesícula). La metirosina bloquea la tirosina hidroxilasa.',9],
   ['Almacenamiento','El transportador <b>VMAT</b> mete la dopamina y la NA en vesículas. La <b>reserpina</b> bloquea el VMAT: las vesículas se vacían.',8],
   ['Liberación','El potencial de acción abre canales de <b>Ca²⁺</b> y las vesículas se fusionan. Las <b>anfetaminas</b> y la efedrina liberan NA sin estímulo; la guanetidina impide la liberación.',8],
   ['Receptores','La NA activa receptores <b>α1</b> (vasoconstricción), <b>β1</b> (↑ frecuencia y contractilidad) y <b>β2</b> (broncodilatación). El <b>α2</b> presináptico frena la liberación (clonidina).',10],
   ['Fin de la señal','La mayor parte vuelve a la terminal por el transportador <b>NET</b> (recaptación 1) y la degrada la <b>MAO</b>; afuera la degrada la <b>COMT</b>. La <b>cocaína</b> y los antidepresivos tricíclicos bloquean el NET; los IMAO impiden su degradación.',11]]
  :[['Síntesis','<b>Colina + acetil-CoA → acetilcolina</b> por la colina acetiltransferasa. La colina entra con un transportador (lo bloquea el hemicolinio).',9],
   ['Almacenamiento','El transportador <b>VAChT</b> mete la ACh en vesículas (lo bloquea el vesamicol).',8],
   ['Liberación','Entra <b>Ca²⁺</b> y las vesículas liberan ACh. La <b>toxina botulínica</b> destruye las proteínas SNARE e impide la liberación (parálisis flácida).',8],
   ['Receptores','<b>Nicotínicos</b> (canales: placa motora Nm, ganglios Nn) y <b>muscarínicos</b> (proteína G: M2 ↓ frecuencia cardiaca, M3 secreciones, broncoconstricción, miosis). La <b>atropina</b> bloquea los muscarínicos; el rocuronio, los Nm.',10],
   ['Fin de la señal','La <b>acetilcolinesterasa</b> hidroliza la ACh en la hendidura en milisegundos; la colina se recicla. La <b>neostigmina</b> y los <b>organofosforados</b> inhiben la colinesterasa: se acumula ACh (síndrome colinérgico).',11]],
 bg(x){let s=P('M220 20 L580 20 Q600 20 600 40 L600 170 Q600 230 400 236 Q200 230 200 170 L200 40 Q200 20 220 20Z','url(#gNeu)','rgba(120,190,255,.5)',{w:2});
  s+=T(400,44,'Terminal presináptica',{fs:12,c:'#9fd6ff'});s+=P('M120 300 Q400 284 680 300 L680 420 L120 420Z','rgba(150,60,90,.25)','rgba(255,140,170,.45)',{w:2})+T(400,410,x.view==='na'?'Célula efectora (ej.: músculo liso, corazón)':'Célula efectora (músculo, glándula, corazón)',{fs:12,c:'#ffb3c6'});return s},
 draw(x){const k=x.k,u=x.u,t=x.t,na=x.view==='na';let s='';const NT=na?'#e9b949':'#6ff0c0';
  const ves=[[300,120],[360,150],[440,140],[500,110],[400,190]];
  ves.forEach(([vx,vy],i)=>{const fill=k>=1?(k===1?clamp(u*1.5-i*.1):1):0;const fuse=k>=2&&i===4;const y=fuse?lerp(vy,226,ease(clamp(u*2))):vy;
   s+=C(vx,y,22,'rgba(255,255,255,.06)',{s:'rgba(255,255,255,.4)'});for(let j=0;j<6;j++)if(j/6<fill&&!(fuse&&u>.5))s+=C(vx+Math.cos(j)*10,y+Math.sin(j*1.7)*10,3.6,NT,{f:1})});
  if(k===0){const chain=na?['Tirosina','DOPA','Dopamina','NA']:['Colina','+ Acetil-CoA','ACh'];chain.forEach((c,i)=>{const on=u*chain.length>i;s+=TAG(260+i*(280/(chain.length-1)),78,c,on?'#e9b949':'rgba(255,255,255,.25)',{op:on?1:.5})})}
  if(k>=2){for(let i=0;i<5;i++)s+=C(215+i*6,200+Math.sin(t*3+i)*4,4,'#5ad1ff',{f:1});s+=T(214,180,'Ca²⁺',{fs:11,c:'#9fe6ff'})}
  const recs=na?[[300,'α1'],[400,'β1'],[500,'β2']]:[[300,'M'],[400,'Nm'],[500,'M']];
  recs.forEach(([rx,n])=>{s+=P(`M${rx-12} 300 L${rx-10} 276 Q${rx} 268 ${rx+10} 276 L${rx+12} 300Z`,'url(#gRec)','#bff0ff',{w:1})+T(rx,322,n,{fs:12,c:'#9fe6ff',w:700})});
  if(na)s+=P('M560 236 L558 212 Q568 204 578 212 L580 236Z','url(#gRec2)','#eadcff',{w:1})+T(600,212,'α2',{fs:12,c:'#d6c2ff',w:700,a:'start'});
  if(k>=2){const n=14;for(let i=0;i<n;i++){const g=k===2?clamp(u*1.4-i*.03):1;const tx=300+(i%5)*50+Math.sin(t*2+i)*8,ty=lerp(236,268,g)+Math.cos(t*2.3+i)*5;
   let px=tx,py=ty;if(k===3&&i<6){const r=recs[i%3][0];px=lerp(tx,r,ease(u));py=lerp(ty,266,ease(u))}
   if(k===4){if(na&&i<9){px=lerp(tx,240,ease(u));py=lerp(ty,200,ease(u))}else if(!na&&u>.3)continue}
   s+=C(px,py,4.2,NT,{f:1})}}
  if(k===4){if(na){s+=RR(222,196,36,26,8,'#5ad1ff',{op:.85})+T(240,213,'NET',{fs:10,c:'#00202e',w:700})+C(300,70,16,'#ff8fc7',{op:.85})+T(300,74,'MAO',{fs:9,c:'#3a0020',w:700})+C(660,265,15,'#ff8fc7',{op:.85})+T(660,269,'COMT',{fs:8.5,c:'#3a0020',w:700})}
   else{for(let i=0;i<4;i++){const ax=300+i*70;s+=P(`M${ax-14} 258 q14 -14 28 0 q-14 14 -28 0z`,'#ff8fc7','#ffd0ea',{w:1})}s+=T(400,250,'Acetilcolinesterasa',{fs:11,c:'#ffc2e0'})}}
  const D=na?[[0,'Metirosina',560,70],[1,'Reserpina',600,150],[2,'Anfetamina',660,200],[3,'Agonistas / bloqueadores α y β',400,350],[4,'Cocaína · tricíclicos · IMAO',250,262]]:[[0,'Hemicolinio',560,70],[1,'Vesamicol',600,150],[2,'Toxina botulínica',660,200],[3,'Atropina · rocuronio',400,350],[4,'Neostigmina · organofosforados',400,282]];
  D.forEach(([kk,n,dx,dy])=>{if(kk===k)s+=TAG(dx,dy,'💊 '+n,'#e9b949',{fs:12.5})});return s}};
