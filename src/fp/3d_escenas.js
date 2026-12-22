
/* 18. Aparato digestivo (complemento) — esquema original: célula parietal y H. pylori */
const DGF={
 no:{n:'Sin fármaco',c:'#a9a4c0',t:'La <b>célula parietal</b> fabrica el ácido del estómago. Tres señales la encienden desde la sangre: la <b>histamina</b> (de la célula ECL, receptor H₂ → AMPc), la <b>acetilcolina</b> (del vago, receptor M₃ → Ca²⁺) y la <b>gastrina</b> (de la célula G del antro, receptor CCK₂ → Ca²⁺). Todas terminan en la <b>bomba de protones (H⁺/K⁺-ATPasa)</b>, que saca H⁺ a la luz a cambio de K⁺. Toca un fármaco.'},
 ibp:{n:'IBP (omeprazol)',c:'#e9b949',t:'El <b>omeprazol</b> (y el pantoprazol, esomeprazol) es un <b>profármaco</b>: llega por la sangre, entra en la célula y, en el canalículo ácido, se transforma en una sulfenamida que se une <b>de forma covalente (irreversible)</b> a la bomba. Bloquea el <b>paso final</b>, sea cual sea el estímulo: es el antisecretor más potente. Se toma <b>30 min antes del desayuno</b> (cuando hay más bombas activas). El efecto dura hasta que la célula fabrica bombas nuevas (≈ 24–48 h).'},
 pcab:{n:'Vonoprazán (P-CAB)',c:'#ffd36b',t:'El <b>vonoprazán</b> es un bloqueador del ácido competitivo con el potasio: ocupa el sitio del K⁺ en la bomba de forma <b>reversible</b>, no necesita ácido para activarse y actúa desde la primera dosis. Su estructura real con la bomba está en el botón 🧬 3D real.'},
 h2:{n:'Anti-H₂ (famotidina)',c:'#5ad1ff',t:'La <b>famotidina</b> bloquea el <b>receptor H₂</b> de la histamina: baja el AMPc y la secreción, sobre todo la <b>nocturna</b>. Es menos potente que los IBP porque la acetilcolina y la gastrina siguen estimulando. La ranitidina se retiró por contaminación con NDMA; la cimetidina inhibe muchos CYP.'},
 antiac:{n:'Antiácidos',c:'#9fe0b0',t:'El <b>hidróxido de aluminio y de magnesio</b> o el carbonato de calcio <b>neutralizan</b> el ácido que ya está en la luz: alivian en minutos pero duran poco. No cambian la secreción. El magnesio da diarrea y el aluminio estreñimiento; quelan a las quinolonas, tetraciclinas y al hierro.'},
 miso:{n:'Misoprostol / protectores',c:'#ff9fbf',t:'El <b>misoprostol</b> (análogo de la prostaglandina E₁) actúa en el receptor EP₃: baja el AMPc y la secreción, y aumenta el <b>moco y el bicarbonato</b>. Previene úlceras por AINE, pero es <b>abortivo</b> (contraindicado en el embarazo). El <b>sucralfato</b> y el <b>bismuto</b> forman una capa sobre la úlcera.'}};
