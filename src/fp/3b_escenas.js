/* ===== escenas: unidad 3 y 4 ===== */
/* 9. Sistema nervioso */
SC.snc={tag:'esquema',
 steps:[['GABA-A: el freno del cerebro','El <b>GABA</b> abre el canal de <b>cloro</b>: entra Cl⁻, la neurona se hiperpolariza y se inhibe.',9],
  ['Benzodiacepinas y barbitúricos','Se unen a <b>otros sitios</b> del mismo canal. Las <b>benzodiacepinas</b> aumentan la <b>frecuencia</b> de apertura (necesitan GABA); los <b>barbitúricos</b> aumentan la <b>duración</b> y a dosis altas lo abren solos (más peligrosos). Antídoto de las benzodiacepinas: <b>flumazenil</b>.',11],
  ['ISRS (antidepresivos)','La serotonina se libera y se recapta por el transportador <b>SERT</b>. La <b>fluoxetina</b>, sertralina y otros ISRS lo bloquean: hay más serotonina en la hendidura. El efecto antidepresivo tarda <b>2 a 4 semanas</b>.',11],
  ['Opioides (receptor μ)','La <b>morfina</b> activa el receptor μ (proteína Gi): baja el AMPc, cierra canales de Ca²⁺ en la terminal y abre canales de K⁺. Resultado: menos transmisión del dolor. Antídoto: <b>naloxona</b>.',11]],
 draw(x){const k=x.k,u=x.u,t=x.t;let s='';
  if(k<=1){s+=MEM(20,780,230,{th:40,gap:[[330,470]]});s+=T(60,120,'Afuera',{fs:13,c:'#a9a4c0',a:'start'})+T(60,340,'Neurona (adentro)',{fs:13,c:'#a9a4c0',a:'start'});
   const op=k===0?u>.3:true,w=k===1?(Math.sin(t*4)>-.2?1:0):op?1:0;
   [[340,1],[460,-1]].forEach(([cx,d])=>s+=P(`M${cx} 175 Q${cx-6*d} 230 ${cx} 285 L${cx+40*d} 285 Q${cx+(w?28:34)*d} 230 ${cx+40*d} 175Z`,'url(#gRec2)','#eadcff',{w:1}));
   s+=C(lerp(300,372,clamp(u*3)),lerp(90,168,clamp(u*3)),9,'#6ff0c0',{f:1})+T(270,90,'GABA',{fs:12,c:'#9df0c0'});
   if(w)for(let i=0;i<7;i++){const yy=150+((t*80+i*30)%170);s+=C(400+Math.sin(i+t*3)*5,yy,5,'#5ad1ff',{f:1})}s+=T(400,135,'Cl⁻',{fs:13,c:'#9fe6ff'});
   if(k===1){s+=HEX(318,215,11)+TAG(210,190,'Benzodiacepina','#e9b949');s+=RR(474,205,18,18,5,'#ff8fc7',{f:1})+TAG(600,200,'Barbitúrico','#ff8fc7')}
   s+=TAG(400,400,'Más Cl⁻ adentro → neurona inhibida (sedación, ansiolisis, anticonvulsivo)','#9b7bff',{fs:12.5})}
  if(k===2){s+=P('M240 30 L560 30 Q580 30 580 50 L580 180 Q580 230 400 236 Q220 230 220 180 L220 50 Q220 30 240 30Z','url(#gNeu)','rgba(120,190,255,.5)',{w:2});
   s+=P('M140 300 Q400 284 660 300 L660 420 L140 420Z','rgba(150,60,90,.25)','rgba(255,140,170,.45)',{w:2});
   s+=RR(250,200,40,26,8,'#5ad1ff',{op:.85})+T(270,217,'SERT',{fs:10,c:'#00202e',w:700});s+=HEX(300,236,11)+TAG(170,190,'ISRS bloquea','#e9b949');
   for(let i=0;i<16;i++){const tx=330+(i%6)*45+Math.sin(t*2+i)*8,ty=255+(i/6|0)*10+Math.cos(t*2+i)*5;s+=C(tx,ty,4.2,'#ff8fc7',{f:1})}
   [330,420,510].forEach(rx=>s+=P(`M${rx-12} 300 L${rx-10} 278 Q${rx} 270 ${rx+10} 278 L${rx+12} 300Z`,'url(#gRec)','#bff0ff',{w:1}));
   s+=TAG(470,350,'Más serotonina en la hendidura','#ff8fc7')+T(400,60,'Terminal serotoninérgica',{fs:12,c:'#9fd6ff'})}
  if(k===3){s+=MEM(20,780,215,{th:40});let d='M300 160';for(let i=0;i<7;i++){const x0=300+i*22;d+=` L${x0+6} ${i%2?160:270} Q${x0+11} ${i%2?150:280} ${x0+16} ${i%2?160:270}`}s+=P(d,'none','#9b7bff',{w:7,f:1});
   s+=HEX(lerp(250,365,clamp(u*3)),lerp(80,150,clamp(u*3)),11)+TAG(220,80,'Morfina','#e9b949');
   s+=C(460,300,18,'#ff8fc7')+T(460,304,'Gi',{fs:12,c:'#3a0020',w:700});s+=TAG(620,290,'↓ AMPc','#ff8fc7');
   s+=RR(140,195,26,40,8,'#5ad1ff',{op:.5})+T(153,255,'Ca²⁺ cerrado',{fs:11,c:'#9fe6ff'})+RR(620,195,26,40,8,'#6ff0c0',{op:.8})+T(633,255,'K⁺ abierto',{fs:11,c:'#9df0c0'});
   for(let i=0;i<4;i++){const yy=lerp(210,330,((t*.8+i*.25)%1));s+=C(633,yy,4,'#6ff0c0',{f:1})}
   s+=TAG(400,400,'Menos liberación de neurotransmisores del dolor','#9b7bff')}
  return s}};

/* 10. Cardiovascular: potencial de acción, nefrona, SRAA */
const NEF={man:{n:'Manitol',seg:'tp',t:'<b>Manitol</b> (osmótico): se filtra y no se reabsorbe; retiene agua en el túbulo proximal y el asa. Uso: edema cerebral, hipertensión intracraneal.'},
 ace:{n:'Acetazolamida',seg:'tp',t:'<b>Acetazolamida</b>: inhibe la anhidrasa carbónica del túbulo proximal (se pierde HCO₃⁻). Uso: glaucoma, mal de altura. Produce acidosis metabólica.'},
 fur:{n:'Furosemida',seg:'asa',t:'<b>Furosemida</b> (de asa): bloquea el cotransportador <b>Na⁺-K⁺-2Cl⁻</b> de la rama ascendente gruesa, donde se reabsorbe ~25 % del Na⁺. Es la más potente. Uso: edema agudo de pulmón, insuficiencia cardiaca. RAM: hipopotasemia, ototoxicidad, hipocalcemia.'},
 tia:{n:'Hidroclorotiazida',seg:'td',t:'<b>Tiazidas</b>: bloquean el cotransportador <b>Na⁺-Cl⁻</b> del túbulo distal (~5 % del Na⁺). Uso: hipertensión. RAM: hipopotasemia, hiponatremia, hiperglucemia, hiperuricemia, <b>hipercalcemia</b> (retienen calcio).'},
 esp:{n:'Espironolactona',seg:'col',t:'<b>Espironolactona</b>: antagoniza la <b>aldosterona</b> en el túbulo colector. Ahorra potasio. Uso: insuficiencia cardiaca, ascitis por cirrosis, hiperaldosteronismo. RAM: hiperpotasemia, ginecomastia.'},
 ami:{n:'Amilorida',seg:'col',t:'<b>Amilorida</b> y triamtereno: bloquean el canal de sodio <b>ENaC</b> del colector. Ahorradores de potasio.'}};
