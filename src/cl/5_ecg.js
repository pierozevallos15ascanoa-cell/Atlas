/* ===== 3. ECG: trazados esquemáticos generados con código (no son de pacientes) ===== */
const LEADS=['I','II','III','aVR','aVL','aVF','V1','V2','V3','V4','V5','V6'];
const LNORM={p:[.1,.15,.06,-.12,.04,.1,.07,.08,.08,.08,.08,.08],q:[-.08,-.05,-.04,0,-.08,-.04,0,0,0,-.03,-.09,-.08],r:[.7,1.1,.5,.15,.35,.8,.22,.45,.75,1.2,1.3,1.0],s:[-.1,-.2,-.25,-.85,-.2,-.2,-1.0,-1.35,-.9,-.45,-.2,-.1],t:[.25,.32,.1,-.25,.1,.2,.05,.3,.4,.4,.33,.28]};
const LI_=n=>LEADS.indexOf(n);
function setL(L,k,o){for(const n in o)L[k][LI_(n)]=o[n]}
const ECGS=[
 {id:'sinusal',cat:'Ritmos',n:'Ritmo sinusal normal',fc:75,ver:['Onda P positiva en II antes de cada QRS','PR 0,16 s, QRS 0,08 s, eje ≈ +60°','ST isoeléctrico, T positivas salvo aVR'],q:'Es tu patrón de comparación.'},
 {id:'taqsin',cat:'Ritmos',n:'Taquicardia sinusal',fc:125,ver:['P sinusal antes de cada QRS','FC > 100/min, regular'],q:'Busca la causa: fiebre, dolor, hipovolemia, anemia, hipertiroidismo, TEP.'},
 {id:'bradsin',cat:'Ritmos',n:'Bradicardia sinusal',fc:45,ver:['P sinusal antes de cada QRS','FC < 60/min'],q:'Normal en deportistas y al dormir; patológica con betabloqueadores, hipotiroidismo, hipotermia o enfermedad del nodo.'},
 {id:'fa',cat:'Ritmos',n:'Fibrilación auricular',fc:110,ver:['<b>No hay ondas P</b>: línea de base irregular (ondas f)','RR <b>irregularmente irregular</b>','QRS estrecho'],q:'Calcula CHA₂DS₂-VASc para anticoagular y controla la frecuencia.',fis:'arr'},
 {id:'flutter',cat:'Ritmos',n:'Flutter auricular 2:1',fc:150,ver:['Ondas F en <b>dientes de sierra</b> (≈ 300/min) en II, III y aVF','FC fija ≈ 150/min: sospecha flutter 2:1'],q:'Una taquicardia regular a 150 exacto es flutter hasta que se demuestre lo contrario.'},
 {id:'tsv',cat:'Ritmos',n:'Taquicardia supraventricular (TPSV)',fc:185,ver:['Taquicardia regular de QRS <b>estrecho</b>','No se ven ondas P (ocultas en el QRS)'],q:'Maniobras vagales y, si no cede, adenosina IV.'},
 {id:'esv',cat:'Ritmos',n:'Extrasístoles ventriculares',fc:72,ver:['Latidos <b>prematuros</b> de QRS <b>ancho</b> y raro, sin P','T en sentido opuesto al QRS','Pausa compensadora después'],q:'Frecuentes y benignas en sanos; importan con cardiopatía o si son muchas.'},
 {id:'tv',cat:'Ritmos',n:'Taquicardia ventricular',fc:170,ver:['Taquicardia regular de QRS <b>ancho</b> (&gt; 0,12 s)','Sin ondas P relacionadas'],q:'Sin pulso: desfibrilar. Con pulso e inestable: cardioversión.'},
 {id:'fv',cat:'Ritmos',n:'Fibrilación ventricular',fc:0,ver:['Ondas <b>caóticas</b> sin QRS identificable'],q:'Paro cardiaco: RCP y <b>desfibrilación inmediata</b>.'},
 {id:'bav1',cat:'Bloqueos',n:'BAV de primer grado',fc:70,ver:['Todas las P conducen','PR <b>largo y fijo</b> (0,30 s; normal hasta 0,20)'],q:'Suele ser benigno; revisa fármacos (betabloqueadores, digoxina, verapamilo).'},
 {id:'mob1',cat:'Bloqueos',n:'BAV 2.º grado Mobitz I (Wenckebach)',fc:62,ver:['El PR <b>se alarga</b> latido a latido','Hasta que una P <b>no conduce</b>','Luego el ciclo se repite'],q:'Nodal, generalmente benigno.'},
 {id:'mob2',cat:'Bloqueos',n:'BAV 2.º grado Mobitz II',fc:55,ver:['PR <b>fijo</b>','De pronto una P <b>no conduce</b> sin aviso'],q:'Infranodal: riesgo de pasar a bloqueo completo → marcapasos.'},
 {id:'bav3',cat:'Bloqueos',n:'BAV de tercer grado (completo)',fc:38,ver:['P y QRS van <b>cada uno por su lado</b> (disociación AV)','P más rápidas que los QRS','Escape lento de QRS ancho'],q:'Marcapasos (transcutáneo de urgencia si hay inestabilidad).'},
 {id:'brd',cat:'Bloqueos',n:'Bloqueo de rama derecha',fc:72,ver:['QRS ≥ 0,12 s','<b>rSR\'</b> ("orejas de conejo") en V1–V2','S ancha y empastada en I y V6'],q:'Puede ser normal; aparece en TEP, comunicación interauricular, cardiopatía.'},
 {id:'bri',cat:'Bloqueos',n:'Bloqueo de rama izquierda',fc:72,ver:['QRS ≥ 0,12 s','R ancha con muesca en I, aVL, V5 y V6, sin q','QS profundo en V1; ST-T en sentido contrario al QRS'],q:'Casi siempre hay cardiopatía. Uno nuevo con dolor torácico se trata como infarto.'},
 {id:'hai',cat:'Bloqueos',n:'Eje izquierdo (hemibloqueo anterior)',fc:72,ver:['I positivo, aVF negativo, II negativo','Eje más allá de −30°'],q:'Frecuente en HTA y cardiopatía.'},
 {id:'ejed',cat:'Bloqueos',n:'Eje derecho',fc:78,ver:['I negativo, aVF positivo','Eje &gt; +90°'],q:'Hipertrofia de VD, EPOC, TEP; normal en niños.'},
 {id:'iamI',cat:'Isquemia',n:'IAM con elevación del ST inferior',fc:62,ver:['<b>Elevación del ST</b> en II, III y aVF','Depresión recíproca en I y aVL'],q:'Coronaria derecha (≈ 80 %). Pide V3R–V4R (VD) y evita nitratos si está comprometido el VD.',fis:'isq',terr:'CD'},
 {id:'iamA',cat:'Isquemia',n:'IAM con elevación del ST anterior',fc:95,ver:['<b>Elevación del ST</b> en V1–V4','Depresión recíproca en III y aVF'],q:'Descendente anterior. Reperfusión: angioplastia &lt; 120 min o fibrinólisis.',fis:'isq',terr:'DA'},
 {id:'iamL',cat:'Isquemia',n:'IAM con elevación del ST lateral',fc:80,ver:['<b>Elevación del ST</b> en I, aVL, V5 y V6','Depresión recíproca en III y aVF'],q:'Circunfleja (o diagonal de la DA).',fis:'isq',terr:'Cx'},
 {id:'peri',cat:'Isquemia',n:'Pericarditis aguda',fc:100,ver:['Elevación del ST <b>difusa</b>, cóncava, en casi todas las derivaciones','<b>Depresión del PR</b>; aVR al revés (PR elevado, ST deprimido)','Sin imagen recíproca localizada'],q:'Dolor que mejora al inclinarse hacia adelante y frote pericárdico.'},
 {id:'tep',cat:'Isquemia',n:'TEP: S1Q3T3 y taquicardia',fc:115,ver:['Taquicardia sinusal (lo más frecuente)','<b>S en I, Q y T negativa en III</b>','T negativas en V1–V3 (sobrecarga del VD)'],q:'El S1Q3T3 es poco sensible: un ECG normal no descarta TEP.',fis:'tvp'},
 {id:'hiperK',cat:'Electrolitos y otros',n:'Hiperpotasemia',fc:70,ver:['<b>T picudas</b>, altas y estrechas','P aplanada, QRS que se ensancha si sube más'],q:'Gluconato de calcio si hay cambios en el ECG.',fis:'hk'},
 {id:'hipoK',cat:'Electrolitos y otros',n:'Hipopotasemia',fc:72,ver:['T aplanadas','<b>Ondas U</b> prominentes','Descenso leve del ST'],q:'Diuréticos, vómitos, diarrea. Repón K⁺ y Mg²⁺.'},
 {id:'hvi',cat:'Electrolitos y otros',n:'Hipertrofia del ventrículo izquierdo',fc:70,ver:['Sokolow: S de V1 + R de V5 o V6 <b>&gt; 35 mm</b>','Patrón de "sobrecarga": ST descendido y T negativa en I, aVL, V5, V6'],q:'HTA de larga data, estenosis aórtica.',fis:'hta'}
];
function ecgLeads(id){const L={};for(const k in LNORM)L[k]=LNORM[k].slice();['st','rp','u','prd'].forEach(k=>L[k]=Array(12).fill(0));L.tw=1;L.wide=1;L.sW=Array(12).fill(1);
 const m={
  hiperK:()=>{L.t=L.t.map(x=>x*2.8);L.tw=.6;L.p=L.p.map(x=>x*.35)},
  hipoK:()=>{L.t=L.t.map(x=>x*.25);L.u=L.t.map(()=>.12);setL(L,'u',{V2:.22,V3:.25,aVR:-.08});L.st=L.st.map(()=>-.05)},
  hvi:()=>{setL(L,'s',{V1:-2.1,V2:-2.3,V3:-1.4});setL(L,'r',{V5:2.2,V6:1.8,I:1.1,aVL:1.0,V4:1.8});['I','aVL','V5','V6'].forEach(n=>{L.t[LI_(n)]=-.28;L.st[LI_(n)]=-.1})},
  iamI:()=>{setL(L,'st',{II:.3,III:.42,aVF:.36,I:-.14,aVL:-.22});setL(L,'t',{II:.5,III:.5,aVF:.5,aVL:-.1})},
  iamA:()=>{setL(L,'st',{V1:.22,V2:.42,V3:.46,V4:.34,III:-.1,aVF:-.08});setL(L,'t',{V2:.6,V3:.6,V4:.5})},
  iamL:()=>{setL(L,'st',{I:.22,aVL:.26,V5:.22,V6:.2,III:-.2,aVF:-.14});setL(L,'t',{I:.4,aVL:.35,V5:.45})},
  peri:()=>{LEADS.forEach((n,i)=>{if(n==='aVR'){L.st[i]=-.15;L.prd[i]=.07}else if(n!=='V1'){L.st[i]=.14;L.prd[i]=-.07}})},
  brd:()=>{L.wide=1.5;setL(L,'r',{V1:.3,V2:.35});setL(L,'s',{V1:-.35,V2:-.5,I:-.35,V6:-.35,V5:-.3});setL(L,'rp',{V1:.8,V2:.55});setL(L,'t',{V1:-.25,V2:-.2,V3:-.1});['I','V5','V6','aVL'].forEach(n=>L.sW[LI_(n)]=2.4)},
  bri:()=>{L.wide=1.9;['I','aVL','V5','V6'].forEach(n=>{const i=LI_(n);L.q[i]=0;L.s[i]=0;L.r[i]=.95;L.rp[i]=1.0;L.t[i]=-.3;L.st[i]=-.1});['V1','V2','V3'].forEach(n=>{const i=LI_(n);L.r[i]=.05;L.s[i]=-1.7;L.t[i]=.45;L.st[i]=.15});setL(L,'r',{V4:.3});setL(L,'s',{V4:-1.2})},
  hai:()=>{setL(L,'r',{I:.8,II:.3,III:.08,aVF:.1,aVL:1.0});setL(L,'s',{II:-.65,III:-1.0,aVF:-.9,aVL:-.05})},
  ejed:()=>{setL(L,'r',{I:.12,III:1.2,aVF:1.1,aVL:.1,II:.9});setL(L,'s',{I:-.75,aVL:-.6,III:-.05,V5:-.6,V6:-.6})},
  tep:()=>{setL(L,'s',{I:-.45});setL(L,'q',{III:-.3});setL(L,'t',{III:-.25,V1:-.25,V2:-.3,V3:-.2,aVF:-.05})},
  tv:()=>{L.wide=3;L.r=[-.8,1.2,1.5,-1.0,-1.1,1.3,1.4,1.6,1.4,1.2,1.0,.8];L.q=L.q.map(()=>0);L.s=L.s.map(()=>0);L.t=L.r.map(x=>-.35*x);L.p=L.p.map(()=>0)}
 };(m[id]||(()=>{}))();return L}
