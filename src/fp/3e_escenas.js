
/* 19. Aparato respiratorio (complemento) — esquema original: corte de un bronquio y escalones de tratamiento */
const RSF={
 no:{n:'Crisis sin tratar',c:'#ff6b8a',rl:52,inf:1,muc:1,mus:1,t:'En la <b>crisis de asma</b> el bronquio se cierra por tres cosas a la vez: el <b>músculo liso</b> se contrae (broncoespasmo), la pared se <b>inflama</b> y se edematiza (eosinófilos, mastocitos, linfocitos Th2) y se forman <b>tapones de moco</b>. El aire pasa con turbulencia: <b>sibilancias</b>. Toca un fármaco para ver sobre qué actúa.'},
 saba:{n:'Salbutamol (SABA)',c:'#5ad1ff',rl:100,inf:1,muc:.8,mus:.15,rec:'b2',t:'El <b>salbutamol</b> es un agonista <b>β₂</b> de acción corta: en el músculo liso sube el AMPc y lo relaja en <b>minutos</b> (dura 4–6 h). Abre el bronquio pero <b>no toca la inflamación</b>. Usarlo solo, sin corticoide, aumenta el riesgo de crisis graves y muerte: por eso ya no se recomienda como único tratamiento del asma. Adversos: temblor, taquicardia, hipopotasemia.'},
 ics:{n:'Corticoide inhalado (budesonida)',c:'#9fe0b0',rl:88,inf:.2,muc:.3,mus:.7,rec:'gr',t:'Los <b>corticoides inhalados</b> (budesonida, beclometasona, fluticasona) entran en las células y, por el <b>receptor de glucocorticoides</b> del núcleo, apagan los genes de la inflamación: menos eosinófilos, menos edema, menos moco y menos hiperreactividad. Son la <b>base del control</b> del asma. Tardan días a semanas. Adversos locales: <b>candidiasis oral</b> y disfonía: enjuagarse la boca después.'},
 form:{n:'Budesonida + formoterol',c:'#e9b949',rl:108,inf:.25,muc:.3,mus:.12,rec:'both',t:'El <b>formoterol</b> es un β₂ de acción <b>larga</b> (12 h) que además empieza <b>rápido</b> (1–3 min). Junto con budesonida en un solo inhalador sirve de <b>rescate y de mantenimiento</b> (estrategia MART): cada vez que el paciente se alivia, también recibe corticoide. Es el tratamiento preferido de GINA desde el paso 1. El salmeterol (otro LABA) es lento: no sirve de rescate. Un LABA <b>nunca</b> va sin corticoide en el asma.'},
 lama:{n:'Tiotropio (LAMA)',c:'#c8a8ff',rl:92,inf:1,muc:.7,mus:.35,rec:'m3',t:'El <b>tiotropio</b> bloquea el receptor muscarínico <b>M₃</b> del músculo liso: impide la broncoconstricción que manda el <b>nervio vago</b> (acetilcolina) y reduce el moco. Dura 24 h. Es la base de la <b>EPOC</b>, donde el tono vagal pesa más; en el asma se agrega en los pasos 4–5. El <b>ipratropio</b> es el de acción corta (se nebuliza con salbutamol en la crisis). Adversos: boca seca, retención urinaria; cuidado en glaucoma de ángulo cerrado.'},
 lt:{n:'Montelukast',c:'#ff9fbf',rl:76,inf:.6,muc:.6,mus:.6,rec:'lt',t:'El <b>montelukast</b> bloquea el receptor <b>CysLT1</b> de los <b>leucotrienos</b> (que salen de la vía de la 5-lipooxigenasa del ácido araquidónico y contraen el bronquio). Es oral y menos eficaz que el corticoide inhalado: alternativa, sobre todo con <b>rinitis alérgica</b> o asma por ejercicio o por aspirina. Advertencia: cambios de ánimo, pesadillas e ideas suicidas.'},
 bio:{n:'Biológicos (anti-IgE, anti-IL-5)',c:'#ffcf80',rl:90,inf:.15,muc:.4,mus:.6,rec:'ige',t:'Para el <b>asma grave</b> que no se controla con dosis altas: el <b>omalizumab</b> atrapa la <b>IgE</b> libre y el mastocito ya no se activa con el alérgeno; el <b>mepolizumab</b> y el <b>benralizumab</b> van contra la <b>IL-5</b> o su receptor y bajan los <b>eosinófilos</b>; el dupilumab bloquea IL-4/IL-13 y el tezepelumab la TSLP. Son anticuerpos monoclonales inyectables (subcutáneos), caros, indicados por especialista según el fenotipo (eosinófilos, IgE).'}};