const SRAA={no:'',ali:{n:'Aliskiren',b:0},iec:{n:'IECA (enalapril)',b:1},ara:{n:'ARA II (losartán)',b:2},esp:{n:'Espironolactona',b:3},bb:{n:'Betabloqueador',b:-1}};
SC.cardio={views:[['pa','Potencial de acción'],['nef','Diuréticos en la nefrona'],['sraa','Sistema renina-angiotensina']],tag:'esquema',anim:true,
 ctl:x=>x.view==='pa'?G('Antiarrítmico',B('cl','0','Normal',1)+B('cl','1','Clase I')+B('cl','2','Clase II')+B('cl','3','Clase III')+B('cl','4','Clase IV')):x.view==='nef'?G('Diurético',Object.entries(NEF).map(([k,d],i)=>B('d',k,d.n,i===2)).join('')):G('Fármaco',B('r','no','Sin fármaco',1)+Object.entries(SRAA).filter(([k])=>k!=='no').map(([k,d])=>B('r',k,d.n)).join('')),
 draw(x){const t=x.t;let s='';
  if(x.view==='pa'){const cl=x.v.cl||'0';s+=AXES(90,40,420,320,'Tiempo (ms)','Voltaje (mV)');const X=ms=>90+420*ms/400,Y=mv=>360-320*(mv+95)/130;
   const ap=(ms,o={})=>{const s0=o.s0||1,pl=o.pl||1;if(ms<20)return -90;if(ms<20+2*s0)return lerp(-90,25,(ms-20)/(2*s0));const a=ms-20-2*s0;if(a<15)return lerp(25,5,a/15);const b=a-15;if(b<170*pl)return 5-b/(170*pl)*15;const c=b-170*pl;if(c<90)return lerp(-10,-90,ease(c/90));return -90};
   s+=P(curve(m=>ap(m),0,400,200,X,Y),'none',cl==='0'?'#e9b949':'rgba(233,185,73,.4)',{w:cl==='0'?3:2,d:cl==='0'?null:'6 5'});
   if(cl==='1')s+=P(curve(m=>ap(m,{s0:6}),0,400,200,X,Y),'none','#5ad1ff',{w:3,f:1});if(cl==='3')s+=P(curve(m=>ap(m,{pl:1.45}),0,400,200,X,Y),'none','#ff8fc7',{w:3,f:1});
   [['0',X(22),Y(-30)],['1',X(36),Y(32)],['2',X(120),Y(14)],['3',X(250),Y(-50)],['4',X(370),Y(-82)]].forEach(([n,px,py])=>s+=C(px,py,11,'rgba(10,10,24,.85)',{s:'#cfc6ff'})+T(px,py+4,n,{fs:11,c:'#fff',w:700}));
   const cur=(t*120)%400;s+=C(X(cur),Y(ap(cur,cl==='1'?{s0:6}:cl==='3'?{pl:1.45}:{})),5,'#fff',{f:1});
   s+=RR(540,40,240,330,16,'rgba(255,255,255,.03)',{s:'rgba(255,255,255,.1)',sw:1});const info={'0':['Fases','0 entra Na⁺ · 1 sale K⁺','2 meseta: entra Ca²⁺','3 repolarización: sale K⁺','4 reposo'],
    '1':['Clase I: bloquean Na⁺','Fase 0 más lenta','Ia quinidina, procainamida','Ib lidocaína','Ic flecainida, propafenona'],'2':['Clase II: betabloqueadores','Frenan la fase 4 del','nodo sinusal y el nodo AV','Propranolol, metoprolol,','esmolol, atenolol'],
    '3':['Clase III: bloquean K⁺','Alargan la fase 3 y el QT','Amiodarona, sotalol,','dofetilida','Riesgo: torsades de pointes'],'4':['Clase IV: bloquean Ca²⁺','Actúan en los nodos (SA, AV)','Verapamilo, diltiazem','↓ conducción AV','(no las dihidropiridinas)']}[cl];
   info.forEach((l,i)=>s+=T(560,80+i*32,l,{fs:i?13:15,c:i?'#d4d0e2':'#e9b949',a:'start',w:i?500:700}));
   if(cl==='2'||cl==='4'){const NX=m=>560+200*m/600,NY=v=>350-100*(v+70)/80;const nap=m=>{m=m%300;if(m<200)return -65+20*m/200;if(m<240)return lerp(-45,10,(m-200)/40);return lerp(10,-65,(m-240)/60)};
    s+=T(660,250,'Potencial del nodo SA',{fs:12,c:'#9fe6ff'});s+=P(curve(m=>nap(m),0,600,150,NX,NY),'none','rgba(90,209,255,.4)',{w:2,d:'5 4'});s+=P(curve(m=>nap(m*.72),0,600,150,NX,NY),'none','#5ad1ff',{w:2.5,f:1});s+=T(660,370,'Fase 4 más plana = ↓ frecuencia',{fs:11,c:'#a9a4c0'})}
   return s}
  if(x.view==='nef'){const d=NEF[x.v.d||'fur'];const path='M110 110 C180 110 200 150 230 150 C290 150 300 110 340 120 C380 130 360 190 380 210 L380 400 Q400 430 420 400 L420 210 C430 160 470 140 520 150 C570 160 560 110 610 110 L680 110 L680 420';
   s+=C(80,110,34,'rgba(255,90,110,.25)',{s:'#ff8fa0',sw:2})+T(80,160,'Glomérulo',{fs:12,c:'#ffb3c6'});s+=P(path,'none','rgba(155,123,255,.3)',{w:22})+P(path,'none','rgba(220,200,255,.55)',{w:2});
   const segs={tp:[[150,90],'Túbulo proximal','65 %'],asa:[[440,320],'Asa de Henle (rama ascendente gruesa)','25 %'],td:[[540,180],'Túbulo distal','5 %'],col:[[700,300],'Túbulo colector','2–3 %']};
   Object.entries(segs).forEach(([k,[p,n,pc]])=>{const on=k===d.seg;s+=TAG(p[0],p[1],n+' · '+pc,on?'#e9b949':'rgba(255,255,255,.2)',{fs:12,op:on?1:.65})});
   const pos={tp:[260,140],asa:[420,300],td:[530,155],col:[680,260]}[d.seg];s+=C(pos[0],pos[1],18+3*Math.sin(t*4),'rgba(233,185,73,.35)',{f:1})+HEX(pos[0],pos[1],10);
   for(let i=0;i<10;i++){const u=((t*.12+i/10)%1);const pts=[[110,110],[230,150],[340,120],[380,210],[380,400],[420,400],[420,210],[520,150],[610,110],[680,110],[680,420]];const p=ptOn(pts,u);s+=C(p[0],p[1],3.5,'#5ad1ff',{op:.8})}
   s+=T(400,455,'% = proporción del sodio filtrado que se reabsorbe en ese segmento',{fs:12,c:'#a9a4c0'});return s}
  const r=SRAA[x.v.r||'no']||{},bl=r.b;const nodes=[[110,90,'Angiotensinógeno','(hígado)'],[330,90,'Angiotensina I',''],[550,90,'Angiotensina II',''],[550,230,'Receptor AT1','vasoconstricción'],[330,370,'Aldosterona','retiene Na⁺ y agua'],[700,370,'↑ Presión arterial','']];
  const arrows=[[0,1,'Renina (riñón)'],[1,2,'ECA (pulmón)'],[2,3,''],[3,4,''],[4,5,''],[3,5,'']];
  const dead=new Set();if(bl===0)[1,2,3,4,5].forEach(i=>dead.add(i));if(bl===1)[2,3,4,5].forEach(i=>dead.add(i));if(bl===2)[3,4,5].forEach(i=>dead.add(i));if(bl===3)dead.add(4);
  arrows.forEach(([a,b,l],i)=>{const A=nodes[a],Bn=nodes[b],blk=(bl===0&&i===0)||(bl===1&&i===1)||(bl===2&&i===2)||(bl===3&&i===4);const off=dead.has(b);
   s+=L(A[0]+(Bn[0]>A[0]?75:0),A[1]+(Bn[1]>A[1]?22:0),Bn[0]-(Bn[0]>A[0]?75:0),Bn[1]-(Bn[1]>A[1]?22:0),off?'rgba(255,255,255,.15)':'#cfc6ff',{w:2,m:!off});
   const mx=(A[0]+Bn[0])/2,my=(A[1]+Bn[1])/2;if(l)s+=T(mx,my-34,l,{fs:12,c:'#a9a4c0'});if(blk)s+=L(mx-12,my-2,mx+12,my+18,'#ff4d6d',{w:4})+L(mx+12,my-2,mx-12,my+18,'#ff4d6d',{w:4})+TAG(mx,my+40,'💊 '+r.n,'#e9b949',{fs:12});
   if(!off&&!blk){const u=(t*.5+i*.2)%1;s+=C(lerp(A[0],Bn[0],u),lerp(A[1],Bn[1],u),4,'#e9b949',{f:1})}});
  nodes.forEach(([nx,ny,n,sub],i)=>{const off=dead.has(i);s+=RR(nx-75,ny-22,150,44,14,off?'rgba(255,255,255,.03)':'rgba(155,123,255,.18)',{s:off?'rgba(255,255,255,.12)':'#9b7bff'})+T(nx,ny+(sub?-2:5),n,{fs:13,c:off?'#6e6a82':'#fff',w:600})+(sub?T(nx,ny+14,sub,{fs:10.5,c:off?'#5e5a72':'#bdb8d2'}):'')});
  s+=T(140,250,'Bradicinina → (ECA la degrada)',{fs:12,c:'#a9a4c0',a:'start'});if(bl===1)s+=TAG(200,285,'IECA: ↑ bradicinina → tos seca, angioedema','#ff8fc7',{fs:12});
  if(bl===-1)s+=TAG(200,150,'💊 Betabloqueador: ↓ liberación de renina','#e9b949',{fs:12});return s},
 cap(x){if(x.view==='pa')return 'Potencial de acción de una célula del músculo ventricular. La <b>clasificación de Vaughan Williams</b> agrupa los antiarrítmicos según el canal o receptor que bloquean. Toca cada clase. (La digoxina y la adenosina quedan fuera de esta clasificación.)';
  if(x.view==='nef')return NEF[x.v.d||'fur'].t;const r=x.v.r||'no';return {no:'Cuando baja la presión o el flujo renal, el riñón libera <b>renina</b>. La <b>angiotensina II</b> contrae los vasos y estimula la <b>aldosterona</b>: sube la presión. Bloquear esta cascada protege el corazón y el riñón.',
   ali:'<b>Aliskiren</b> inhibe la renina directamente: se detiene toda la cascada.',iec:'Los <b>IECA</b> (enalapril, captopril) bloquean la ECA: no se forma angiotensina II. Como la ECA también degrada la bradicinina, esta se acumula: <b>tos seca</b> (10 %) y angioedema. Contraindicados en el embarazo. Riesgo de hiperpotasemia.',
   ara:'Los <b>ARA II</b> (losartán, valsartán) bloquean el receptor AT1. Igual de útiles que los IECA, sin tos (no acumulan bradicinina). También contraindicados en el embarazo.',esp:'La <b>espironolactona</b> bloquea el receptor de aldosterona: menos retención de sodio y menos fibrosis cardiaca. Uso: insuficiencia cardiaca, hiperaldosteronismo.',bb:'Los <b>betabloqueadores</b> frenan los receptores β1 de las células yuxtaglomerulares: se libera menos renina.'}[r]}};

