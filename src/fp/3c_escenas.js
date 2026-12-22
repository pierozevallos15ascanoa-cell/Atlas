
/* 17. Antimicrobianos (complemento) — esquema original */
const ATB={
 bl:{n:'β-lactámicos',d:'pg',c:'#5ad1ff',t:'Las <b>penicilinas, cefalosporinas y carbapenémicos</b> entran por las porinas y se unen a las <b>PBP</b> (transpeptidasas) del periplasma: el peptidoglicano queda sin entrecruzar y la bacteria estalla por la presión osmótica. <b>Bactericidas</b>, dependientes del tiempo sobre la CIM.'},
 van:{n:'Vancomicina',d:'pg',stop:1,c:'#ff9fbf',t:'La <b>vancomicina</b> se pega a la terminal D-Ala-D-Ala del peptidoglicano en formación. Es una molécula grande: <b>no cruza la membrana externa</b> de los gramnegativos (aquí rebota). Por eso solo sirve para <b>grampositivos</b> (SARM, enterococo; C. difficile por vía oral).'},
 pol:{n:'Colistina',d:'om',c:'#ffcf80',t:'La <b>colistina</b> (polimixina E) tiene carga positiva: desplaza al Ca²⁺ y Mg²⁺ del lipopolisacárido y <b>rompe la membrana externa</b>. Se reserva para gramnegativos multirresistentes. RAM: nefrotoxicidad y neurotoxicidad.'},
 ami:{n:'Aminoglucósidos',d:'s30',c:'#9fe0b0',t:'<b>Gentamicina, amikacina</b>: entran por un transporte que necesita oxígeno (no sirven contra anaerobios) y se unen a la subunidad <b>30S</b>: la bacteria lee mal el ARNm y hace proteínas defectuosas. Bactericidas, dependientes de la concentración. RAM: <b>nefrotoxicidad y ototoxicidad</b>.'},
 tet:{n:'Tetraciclinas',d:'s30',c:'#b8f0a0',t:'La <b>doxiciclina</b> se une a la <b>30S</b> e impide que entre el ARNt cargado. <b>Bacteriostática</b>. Útil en clamidias, rickettsias, leptospirosis, acné. RAM: tiñe los dientes (no en niños < 8 años ni embarazo), fotosensibilidad.'},
 mac:{n:'Macrólidos',d:'s50',c:'#c8a8ff',t:'La <b>azitromicina</b> y la claritromicina tapan el túnel de salida de la subunidad <b>50S</b>. Bacteriostáticos. Neumonía atípica (Mycoplasma), tos ferina, clamidia. RAM: QT largo; la claritromicina inhibe el CYP3A4. La <b>clindamicina</b> y el <b>linezolid</b> también actúan en la 50S.'},
 qui:{n:'Quinolonas',d:'gir',c:'#e9b949',t:'El <b>ciprofloxacino</b> y el levofloxacino atrapan a la <b>ADN girasa</b> (topoisomerasa II) y a la topoisomerasa IV cuando cortan el ADN: el ADN queda roto. Bactericidas. RAM: tendinitis y rotura del tendón de Aquiles, QT largo, no en niños ni embarazo; el Mg²⁺, Ca²⁺ y Fe²⁺ orales bajan su absorción.'},
 rif:{n:'Rifampicina',d:'rnap',c:'#ff8f6b',t:'La <b>rifampicina</b> bloquea la <b>ARN polimerasa</b>: la bacteria no transcribe sus genes. Base del tratamiento de la <b>tuberculosis</b>. Tiñe de naranja la orina y las lágrimas; es un <b>inductor potente del CYP3A4</b> (baja el efecto de anticonceptivos, warfarina, antirretrovirales).'},
 smx:{n:'TMP-SMX',d:'fol',c:'#7fd3ff',t:'El <b>sulfametoxazol</b> imita al PABA y bloquea la <b>dihidropteroato sintetasa</b>; la <b>trimetoprima</b> bloquea la <b>dihidrofolato reductasa</b> bacteriana. Dos pasos seguidos de la síntesis de folato: juntos son bactericidas. ITU, Pneumocystis. RAM: Stevens-Johnson, hiperpotasemia, anemia megaloblástica.'}};