const RSP={
 a12:{n:'Asma: pasos 1–2',t:'<b>GINA (vía preferida)</b>: budesonida-formoterol <b>a demanda</b> (solo cuando hay síntomas) en dosis baja. Así cada rescate lleva corticoide. Ya no se trata el asma con salbutamol solo.'},
 a3:{n:'Asma: paso 3',t:'Budesonida-formoterol en dosis baja de <b>mantenimiento y rescate</b> (MART): 1 inhalación cada 12 h y más inhalaciones cuando haga falta.'},
 a4:{n:'Asma: paso 4',t:'MART con dosis <b>media</b> de corticoide. Revisar antes la técnica del inhalador, la adherencia, la rinitis, el tabaco y la exposición a alérgenos.'},
 a5:{n:'Asma: paso 5',t:'Agregar <b>LAMA</b> (tiotropio), derivar a un especialista y definir el fenotipo (eosinófilos en sangre, IgE, FeNO) para un <b>biológico</b>. Evitar los corticoides orales de mantenimiento por sus efectos adversos.'},
 crisis:{n:'Crisis de asma',t:'<b>Salbutamol</b> inhalado repetido (o con ipratropio si es grave), <b>oxígeno</b> hasta SatO₂ 93–95 %, <b>corticoide sistémico</b> temprano (prednisona oral 5–7 días). En crisis grave: sulfato de magnesio IV. Al alta, iniciar o subir el corticoide inhalado.'},
 epoc:{n:'EPOC (GOLD)',t:'Base: <b>broncodilatadores de acción larga</b>. Grupo A: un broncodilatador. Grupos B y E: <b>LAMA + LABA</b> en un inhalador. Se agrega <b>corticoide inhalado</b> solo si hay exacerbaciones y <b>eosinófilos ≥ 300/µL</b> (más riesgo de neumonía). Lo que más cambia el pronóstico: <b>dejar de fumar</b>, vacunas, rehabilitación y oxígeno si hay hipoxemia crónica.'}};