/* 11. Inflamación: cascada del ácido araquidónico */
const INF={no:{n:'Sin fármaco'},cor:{n:'Corticoides',blk:['pla'],t:'Los <b>corticoides</b> (prednisona, dexametasona) inducen la lipocortina, que inhibe la <b>fosfolipasa A2</b>: se frenan a la vez prostaglandinas y leucotrienos. Además bajan citocinas y la respuesta inmunitaria. Por eso son tan potentes y tienen tantos efectos adversos (Cushing, hiperglucemia, osteoporosis, infecciones).'},
 aine:{n:'AINE no selectivo',blk:['cox1','cox2'],t:'Los <b>AINE no selectivos</b> (ibuprofeno, naproxeno, diclofenaco) bloquean la COX-1 y la COX-2: bajan el dolor, la fiebre y la inflamación, pero también la protección del estómago (<b>úlcera</b>) y el flujo renal (falla renal, retención de sodio).'},
 cox:{n:'Coxib (celecoxib)',blk:['cox2'],t:'Los <b>coxibs</b> bloquean solo la COX-2: menos daño gástrico, pero más riesgo de <b>trombosis</b> (baja la prostaciclina y queda el tromboxano sin oposición).'},
 asa:{n:'Aspirina (dosis baja)',blk:['cox1'],irr:1,t:'La <b>aspirina</b> acetila la COX-1 de forma <b>irreversible</b>. La plaqueta no tiene núcleo y no fabrica COX nueva: sin <b>tromboxano A2</b> durante toda su vida (7 a 10 días). Por eso a dosis bajas (75–100 mg) es antiagregante.'},
 mon:{n:'Montelukast',blk:['cyslt'],t:'El <b>montelukast</b> bloquea el receptor CysLT1 de los <b>leucotrienos</b>: menos broncoconstricción. Uso: asma, rinitis alérgica.'},
 par:{n:'Paracetamol',blk:[],t:'El <b>paracetamol</b> baja el dolor y la fiebre actuando sobre todo en el SNC; casi no es antiinflamatorio ni daña el estómago. En sobredosis su metabolito (NAPQI) destruye el hígado: antídoto <b>N-acetilcisteína</b>.'}};