const HPF={
 hp:{n:'Cómo sobrevive',t:'<b>Helicobacter pylori</b> es un bacilo espiral gramnegativo que vive <b>debajo del moco</b>, pegado al epitelio. Su <b>ureasa</b> convierte la urea en <b>amoníaco</b> (NH₃), que neutraliza el ácido a su alrededor. Sus toxinas (CagA, VacA) y la inflamación causan gastritis, <b>úlcera duodenal y gástrica</b>, linfoma MALT y cáncer gástrico.'},
 dx:{n:'Diagnóstico',t:'Pruebas no invasivas: <b>prueba de aliento con urea marcada</b> (la ureasa de la bacteria libera CO₂ marcado que sale con el aliento) y <b>antígeno en heces</b>. En la endoscopía: prueba rápida de ureasa e histología. <b>Suspender los IBP 2 semanas</b> (y los antibióticos y el bismuto 4 semanas) antes, porque dan falsos negativos.'},
 triple:{n:'Terapia triple',t:'<b>IBP + amoxicilina + claritromicina</b> por <b>14 días</b>. El IBP sube el pH y así los antibióticos funcionan mejor. Solo se usa si la resistencia local a la claritromicina es baja (&lt; 15 %); en el Perú es alta, por eso muchas guías prefieren la cuádruple.'},
 cuad:{n:'Cuádruple con bismuto',t:'<b>IBP + bismuto + tetraciclina + metronidazol</b> por <b>14 días</b>: es la opción de primera línea donde la claritromicina falla. Advertir: el bismuto pone las <b>heces negras</b> (no es sangrado) y el metronidazol no se mezcla con <b>alcohol</b> (efecto disulfiram). Confirmar la erradicación 4 semanas después.'}};