const RES={
 no:{n:'Sin resistencia',t:'Toca un mecanismo de resistencia. Las bacterias resisten de 4 maneras: <b>destruyen</b> el antibiótico, lo <b>expulsan</b>, <b>no lo dejan entrar</b> o <b>cambian la diana</b>. Los genes suelen viajar en <b>plásmidos</b> de una bacteria a otra.'},
 blasa:{n:'β-lactamasa',t:'Una <b>β-lactamasa</b> en el periplasma abre el anillo β-lactámico antes de que llegue a la PBP. Por eso se combinan con inhibidores: <b>amoxicilina + ácido clavulánico</b>, piperacilina + tazobactam. Las <b>BLEE</b> destruyen cefalosporinas de 3.ª generación (se tratan con carbapenémicos); las <b>carbapenemasas</b> (KPC, NDM) destruyen también los carbapenémicos.'},
 bomba:{n:'Bomba de expulsión',t:'Una <b>bomba de expulsión</b> que cruza las dos membranas saca el antibiótico apenas entra (tetraciclinas, quinolonas, macrólidos). Pseudomonas tiene varias: por eso es resistente a muchos fármacos a la vez.'},
 porina:{n:'Pérdida de porinas',t:'Si la bacteria <b>cierra o pierde porinas</b>, los antibióticos hidrofílicos (β-lactámicos, carbapenémicos) casi no entran al periplasma. Es típico de Pseudomonas y Enterobacter resistentes a imipenem.'},
 diana:{n:'Diana alterada',t:'La bacteria cambia la <b>diana</b> y el fármaco ya no encaja: <b>PBP2a</b> en el S. aureus resistente a meticilina (<b>SARM</b>: se usa vancomicina), mutaciones de la girasa contra quinolonas, metilación del ribosoma contra macrólidos, D-Ala-D-Lac en el enterococo resistente a vancomicina.'}};