SC.inflam={anim:true,tag:'esquema',
 ctl:G('Fármaco',Object.entries(INF).map(([k,d],i)=>B('f',k,d.n,i===0)).join('')),
 draw(x){const f=INF[x.v.f||'no'],blk=new Set(f.blk||[]),t=x.t;let s='';
  const N={mem:[400,40,'Fosfolípidos de membrana'],aa:[400,145,'Ácido araquidónico'],cox1:[200,240,'COX-1 (constitutiva)'],cox2:[400,240,'COX-2 (inducible)'],lox:[640,240,'5-LOX'],
   p1:[110,360,'TXA2 · PGE2 · PGI2'],p2:[400,360,'Prostaglandinas'],lt:[640,340,'Leucotrienos'],cyslt:[640,420,'Receptor CysLT1']};
  const E=[['mem','aa','pla','Fosfolipasa A2'],['aa','cox1','cox1'],['aa','cox2','cox2'],['aa','lox'],['cox1','p1'],['cox2','p2'],['lox','lt'],['lt','cyslt','cyslt']];
  const off=new Set();const cut=k=>{off.add(k);E.filter(e=>e[0]===k).forEach(e=>cut(e[1]))};
  if(blk.has('pla'))cut('aa');if(blk.has('cox1'))cut('p1');if(blk.has('cox2'))cut('p2');if(blk.has('cyslt'))off.add('eff');
  E.forEach(([a,b,bk,lb])=>{const A=N[a],Bn=N[b],dead=off.has(b);const isB=bk&&blk.has(bk);
   s+=L(A[0],A[1]+22,Bn[0],Bn[1]-22,dead?'rgba(255,255,255,.14)':'#cfc6ff',{w:2,m:!dead});
   if(lb)s+=T(A[0]+14,(A[1]+Bn[1])/2+4,lb,{fs:12,c:'#a9a4c0',a:'start'});
   const mx=(A[0]+Bn[0])/2,my=(A[1]+Bn[1])/2+(b==='cox1'||b==='cox2'?6:0);
   if(isB)s+=L(mx-12,my-12,mx+12,my+12,'#ff4d6d',{w:4})+L(mx+12,my-12,mx-12,my+12,'#ff4d6d',{w:4});
   if(!dead&&!isB){const u=(t*.45+a.length*.13)%1;s+=C(lerp(A[0],Bn[0],u),lerp(A[1]+22,Bn[1]-22,u),4,'#e9b949',{f:1})}});
  if(blk.has('cyslt'))s+=L(628,398,652,422,'#ff4d6d',{w:4})+L(652,398,628,422,'#ff4d6d',{w:4});
  Object.entries(N).forEach(([k,[nx,ny,n]])=>{const dead=off.has(k)||(blk.has(k)&&k!=='pla');const w=n.length*7.4+26;
   s+=RR(nx-w/2,ny-20,w,40,14,dead?'rgba(255,255,255,.03)':'rgba(155,123,255,.18)',{s:dead?'rgba(255,255,255,.12)':blk.has(k)?'#ff4d6d':'#9b7bff'})+T(nx,ny+5,n,{fs:13,c:dead?'#6e6a82':'#fff',w:600})});
  s+=T(110,398,'estómago · plaquetas · riñón',{fs:11,c:off.has('p1')?'#ff8fa0':'#a9a4c0'});s+=T(400,398,'dolor · fiebre · inflamación',{fs:11,c:off.has('p2')?'#9df0c0':'#a9a4c0'});
  if(f.irr)s+=TAG(200,190,'irreversible','#ff8fc7',{fs:11.5});return s},
 cap(x){const f=x.v.f||'no';return f==='no'?'Del daño de la membrana nace el <b>ácido araquidónico</b>. La <b>COX-1</b> (siempre activa) protege el estómago, el riñón y hace el tromboxano de las plaquetas; la <b>COX-2</b> aparece con la inflamación. La <b>5-LOX</b> forma leucotrienos (asma, quimiotaxis). Toca un fármaco para ver dónde corta.':INF[f].t}};

/* 12. Endocrino */
const TIR={no:{n:'Normal'},levo:{n:'Levotiroxina',t:'La <b>levotiroxina</b> (T4) reemplaza la hormona en el <b>hipotiroidismo</b>. Se toma en ayunas; se ajusta por la TSH cada 6–8 semanas.',up:1},meti:{n:'Metimazol / PTU',t:'El <b>metimazol</b> y el <b>propiltiouracilo</b> inhiben la tiroperoxidasa (TPO): no se forma T4/T3. Uso: <b>hipertiroidismo</b> (Graves). RAM grave: agranulocitosis. El PTU se prefiere en el 1.er trimestre del embarazo.',dn:1},
 yod:{n:'Yodo radiactivo',t:'El <b>yodo-131</b> lo capta la tiroides y destruye el tejido: tratamiento definitivo del hipertiroidismo. Contraindicado en el embarazo.',dn:1},bb:{n:'Propranolol',t:'El <b>propranolol</b> no cambia las hormonas, pero alivia los síntomas adrenérgicos del hipertiroidismo (taquicardia, temblor) y reduce la conversión de T4 a T3.'}};