function rng(seed){let a=0;for(const c of seed)a=(a*31+c.charCodeAt(0))|0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function ecgEvents(E){const R=rng(E.id),P=[],Q=[],W=[];let pr=.16;const T=10.6;
 const sin=(fc,prf)=>{const rr=60/fc;for(let t=.35;t<T;t+=rr){const p=prf?prf(t):pr;P.push(t-p);Q.push(t)}};
 switch(E.id){
  case 'fa':{let t=.3;while(t<T){Q.push(t);t+=60/E.fc*(.55+R()*.9)}break}
  case 'flutter':{for(let t=.33;t<T;t+=.4)Q.push(t);break}
  case 'tsv':{for(let t=.3;t<T;t+=60/E.fc)Q.push(t);break}
  case 'tv':{for(let t=.3;t<T;t+=60/E.fc)Q.push(t);break}
  case 'fv':break;
  case 'bav1':pr=.32;sin(E.fc);break;
  case 'mob1':{let t=.2,k=0;const prs=[.16,.27,.34];while(t<T){if(k<3){P.push(t);Q.push(t+prs[k])}else P.push(t);k=(k+1)%4;t+=.72}break}
  case 'mob2':{let t=.2,k=0;while(t<T){P.push(t);if(k<2)Q.push(t+.18);k=(k+1)%3;t+=.74}break}
  case 'bav3':{for(let t=.12;t<T;t+=.7)P.push(t);for(let t=.5;t<T;t+=60/E.fc)W.push(t);break}
  case 'esv':{const rr=60/E.fc;let t=.35,k=0;while(t<T){if(k===3||k===9){W.push(t-rr*.42);t+=rr*.58}else{P.push(t-pr);Q.push(t)}k++;t+=rr}break}
  default:sin(E.fc)}
 return{P,Q,W}}
const g=(x,s)=>Math.exp(-x*x/(2*s*s)),win=(x,a,b,e)=>x<a-e||x>b+e?0:x<a?.5+.5*Math.cos(Math.PI*(a-x)/e):x>b?.5+.5*Math.cos(Math.PI*(x-b)/e):1;
function beat(dt,L,i,w){const sw=L.sW[i];let v=L.q[i]*g(dt+.026*w,.008*w)+L.r[i]*g(dt,.0105*w)+L.s[i]*g(dt-.026*w-.004*(sw-1),.009*w*sw);
 if(L.rp[i])v+=L.rp[i]*g(dt-.055*w,.011*w);
 const ts=.25+.035*(w-1);v+=L.st[i]*win(dt,.045*w,ts,.03)+L.t[i]*g(dt-ts,.048*L.tw)+L.u[i]*g(dt-ts-.17,.04);return v}
function ecgSig(E,L,ev,i,t,R){let v=0;
 if(E.id==='fv'){return .55*Math.sin(t*2*Math.PI*4.3+Math.sin(t*1.7)*2)*(0.6+.4*Math.sin(t*.9+i))+.25*Math.sin(t*2*Math.PI*6.1+i)}
 for(const p of ev.P){const d=t-p;if(d>-.08&&d<.3){v+=L.p[i]*g(d-.045,.022);if(L.prd[i])v+=L.prd[i]*win(d,.1,.13,.02)}}
 for(const q of ev.Q){const d=t-q;if(d>-.12&&d<.7)v+=beat(d,L,i,L.wide)}
 if(ev.W.length){const LW=ecgLeads('tv');for(const q of ev.W){const d=t-q;if(d>-.15&&d<.75)v+=beat(d,LW,i,2.4)*.85}}
 if(E.id==='fa')v+=.04*Math.sin(t*41+i)+.03*Math.sin(t*57.3+2*i)+.02*Math.sin(t*33.1);
 if(E.id==='flutter'&&[1,2,5,6].includes(i)){const ph=(t*5)%1;v+=(i===6?.12:-.2)*(ph<.75?ph/.75:1-(ph-.75)/.25)}
 return v}
function drawECG(cv,E){const dpr=Math.min(2,devicePixelRatio||1),W=1000,RH=120,H=RH*4+8;cv.width=W*dpr;cv.height=H*dpr;cv.style.aspectRatio=W+'/'+H;const x=cv.getContext('2d');x.scale(dpr,dpr);
 x.fillStyle='#fff7f5';x.fillRect(0,0,W,H);for(let i=0;i<=W;i+=4){x.strokeStyle=i%20?'rgba(240,140,150,.22)':'rgba(220,90,110,.45)';x.lineWidth=i%20?.5:1;x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke()}
 for(let j=0;j<=H;j+=4){x.strokeStyle=j%20?'rgba(240,140,150,.22)':'rgba(220,90,110,.45)';x.lineWidth=j%20?.5:1;x.beginPath();x.moveTo(0,j);x.lineTo(W,j);x.stroke()}
 const L=ecgLeads(E.id),ev=ecgEvents(E),pps=100,ppm=40;x.strokeStyle='#15121f';x.lineWidth=1.3;x.font='600 13px Manrope,sans-serif';x.fillStyle='#15121f';
 const trace=(i,t0,t1,x0,y0)=>{x.beginPath();for(let t=t0;t<=t1;t+=.004){const px=x0+(t-t0)*pps,py=y0-ecgSig(E,L,ev,i,t)*ppm;t===t0?x.moveTo(px,py):x.lineTo(px,py)}x.stroke()};
 const cal=y0=>{x.beginPath();x.moveTo(2,y0);x.lineTo(6,y0);x.lineTo(6,y0-40);x.lineTo(14,y0-40);x.lineTo(14,y0);x.lineTo(18,y0);x.stroke()};
 for(let c=0;c<4;c++)for(let r=0;r<3;r++){const i=c*3+r,y0=r*RH+RH*.62,x0=c*250;trace(i,c*2.5+(c?0:.2),(c+1)*2.5,x0+(c?0:20),y0);x.fillText(LEADS[i],x0+(c?6:22),r*RH+18);if(c)x.fillRect(x0,y0-12,1.5,24)}
 for(let r=0;r<3;r++)cal(r*RH+RH*.62);const y3=3*RH+RH*.62;cal(y3);trace(1,.2,10,20,y3);x.fillText('II (ritmo)',22,3*RH+18)}
function axisCalc(el){calcBox(el,[['i','QRS neto en DI (mm: R − S)',7],['f','QRS neto en aVF (mm: R − S)',6]],v=>{const a=Math.round(Math.atan2(v.f,v.i)*180/Math.PI);const cls=a>=-30&&a<=90?'normal':a<-30&&a>=-90?'desviado a la <b>izquierda</b>':a>90&&a<=180?'desviado a la <b>derecha</b>':'extremo ("tierra de nadie")';
 const R=80,cx=100,cy=100,ax=cx+R*Math.cos(a*Math.PI/180),ay=cy+R*Math.sin(a*Math.PI/180);
 let s='';[[0,'I 0°'],[60,'II +60°'],[120,'III +120°'],[-150,'aVR −150°'],[-30,'aVL −30°'],[90,'aVF +90°']].forEach(([d,t])=>{const r=d*Math.PI/180;s+=`<line x1="${cx-R*Math.cos(r)}" y1="${cy-R*Math.sin(r)}" x2="${cx+R*Math.cos(r)}" y2="${cy+R*Math.sin(r)}" stroke="#4a4662"/><text x="${cx+(R+12)*Math.cos(r)}" y="${cy+(R+12)*Math.sin(r)+4}" fill="#9a96ad" font-size="9" text-anchor="middle">${t}</text>`});
 s+=`<path d="M${cx} ${cy} L${cx+R} ${cy} A${R} ${R} 0 0 1 ${cx} ${cy+R}Z" fill="rgba(111,240,192,.1)"/><path d="M${cx} ${cy} L${cx+R*Math.cos(-Math.PI/6)} ${cy+R*Math.sin(-Math.PI/6)} A${R} ${R} 0 0 1 ${cx+R} ${cy}Z" fill="rgba(111,240,192,.1)"/><line x1="${cx}" y1="${cy}" x2="${ax}" y2="${ay}" stroke="#e9b949" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="#e9b949"/>`;
 return`<div style="display:grid;grid-template-columns:180px 1fr;gap:12px;align-items:center">${sv(200,200,s,'fig')}<div>Eje ≈ <b>${a}°</b> → ${cls}.<br><span style="color:var(--mute);font-size:13.5px">Normal entre −30° y +90° (zona verde). Atajo: DI y aVF positivos = normal; DI + y aVF − = mira DII (si también es negativo, izquierdo); DI − y aVF + = derecho.</span></div></div>`})}
const ECGSTEPS=[['📏 Calibración','10 mm = 1 mV y papel a 25 mm/s: un cuadrito = 0,04 s y un cuadro grande = 0,20 s.'],['🎵 Ritmo','¿Hay una P antes de cada QRS y un QRS después de cada P? ¿La P es positiva en II y negativa en aVR? ¿Los RR son regulares?'],['⏱️ Frecuencia','Regular: 300 ÷ cuadros grandes entre dos R (o 1 500 ÷ cuadritos). Irregular: QRS en 6 s × 10. Secuencia rápida: 300-150-100-75-60-50.'],['🧭 Eje','Mira DI y aVF (calculadora abajo). Normal: −30° a +90°.'],['📐 Intervalos','PR 0,12–0,20 s · QRS &lt; 0,12 s · QTc (Bazett = QT ÷ √RR) &lt; 450 ms en varones y &lt; 470 ms en mujeres.'],['〰️ P y QRS','P &gt; 2,5 mm en II (auricular derecha) o bífida y ancha (izquierda). QRS ancho: bloqueo de rama o ritmo ventricular. Voltaje alto: hipertrofia (Sokolow &gt; 35 mm). Q patológica: &gt; 0,04 s o &gt; 25 % de la R.'],['📈 ST y T','Elevación del ST en ≥ 2 derivaciones contiguas = infarto hasta que se demuestre lo contrario; busca la imagen recíproca. T picudas (K⁺), T invertidas (isquemia, sobrecarga).'],['📝 Conclusión','Ritmo, frecuencia, eje, intervalos y hallazgos: "Ritmo sinusal a 75/min, eje +60°, intervalos normales, sin alteraciones del ST".']];
const TERR=[['Inferior','II, III, aVF','Coronaria derecha (≈ 80 %) o circunfleja','iamI'],['Anteroseptal','V1–V2 (V3)','Descendente anterior (septales)','iamA'],['Anterior','V3–V4','Descendente anterior','iamA'],['Lateral','I, aVL, V5, V6','Circunfleja o diagonal','iamL'],['Posterior','Depresión del ST con R alta en V1–V3 (imagen en espejo); confirma con V7–V9','Coronaria derecha o circunfleja',''],['Ventrículo derecho','V3R–V4R (con IAM inferior)','Coronaria derecha proximal','']];
let ESel='sinusal';
function ecgView(el,sub){sub=sub||'lectura';el.innerHTML=`<div class="sub" id="esub"></div><div id="ebody"></div>`;
 subnav($('esub'),[['lectura','📋 Lectura sistemática'],['trazos','📈 Trazados'],['infarto','🎯 Infarto por territorio'],['reto','🎮 Reto: ¿qué ECG es?']],sub,k=>{setHash('ecg/'+k);ecgView(el,k)});
 const B=$('ebody');
 if(sub==='lectura'){B.innerHTML=`<div class="g2"><div class="pan glass"><div class="kick">Lectura del ECG</div><h2>8 pasos, siempre en el mismo orden</h2>${ECGSTEPS.map(([a,b],i)=>acc(`${i+1}. ${a}`,b,i===0)).join('')}</div>
  <div class="pan glass"><h3 style="margin-top:0">🧭 Calcula el eje</h3><div id="eax"></div><h3>⏱️ QTc (Bazett)</h3><div id="eqt"></div></div></div>`;
  axisCalc($('eax'));calcBox($('eqt'),[['qt','QT medido (ms)',440],['fc','Frecuencia cardiaca',88],['sx','Sexo','M',{opts:[['M','Varón'],['F','Mujer']]}]],v=>{const rr=60/v.fc,qtc=v.qt/Math.sqrt(rr),lim=v.sx==='F'?470:450;return`QTc = ${f0(v.qt)} ÷ √${f1(rr)} = <b>${f0(qtc)} ms</b> → ${qtc>500?'<span class="bad">muy prolongado: riesgo de torsade de pointes</span> (revisa fármacos: macrólidos, quinolonas, antipsicóticos, ondansetrón; K⁺ y Mg²⁺)':qtc>lim?'<b>prolongado</b>':'normal'}.`});return}
 if(sub==='infarto'){B.innerHTML=`<div class="pan glass"><div class="kick">Isquemia</div><h2>¿Qué derivación mira qué pared?</h2><p>Las derivaciones que muestran la elevación del ST dicen <b>qué pared</b> se infarta y, por eso, <b>qué arteria</b> está ocluida. Toca una fila para ver el trazado.</p><div class="tw"><table class="tb"><tr><th>Pared</th><th>Derivaciones</th><th>Arteria</th></tr>${TERR.map(([a,b,c,d])=>`<tr${d?` data-e="${d}" style="cursor:pointer"`:''}><td>${a}${d?' ▶':''}</td><td>${b}</td><td>${c}</td></tr>`).join('')}</table></div>
  <div class="res p" style="margin-top:12px"><b>Criterio de elevación del ST</b>En el punto J, en ≥ 2 derivaciones contiguas: ≥ 1 mm en todas, salvo V2–V3 (≥ 2 mm en varones ≥ 40 años, ≥ 2,5 mm en &lt; 40 años, ≥ 1,5 mm en mujeres). Un bloqueo de rama izquierda nuevo con clínica se trata igual.</div><a class="lnk2" href="fisiopatologia.html#isq">Misión: cardiopatía isquémica →</a></div>`;
  B.querySelectorAll('[data-e]').forEach(r=>r.onclick=()=>{ESel=r.dataset.e;setHash('ecg/trazos');ecgView(el,'trazos')});return}
 if(sub==='reto'){const qs=ECGS.map(E=>({q:`<div class="ecgw" style="overflow-x:auto"><canvas data-ecg="${E.id}" style="min-width:680px"></canvas></div><p style="margin-top:10px">¿Qué muestra este ECG (esquema)?</p>`,o:[E.n,...shuf(ECGS.filter(o=>o.id!==E.id&&(o.cat===E.cat||Math.random()<.3)).map(o=>o.n)).slice(0,3)],x:E.ver.join(' · ').replace(/<[^>]+>/g,''),after:el=>{const c=el.querySelector('canvas[data-ecg]');if(c)drawECG(c,E)}}));
  quiz(B,qs,'cl_ecg','Reto: ¿qué ECG es?',8,()=>{setHash('ecg/trazos');ecgView(el,'trazos')});return}
 const E=ECGS.find(x=>x.id===ESel)||ECGS[0];const cats=[...new Set(ECGS.map(x=>x.cat))];
 B.innerHTML=`<div class="nav2" style="margin:0 0 12px;flex-wrap:wrap"><span style="color:var(--mute);font-size:14px">Trazado:</span><span id="epick"></span><span class="sp"></span><button class="chip" id="eprev"title="Anterior" aria-label="Anterior">←</button><button class="chip" id="enext"title="Siguiente" aria-label="Siguiente">→</button></div>
 <div class="pan glass"><div class="kick">ECG de 12 derivaciones <span class="tagE">esquema generado con código</span></div><h2>${E.n}${E.fc?` · ${E.fc}/min`:''}</h2><div class="ecgw" style="overflow-x:auto"><canvas id="ecv" style="min-width:680px"></canvas></div>
 <div class="g2" style="margin-top:14px"><div><h3 style="margin-top:0">Qué tienes que ver</h3><ul style="margin:0;padding-left:20px;line-height:1.7">${E.ver.map(v=>`<li>${v}</li>`).join('')}</ul></div><div><h3 style="margin-top:0">En la clínica</h3><p>${E.q}</p>${E.fis?`<a class="lnk2" href="fisiopatologia.html#${E.fis}">Misión de Fisiopatología →</a>`:''}</div></div>
 <p style="font-size:12.5px;color:var(--mute);margin-top:10px">Papel a 25 mm/s y 10 mm/mV. Trazado simplificado para aprender el patrón; los ECG reales tienen más variación y artefactos.</p></div>`;
 drawECG($('ecv'),E);const go=id=>{ESel=id;ecgView(el,'trazos')};$('epick').appendChild(ddMenu(E.id,cats.map(c=>[c,ECGS.filter(x=>x.cat===c).map(x=>[x.id,x.n])]),go));const ix=ECGS.indexOf(E);$('eprev').onclick=()=>go(ECGS[(ix+ECGS.length-1)%ECGS.length].id);$('enext').onclick=()=>go(ECGS[(ix+1)%ECGS.length].id)}
MOD.push({id:'ecg',ico:'💓',n:'ECG',build:ecgView});