SC.antimicro={views:[['dian','Dónde actúan'],['res','Resistencia']],tag:'esquema · bacilo gramnegativo',anim:true,
 ctl:x=>x.view==='dian'?G('Antibiótico',Object.entries(ATB).map(([k,d],i)=>B('a',k,d.n,i===0)).join('')):G('Mecanismo',Object.entries(RES).map(([k,d],i)=>B('r',k,d.n,i===0)).join('')),
 draw(x){const t=x.t;let s='';
  const X0=70,Y0=84,W=660,H=340,R0=165;
  const capsule=(i,f,st,o={})=>RR(X0+i,Y0+i,W-2*i,H-2*i,R0-i,f,{s:st,sw:o.sw||2,op:o.op});
  /* capas: membrana externa, periplasma con peptidoglicano, membrana interna */
  s+=capsule(-6,'rgba(90,209,255,.05)','rgba(255,207,128,.75)',{sw:5});
  s+=capsule(4,'none','rgba(150,230,170,.6)',{sw:3});
  s+=`<g opacity=".6">${capsule(4,'none','#9fe0b0',{sw:1})}</g>`;
  s+=capsule(14,'url(#gCell)','rgba(200,180,255,.8)',{sw:4});
  /* porinas en la membrana externa (arriba) */
  const por=[[230,Y0-6],[400,Y0-6],[560,Y0-6]];
  const resK=x.view==='res'?(x.v.r||'no'):null;
  por.forEach(([px,py],i)=>{const closed=resK==='porina'&&i!==1;s+=RR(px-9,py-9,18,18,5,closed?'rgba(255,77,109,.35)':'rgba(255,207,128,.35)',{s:closed?'#ff4d6d':'#ffcf80',sw:1.5})+(closed?'':RR(px-3,py-7,6,14,3,'#070912'))});
  s+=T(X0+20,Y0-22,'Membrana externa (LPS) con porinas',{fs:12,c:'#ffcf80',a:'start'});
  s+=T(X0+W-10,Y0+H+24,'Peptidoglicano (delgado) · Membrana interna',{fs:12,c:'#9fe0b0',a:'end'});
  /* nucleoide: ADN enrollado */
  let d='';for(let i=0;i<=120;i++){const a=i/120*Math.PI*6,r=60+18*Math.sin(a*2.3);d+=(i?'L':'M')+R(300+r*Math.cos(a)*1.35)+' '+R(262+r*Math.sin(a)*.8)}
  s+=P(d,'none','#ffd36b',{w:2.2,op:.75});s+=T(300,350,'ADN (nucleoide)',{fs:12,c:'#ffd36b'});
  /* dianas */
  const DT={om:[400,Y0-6,'Membrana externa'],pg:[180,Y0+52,'PBP (pared)'],s30:[575,218,'Ribosoma 30S'],s50:[575,170,'Ribosoma 50S'],gir:[250,215,'ADN girasa'],rnap:[360,292,'ARN polimerasa'],fol:[575,320,'Síntesis de folato']};
  s+=C(180,Y0+52,13,'rgba(90,209,255,.35)',{s:'#5ad1ff'})+T(180,Y0+56,'PBP',{fs:10,c:'#fff',w:700});
  s+=C(575,170,30,'rgba(200,168,255,.35)',{s:'#c8a8ff'})+T(575,174,'50S',{fs:12,c:'#fff',w:700});
  s+=RR(553,203,44,26,13,'rgba(159,224,176,.35)',{s:'#9fe0b0'})+T(575,221,'30S',{fs:11,c:'#fff',w:700});
  s+=P('M520 236 C 545 245, 605 245, 630 236','none','#ffd36b',{w:1.5,op:.6})+T(640,248,'ARNm',{fs:10,c:'#ffd36b',a:'start'});
  s+=C(250,215,14,'rgba(233,185,73,.35)',{s:'#e9b949'})+T(250,219,'Gir',{fs:10,c:'#fff',w:700});
  s+=C(360,292,14,'rgba(255,143,107,.35)',{s:'#ff8f6b'})+T(360,296,'ARNp',{fs:9,c:'#fff',w:700});
  const fx=500;[['PABA',fx],['DHF',fx+75],['THF',fx+150]].forEach(([n,px])=>s+=T(px,324,n,{fs:11,c:'#cfe8ff',w:600}));
  s+=L(fx+18,320,fx+55,320,'#7fd3ff',{w:1.5,m:1})+L(fx+93,320,fx+130,320,'#7fd3ff',{w:1.5,m:1});
  s+=T(fx+37,308,'DHPS',{fs:9,c:'#7fd3ff'})+T(fx+112,308,'DHFR',{fs:9,c:'#7fd3ff'})+T(fx+75,344,'folato → bases del ADN',{fs:10,c:'#a9a4c0'});
  const X_=(px,py,c='#ff4d6d')=>L(px-9,py-9,px+9,py+9,c,{w:3.5})+L(px+9,py-9,px-9,py+9,c,{w:3.5});
  if(x.view==='dian'){const k=x.v.a||'bl',a=ATB[k],[tx,ty,tn]=DT[a.d];
   /* moléculas del antibiótico: entran por una porina y viajan a la diana */
   for(let i=0;i<6;i++){const u=((t*.28)+i/6)%1;let px,py;
    if(a.stop){const uu=Math.min(u*1.6,1);px=lerp(330+i*25,330+i*25,uu);py=lerp(-10,Y0-16,uu);if(u>.62)py=Y0-16-(u-.62)*60}
    else if(a.d==='om'){px=lerp(300+i*40,300+i*40,u);py=lerp(-10,Y0-8,Math.min(u*1.4,1))}
    else{const pts=[[400,-10],[400,Y0-6],[400,Y0+30],[tx,ty]];[px,py]=ptOn(pts,u)}
    s+=HEX(px,py,6.5,a.c)}
   if(a.stop){s+=TAG(250,Y0-50,'no atraviesa la membrana externa','#ff9fbf',{fs:12})}
   else{s+=C(tx,ty,22+3*Math.sin(t*4),'none',{s:a.c,sw:2.5,op:.85});if(k!=='smx')s+=X_(tx+(a.d==='om'?60:0),ty+(a.d==='om'?6:0));
    if(a.d==='smx'||k==='smx'){s+=X_(fx+37,320,'#ff4d6d')+X_(fx+112,320,'#ff4d6d')}
    s+=TAG(tx<400?tx+40:tx-10,ty+(ty<120?40:-38),tn,a.c,{fs:12})}
  }else{const r=resK;
   const blX=470,blY=Y0+9;
   for(let i=0;i<5;i++){const u=((t*.28)+i/5)%1;let px,py,c='#5ad1ff',ok=true;
    if(r==='porina'){const j=i%3;px=por[j][0];py=lerp(-10,Y0-6,Math.min(u*1.3,1));if(j!==1&&u>.75){py=Y0-16-(u-.75)*80}}
    else if(r==='blasa'){const pts=[[400,-10],[400,Y0-6],[blX,blY]];[px,py]=ptOn(pts,Math.min(u*1.3,1));if(u>.77){c='#ff4d6d';ok=false}}
    else if(r==='bomba'){const pts=[[400,-10],[400,Y0+30],[420,170],[640,120],[650,Y0-30]];[px,py]=ptOn(pts,u)}
    else{const pts=[[400,-10],[400,Y0-6],[400,Y0+30],[180,Y0+52]];[px,py]=ptOn(pts,u)}
    s+=ok?HEX(px,py,6,c):P(`M${R(px-7)} ${R(py)}L${R(px-1)} ${R(py-6)}M${R(px+2)} ${R(py+5)}L${R(px+8)} ${R(py-2)}`,'none',c,{w:2.5})}
   if(r==='blasa'){s+=C(blX,blY,11,'rgba(255,180,138,.45)',{s:'#ffb48a'})+TAG(blX+70,blY+34,'β-lactamasa','#ffb48a',{fs:12})}
   if(r==='bomba'){s+=RR(632,Y0-14,30,92,12,'rgba(255,143,199,.25)',{s:'#ff8fc7'})+TAG(540,Y0+30,'bomba de expulsión','#ff8fc7',{fs:12})}
   if(r==='porina')s+=TAG(400,Y0+46,'menos porinas abiertas','#ff4d6d',{fs:12});
   if(r==='diana'){s+=C(180,Y0+52,17,'none',{s:'#ff4d6d',sw:3})+TAG(260,Y0+96,'PBP2a: el fármaco no encaja','#ff4d6d',{fs:12})}
   if(r==='no')s+=TAG(400,Y0+46,'el β-lactámico llega a su PBP','#5ad1ff',{fs:12});
   s+=RR(612,280,60,24,12,'rgba(233,185,73,.2)',{s:'#e9b949'})+T(642,296,'plásmido',{fs:10,c:'#e9b949'});
  }
  return s},
 cap(x){return x.view==='dian'?ATB[x.v.a||'bl'].t:RES[x.v.r||'no'].t}};