const DM={met:{n:'Metformina',o:'hig',t:'<b>Metformina</b> (biguanida): baja la producción de glucosa en el <b>hígado</b> (activa la AMPK). Opción inicial frecuente en la diabetes tipo 2, aunque desde el consenso ADA/EASD 2026 ya no es obligatoria: con enfermedad cardiovascular o renal se empieza con iSGLT2 o arGLP-1. No da hipoglucemia; RAM: molestias digestivas, déficit de B12, acidosis láctica (rara; evitar si ClCr &lt; 30).'},
 sul:{n:'Sulfonilureas',o:'pan',t:'<b>Glibenclamida</b>, glimepirida: cierran el canal K-ATP de la célula β y liberan insulina. RAM: <b>hipoglucemia</b>, aumento de peso.'},
 dpp:{n:'iDPP-4 / GLP-1',o:'pan',t:'Los <b>análogos de GLP-1</b> (liraglutida, semaglutida) y los <b>iDPP-4</b> (sitagliptina) aumentan la insulina según la glucosa y bajan el glucagón; los GLP-1 además bajan peso y retardan el vaciamiento gástrico.'},
 tzd:{n:'Pioglitazona',o:'mus',t:'Las <b>tiazolidinedionas</b> (pioglitazona) activan PPAR-γ: más sensibilidad a la insulina en <b>músculo y grasa</b>. RAM: edema, insuficiencia cardiaca, aumento de peso, fracturas.'},
 sglt:{n:'iSGLT2',o:'rin',t:'Los <b>iSGLT2</b> (empagliflozina, dapagliflozina) bloquean la reabsorción de glucosa en el <b>túbulo proximal</b>: se elimina glucosa por la orina. Protegen el corazón y el riñón. RAM: infecciones genitales, cetoacidosis euglucémica.'},
 aca:{n:'Acarbosa',o:'int',t:'La <b>acarbosa</b> inhibe la α-glucosidasa del <b>intestino</b>: los carbohidratos se absorben más lento. RAM: flatulencia.'},
 ins:{n:'Insulina',o:'mus',t:'La <b>insulina</b> mete la glucosa a músculo y grasa (GLUT4) y frena la producción hepática. Ultrarrápidas (lispro, aspart), rápida (regular), intermedia (NPH), basales (glargina, detemir). RAM: hipoglucemia, hipopotasemia.'}};
SC.endo={views:[['beta','Célula β y secreción de insulina'],['tir','Eje tiroideo'],['dm','Dónde actúan los antidiabéticos']],tag:'esquema',anim:true,
 ctl:x=>x.view==='tir'?G('Fármaco',Object.entries(TIR).map(([k,d],i)=>B('tf',k,d.n,i===0)).join('')):x.view==='dm'?G('Fármaco',Object.entries(DM).map(([k,d],i)=>B('dm',k,d.n,i===0)).join('')):'',
 steps:x=>x.view==='beta'?[['Entra la glucosa','Después de comer, la <b>glucosa</b> entra a la célula β del páncreas por el transportador <b>GLUT2</b>.',8],
  ['Sube el ATP','La glucosa se metaboliza y sube el <b>ATP</b>.',7],['Se cierra el canal K-ATP','El ATP cierra el canal de <b>potasio sensible a ATP</b>. Las <b>sulfonilureas</b> (glibenclamida) y las meglitinidas lo cierran sin necesidad de glucosa: por eso pueden causar hipoglucemia.',10],
  ['Despolarización y Ca²⁺','Al no salir K⁺, la membrana se despolariza y se abren canales de <b>calcio</b>.',8],['Sale la insulina','El Ca²⁺ dispara la exocitosis de los gránulos de <b>insulina</b>.',8]]:null,
 draw(x){const t=x.t;let s='';
  if(x.view==='beta'){const k=x.k,u=x.u;s+=P('M120 60 Q400 20 680 60 Q740 235 680 410 Q400 450 120 410 Q60 235 120 60Z','url(#gCell)','rgba(200,170,255,.5)',{w:3});s+=T(400,250,'Célula β',{fs:14,c:'#cdb8ff',op:.5});
   s+=RR(100,190,40,50,10,'#6ff0c0',{op:.8})+T(120,180,'GLUT2',{fs:11,c:'#9df0c0'});const gp=ptOn([[30,215],[120,215],[260,230]],k===0?u:1);if(k<=1)s+=HEX(gp[0],gp[1],11,'#6ff0c0');
   if(k>=1)for(let i=0;i<(k===1?Math.round(u*8):8);i++)s+=C(270+(i%4)*24,270+(i/4|0)*24,8,'#e9b949',{f:1})+T(270+(i%4)*24,273+(i/4|0)*24,'ATP',{fs:5.5,c:'#2a1a00',w:700});
   const closed=k>=2;s+=RR(640,110,40,60,10,closed?'rgba(255,122,138,.6)':'#5ad1ff',{op:.85})+T(660,100,'Canal K-ATP',{fs:11,c:'#9fe6ff'});if(!closed)for(let i=0;i<3;i++)s+=C(lerp(640,720,(t+i*.33)%1),140,4,'#5ad1ff',{f:1});else s+=L(645,115,675,165,'#ff4d6d',{w:3});
   if(k===2)s+=TAG(560,200,'💊 Sulfonilureas también lo cierran','#e9b949',{fs:12});
   s+=RR(640,300,40,60,10,k>=3?'#e9b949':'rgba(255,255,255,.15)',{op:.85})+T(660,380,'Canal de Ca²⁺',{fs:11,c:'#ffe08a'});if(k>=3)for(let i=0;i<4;i++)s+=C(lerp(720,600,(t*.8+i*.25)%1),330,4,'#5ad1ff',{f:1});
   for(let i=0;i<6;i++){const gx=430+(i%3)*50,gy=150+(i/3|0)*50,go=k===4?ease(clamp(u*1.5-i*.1)):0;s+=C(lerp(gx,gx,go),lerp(gy,40,go),14,'rgba(255,143,199,.3)',{s:'#ff8fc7'})+C(lerp(gx,gx,go),lerp(gy,40,go),6,'#ff8fc7',{f:1})}
   if(k===4)s+=TAG(480,445,'Insulina a la sangre','#ff8fc7');return s}
  if(x.view==='tir'){const f=TIR[x.v.tf||'no'];const N=[[400,60,'Hipotálamo','TRH'],[400,180,'Hipófisis','TSH'],[400,320,'Tiroides','T4 y T3']];
   N.forEach(([nx,ny,n,h],i)=>{s+=RR(nx-90,ny-26,180,52,18,'rgba(155,123,255,.18)',{s:'#9b7bff'})+T(nx,ny+5,n,{fs:15,c:'#fff',w:600});if(i<2){s+=L(nx,ny+28,nx,N[i+1][1]-28,'#cfc6ff',{w:2,m:1})+T(nx+14,(ny+N[i+1][1])/2+4,h,{fs:13,c:'#e9b949',a:'start',w:700})}});
   const lv=f.up?1.35:f.dn?.45:1;s+=P('M490 320 C640 300 640 80 490 60','none','#ff8fc7',{w:2,d:'6 5',m:1})+P('M490 320 C580 300 580 190 490 180','none','#ff8fc7',{w:2,d:'6 5',m:1})+T(650,200,'Retroalimentación',{fs:12,c:'#ffc2e0'})+T(650,216,'negativa',{fs:12,c:'#ffc2e0'});
   s+=T(400,395,'T4 y T3 en sangre',{fs:13,c:'#a9a4c0'});s+=RR(250,405,300,16,8,'rgba(255,255,255,.07)')+RR(250,405,300*Math.min(1,lv/1.5),16,8,f.up?'#ff8fc7':f.dn?'#5ad1ff':'#6ff0c0',{f:1});
   for(let i=0;i<5;i++){const u=(t*.4+i*.2)%1;s+=C(lerp(400,400,u),lerp(348,392,u),3.5,'#e9b949',{op:lv>.6?1:.4})}
   if(f.n!=='Normal'){const pos=x.v.tf==='levo'?[180,380]:x.v.tf==='bb'?[180,250]:[180,320];s+=TAG(pos[0],pos[1],'💊 '+f.n,'#e9b949')}return s}
  const d=DM[x.v.dm||'met'];const O={hig:[250,150,'Hígado'],pan:[430,200,'Páncreas'],int:[380,320,'Intestino'],mus:[640,140,'Músculo y grasa'],rin:[620,310,'Riñón']};
  Object.entries(O).forEach(([k,[ox,oy,n]])=>{const on=k===d.o;s+=C(ox,oy,on?54+3*Math.sin(t*3):46,on?'rgba(233,185,73,.2)':'rgba(155,123,255,.1)',{s:on?'#e9b949':'rgba(155,123,255,.5)',sw:2,f:on})+T(ox,oy+5,n,{fs:14,c:on?'#fff':'#bdb8d2',w:600})});
  s+=TAG(O[d.o][0],O[d.o][1]+78,'💊 '+d.n,'#e9b949');return s},
 cap(x){if(x.view==='tir')return TIR[x.v.tf||'no'].t||'El hipotálamo libera <b>TRH</b>, la hipófisis <b>TSH</b> y la tiroides <b>T4</b> (más) y <b>T3</b> (la activa). Si hay mucha hormona, frena al hipotálamo y a la hipófisis (retroalimentación negativa): por eso la <b>TSH</b> es el mejor examen para controlar el tratamiento.';
  if(x.view==='dm')return DM[x.v.dm||'met'].t;return ''}};