SC.respiratorio={views:[['br','Corte de un bronquio'],['pasos','Qué usar y cuándo']],tag:'esquema · bronquio',anim:true,
 ctl:x=>x.view==='br'?G('Fármaco',Object.entries(RSF).map(([k,d],i)=>B('r',k,d.n,i===0)).join('')):G('Situación',Object.entries(RSP).map(([k,d],i)=>B('p',k,d.n,i===0)).join('')),
 draw(x){const t=x.t;let s='';
  if(x.view==='br'){const k=x.v.r||'no',d=RSF[k],cx=300,cy=240;
   const rl=d.rl+3*Math.sin(t*1.6),ed=16+26*d.inf,ep=12,mr=rl+ep+ed+12,mw=6+12*d.mus;
   s+=C(cx,cy,215,'rgba(255,190,170,.06)',{s:'rgba(255,190,170,.25)',sw:1.5})+T(cx,cy-222+8,'',{});
   /* cartílago (placas) */
   for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3,a2=a+.75;s+=P(`M${cx+200*Math.cos(a)} ${cy+200*Math.sin(a)} A200 200 0 0 1 ${cx+200*Math.cos(a2)} ${cy+200*Math.sin(a2)}`,'none','rgba(200,220,255,.35)',{w:14})}
   /* músculo liso */
   s+=C(cx,cy,mr,'none',{s:k==='no'?'#ff6b8a':'#ff9fb0',sw:mw});
   for(let i=0;i<24;i++){const a=i/24*Math.PI*2;s+=L(cx+(mr-mw/2)*Math.cos(a),cy+(mr-mw/2)*Math.sin(a),cx+(mr+mw/2)*Math.cos(a+.12),cy+(mr+mw/2)*Math.sin(a+.12),'rgba(120,20,40,.5)',{w:1})}
   /* submucosa inflamada */
   s+=C(cx,cy,mr-mw/2-1,`rgba(255,120,140,${.08+.18*d.inf})`);
   const ne=Math.round(16*d.inf);for(let i=0;i<ne;i++){const a=i/ne*Math.PI*2+i*.37,rr=rl+ep+4+((i*29)%10)/10*(ed-6);const px=cx+rr*Math.cos(a),py=cy+rr*Math.sin(a);s+=C(px-2.5,py,3.4,'#ff6fa0')+C(px+2.5,py,3.4,'#ff6fa0')}
   if(d.inf>.5){s+=C(cx-mr*.62,cy-mr*.62,9,'#ffcf80',{s:'#fff3',sw:1});for(let i=0;i<5;i++)s+=C(cx-mr*.62+Math.cos(i*1.3)*6,cy-mr*.62+Math.sin(i*1.3)*6,1.8,'#a06000')}
   /* epitelio con cilios */
   s+=C(cx,cy,rl+ep,'#3a2b52',{s:'#cdb8ff',sw:1.2});
   for(let i=0;i<40;i++){const a=i/40*Math.PI*2;s+=L(cx+rl*Math.cos(a),cy+rl*Math.sin(a),cx+(rl-5)*Math.cos(a+.04*Math.sin(t*6+i)),cy+(rl-5)*Math.sin(a+.04*Math.sin(t*6+i)),'#cdb8ff',{w:1,op:.7})}
   /* luz con aire */
   s+=C(cx,cy,rl-1,'#0b0f22');
   const na=Math.round(rl/6);for(let i=0;i<na;i++){const u=((t*.35)+i/na)%1,a=i*2.4,rr=(rl-10)*Math.sqrt((i*.618)%1);s+=C(cx+rr*Math.cos(a),cy+rr*Math.sin(a),1.5+3*u,'rgba(127,211,255,.6)',{op:1-u})}
   /* moco */
   const nm=Math.round(5*d.muc);for(let i=0;i<nm;i++){const a=i*1.9+.4;s+=C(cx+(rl-10)*Math.cos(a),cy+(rl-10)*Math.sin(a),6+4*d.muc,'rgba(180,220,120,.55)')}
   /* rótulos */
   s+=T(cx,cy+5,rl<70?'luz estrecha':'luz',{fs:15,c:'#7fd3ff'});
   s+=TAG(625,80,'Músculo liso'+(d.mus>.6?' contraído':' relajado'),'#ff9fb0',{fs:15});
   s+=TAG(625,125,d.inf>.5?'Pared inflamada (eosinófilos)':'Inflamación controlada','#ff6fa0',{fs:15});
   s+=TAG(625,170,d.muc>.6?'Tapones de moco':'Poco moco','#b4dc78',{fs:15});
   s+=TAG(625,215,'Cartílago','#c8dcff',{fs:15});
   if(rl<70)s+=TAG(625,260,'♪ sibilancias','#ff6b8a',{fs:15});
   /* receptores y fármaco */
   const RX={b2:[cx+mr,cy,'β₂','#5ad1ff'],m3:[cx-mr,cy,'M₃','#c8a8ff'],lt:[cx,cy+mr,'CysLT1','#ff9fbf'],ige:[cx-mr*.62,cy-mr*.62,'IgE / IL-5','#ffcf80'],gr:[cx+(rl+ep+ed/2)*.7,cy-(rl+ep+ed/2)*.7,'GR (núcleo)','#9fe0b0']};
   const tg=d.rec==='both'?['b2','gr']:d.rec?[d.rec]:[];
   Object.entries(RX).forEach(([q,[rx,ry,n,c]])=>{if(q==='gr'&&!tg.includes('gr'))return;s+=RR(rx-30,ry-12,60,24,10,'rgba(0,0,0,.45)',{s:c,sw:tg.includes(q)?2.5:1})+T(rx,ry+5,n,{fs:13,c:'#fff',w:700})});
   if(k==='no'){for(let i=0;i<3;i++){const u=((t*.4)+i/3)%1;s+=C(lerp(40,cx-mr-24,u),lerp(380,cy,u),4,'#c8a8ff',{op:1-u*.3})}s+=T(30,410,'vago (ACh)',{fs:14,c:'#c8a8ff',a:'start'})}
   tg.forEach(q=>{const [rx,ry]=RX[q];for(let i=0;i<4;i++){const u=((t*.3)+i/4)%1;s+=HEX(lerp(560,rx+(rx>cx?26:-26),u),lerp(440,ry,u),6,d.c)}});
   s+=TAG(625,440,d.n,d.c,{fs:15});
  }else{const k=x.v.p||'a12',d=RSP[k],keys=['a12','a3','a4','a5'];
   const ai=keys.indexOf(k);
   s+=T(30,40,'Asma (GINA, vía preferida)',{fs:19,c:'#cdb8ff',a:'start',w:700});
   s+=T(30,66,'⬆ subir si no se controla · ⬇ bajar tras 3 meses bien',{fs:14,c:'#a9a4c0',a:'start'});
   const SUB=[['ICS-formoterol','a demanda'],['ICS-formoterol','mantenimiento','y rescate'],['ICS dosis media','+ formoterol','(MART)'],['+ LAMA','biológico','especialista']];
   keys.forEach((q,i)=>{const h=110+i*50,x0=40+i*180,on=q===k;s+=RR(x0,340-h,168,h,12,on?'rgba(233,185,73,.28)':'rgba(255,255,255,.05)',{s:on?'#e9b949':'rgba(255,255,255,.2)',sw:on?2.5:1});s+=T(x0+84,340-h+30,RSP[q].n.replace('Asma: ',''),{fs:18,c:on?'#ffe7a8':'#d8d2ea',w:700});SUB[i].forEach((l,j)=>s+=T(x0+84,340-h+56+j*20,l,{fs:14,c:on?'#fff':'#a9a4c0'}))});
   s+=RR(40,356,708,44,10,'rgba(233,185,73,.1)',{s:'#e9b949',sw:1})+T(394,384,'Rescate en todos los pasos: budesonida-formoterol (o SABA + ICS)',{fs:15,c:'#ffe7a8'});
   if(k==='crisis')s+=TAG(394,438,'Crisis: salbutamol + O₂ + corticoide sistémico','#ff6b8a',{fs:15});
   if(k==='epoc')s+=TAG(394,438,'EPOC: LAMA + LABA; ICS solo si exacerba y eos ≥ 300','#c8a8ff',{fs:15});
   if(ai>=0){const x0=40+ai*180+84,y0=340-(110+ai*50)-10+4*Math.sin(t*3);s+=P(`M${x0-8} ${y0-12} L${x0+8} ${y0-12} L${x0} ${y0}Z`,'#e9b949')}
  }
  return s},
 cap(x){return x.view==='br'?RSF[x.v.r||'no'].t:RSP[x.v.p||'a12'].t}};