SC.digestivo={views:[['sec','Secreción de ácido'],['hp','H. pylori']],tag:'esquema · célula parietal',anim:true,
 ctl:x=>x.view==='sec'?G('Fármaco',Object.entries(DGF).map(([k,d],i)=>B('d',k,d.n,i===0)).join('')):G('Tema',Object.entries(HPF).map(([k,d],i)=>B('h',k,d.n,i===0)).join('')),
 draw(x){const t=x.t;let s='';
  const X_=(px,py,c='#ff4d6d')=>L(px-9,py-9,px+9,py+9,c,{w:3.5})+L(px+9,py-9,px-9,py+9,c,{w:3.5});
  if(x.view==='sec'){const k=x.v.d||'no',d=DGF[k];
   /* luz del estómago arriba, sangre abajo */
   s+=RR(0,0,800,92,0,'rgba(255,90,122,.07)')+T(24,26,'Luz del estómago (pH 1–2)',{fs:13,c:'#ff9fb0',a:'start',w:600});
   s+=RR(0,404,800,66,0,'rgba(255,77,109,.10)')+T(24,452,'Sangre (capilar)',{fs:13,c:'#ff8fa0',a:'start',w:600});
   for(let i=0;i<7;i++){const u=((t*.18)+i/7)%1;s+=C(lerp(60,760,u),428+6*Math.sin(u*20+i),5,'rgba(255,77,109,.5)')}
   /* moco sobre el epitelio (más grueso con misoprostol) */
   const mk=k==='miso'?16:7;s+=RR(150,92-mk,500,mk,4,'rgba(159,224,176,.25)');if(k==='miso')s+=TAG(720,70,'más moco y HCO₃⁻','#9fe0b0',{fs:12});
   /* célula parietal */
   s+=RR(190,96,420,254,26,'url(#gCell)',{s:'rgba(200,180,255,.8)',sw:3});
   s+=T(400,214,'Célula parietal',{fs:15,c:'#cdb8ff',w:700});
   /* canalículo con la bomba */
   s+=P('M400 96 C 392 120, 410 138, 400 160','none','rgba(255,159,176,.7)',{w:9});
   const pumpX=400,pumpY=104,blocked=k==='ibp'||k==='pcab';
   s+=RR(pumpX-34,pumpY-14,68,28,13,blocked?'rgba(255,77,109,.35)':'rgba(233,185,73,.35)',{s:blocked?'#ff4d6d':'#e9b949',sw:2});
   s+=T(pumpX,pumpY+5,'H⁺/K⁺-ATPasa',{fs:10.5,c:'#fff',w:700});
   /* receptores basolaterales */
   const RC=[['H₂',260,'#5ad1ff','histamina'],['M₃',400,'#c8a8ff','acetilcolina'],['CCK₂',540,'#ffcf80','gastrina'],['EP₃',330,'#ff9fbf','prostaglandina']];
   const off={h2:k==='h2',ep:k==='miso'};
   RC.forEach(([n,rx,c],i)=>{const y=350;s+=RR(rx-18,y-10,36,20,9,'rgba(0,0,0,.3)',{s:c,sw:2})+T(rx,y+4,n,{fs:10,c:'#fff',w:700})});
   /* células y señales que llegan desde abajo */
   s+=RR(40,250,110,46,12,'rgba(90,209,255,.12)',{s:'#5ad1ff'})+T(95,278,'Célula ECL',{fs:12,c:'#5ad1ff'});
   s+=RR(650,250,120,46,12,'rgba(255,207,128,.12)',{s:'#ffcf80'})+T(710,272,'Célula G',{fs:12,c:'#ffcf80'})+T(710,288,'(antro)',{fs:10,c:'#a9a4c0'});
   s+=T(400,398,'nervio vago',{fs:11,c:'#c8a8ff'});
   const lig=(pts,c,n,stop)=>{for(let i=0;i<4;i++){const u=((t*.35)+i/4)%1;const uu=stop?Math.min(u,.82):u;const [px,py]=ptOn(pts,uu);s+=C(px,py,4.2,c,{op:stop&&u>.82?1-(u-.82)/.18:1})}};
   lig([[150,272],[220,300],[260,340]],'#5ad1ff','',k==='h2');
   lig([[400,392],[400,362]],'#c8a8ff','');
   lig([[650,272],[580,300],[540,340]],'#ffcf80','');
   /* segundos mensajeros hacia la bomba */
   const act=k==='h2'?.55:k==='miso'?.7:1;
   [[260,'AMPc','#5ad1ff',k==='h2'||k==='miso'],[400,'Ca²⁺','#c8a8ff',false],[540,'Ca²⁺','#ffcf80',false]].forEach(([rx,n,c,low])=>{s+=P(`M${rx} 338 C ${rx} 260, ${(rx+400)/2} 190, 400 130`,'none',c,{w:low?1:2,d:'4 5',op:low?.3:.7});s+=T(rx+(rx<400?-18:rx>400?18:24),300,n,{fs:11,c,op:low?.4:1})});
   /* H+ que sale y K+ que entra */
   const nH=blocked?0:Math.round(6*act);
   for(let i=0;i<nH;i++){const u=((t*.5)+i/nH)%1;const px=400+(i%3-1)*30*u,py=lerp(pumpY-10,8,u);
    const neut=k==='antiac'&&u>.55;s+=neut?C(px,py,5,'rgba(159,224,176,.5)'):C(px,py,6,'#ff5a7a',{op:1-u*.4})+T(px,py+3.5,'H⁺',{fs:8,c:'#fff',w:700})}
   if(!blocked)for(let i=0;i<2;i++){const u=((t*.4)+i/2)%1;s+=T(372,lerp(40,96,u),'K⁺',{fs:10,c:'#7fd3ff',w:700,op:1-u})}
   if(k==='antiac'){for(let i=0;i<5;i++){const u=((t*.3)+i/5)%1;s+=HEX(lerp(120,330,u)+i*70,lerp(10,60,u),6,'#9fe0b0')}s+=TAG(190,64,'Al(OH)₃ / Mg(OH)₂ neutralizan','#9fe0b0',{fs:12})}
   /* el fármaco */
   if(k==='ibp'||k==='pcab'){for(let i=0;i<5;i++){const u=((t*.25)+i/5)%1;const [px,py]=ptOn([[150+i*25,430],[330,380],[360,250],[390,150],[pumpX,pumpY+8]],u);s+=HEX(px,py,6,d.c)}
    s+=X_(pumpX+48,pumpY);s+=TAG(pumpX+150,pumpY+34,k==='ibp'?'unión covalente (irreversible)':'compite con el K⁺ (reversible)',d.c,{fs:12})}
   if(k==='h2'){for(let i=0;i<4;i++){const u=((t*.25)+i/4)%1;const [px,py]=ptOn([[120+i*30,440],[200,400],[260,362]],u);s+=HEX(px,py,6,d.c)}s+=X_(260,322);s+=TAG(150,330,'H₂ bloqueado','#5ad1ff',{fs:12})}
   if(k==='miso'){for(let i=0;i<4;i++){const u=((t*.25)+i/4)%1;const [px,py]=ptOn([[230+i*30,440],[300,400],[330,362]],u);s+=HEX(px,py,6,d.c)}s+=TAG(330,318,'EP₃: baja el AMPc','#ff9fbf',{fs:12})}
   s+=T(400,82,blocked?'sin H⁺':'',{fs:12,c:'#ff4d6d',w:700});
  }else{const k=x.v.h||'hp';
   /* epitelio, moco y luz */
   s+=RR(0,0,800,150,0,'rgba(255,90,122,.07)')+T(24,28,'Luz del estómago (ácido)',{fs:13,c:'#ff9fb0',a:'start',w:600});
   s+=RR(0,150,800,120,0,'rgba(159,224,176,.12)')+T(24,174,'Capa de moco',{fs:12,c:'#9fe0b0',a:'start'});
   for(let i=0;i<8;i++){const x0=20+i*98;s+=RR(x0,272,90,150,14,'url(#gCell)',{s:'rgba(200,180,255,.6)',sw:2});s+=C(x0+45,370,12,'rgba(155,123,255,.5)')}
   s+=T(400,448,'Epitelio gástrico',{fs:12,c:'#cdb8ff'});
   for(let i=0;i<9;i++){const u=((t*.2)+i/9)%1;s+=C(lerp(40,760,(i/9+u*.1)%1),lerp(30,130,(i*37%10)/10),5,'#ff5a7a',{op:.6})}
   const dead=k==='triple'||k==='cuad';
   const bugs=[[210,238],[420,246],[610,236]];
   bugs.forEach(([bx,by],j)=>{const w=Math.sin(t*3+j)*3;const fade=dead?Math.max(.15,1-((t*.25)%1)*1.2):1;
    s+=P(`M${bx-26} ${by+w} C ${bx-14} ${by-10+w}, ${bx-4} ${by+10-w}, ${bx+8} ${by-w} S ${bx+22} ${by+8}, ${bx+30} ${by}`,'none','#e9b949',{w:8,op:fade});
    s+=P(`M${bx+30} ${by} q 14 -8 26 2 q 10 8 22 -2`,'none','#e9b949',{w:1.5,op:fade*.8});
    if(!dead){s+=C(bx,by-2,30+3*Math.sin(t*2+j),'rgba(127,211,255,.12)',{s:'#7fd3ff',sw:1,op:.8})}});
   s+=TAG(420,200,'H. pylori','#e9b949',{fs:12});
   if(k==='hp'){s+=TAG(640,190,'ureasa: urea → NH₃ + CO₂','#7fd3ff',{fs:12});s+=TAG(200,300,'CagA y VacA dañan el epitelio','#ff8fa0',{fs:12})}
   if(k==='dx'){for(let i=0;i<5;i++){const u=((t*.3)+i/5)%1;s+=C(420+Math.sin(u*9+i)*20,lerp(240,10,u),5,'#ffd36b',{op:1-u})}s+=TAG(560,90,'¹³CO₂ → sale con el aliento','#ffd36b',{fs:12})}
   if(dead){const cs=k==='triple'?['#e9b949','#5ad1ff','#c8a8ff']:['#e9b949','#a9a4c0','#b8f0a0','#ff9fbf'];
    cs.forEach((c,i)=>{for(let j=0;j<3;j++){const u=((t*.3)+j/3+i*.11)%1;const b=bugs[j];s+=HEX(lerp(b[0]-60+i*30,b[0],u),lerp(20,b[1],u),5.5,c)}});
    s+=TAG(400,60,k==='triple'?'IBP + amoxicilina + claritromicina':'IBP + bismuto + tetraciclina + metronidazol','#e9b949',{fs:12})}
  }
  return s},
 cap(x){return x.view==='sec'?DGF[x.v.d||'no'].t:HPF[x.v.h||'hp'].t}};