/* 13. Vías de administración */
const VIAS={vo:{n:'Oral',F:'5–100 % (variable)',ini:'30–90 min',pts:[[400,62],[400,120],[405,190],[420,250],[380,290],[350,215],[400,170]],tx:'La más usada, cómoda y barata. Pasa por el estómago y el intestino y luego por el <b>hígado</b> (efecto de <b>primer paso</b>) antes de llegar a la circulación: baja la biodisponibilidad (ej.: nitroglicerina oral casi no sirve, morfina ~30 %).',ka:1,Fv:.5},
 sl:{n:'Sublingual',F:'alta',ini:'1–5 min',pts:[[400,62],[400,90],[400,135],[400,170]],tx:'Se absorbe por la mucosa de la boca directo a la circulación sistémica: <b>evita el primer paso</b>. Ej.: nitroglicerina en la angina, captopril.',ka:6,Fv:.9},
 iv:{n:'Intravenosa',F:'100 %',ini:'inmediato',pts:[[300,250],[340,200],[380,175],[400,170]],tx:'Va directo a la sangre: biodisponibilidad del <b>100 %</b> y efecto inmediato; permite ajustar la dosis. Riesgos: flebitis, infección, sobredosis rápida, embolia.',ka:99,Fv:1},
 im:{n:'Intramuscular',F:'75–100 %',ini:'10–30 min',pts:[[460,330],[440,260],[420,200],[400,170]],tx:'En el deltoides o el glúteo. Absorción rápida por la buena irrigación del músculo; las formas de depósito liberan por semanas (penicilina benzatínica).',ka:2.5,Fv:.9},
 sc:{n:'Subcutánea',F:'75–100 %',ini:'15–30 min',pts:[[440,265],[425,215],[400,170]],tx:'En el tejido graso bajo la piel: absorción lenta y constante. Ej.: insulina, heparina de bajo peso, vacunas.',ka:1.5,Fv:.85},
 inh:{n:'Inhalatoria',F:'variable',ini:'1–5 min',pts:[[400,62],[400,100],[380,140],[370,155]],tx:'Llega directo a los bronquios: efecto local con dosis pequeñas y menos efectos sistémicos (salbutamol, budesonida). También anestésicos generales.',ka:5,Fv:.8},
 rec:{n:'Rectal',F:'30–100 %',ini:'5–30 min',pts:[[400,345],[400,300],[400,240],[400,170]],tx:'Útil si hay vómitos o el paciente no puede tragar (diazepam en convulsiones de niños, paracetamol). Evita en parte el primer paso.',ka:1.8,Fv:.7},
 td:{n:'Transdérmica',F:'variable',ini:'horas',pts:[[330,150],[360,160],[400,170]],tx:'Parches que liberan el fármaco de forma constante por días: fentanilo, nitroglicerina, nicotina, estrógenos.',ka:.25,Fv:.8}};
const BODY='M400 22 C424 22 438 40 436 62 C434 84 420 96 412 100 L414 112 C448 118 476 128 486 150 L512 250 C516 266 504 270 498 256 L470 168 L468 250 C470 290 466 320 458 350 L452 440 C450 456 432 456 432 440 L420 330 L408 330 L404 330 L392 330 L380 330 L368 440 C368 456 350 456 348 440 L342 350 C334 320 330 290 332 250 L330 168 L302 256 C296 270 284 266 288 250 L314 150 C324 128 352 118 386 112 L388 100 C380 96 366 84 364 62 C362 40 376 22 400 22Z';
SC.vias={anim:true,tag:'esquema',
 ctl:G('Vía',Object.entries(VIAS).map(([k,v],i)=>B('via',k,v.n,i===0)).join('')),
 bg(){let s=P(BODY,'url(#gBody)','rgba(155,123,255,.55)',{w:2});s+=C(400,170,16,'rgba(255,90,110,.25)',{s:'#ff8fa0'})+T(400,174,'♥',{fs:13,c:'#ff8fa0'});
  s+=P('M372 210 Q360 230 376 246 Q392 252 400 236 Q396 214 372 210Z','rgba(160,90,60,.5)','#d48a6a',{w:1})+T(330,232,'Hígado',{fs:11,c:'#e0a080',a:'end'});
  s+=AXES(560,70,210,170,'Tiempo','Concentración');return s},
 draw(x){const v=VIAS[x.v.via||'vo'],t=x.t;let s='';const u=(t*.35)%1.3;const p=ptOn(v.pts,clamp(u));
  s+=P('M'+v.pts.map(q=>q.join(' ')).join(' L'),'none','rgba(233,185,73,.55)',{w:3,d:'5 6'});s+=HEX(p[0],p[1],9);
  if(x.v.via==='vo'||!x.v.via)s+=TAG(300,290,'Primer paso hepático','#ff8fc7',{fs:11.5});
  const X=h=>560+210*h/12,Y=c=>240-160*Math.min(c,1.1);const f=(h,ka,F)=>{const ke=.35;if(ka>50)return F*Math.exp(-ke*h);return F*ka/(ka-ke)*(Math.exp(-ke*h)-Math.exp(-ka*h))*1};
  s+=P(curve(h=>f(h,99,1),0,12,80,X,Y),'none','rgba(255,255,255,.3)',{w:2,d:'5 5'})+P(curve(h=>f(h,v.ka,v.Fv),0,12,80,X,Y),'none','#e9b949',{w:3,f:1});
  s+=T(765,90,'– – IV',{fs:11,c:'#bdb8d2',a:'end'});
  s+=RR(560,290,210,140,14,'rgba(255,255,255,.03)',{s:'rgba(255,255,255,.1)',sw:1});s+=T(575,320,v.n,{fs:16,c:'#e9b949',a:'start',w:700});
  s+=T(575,352,'Biodisponibilidad: '+v.F,{fs:13,c:'#d4d0e2',a:'start'})+T(575,380,'Inicio del efecto: '+v.ini,{fs:13,c:'#d4d0e2',a:'start'});return s},
 cap(x){return VIAS[x.v.via||'vo'].tx}};

/* 14. Reacciones adversas: algoritmo de Naranjo */
const NARANJO=[['¿Hay informes previos concluyentes sobre esta reacción?',1,0],['¿La reacción apareció después de dar el fármaco?',2,-1],['¿Mejoró al suspenderlo o al dar un antagonista específico?',1,0],['¿Reapareció al volver a darlo?',2,-1],['¿Hay otras causas que puedan explicarla?',-1,2],['¿Reapareció con un placebo?',-1,1],['¿Se detectó el fármaco en sangre en concentración tóxica?',1,0],['¿Fue más intensa al subir la dosis o más leve al bajarla?',1,0],['¿El paciente tuvo una reacción parecida con el mismo fármaco o uno similar?',1,0],['¿Se confirmó con alguna prueba objetiva?',1,0]];
SC.ram={html:true,
 build(h){const ans=Array(10).fill(null);
  h.innerHTML=`<p style="margin:0 0 10px;color:#d4d0e2;font-size:14.5px">Ejemplo para practicar: <b>exantema</b> 5 días después de iniciar amoxicilina, que mejora al suspenderla. Responde el <b>algoritmo de Naranjo</b> para saber si la reacción es causada por el fármaco.</p>
  <div class="nar">${NARANJO.map((q,i)=>`<div class="it"><span>${i+1}. ${q[0]}</span><span class="opt">${['Sí','No','No se sabe'].map((o,j)=>`<button data-q="${i}" data-a="${j}">${o}</button>`).join('')}</span></div>`).join('')}</div>
  <div class="score"><b id="n-sc">0</b><div><div id="n-cat" style="font-weight:600">Responde las preguntas</div><div style="font-size:13px;color:#d4d0e2">≥ 9 definida · 5–8 probable · 1–4 posible · ≤ 0 dudosa</div></div></div>
  <h4 style="margin:14px 0 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute)">Tipos de reacción adversa</h4>
  <div class="cards6"><div><b>A · Aumentada</b>Dependiente de la dosis, predecible, la más frecuente (hipoglucemia por insulina, sangrado por warfarina).</div><div><b>B · Bizarra</b>No depende de la dosis, impredecible, grave (anafilaxia a penicilina, hipertermia maligna).</div><div><b>C · Crónica</b>Por uso prolongado (Cushing por corticoides, nefropatía por analgésicos).</div><div><b>D · Diferida</b>Aparece tarde (teratogenia, cáncer secundario).</div><div><b>E · Fin del uso</b>Al suspender (abstinencia, rebote de betabloqueadores o corticoides).</div><div><b>F · Falla</b>Falla terapéutica inesperada (por interacción, ej.: anticonceptivo + rifampicina).</div></div>
  <h4 style="margin:14px 0 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute)">Hipersensibilidad (Gell y Coombs)</h4>
  <div class="cards6"><div><b>Tipo I · IgE</b>Inmediata: urticaria, broncoespasmo, anafilaxia (penicilina). Tratamiento: adrenalina IM.</div><div><b>Tipo II · citotóxica</b>Anticuerpos contra células: anemia hemolítica (metildopa), trombocitopenia (heparina).</div><div><b>Tipo III · inmunocomplejos</b>Enfermedad del suero, vasculitis (sueros heterólogos).</div><div><b>Tipo IV · linfocitos T</b>Tardía: dermatitis de contacto, Stevens-Johnson y NET (sulfas, carbamazepina, alopurinol).</div></div>`;
  const upd=()=>{let sc=0;ans.forEach((a,i)=>{if(a===0)sc+=NARANJO[i][1];else if(a===1)sc+=NARANJO[i][2]});$('n-sc').textContent=sc;const n=ans.filter(a=>a!=null).length;
   $('n-cat').innerHTML=n<10?`Llevas ${n} de 10`:sc>=9?'<span style="color:#6ff0c0">RAM definida</span>':sc>=5?'<span style="color:#c8f07a">RAM probable</span>':sc>=1?'<span style="color:#e9b949">RAM posible</span>':'<span style="color:#ff7a8a">RAM dudosa</span>';
   if(n===10&&!h._done){h._done=1;award(10,$('n-sc'));toast('Algoritmo completo: ¡notifica la sospecha de RAM a farmacovigilancia!')}};
  h.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=+b.dataset.q;ans[q]=+b.dataset.a;h.querySelectorAll(`[data-q="${q}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));upd()})}};

/* 15. Toxicidad: antídotos */
const ANT=[['Paracetamol','N-acetilcisteína'],['Opioides (morfina, fentanilo)','Naloxona'],['Benzodiacepinas','Flumazenil'],['Organofosforados (insecticidas)','Atropina + pralidoxima'],['Warfarina','Vitamina K'],['Heparina','Sulfato de protamina'],['Digoxina','Anticuerpos antidigoxina (Fab)'],['Metanol / etilenglicol','Fomepizol o etanol'],['Hierro','Deferoxamina'],['Isoniazida','Piridoxina (vitamina B6)'],['Monóxido de carbono','Oxígeno al 100 % / hiperbárico'],['Cianuro','Hidroxocobalamina'],['Betabloqueadores','Glucagón'],['Anticolinérgicos (atropina)','Fisostigmina'],['Dabigatrán','Idarucizumab']];
SC.toxic={html:true,
 build(h){let sel=null,done=0,miss=0;const L=shuf(ANT.map((a,i)=>i)).slice(0,8),Rr=shuf(L.slice());
  h.innerHTML=`<p style="margin:0 0 10px;color:#d4d0e2;font-size:14.5px"><b>Une cada tóxico con su antídoto.</b> Toca uno de la izquierda y luego su pareja. +3 XP por acierto.</p>
  <div class="match"><div class="col">${L.map(i=>`<button data-l="${i}">${ANT[i][0]}</button>`).join('')}</div><div class="col">${Rr.map(i=>`<button data-r="${i}">${ANT[i][1]}</button>`).join('')}</div></div>
  <div class="score" id="m-sc" hidden></div><button class="chip" id="m-new" style="margin-top:10px">Otra ronda</button>
  <h4 style="margin:16px 0 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute)">Toxíndromes</h4>
  <div class="cards6"><div><b>Colinérgico</b>Miosis, sialorrea, lagrimeo, broncorrea, bradicardia, diarrea (organofosforados).</div><div><b>Anticolinérgico</b>Midriasis, piel seca y roja, hipertermia, retención urinaria, delirio (atropina, antihistamínicos, tricíclicos).</div><div><b>Simpaticomimético</b>Midriasis, taquicardia, hipertensión, sudoración, agitación (cocaína, anfetaminas).</div><div><b>Opioide</b>Miosis puntiforme, depresión respiratoria, coma.</div><div><b>Sedante-hipnótico</b>Sueño profundo, hipotonía, pupilas normales o pequeñas (benzodiacepinas, barbitúricos).</div><div><b>Serotoninérgico</b>Hipertermia, clonus, diarrea, agitación (ISRS + IMAO, tramadol).</div></div>`;
  const ls=h.querySelectorAll('[data-l]'),rs=h.querySelectorAll('[data-r]');
  ls.forEach(b=>b.onclick=()=>{if(b.classList.contains('done'))return;sel=+b.dataset.l;ls.forEach(x=>x.classList.toggle('sel',x===b))});
  rs.forEach(b=>b.onclick=()=>{if(sel==null||b.classList.contains('done'))return;const r=+b.dataset.r;
   if(r===sel){b.classList.add('done');h.querySelector(`[data-l="${sel}"]`).classList.replace('sel','done');done++;award(3,b);sel=null;
    if(done===8){const m=$('m-sc');m.hidden=false;m.innerHTML=`<b>${8-Math.min(8,miss)}</b><div>Ronda completa con ${miss} error${miss===1?'':'es'}.${miss===0?' ¡Perfecto! +10 XP extra':''}</div>`;if(miss===0)award(10,m)}}
   else{miss++;b.classList.remove('no');void b.offsetWidth;b.classList.add('no')}});
  $('m-new').onclick=()=>this.build(h)}};

/* 16. Farmacología de las drogas: circuito de recompensa */
const DRG={no:{n:'Sin droga',r:1},coc:{n:'Cocaína',r:3.2,t:'La <b>cocaína</b> bloquea el transportador de dopamina (<b>DAT</b>) y también el de NA y serotonina: la dopamina se queda en la hendidura. Euforia intensa y corta; riesgo de infarto, arritmias, ACV. Además es anestésico local (bloquea canales de Na⁺).'},
 anf:{n:'Anfetaminas',r:3,t:'Las <b>anfetaminas</b> y la metanfetamina entran a la terminal, vacían las vesículas e invierten el transportador: liberan grandes cantidades de dopamina y NA. Psicosis, hipertermia, desgaste dental.'},
 opi:{n:'Opioides',r:2.5,t:'Los <b>opioides</b> activan receptores μ en interneuronas GABA del área tegmental ventral: se quita el freno y la neurona dopaminérgica descarga más (<b>desinhibición</b>). Tolerancia y dependencia física intensas; muerte por depresión respiratoria.'},
 alc:{n:'Alcohol',r:1.8,t:'El <b>alcohol</b> potencia el GABA-A, bloquea el receptor NMDA de glutamato y libera dopamina y opioides endógenos. Abstinencia grave: temblor, convulsiones, <b>delirium tremens</b> (se trata con benzodiacepinas). Dar <b>tiamina</b> antes que glucosa (Wernicke).'},
 nic:{n:'Nicotina',r:2,t:'La <b>nicotina</b> activa receptores nicotínicos (α4β2) en las neuronas dopaminérgicas. Muy adictiva. Tratamiento: parches o chicles de nicotina, vareniclina (agonista parcial), bupropión.'},
 thc:{n:'Cannabis',r:1.6,t:'El <b>THC</b> activa receptores <b>CB1</b> en terminales GABA y glutamato: menos GABA, más dopamina. Efectos: euforia, hambre, taquicardia, ojos rojos, alteración de la memoria; puede desencadenar psicosis.'}};
const BRAIN='M190 250 C170 160 240 80 360 70 C480 60 600 90 640 170 C670 230 650 290 600 310 C580 340 520 350 470 340 C440 360 420 380 410 420 L380 420 C390 380 380 350 350 340 C280 340 210 320 190 250Z';
SC.drogas={anim:true,tag:'esquema',
 ctl:G('Droga',Object.entries(DRG).map(([k,d],i)=>B('dr',k,d.n,i===0)).join('')),
 bg(){let s=P(BRAIN,'rgba(255,170,200,.08)','rgba(255,170,200,.45)',{w:2});s+=P('M560 330 C600 330 640 350 630 385 C615 410 560 405 540 380 C530 360 540 335 560 330Z','rgba(255,170,200,.06)','rgba(255,170,200,.35)',{w:1.5})+T(590,372,'Cerebelo',{fs:11,c:'#ffc2d8'});
  s+=C(430,310,18,'rgba(90,209,255,.25)',{s:'#5ad1ff'})+T(430,346,'Área tegmental ventral',{fs:12,c:'#9fe6ff'});s+=C(330,230,20,'rgba(233,185,73,.2)',{s:'#e9b949'})+T(330,268,'Núcleo accumbens',{fs:12,c:'#ffe08a'});
  s+=C(250,150,22,'rgba(155,123,255,.2)',{s:'#9b7bff'})+T(250,120,'Corteza prefrontal',{fs:12,c:'#cdb8ff'});
  s+=P('M430 310 Q390 260 330 230','none','rgba(90,209,255,.35)',{w:3})+P('M430 310 Q330 220 250 150','none','rgba(90,209,255,.25)',{w:3});return s},
 draw(x){const d=DRG[x.v.dr||'no'],t=x.t;let s='';const n=Math.round(3+d.r*3);
  for(let i=0;i<n;i++){const u=((t*.35*d.r)+i/n)%1;const p=ptOn([[430,310],[400,275],[365,248],[330,230]],u);s+=C(p[0],p[1],4.5,'#e9b949',{f:1});const q=ptOn([[430,310],[380,260],[310,200],[250,150]],u);s+=C(q[0],q[1],3.5,'#e9b949',{op:.7})}
  const lvl=clamp(d.r/3.3);s+=T(700,90,'Dopamina en el accumbens',{fs:12,c:'#a9a4c0'});s+=RR(675,105,50,250,12,'rgba(255,255,255,.06)',{s:'rgba(255,255,255,.15)',sw:1})+RR(675,105+250*(1-lvl),50,250*lvl,12,'url(#gRec2)',{f:1});
  s+=T(700,375,d.r>2.5?'muy alta':d.r>1.5?'alta':'normal',{fs:12,c:'#fff'});s+=C(330,230,20+6*Math.sin(t*4*d.r)*lvl,'rgba(233,185,73,.25)',{f:1});
  if(d.t)s+=TAG(420,440,'💊 '+d.n,'#e9b949');return s},
 cap(x){const k=x.v.dr||'no';return k==='no'?'El <b>circuito de recompensa</b>: neuronas de <b>dopamina</b> del área tegmental ventral se proyectan al núcleo accumbens y a la corteza prefrontal. Las conductas naturales (comer, el agua) lo activan un poco; todas las drogas de abuso lo activan mucho más, y eso lleva a la adicción. Toca una droga.':DRG[k].t}};
