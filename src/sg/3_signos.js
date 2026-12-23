const WRF=1.35;
/* ===== signos y maniobras =====
 f(t,pos,P,D,A): t en segundos; pos=true muestra el resultado positivo. P paciente, D médico, A ayudas: A.doc(x,z,yaw,lean,crouch), A.pain(punto|null,texto), A.hand(lado,punto,pole) (lleva la muñeca a un punto), A.touch(lado,punto,pole,{press,off,hd,fist,tip}) (apoya la palma, el puño o la punta de los dedos en la piel más cercana al punto), A.tool(punto)|null. fit:false = no acercar al médico automáticamente */
const SIG=[
{id:'nuca',cat:'Meníngeos',n:'Rigidez de nuca',pos0:'supino',dur:9,cam:[[1.55,1.45,-.25],[-.1,.8,-.75]],
 vid:{yt:'Dtw2Zzjhdaw',ini:95,cred:'Omar Al-Qaysi · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente en decúbito supino. El médico pone una mano bajo la nuca y flexiona el cuello con suavidad, llevando el mentón hacia el pecho.',
 yes:'Hay resistencia y dolor: el mentón no llega al pecho. Indica irritación meníngea (meningitis, hemorragia subaracnoidea).',no:'El mentón toca el pecho sin resistencia.',
 st:[[0,'Mano bajo el occipucio, paciente relajado.'],[2,'Flexiona el cuello lentamente…'],[5,'Observa si el mentón llega al pecho o hay resistencia.']],
 f(t,pos,P,D,A){const fl=pos?K(t,[[1.5,0],[4,.32],[4.6,.26],[5.2,.33],[6,.3],[7.5,.3],[8.5,0]]):K(t,[[1.5,0],[4.5,1.05],[7,1.05],[8.5,0]]);P.j.neck.rotation.x=fl*.55;P.j.head.rotation.x=fl*.5;
  A.doc(0,-1.2,0,.35,.08);const h=wp(P,'head');const hu=P.j.head.localToWorld(V3(0,.1,-.11)).sub(h).normalize();A.touch('R',P.j.head.localToWorld(V3(-.05,.08,-.09)),V3(-1,0,0),{hd:hu});A.touch('L',P.j.head.localToWorld(V3(.05,.08,-.09)),V3(1,0,0),{hd:hu});
  A.pain(pos&&t>3.8&&t<7.5?wp(P,'neck'):null,'Dolor y resistencia')}},
{id:'kernig',cat:'Meníngeos',n:'Signo de Kernig',pos0:'supino',dur:10,cam:[[1.75,1.5,1.15],[-.25,.85,.5]],
 vid:{yt:'Dtw2Zzjhdaw',ini:135,cred:'Omar Al-Qaysi · YouTube · licencia Creative Commons Atribución'},
 tech:'Con el paciente en supino, se flexiona la cadera y la rodilla a 90°. Luego el médico intenta extender la rodilla.',
 yes:'No se puede extender la rodilla más allá de ~135° por dolor y resistencia de los isquiotibiales. Irritación meníngea.',no:'La rodilla se extiende casi por completo.',
 st:[[0,'Cadera y rodilla a 90°.'],[3,'Extiende la rodilla con suavidad…'],[6,'¿Llega a extenderse o se detiene con dolor?']],
 f(t,pos,P,D,A){const hp=K(t,[[0,0],[2.5,-1.57],[8.5,-1.57],[9.6,0]]),kn=pos?K(t,[[0,0],[2.5,1.57],[4,1.57],[6,.95],[6.5,1.05],[7,.95],[8.5,.95],[9.6,0]]):K(t,[[0,0],[2.5,1.57],[4,1.57],[6.5,.12],[8.5,.12],[9.6,0]]);
  P.j.hipR.rotation.x=hp;P.j.knR.rotation.x=kn;P.root.updateMatrixWorld(true);A.doc(-.75,.45,Math.PI/2,.25,0);
  A.touch('L',wp(P,'knR').add(V3(0,.06,-.02)),V3(.3,-1,0));A.touch('R',P.j.anR.localToWorld(V3(0,.04,-.05)),V3(-.3,-1,.3));A.pain(pos&&t>5.6&&t<8.5?wp(P,'knR').add(V3(0,-.12,.15)):null,'Dolor en el muslo posterior')}},
{id:'brudz',cat:'Meníngeos',n:'Signo de Brudzinski',pos0:'supino',dur:9,cam:[[1.7,1.45,.2],[-.1,.8,-.2]],
 vid:{yt:'Dtw2Zzjhdaw',ini:95,cred:'Omar Al-Qaysi · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente en supino. El médico flexiona el cuello del paciente, como en la rigidez de nuca, y mira las piernas.',
 yes:'Al flexionar el cuello, el paciente flexiona solo las caderas y las rodillas (para aliviar la tensión de las meninges).',no:'Las piernas quedan extendidas.',
 st:[[0,'Mano bajo la nuca.'],[2,'Flexiona el cuello…'],[4,'Mira las piernas: ¿se flexionan solas?']],
 f(t,pos,P,D,A){const fl=K(t,[[1,0],[3.5,.8],[7,.8],[8.5,0]]);P.j.neck.rotation.x=fl*.55;P.j.head.rotation.x=fl*.5;const lg=pos?K(t,[[3,0],[4.5,1],[7,1],[8.5,0]]):0;
  for(const s of'RL'){P.j['hip'+s].rotation.x=-.75*lg;P.j['kn'+s].rotation.x=1.25*lg}
  A.doc(0,-1.2,0,.35,.08);const h=wp(P,'head');const hu=P.j.head.localToWorld(V3(0,.1,-.11)).sub(h).normalize();A.touch('R',P.j.head.localToWorld(V3(-.05,.08,-.09)),V3(-1,0,0),{hd:hu});A.touch('L',P.j.head.localToWorld(V3(.05,.08,-.09)),V3(1,0,0),{hd:hu});A.pain(pos&&t>4&&t<7?wp(P,'knR'):null,'Flexión refleja de las piernas')}},
{id:'babinski',cat:'Neurológicos',n:'Signo de Babinski',pos0:'supino',dur:8,cam:[[.95,1.05,1.55],[-.12,.82,1.1]],
 vid:{yt:'Ltt0VS2Lyps',ini:0,cred:'Nursing School Explained · YouTube · licencia Creative Commons Atribución'},
 tech:'Con un objeto romo se recorre el borde externo de la planta, del talón hacia los dedos, y luego se cruza hacia el primer dedo.',
 yes:'El primer dedo se extiende (sube) y los demás se abren en abanico. Indica lesión de la primera motoneurona (vía piramidal). Es normal en menores de 1–2 años.',no:'Respuesta normal (flexora): los dedos se flexionan hacia la planta.',
 st:[[0,'Pie relajado; objeto romo en el talón.'],[1.5,'Recorre el borde externo de la planta…'],[3.5,'…y cruza hacia la base del primer dedo.'],[4.5,'Observa el primer dedo.']],
 f(t,pos,P,D,A){A.doc(-.25,1.75,Math.PI,.42,.12);const an=P.j.anR;
  const u=K(t,[[.8,0],[3.4,1],[4.4,1.6],[6.5,1.6],[7.5,0]]),pt=u<=1?V3(-.05,-.06,.0+u*.15):V3(-.05+(u-1)*.08,-.06,.15);
  const tip=an.localToWorld(pt.clone());A.tool(tip);A.hand('R',tip.clone().add(V3(-.02,.04,.14)),V3(-1,0,0));A.touch('L',P.j.knR.localToWorld(V3(.03,-.36,0)),V3(1,-.5,0));
  const r=K(t,[[3.6,0],[4.4,1],[6.5,1],[7.3,0]]);P.j.toeR.rotation.x=pos?-.75*r:.45*r;P.j.toesR.children.forEach(c=>{c.rotation.y=pos?(c.userData.k-1.5)*.18*r:0});P.j.toesR.rotation.x=pos?-.15*r:.4*r;
  A.pain(null)}},
{id:'lasegue',cat:'Neurológicos',n:'Signo de Lasègue',pos0:'supino',dur:9,cam:[[1.75,1.35,1.2],[-.25,.85,.6]],
 vid:{yt:'OpH-_4ACrjk',ini:0,cred:'Coach Jon F · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente en supino. Se eleva la pierna extendida, sujetando el talón y manteniendo la rodilla recta.',
 yes:'Dolor que baja por la parte posterior de la pierna entre los 30° y 70° de elevación: radiculopatía L5–S1 (hernia de disco, ciática).',no:'Se eleva hasta ~80–90° sin dolor irradiado (solo tirantez).',
 st:[[0,'Mano en el talón y otra sobre la rodilla.'],[2,'Eleva la pierna extendida…'],[5,'¿Aparece dolor irradiado antes de 70°?']],
 f(t,pos,P,D,A){const hp=pos?K(t,[[1,0],[4.2,-.75],[4.5,-.68],[7,-.68],[8.5,0]]):K(t,[[1,0],[4.8,-1.4],[7,-1.4],[8.5,0]]);P.j.hipR.rotation.x=hp;P.root.updateMatrixWorld(true);
  A.doc(-.72,.95,Math.PI/2,.15,0);A.touch('R',P.j.anR.localToWorld(V3(0,.02,-.06)),V3(-.4,-1,0));A.touch('L',P.j.knR.localToWorld(V3(0,.04,.06)),V3(.2,-1,-.3));
  A.pain(pos&&t>4&&t<7.2?onBody(P,-.08,-.25,-.1):null,'Dolor irradiado por la pierna')}},
{id:'romberg',cat:'Neurológicos',n:'Prueba de Romberg',pos0:'pie',dur:10,cam:[[2.1,1.45,1.5],[0,.95,-.2]],
 vid:{yt:'LdotzLj_69I',ini:0,cred:'Nursing School Explained · YouTube · licencia Creative Commons Atribución'},
 tech:'De pie, pies juntos y brazos extendidos al frente. Primero con ojos abiertos y luego con los ojos cerrados durante 30 segundos. El médico se queda cerca para evitar caídas.',
 yes:'Pierde el equilibrio al cerrar los ojos: ataxia sensitiva (falla de la propiocepción: cordones posteriores, déficit de B12, tabes, neuropatía).',no:'Se mantiene estable con los ojos cerrados. Si es inestable también con los ojos abiertos, sospechar lesión cerebelosa.',
 st:[[0,'Pies juntos, brazos al frente, ojos abiertos.'],[3,'Ahora cierra los ojos…'],[5,'¿Se balancea o pierde el equilibrio?']],
 f(t,pos,P,D,A){for(const s of'RL'){P.j['sh'+s].rotation.x=K(t,[[0,0],[1.2,-1.5]]);P.j['sh'+s].rotation.z=0}
  const sw=pos?K(t,[[3.2,0],[6,1],[9,1],[9.8,0]]):K(t,[[3.2,0],[5,.12],[9,.12],[9.8,0]]);P.body.rotation.z=sw*.13*Math.sin(t*2.6);P.body.rotation.x=sw*.08*Math.sin(t*1.9+1);
  A.doc(0,-.62,0,.05,0);const c=wp(P,'chest');A.hand('R',c.clone().add(V3(-.24,-.05,-.18)),V3(-1,-.5,0));A.hand('L',c.clone().add(V3(.24,-.05,-.18)),V3(1,-.5,0));
  A.eyes(t>3);A.pain(pos&&t>5.5&&t<9?wp(P,'head').add(V3(0,.25,0)):null,'Pierde el equilibrio')}},
{id:'blumberg',cat:'Abdominales',n:'Signo de Blumberg (rebote)',pos0:'supino',dur:8,cam:[[1.45,1.6,.75],[-.25,.8,.15]],
 tech:'Se presiona lenta y profundamente el abdomen (por ejemplo, la fosa ilíaca derecha) y luego se retira la mano de golpe.',
 yes:'El dolor es mayor al soltar que al presionar: irritación del peritoneo parietal (apendicitis, peritonitis).',no:'No hay dolor al soltar.',
 st:[[0,'Mano plana sobre la fosa ilíaca derecha.'],[1.5,'Presiona lento y profundo…'],[4.5,'¡Suelta de golpe!'],[5,'¿Duele más al soltar?']],
 f(t,pos,P,D,A){A.doc(-.72,.12,Math.PI/2,.3,0);const d=K(t,[[1.2,0],[4.3,.03],[4.45,.03],[4.55,-.07],[6.5,-.07],[7.5,0]]),p=onBody(P,-.09,.02,.14),hd=P.j.pelvis.localToWorld(V3(0,1,0)).sub(P.j.pelvis.getWorldPosition(V3(0,0,0)));
  A.touch('R',p,V3(-.3,0,-1),{press:Math.max(d,0),off:Math.max(-d,0),hd});A.touch('L',p.clone().add(hd.clone().multiplyScalar(.03)),V3(.2,0,-1),{press:Math.max(d,0),off:.042+Math.max(-d,0),hd});A.pain(pos&&t>4.6&&t<7?onBody(P,-.09,.02,.16):null,'¡Dolor al soltar!')}},
{id:'rovsing',cat:'Abdominales',n:'Signo de Rovsing',pos0:'supino',dur:8,cam:[[1.45,1.6,.7],[-.25,.8,.1]],
 vid:{yt:'LFJabHDRndU',ini:60,cred:'Practice of Medicine · YouTube · licencia Creative Commons Atribución'},
 tech:'Se presiona la fosa ilíaca izquierda y se empuja el contenido del colon hacia arriba.',
 yes:'El dolor aparece en la fosa ilíaca derecha: el gas desplazado distiende el ciego y el apéndice inflamado. Apoya una apendicitis.',no:'Sin dolor a la derecha.',
 st:[[0,'Manos sobre la fosa ilíaca IZQUIERDA.'],[1.5,'Presiona y empuja hacia arriba…'],[4,'¿Duele en el lado DERECHO?']],
 f(t,pos,P,D,A){A.doc(-.72,.12,Math.PI/2,.32,0);const d=K(t,[[1.2,0],[3.5,.028],[6.5,.028],[7.5,0]]),up=K(t,[[2.4,0],[3.6,.035],[6.5,.035],[7.5,0]]),hd=P.j.pelvis.localToWorld(V3(0,1,0)).sub(P.j.pelvis.getWorldPosition(V3(0,0,0))),p=onBody(P,.09,.02,.14).add(hd.clone().multiplyScalar(up));
  A.touch('R',p,V3(-.3,0,-1),{press:d,hd});A.touch('L',p.clone().add(hd.clone().multiplyScalar(.03)),V3(.2,0,-1),{press:d,off:.042,hd});A.pain(pos&&t>3.6&&t<6.5?onBody(P,-.09,.02,.16):null,'Dolor en la fosa ilíaca derecha')}},
{id:'psoas',cat:'Abdominales',n:'Signo del psoas',pos0:'supino',dur:8,cam:[[1.6,1.5,1.0],[-.25,.85,.4]],
 vid:{yt:'LFJabHDRndU',ini:175,cred:'Practice of Medicine · YouTube · licencia Creative Commons Atribución'},
 tech:'El paciente eleva la pierna derecha extendida mientras el médico ofrece resistencia con la mano sobre el muslo.',
 yes:'Dolor en la fosa ilíaca derecha al contraer el psoas: apéndice retrocecal inflamado en contacto con el músculo (o absceso del psoas).',no:'Sin dolor.',
 st:[[0,'Mano sobre el muslo derecho.'],[1.5,'El paciente eleva la pierna contra la resistencia…'],[4,'¿Duele en la fosa ilíaca derecha?']],
 f(t,pos,P,D,A){const hp=K(t,[[1.2,0],[3,-.35],[3.4,-.3],[6,-.33],[7.4,0]]);P.j.hipR.rotation.x=hp;P.root.updateMatrixWorld(true);A.doc(-.72,.55,Math.PI/2,.28,0);
  A.touch('R',P.j.hipR.localToWorld(V3(0,-.33,.09)),V3(-.3,0,-1),{press:.006});A.touch('L',onBody(P,-.1,0,.15),V3(.3,0,-1));A.pain(pos&&t>3&&t<6.4?onBody(P,-.09,.02,.16):null,'Dolor en la fosa ilíaca derecha')}},
{id:'obturador',cat:'Abdominales',n:'Signo del obturador',pos0:'supino',dur:9,cam:[[1.6,1.55,1.2],[-.2,.9,.5]],
 vid:{yt:'LFJabHDRndU',ini:240,cred:'Practice of Medicine · YouTube · licencia Creative Commons Atribución'},
 tech:'Con la cadera y la rodilla derechas flexionadas a 90°, el médico rota la cadera hacia adentro (lleva el pie hacia afuera).',
 yes:'Dolor en el hipogastrio o la fosa ilíaca derecha: apéndice pélvico que irrita el músculo obturador interno.',no:'Sin dolor.',
 st:[[0,'Cadera y rodilla a 90°.'],[3,'Rota la cadera hacia adentro…'],[5,'¿Duele en la pelvis derecha?']],
 f(t,pos,P,D,A){P.j.hipR.rotation.x=K(t,[[0,0],[2.5,-1.57],[7.5,-1.57],[8.6,0]]);P.j.knR.rotation.x=K(t,[[0,0],[2.5,1.57],[7.5,1.57],[8.6,0]]);P.j.hipR.rotation.y=K(t,[[3,0],[4.8,.65],[6.5,.65],[7.4,0]]);P.root.updateMatrixWorld(true);
  A.doc(-.75,.5,Math.PI/2,.25,0);A.touch('L',P.j.knR.localToWorld(V3(0,.02,.07)),V3(.3,-1,0));A.touch('R',P.j.anR.localToWorld(V3(-.05,.03,0)),V3(-.3,-1,.3));A.pain(pos&&t>4.6&&t<6.8?onBody(P,-.06,-.04,.12):null,'Dolor en la pelvis derecha')}},
{id:'murphy',cat:'Abdominales',n:'Signo de Murphy',pos0:'supino',dur:9,cam:[[1.4,1.6,.45],[-.25,.82,-.15]],
 vid:{yt:'G6fUImZKNPA',ini:0,cred:'Omar Al-Qaysi · YouTube · licencia Creative Commons Atribución'},
 tech:'Se colocan los dedos bajo el reborde costal derecho (punto cístico) y se pide al paciente que inspire profundo.',
 yes:'El paciente corta la inspiración por dolor cuando la vesícula inflamada baja y choca con los dedos: colecistitis aguda.',no:'Inspira completo sin dolor.',
 st:[[0,'Dedos bajo el reborde costal derecho.'],[2,'"Respire hondo"…'],[4.2,'¿Detiene la inspiración por dolor?']],
 f(t,pos,P,D,A){const br=pos?K(t,[[2,0],[4,.55],[4.25,.45],[6.5,.45],[7.5,0]]):K(t,[[2,0],[5,1],[6.3,1],[7.5,0]]);P.chestMesh.scale.set(1.1,1,.72+br*.12);P.j.chest.rotation.x=-br*.03;
  A.doc(-.72,-.15,Math.PI/2,.3,0);const p=onBody(P,-.09,.33,.13),hd=P.j.pelvis.localToWorld(V3(0,1,0)).sub(P.j.pelvis.getWorldPosition(V3(0,0,0))),pr=K(t,[[.5,0],[1.6,.022],[7.4,.022],[8.4,0]]);A.touch('R',p,V3(-.3,0,-1),{press:pr,hd});A.touch('L',p.clone().add(hd.clone().multiplyScalar(-.04)),V3(.3,0,-1),{press:pr,off:.042,hd});
  A.pain(pos&&t>4&&t<6.6?p:null,'Corta la inspiración')}},
{id:'giordano',cat:'Abdominales',n:'Puñopercusión lumbar (Giordano)',pos0:'sentado',dur:8,fit:false,cam:[[-1.35,1.25,-.75],[-.05,.82,-.25]],
 tech:'Paciente sentado. El médico apoya la palma de una mano en la fosa lumbar (ángulo costovertebral) y golpea suavemente sobre el dorso de esa mano con el borde cubital del puño. Se compara con el otro lado.',
 yes:'Dolor intenso al golpe: inflamación del riñón o su cápsula (pielonefritis, cólico renal).',no:'Solo siente el golpe, sin dolor.',
 st:[[0,'Palma apoyada en la fosa lumbar derecha.'],[1.2,'Golpe corto con el borde del puño sobre la mano…'],[3.4,'Ahora el lado izquierdo, igual de suave.'],[6.6,'Compara: ¿duele un lado?']],
 f(t,pos,P,D,A){const HT=[1.7,2.6,4.8,5.7],ht=HT.map(h=>t-h);
  const fl=pos?ht.slice(0,2).reduce((a,u)=>a+(u>0?Math.exp(-u*4)*Math.min(1,u*25):0),0):0;P.j.spine.rotation.x=.1*fl;P.j.chest.rotation.x=.05*fl;for(const sd of'RL'){P.j['sh'+sd].rotation.set(-.55,0,(sd==='R'?-1:1)*.08);P.j['el'+sd].rotation.x=-1.05}P.root.updateMatrixWorld(true);
  A.doc(.1,-.47,-.25,.18,.26);const xs=K(t,[[3.3,-.085],[4.1,.085]]),up=V3(0,1,0);
  const q=A.touch('L',onBody(P,xs,.21,-.12),V3(1,-.5,-.5),{hd:up});
  let lift=.11;for(const u of ht){if(u>-.42&&u<=0){const x=-u/.42;lift=Math.min(lift,.11*(1-(1-x)*(1-x)))}else if(u>0&&u<.5)lift=Math.min(lift,u<.06?0:.11*sm((u-.06)/.44))}
  A.touch('R',q,V3(-1,-.3,-.5),{fist:1,off:.044+lift});
  A.pain(pos&&t>1.72&&t<3.3?q:null,'Dolor lumbar al golpe')}},
{id:'homans',cat:'Vasculares',n:'Signo de Homans',pos0:'supino',dur:8,cam:[[1.5,1.25,1.5],[-.25,.8,.9]],
 tech:'Con la rodilla un poco flexionada, el médico lleva el pie hacia arriba (dorsiflexión) de forma brusca.',
 yes:'Dolor en la pantorrilla: sugiere trombosis venosa profunda, pero tiene baja sensibilidad y especificidad. Ante la sospecha, se usa la escala de Wells y la ecografía Doppler.',no:'Sin dolor.',
 st:[[0,'Rodilla ligeramente flexionada.'],[2,'Dorsiflexión brusca del pie…'],[3.5,'¿Dolor en la pantorrilla?']],
 f(t,pos,P,D,A){P.j.hipR.rotation.x=K(t,[[0,0],[1.5,-.3],[7,-.3],[7.8,0]]);P.j.knR.rotation.x=K(t,[[0,0],[1.5,.5],[7,.5],[7.8,0]]);P.j.anR.rotation.x=K(t,[[2,0],[2.6,-.45],[5.5,-.45],[6.5,0]]);P.root.updateMatrixWorld(true);
  A.doc(-.7,1.15,Math.PI/2,.22,0);A.touch('R',P.j.anR.localToWorld(V3(0,-.09,.13)),V3(-.4,-1,.3),{hd:P.j.anR.localToWorld(V3(0,0,1)).sub(wp(P,'anR'))});A.touch('L',P.j.knR.localToWorld(V3(0,-.03,-.07)),V3(.3,-1,0));A.pain(pos&&t>2.7&&t<5.5?P.j.knR.localToWorld(V3(0,-.16,-.06)):null,'Dolor en la pantorrilla')}},
{id:'clonus',cat:'Neurológicos',n:'Clonus aquíleo',pos0:'supino',dur:9,cam:[[1.5,1.25,1.5],[-.25,.8,.9]],
 vid:{src:'vid/sg_clonus.webm',cred:'Chung SJ y col., BMC Neurology 2021 · CC BY 4.0 · paciente con hemiparkinsonismo: clonus aquíleo derecho'},
 tech:'Con la rodilla un poco flexionada y apoyada en tu mano, lleva el pie hacia arriba (dorsiflexión) de forma <b>brusca</b> y mantén la presión sobre la planta.',
 yes:'El pie bate rítmicamente contra tu mano (5–7 por segundo) mientras mantienes la presión: <b>clonus</b>. Más de 5 batidas o clonus sostenido indica <b>hiperreflexia por lesión de la primera motoneurona</b> (ACV, lesión medular, esclerosis múltiple) o un <b>síndrome serotoninérgico</b>. Suele acompañarse de reflejos exaltados y Babinski.',
 no:'Ninguna batida o 1–2 que se agotan enseguida: normal.',
 st:[[0,'Rodilla ligeramente flexionada, apoyada en tu mano.'],[1.8,'Dorsiflexión brusca del pie…'],[2.4,'…y mantén la presión sobre la planta.'],[3,'¿Bate el pie de forma rítmica?']],
 f(t,pos,P,D,A){P.j.hipR.rotation.x=K(t,[[0,0],[1.4,-.3],[8,-.3],[8.8,0]]);P.j.knR.rotation.x=K(t,[[0,0],[1.4,.5],[8,.5],[8.8,0]]);
  const df=K(t,[[1.7,0],[2,-.42],[7.2,-.42],[7.9,0]]),u=t-2.05,beat=u>0&&t<7.2?(pos?Math.exp(-u*.12):Math.exp(-u*4.5))*Math.max(0,Math.sin(u*2*Math.PI*6)):0;
  P.j.anR.rotation.x=df+.16*beat;P.root.updateMatrixWorld(true);
  A.doc(-.7,1.15,Math.PI/2,.22,0);A.touch('R',P.j.anR.localToWorld(V3(0,-.09,.13)),V3(-.4,-1,.3),{hd:P.j.anR.localToWorld(V3(0,0,1)).sub(wp(P,'anR'))});A.touch('L',P.j.knR.localToWorld(V3(0,-.03,-.07)),V3(.3,-1,0));
  A.pain(pos&&t>2.4&&t<7.2?wp(P,'anR'):null,'Clonus: batidas rítmicas')}},
{id:'rotuliano',cat:'Neurológicos',n:'Reflejo rotuliano (patelar)',pos0:'sentado',dur:8,cam:[[1.25,1.05,1.55],[-.15,.62,.55]],
 vid:{yt:'T1fFGXnXgH0',ini:0,cred:'Nursing School Explained · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente sentado con las piernas colgando y relajadas. El médico golpea con el martillo de reflejos el tendón rotuliano, justo debajo de la rótula (raíces L2–L4).',
 yes:'Reflejo <b>exaltado</b> (hiperreflexia, 3+ o 4+): la pierna se extiende con fuerza, varias veces, y el reflejo se obtiene desde zonas más amplias. Indica lesión de la <b>primera motoneurona</b> (ACV, lesión medular). Un reflejo <b>ausente</b> indica lesión de la segunda motoneurona o del nervio (neuropatía, radiculopatía).',
 no:'Reflejo normal (2+): una extensión breve de la rodilla después del golpe.',
 st:[[0,'Piernas colgando y relajadas.'],[1.2,'Golpe seco en el tendón rotuliano…'],[2.4,'Observa la extensión de la rodilla.'],[4.4,'Segundo golpe: compara con el otro lado.']],
 f(t,pos,P,D,A){A.doc(-.22,.98,Math.PI,.5,.28);const [tq,tn]=skinAt(wp(P,'knR').add(V3(0,-.08,.07))),ten=tq.add(tn.multiplyScalar(.03));
  const a=K(t,[[.4,0],[1.1,1],[1.55,0],[1.7,.25],[3.6,.25],[4.3,1],[4.75,0],[4.9,.25],[7.5,.25]]);
  const tip=ten.clone().add(V3(-.03*a,.09*a,.07*a));A.tool(tip,'martillo');A.hand('R',tip.clone().add(V3(.02,.05,.17)),V3(1,-.6,.2));A.touch('L',P.j.hipR.localToWorld(V3(-.03,-.36,.07)),V3(-1,-1,0));
  const hit=(t0)=>{const d=t-t0;if(d<0)return 0;return pos?Math.max(0,Math.sin(d*7)*Math.exp(-d*1.6)):Math.max(0,Math.sin(d*9))*(d<.35?1:0)};
  const k=hit(1.55)+hit(4.75);P.j.knR.rotation.x=Math.PI/2-(pos?.95:.45)*Math.min(1,k);
  if(pos){const kl=Math.max(0,Math.sin((t-1.6)*7)*Math.exp(-(t-1.6)*2.2))*(t>1.6?1:0)+Math.max(0,Math.sin((t-4.8)*7)*Math.exp(-(t-4.8)*2.2))*(t>4.8?1:0);P.j.knL.rotation.x=Math.PI/2-.35*Math.min(1,kl)}
  A.pain(pos&&((t>1.6&&t<3)||(t>4.8&&t<6.2))?wp(P,'knR').add(V3(0,.05,.08)):null,'Respuesta exaltada')}},
{id:'cajon',cat:'Osteoarticulares',n:'Cajón anterior de la rodilla',pos0:'supino',dur:9,cam:[[1.55,1.35,1.05],[-.12,.95,.8]],
 vid:[{yt:'31ILRucGeQA',ini:0,cred:'Professional Seminars (Lachman y cajón anterior en camilla) · YouTube · licencia Creative Commons Atribución'},{src:'vid/sg_cajon.webm',cred:'Zhao GL y col., J Orthop Surg Res 2021 · CC BY 4.0 · variante: cajón anterior modificado, paciente sentado'}],
 tech:'Paciente en supino con la cadera a 45° y la rodilla a 90°. El médico fija el pie (sentándose suavemente sobre él), toma la tibia con ambas manos justo debajo de la rodilla y la tira hacia adelante.',
 yes:'La tibia se desliza hacia adelante más que en la rodilla sana y sin un tope firme: <b>rotura del ligamento cruzado anterior</b> (frecuente al girar con el pie fijo, en el fútbol). La prueba de Lachman (rodilla a 20–30°) es más sensible.',
 no:'La tibia casi no se mueve y se siente un tope firme.',
 st:[[0,'Cadera a 45°, rodilla a 90°, pie fijo.'],[2,'Toma la tibia bajo la rodilla…'],[3.5,'…y tira hacia adelante.'],[5.5,'¿Se desliza la tibia? ¿Hay tope?']],
 f(t,pos,P,D,A){const fl=K(t,[[0,0],[1.6,1],[8,1],[8.8,0]]);P.j.hipR.rotation.x=-.78*fl;P.j.knR.rotation.x=1.57*fl;P.j.anR.rotation.x=-.75*fl;
  const kn=P.j.knR;if(!kn.userData.p0)kn.userData.p0=kn.position.clone();const pull=K(t,[[3.2,0],[4.2,1],[4.6,.6],[5,1],[5.4,.6],[5.8,1],[7,1],[7.6,0]]);kn.position.copy(kn.userData.p0).add(V3(0,0,(pos?.075:.012)*pull));
  P.root.updateMatrixWorld(true);A.doc(-.14,1.16,Math.PI,.55,.06);
  A.touch('R',kn.localToWorld(V3(-.06,-.1,0)),V3(-1,-.3,.4));A.touch('L',kn.localToWorld(V3(.06,-.1,0)),V3(1,-.3,.4));
  A.pain(pos&&t>4.2&&t<7?wp(P,'knR'):null,'La tibia se desliza hacia adelante')}},
{id:'godet',cat:'Vasculares',n:'Signo de Godet (fóvea)',pos0:'supino',dur:10,cam:[[1.25,1.5,1.55],[-.15,.78,.75]],
 vid:{yt:'SqnKNhqHerU',ini:0,cred:'Ali Haider MD · YouTube · licencia Creative Commons Atribución'},
 tech:'Con el paciente acostado, el médico presiona con el pulgar firme, durante unos 5 segundos, la cara anterior de la pierna sobre la tibia (o el dorso del pie, o el sacro si el paciente está en cama). Luego retira el dedo y mira.',
 yes:'Queda una <b>fóvea</b> (hoyuelo) que tarda en desaparecer: <b>edema con fóvea</b>. Se gradúa de 1+ a 4+ según la profundidad y el tiempo que tarda en recuperarse. Si es bilateral, piensa en insuficiencia cardiaca, enfermedad renal (síndrome nefrótico), cirrosis o desnutrición (hipoalbuminemia); si es de una sola pierna, en trombosis venosa profunda o insuficiencia venosa. El linfedema y el mixedema casi no dejan fóvea.',
 no:'La piel vuelve de inmediato a su lugar: no hay edema con fóvea.',
 st:[[0,'Ubica la cara anterior de la tibia, en el tercio inferior.'],[1.5,'Presiona con el pulgar unos 5 segundos…'],[6.4,'Retira el dedo.'],[7,'¿Queda el hoyuelo? ¿Cuánto tarda en borrarse?']],
 f(t,pos,P,D,A){const sh=P.j.knR.localToWorld(V3(0,-.3,.075));const pr=K(t,[[1.3,0],[2.2,1],[6.2,1],[6.7,0]]);
  A.doc(-.55,.66,Math.PI/2,.5,.1);A.touch('R',sh,V3(-.3,-1,.5),{tip:1,press:.012*pr,off:.02*(1-pr)});A.touch('L',P.j.knR.localToWorld(V3(-.05,-.12,0)),V3(.3,-1,0));
  if(pos&&t>6.5)A.mark(sh.clone().add(V3(0,.012,.012)),.07,K(t,[[6.5,1],[9.6,.55]]));
  A.pain(pos&&t>7&&t<8.2?sh.clone().add(V3(0,.16,0)):null,'Queda la fóvea')}},
{id:'patrick',cat:'Osteoarticulares',n:'Maniobra de Patrick (FABER)',pos0:'supino',dur:10,cam:[[-.75,1.85,1.75],[0,.85,.3]],
 vid:{yt:'GqxsMYkvVxA',ini:0,cred:'massageview · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente en supino. Se pone el pie de un lado sobre la rodilla opuesta, formando un "4": la cadera queda en <b>F</b>lexión, <b>AB</b>ducción y <b>R</b>otación externa (FABER). El médico fija la cresta ilíaca del otro lado y empuja la rodilla flexionada hacia la camilla.',
 yes:'Dolor: si es en la <b>ingle</b>, sugiere patología de la <b>articulación de la cadera</b> (artrosis, necrosis de la cabeza femoral); si es en la <b>región glútea o lumbar baja</b>, de la <b>articulación sacroilíaca</b> (sacroileítis, espondiloartritis).',
 no:'La rodilla baja casi hasta la camilla sin dolor.',
 st:[[0,'Pie sobre la rodilla opuesta: forma un "4".'],[2.8,'Fija la cresta ilíaca opuesta…'],[3.6,'…y empuja la rodilla hacia abajo.'],[6,'¿Dónde duele: ingle o glúteo?']],
 f(t,pos,P,D,A){const f4=K(t,[[0,0],[2.2,1],[8.8,1],[9.7,0]]),push=K(t,[[3.4,0],[5,pos?.35:1],[7.6,pos?.35:1],[8.4,0]]);
  P.j.hipR.rotation.set(-1.3*f4,-.8*f4,-(.8+.45*push)*f4);P.j.knR.rotation.x=2.1*f4;P.root.updateMatrixWorld(true);
  A.doc(.62,.05,-Math.PI/2,.5,.06);A.touch('L',P.j.knR.localToWorld(V3(0,.03,.06)),V3(.4,-1,.2),{press:.004});A.touch('R',onBody(P,.13,.06,.08),V3(-.4,-1,-.3),{press:.004});
  A.pain(pos&&t>4.8&&t<7.8?wp(P,'hipR').add(V3(.03,0,.06)):null,'Dolor en la ingle')}},
{id:'tinel',cat:'Neurológicos',n:'Signo de Tinel (túnel carpiano)',pos0:'sentado',dur:9,cam:[[.55,1.4,1.75],[-.45,.88,.35]],
 vid:{yt:'NCXfFTW_s_I',ini:0,cred:'Professional Seminars · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente sentado con el antebrazo hacia adelante y la palma hacia arriba, apoyado en la mano del médico. El médico golpea suavemente con el martillo (o con dos dedos) la cara anterior de la muñeca, sobre el <b>nervio mediano</b> en el túnel del carpo.',
 yes:'Hormigueo o "corrientazo" que se irradia al <b>pulgar, índice, medio y la mitad del anular</b>: sugiere <b>síndrome del túnel carpiano</b> (compresión del nervio mediano). Factores: trabajo repetitivo con la muñeca, embarazo, hipotiroidismo, diabetes, artritis reumatoide. Se complementa con la maniobra de Phalen y se confirma con electromiografía.',
 no:'Solo se siente el golpe, sin hormigueo en los dedos.',
 st:[[0,'Antebrazo adelante, palma arriba.'],[2,'Golpes suaves sobre el túnel del carpo…'],[4.2,'¿Hormigueo hacia los dedos?']],
 f(t,pos,P,D,A){const up=K(t,[[0,0],[1.4,1],[8.2,1],[8.9,0]]);P.j.shR.rotation.x=-.15-1.0*up;P.j.shR.rotation.z=.15-.5*up;P.j.elR.rotation.x=-.6+.45*up;P.j.elR.rotation.y=-1.4*up;P.root.updateMatrixWorld(true);
  const wr=wp(P,'wrR'),vol=P.j.wrR.localToWorld(V3(0,.01,.03));A.doc(-.95,.42,Math.PI/2,.3,.02);
  A.hand('L',P.j.elR.localToWorld(V3(0,-.13,0)).add(V3(0,-.04,0)),V3(-.2,-1,-1));
  const a=K(t,[[1.6,0],[2.1,1],[2.4,0],[2.9,1],[3.2,0],[3.7,1],[4,0],[5.6,0],[6.1,1],[6.4,0],[6.9,1],[7.2,0]]);
  const tip=wr.clone().add(V3(0,.035+.12*a,.0));A.tool(tip,'martillo');A.hand('R',tip.clone().add(V3(-.1,.06,.08)),V3(-.3,-.6,1));
  A.pain(pos&&((t>2.4&&t<5.4)||(t>6.4&&t<8.2))?P.j.wrR.localToWorld(V3(0,-.09,0)):null,'Hormigueo: pulgar a anular')}},
{id:'asterixis',cat:'Neurológicos',n:'Asterixis (flapping)',pos0:'sentado',dur:10,cam:[[1.75,1.35,.75],[-.1,1.0,.55]],
 tech:'Paciente sentado con los <b>brazos extendidos al frente</b>, los dedos separados y las <b>muñecas en extensión</b> ("como deteniendo el tránsito"), los ojos cerrados, durante 30 segundos. El médico observa las manos.',
 yes:'Las muñecas <b>caen bruscamente y vuelven</b> a su lugar de forma irregular, como un aleteo: es una pérdida breve del tono postural (mioclonía negativa). Típico de la <b>encefalopatía hepática</b>; también aparece en la uremia y la retención de CO₂ (hipercapnia). Es bilateral; si es de un solo lado, pensar en una lesión estructural.',
 no:'Las manos se mantienen quietas en extensión; un temblor fino y rítmico no es asterixis.',
 st:[[0,'Brazos al frente, muñecas en extensión.'],[2.4,'Mantener la postura y observar…'],[4,'¿Las manos "aletean"?']],
 f(t,pos,P,D,A){const u=K(t,[[0,0],[1.6,1],[9,1],[9.8,0]]);
  for(const [sd,sg] of [['R',1],['L',-1]]){P.j['sh'+sd].rotation.set(-1.45*u-.1,0,sg*(.15-.15*u));P.j['el'+sd].rotation.set(-.6+.55*u,0,0);
   let fl=0;if(pos&&t>2.4&&t<9){const ph=(t*(sd==='R'?1.7:1.35)+(sd==='R'?0:.4))%1.6;fl=ph<.16?Math.sin(ph/.16*Math.PI):0}
   P.j['wr'+sd].rotation.x=-1.0*u+1.25*fl}
  P.root.updateMatrixWorld(true);A.doc(-.6,1.2,Math.PI*.85,.08,0);A.eyes(t>2.2&&t<9.2);
  A.pain(pos&&t>4&&t<9?wp(P,'wrR').add(V3(0,.1,.05)):null,'Aleteo de las manos')}},
{id:'dedonariz',cat:'Neurológicos',n:'Prueba dedo-nariz (coordinación)',pos0:'sentado',dur:11,cam:[[1.7,1.35,1.05],[-.05,1.05,.35]],
 vid:{src:'vid/sg_dedonariz.webm',cred:'Pedroso JL y col., Cerebellum & Ataxias 2020 · CC BY 4.0 · paciente con MERRF: dismetría en dedo-nariz'},
 tech:'El médico pone su dedo índice frente al paciente, a la distancia del brazo extendido. El paciente toca con su índice <b>la punta de su nariz y luego el dedo del médico</b>, varias veces, primero lento y luego rápido; el médico puede mover su dedo. Se compara un lado con el otro.',
 yes:'El dedo <b>tiembla más al acercarse al objetivo</b> (temblor de intención) y <b>se pasa o se queda corto</b> (dismetría): indica lesión del <b>cerebelo</b> del mismo lado (ACV de la circulación posterior, esclerosis múltiple, alcohol). Si solo falla con los ojos cerrados, pensar en un problema de la propiocepción.',
 no:'El movimiento es suave y preciso, sin temblor ni desvío, a la ida y a la vuelta.',
 st:[[0,'El médico pone su dedo al frente.'],[1.5,'Toca tu nariz…'],[3.6,'…y ahora mi dedo.'],[6,'Más rápido, varias veces.'],[8,'¿Tiembla al llegar o se pasa?']],
 f(t,pos,P,D,A){P.root.updateMatrixWorld(true);const h=wp(P,'head'),nose=h.clone().add(V3(-.01,-.03,.2)),fing=V3(-.06,h.y-.02,.62);
  A.doc(-.02,1.08,Math.PI,.1,.1);A.hand('R',fing.clone().add(V3(0,.035,.11)),V3(-1,-1,0));
  const cy=t<1.5?0:t<6?(t-1.5)/2.25:2+(t-6)/1.1;const k=Math.min(cy,6.4);const ph=k%2,s0=ph<1?ph:2-ph;const s=s0*s0*(3-2*s0);
  const toN=Math.floor(k)%2===0;const w=1-s;/* w=1 en el dedo del médico, 0 en la nariz */
  const u=t<1.5?K(t,[[0,0],[1.4,1]]):1;
  const T0=fing.clone().lerp(nose,1-w).add(V3(0,-.02*w,-.12*w-.0));
  let T=V3(-.18,.95,.25).lerp(T0,u);
  if(pos&&t>=1.5){const near=Math.max(0,1-Math.min(s,1-s)/.32);const amp=.035*near*near;T.add(V3(Math.sin(t*31)*amp,Math.sin(t*23+1)*amp*.7,0));
   const ov=Math.sin(Math.min(1,Math.max(0,(toN?s:1-s)-.85)/.15)*Math.PI)*.05;T.add(V3(ov*(toN?.6:-.8),0,0))}
  armIK(P,'R',T,V3(-1,-1.2,-.2));P.j.wrR.rotation.set(-.2,0,0);
  A.pain(pos&&t>4&&Math.min(s,1-s)<.15?T.clone().add(V3(0,.08,0)):null,'Temblor de intención · dismetría')}},
{id:'phalen',cat:'Neurológicos',n:'Maniobra de Phalen (túnel carpiano)',pos0:'sentado',dur:10,cam:[[.45,1.2,1.25],[0,.98,.25]],
 vid:{yt:'YofkY_LsaEY',ini:0,cred:'Professional Seminars · YouTube · licencia Creative Commons Atribución'},
 tech:'El paciente junta el <b>dorso de las manos</b> con las muñecas en flexión máxima (90°) y los codos separados, y mantiene la posición <b>60 segundos</b>. La flexión aumenta la presión dentro del túnel del carpo.',
 yes:'Aparecen hormigueo o adormecimiento en el territorio del <b>nervio mediano</b> (pulgar, índice, medio y mitad del anular) antes de los 60 s: sugiere <b>síndrome del túnel carpiano</b>. Es algo más sensible que el signo de Tinel; juntos orientan el diagnóstico, que se confirma con electromiografía.',
 no:'No hay síntomas al cabo de 60 segundos.',
 st:[[0,'Dorso con dorso, muñecas en flexión máxima.'],[2.5,'Mantener la posición (en la vida real, 60 s)…'],[5,'¿Aparece hormigueo en los dedos?']],
 f(t,pos,P,D,A){const u=K(t,[[0,0],[2,1],[9,1],[9.8,0]]);
  for(const [sd,sg] of [['R',1],['L',-1]]){P.j['sh'+sd].rotation.set(-.15-.25*u,1*sg*u,sg*(-.15+(-.25)*u));P.j['el'+sd].rotation.set(-.6-1.0*u,0,0);P.j['wr'+sd].rotation.x=WRF*u}
  P.root.updateMatrixWorld(true);A.doc(-.95,.9,Math.PI*.72,.12,0);
  A.pain(pos&&t>4.6&&t<9?wp(P,'wrR').add(V3(0,-.08,.04)):null,'Hormigueo: pulgar a anular')}},
{id:'thomas',cat:'Osteoarticulares',n:'Prueba de Thomas (contractura de la cadera)',pos0:'supino',dur:10,cam:[[1.85,.98,1.0],[-.1,.75,.55]],
 vid:{yt:'egcIQLotnFg',ini:0,cred:'Physiopedia (variante modificada) · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente en supino al borde de la camilla. El médico lleva una cadera y su rodilla <b>al pecho</b> (flexión máxima) para borrar la lordosis lumbar, y mira la <b>otra pierna</b>, que debe quedar apoyada en la camilla.',
 yes:'El muslo de la pierna que está abajo <b>se levanta</b> de la camilla: hay una <b>contractura en flexión de la cadera</b> de ese lado (psoas-ilíaco acortado: artrosis de cadera, espasmo del psoas por un absceso o apendicitis retrocecal, posición prolongada). Si además la rodilla se extiende, también está acortado el recto femoral.',
 no:'La pierna de abajo sigue apoyada sobre la camilla.',
 st:[[0,'Paciente en supino.'],[1,'Flexiona la cadera derecha al pecho…'],[3.4,'…y mira la pierna izquierda.'],[5,'¿El muslo se despega de la camilla?']],
 f(t,pos,P,D,A){const fl=K(t,[[.8,0],[3.2,1],[8.6,1],[9.6,0]]);P.j.hipR.rotation.x=-2.05*fl;P.j.knR.rotation.x=2.2*fl;
  const up=pos?K(t,[[3,0],[4.6,1],[8.4,1],[9.4,0]]):0;P.j.hipL.rotation.x=-.38*up;P.j.knL.rotation.x=.55*up;P.root.updateMatrixWorld(true);
  A.doc(-.72,.45,Math.PI/2,.25,0);A.touch('R',P.j.knR.localToWorld(V3(0,.03,.07)),V3(-.4,-1,0));A.touch('L',P.j.anR.localToWorld(V3(0,.05,.05)),V3(-.3,-1,.3));
  A.pain(pos&&t>4.8&&t<8.4?wp(P,'knL').add(V3(0,.08,0)):null,'El muslo izquierdo se levanta')}},
{id:'finkelstein',cat:'Osteoarticulares',n:'Prueba de Finkelstein (De Quervain)',pos0:'sentado',dur:9,cam:[[.55,1.4,1.75],[-.45,.88,.35]],
 vid:{yt:'BmsGay2y7qk',ini:0,cred:'Professional Seminars · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente sentado con el antebrazo al frente, de canto (pulgar arriba). Cierra el puño con el <b>pulgar dentro</b> de los demás dedos. El médico sujeta el antebrazo y lleva la muñeca hacia el lado <b>cubital</b> (hacia el meñique).',
 yes:'Dolor intenso en el borde <b>radial de la muñeca</b>, sobre la apófisis estiloides del radio: <b>tenosinovitis de De Quervain</b> (abductor largo y extensor corto del pulgar en el primer compartimento extensor). Frecuente en madres con bebés en brazos, uso repetido del pulgar (celular), embarazo y posparto. Se trata con reposo, férula con el pulgar, AINE e infiltración de corticoide.',
 no:'Molestia leve y simétrica por el estiramiento, sin dolor localizado en la estiloides radial.',
 st:[[0,'Antebrazo al frente, pulgar dentro del puño.'],[2.2,'Desvía la muñeca hacia el meñique…'],[4,'¿Duele en el borde radial de la muñeca?']],
 f(t,pos,P,D,A){const up=K(t,[[0,0],[1.4,1],[8.2,1],[8.9,0]]);P.j.shR.rotation.x=-.15-1.0*up;P.j.shR.rotation.z=.15-.5*up;P.j.elR.rotation.x=-.6+.45*up;P.j.elR.rotation.y=-.7*up;
  const dv=K(t,[[2,0],[3.4,1],[7,1],[7.8,0]]);P.j.wrR.rotation.z=.75*dv;P.root.updateMatrixWorld(true);
  A.doc(-.95,.42,Math.PI/2,.3,.02);A.hand('L',P.j.elR.localToWorld(V3(0,-.16,0)),V3(-.2,-1,-1));A.hand('R',P.j.wrR.localToWorld(V3(0,-.08,0)),V3(-.3,-.6,1));
  A.pain(pos&&t>3.6&&t<7.4?P.j.wrR.localToWorld(V3(.03,.01,0)):null,'Dolor en la estiloides radial')}},
{id:'ola',cat:'Abdominales',n:'Signo de la ola (onda líquida)',pos0:'supino',dur:9,cam:[[1.25,2.0,.15],[-.1,.8,0]],
 vid:{yt:'aM_pKUGPbxA',ini:0,cred:'Omar Al-Qaysi · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente en supino. Él mismo (o un ayudante) apoya el <b>borde cubital de su mano</b> en la línea media del abdomen, para frenar la vibración de la grasa de la pared. El médico pone una mano plana en un flanco y con la otra da <b>golpecitos secos</b> en el flanco opuesto.',
 yes:'La mano que espera <b>siente llegar la onda</b> a través del líquido un instante después de cada golpe: <b>ascitis a tensión o abundante</b> (cirrosis, insuficiencia cardiaca, síndrome nefrótico, carcinomatosis peritoneal). Es poco sensible: con poca ascitis suele ser negativo, por eso se completa con la matidez cambiante y la ecografía.',
 no:'No llega ninguna onda: no hay ascitis abundante (lo que se transmite por la pared lo frena la mano en la línea media).',
 st:[[0,'Borde de la mano del paciente en la línea media.'],[1.4,'Mano izquierda plana en el flanco izquierdo.'],[2.4,'Golpecitos secos en el flanco derecho…'],[3,'¿Llega la onda a la otra mano?']],
 f(t,pos,P,D,A){const sp=K(t,[[0,0],[1.2,1],[8.4,1],[9,0]]);armIK(P,'L',onBody(P,.0,.1,.24).lerp(onBody(P,.2,.02,.05),1-sp),V3(1,.2,.3));P.j.wrL.rotation.set(0,1.5*sp,0);P.root.updateMatrixWorld(true);
  A.doc(-.66,.02,Math.PI/2,.42,0);const hd=P.j.pelvis.localToWorld(V3(0,1,0)).sub(P.j.pelvis.getWorldPosition(V3(0,0,0)));
  A.touch('L',onBody(P,.14,.05,.06),V3(.3,-.4,-1),{hd});
  const HT=[2.6,3.9,5.2,6.5];let a=0,wv=-1;for(const h of HT){if(t>h-.35&&t<h)a=Math.max(a,(t-h+.35)/.35);if(t>=h&&t<h+.25)a=Math.max(a,1-(t-h)/.25);if(t>=h&&t<h+.55)wv=(t-h)/.55}
  A.touch('R',onBody(P,-.14,.05,.06),V3(-.3,-.4,-1),{tip:1,off:.05*a,hd});
  if(pos&&wv>=0)A.mark(onBody(P,-.12+.26*wv,.05,.13+.02*Math.sin(wv*Math.PI)),.06,.85*(1-wv*.3));
  A.pain(pos&&t>2.9&&t<7.4?onBody(P,.15,.05,.1):null,'La onda llega a la otra mano')}},
{id:'matidez',cat:'Abdominales',n:'Matidez cambiante (ascitis)',pos0:'supino',dur:12,cam:[[1.25,2.0,.2],[-.1,.8,0]],
 vid:{yt:'aM_pKUGPbxA',ini:120,cred:'Omar Al-Qaysi · YouTube · licencia Creative Commons Atribución'},
 tech:'Con el paciente en supino, se percute desde el ombligo hacia el flanco hasta encontrar dónde el sonido cambia de <b>timpánico a mate</b>, y se deja el dedo en ese límite. Luego el paciente se gira de lado (hacia el lado contrario) y, tras 30–60 segundos, se vuelve a percutir en el mismo punto.',
 yes:'El punto que antes era <b>mate</b> ahora suena <b>timpánico</b>: el líquido libre bajó al lado de abajo y las asas con gas flotaron hacia arriba. Es el signo de exploración más útil para <b>ascitis</b> (aparece con unos 1 500 mL); se confirma con ecografía.',
 no:'El límite entre timpánico y mate no se mueve al girar al paciente: no hay líquido libre (la matidez fija puede ser una masa, un globo vesical o un quiste).',
 st:[[0,'Percute del ombligo hacia el flanco derecho…'],[2.6,'¡Mate! Marca el límite.'],[4,'El paciente se gira sobre su lado izquierdo…'],[7,'Vuelve a percutir el mismo punto.'],[8.4,'¿Ahora suena timpánico?']],
 f(t,pos,P,D,A){const roll=K(t,[[3.9,0],[6.2,1],[11,1],[11.8,0]]);P.body.rotation.y=1.05*roll;P.body.position.x=-.06*roll;P.root.updateMatrixWorld(true);
  const hd=P.j.pelvis.localToWorld(V3(0,1,0)).sub(P.j.pelvis.getWorldPosition(V3(0,0,0)));const x=K(t,[[0,0],[2.4,-.115],[11,-.115]]);
  A.doc(-.68-.2*K(t,[[3.4,0],[3.9,1],[6.4,1],[6.9,0]]),.05,Math.PI/2,.34,0);const pt=onBody(P,x,.03,.13-Math.abs(x)*.55);
  let a=0;for(const h of [.5,1.2,1.9,2.6,7.3,8,8.7]){if(t>h-.25&&t<h)a=Math.max(a,(t-h+.25)/.25);if(t>=h&&t<h+.18)a=Math.max(a,1-(t-h)/.18)}
  const moving=t>3.4&&t<6.8;if(!moving){A.touch('L',pt,V3(.3,-.5,-1),{hd});A.touch('R',pt,V3(-.3,-.3,-1),{tip:1,off:.04+.06*a,hd})}
  else{A.hand('L',D.j.shL.getWorldPosition(V3(0,0,0)).add(V3(.15,-.4,.1)),V3(0,-1,-1));A.hand('R',D.j.shR.getWorldPosition(V3(0,0,0)).add(V3(.15,-.4,-.1)),V3(0,-1,1))}
  if(t>2.6&&t<3.6)A.pain(pt.clone().add(V3(0,.06,0)),'Mate');
  else if(t>8.3&&t<11)A.pain(pt.clone().add(V3(0,.06,0)),pos?'¡Ahora timpánico!':'Sigue mate')}},
{id:'mcburney',cat:'Abdominales',n:'Punto de McBurney',pos0:'supino',dur:8,cam:[[1.35,1.6,.8],[-.2,.8,.2]],
 tech:'Se traza una línea imaginaria entre la <b>espina ilíaca anterosuperior derecha</b> y el <b>ombligo</b>; el punto de McBurney está en la unión de su tercio externo con los dos tercios internos. Se presiona ahí con dos dedos, de forma lenta y progresiva.',
 yes:'Dolor localizado y vivo en ese punto: corresponde a la proyección habitual de la base del apéndice y orienta a <b>apendicitis aguda</b>. Se acompaña de Blumberg, Rovsing, psoas u obturador según la ubicación del apéndice; recuerda que el dolor suele empezar alrededor del ombligo y luego migra a la fosa ilíaca derecha.',
 no:'Presión sin dolor o con molestia difusa.',
 st:[[0,'Línea entre la espina ilíaca derecha y el ombligo.'],[1.6,'Un tercio desde la espina: el punto.'],[2.6,'Presiona con dos dedos, lento y profundo…'],[4.4,'¿Dolor localizado?']],
 f(t,pos,P,D,A){A.doc(-.7,.14,Math.PI/2,.32,0);const sp=onBody(P,-.12,-.03,.1),um=onBody(P,0,.08,.15),mb=sp.clone().lerp(um,1/3);
  const sh=K(t,[[.3,0],[1.5,1]]);if(t<2.4)A.mark(sp.clone().lerp(um,sh),.035,.9);
  const pr=K(t,[[2.4,0],[3.6,1],[6.6,1],[7.3,0]]);const hd=P.j.pelvis.localToWorld(V3(0,1,0)).sub(P.j.pelvis.getWorldPosition(V3(0,0,0)));
  A.touch('R',t<2.4?sp.clone().lerp(um,sh):mb,V3(-.3,-.3,-1),{tip:1,press:.025*pr,off:t<2.4?.01:0,hd});
  A.pain(pos&&t>3.8&&t<6.8?mb.clone().add(V3(0,.05,0)):null,'Dolor en McBurney')}},
{id:'lachman',cat:'Osteoarticulares',n:'Prueba de Lachman (rodilla)',pos0:'supino',dur:9,cam:[[1.45,1.3,1.1],[-.12,.9,.75]],
 vid:[{yt:'AdYjAgEA52o',ini:0,cred:'Professional Seminars · YouTube · licencia Creative Commons Atribución'},{yt:'31ILRucGeQA',ini:0,cred:'Professional Seminars (Lachman y cajón) · YouTube · licencia Creative Commons Atribución'}],
 tech:'Paciente en supino y relajado, con la rodilla en <b>20–30° de flexión</b>. El médico sujeta el extremo distal del muslo con una mano (por fuera) y con la otra toma la tibia justo debajo de la rodilla y la <b>tira hacia adelante</b>.',
 yes:'La tibia se desplaza hacia adelante más que en la rodilla sana y <b>sin tope firme</b> (tope blando): <b>rotura del ligamento cruzado anterior</b>. Es la prueba clínica más sensible para el LCA (más que el cajón anterior, porque los isquiotibiales y el menisco frenan menos en poca flexión).',
 no:'Desplazamiento mínimo con un tope firme y claro.',
 st:[[0,'Rodilla a 20–30° de flexión, paciente relajado.'],[1.8,'Una mano fija el muslo, la otra toma la tibia.'],[3.2,'Tira la tibia hacia adelante.'],[5,'¿Cuánto se desliza? ¿Hay tope?']],
 f(t,pos,P,D,A){const fl=K(t,[[0,0],[1.5,1],[8.2,1],[8.9,0]]);P.j.hipR.rotation.x=-.3*fl;P.j.knR.rotation.x=.5*fl;P.j.anR.rotation.x=-.15*fl;
  const kn=P.j.knR;if(!kn.userData.p0)kn.userData.p0=kn.position.clone();const pull=K(t,[[3,0],[3.9,1],[4.3,.6],[4.7,1],[5.1,.6],[5.5,1],[6.8,1],[7.4,0]]);kn.position.copy(kn.userData.p0).add(V3(0,0,(pos?.06:.01)*pull));
  P.root.updateMatrixWorld(true);A.doc(-.66,.72,Math.PI/2,.4,.04);
  A.touch('L',P.j.hipR.localToWorld(V3(-.06,-.34,.02)),V3(.2,-1,-.6));A.touch('R',kn.localToWorld(V3(-.05,-.09,-.02)),V3(-.2,-1,.6));
  A.pain(pos&&t>3.9&&t<6.8?wp(P,'knR').add(V3(0,.06,0)):null,'Tibia hacia adelante, tope blando')}},
{id:'mcmurray',cat:'Osteoarticulares',n:'Prueba de McMurray (meniscos)',pos0:'supino',dur:10,cam:[[1.5,1.45,.9],[-.15,.95,.6]],
 vid:{yt:'quG5Qp-_UDE',ini:0,cred:'Professional Seminars · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente en supino. El médico <b>flexiona al máximo</b> la rodilla y la cadera; con una mano toma el talón y con la otra apoya los dedos en la <b>interlínea articular</b>. Gira la pierna hacia afuera (rotación externa, explora el menisco <b>medial</b>) o hacia adentro (menisco <b>lateral</b>) y luego <b>extiende la rodilla</b> lentamente.',
 yes:'Se siente o se oye un <b>chasquido (clic)</b> en la interlínea, con dolor, durante la extensión: sugiere <b>rotura de menisco</b> (medial si fue en rotación externa). Típico tras un giro con la rodilla flexionada y el pie fijo; se acompaña de bloqueo o derrame. Se confirma con resonancia.',
 no:'La rodilla se extiende sin clic ni dolor.',
 st:[[0,'Flexión máxima de cadera y rodilla.'],[2,'Dedos en la interlínea; rotación externa del pie…'],[3.4,'…y extiende la rodilla lentamente.'],[5.2,'¿Clic y dolor en la interlínea?']],
 f(t,pos,P,D,A){const fl=K(t,[[0,0],[1.8,1],[3.4,1],[7.6,.25],[8.6,0]]);const rot=K(t,[[1.8,0],[2.8,1],[7.6,1],[8.4,0]]);
  P.j.hipR.rotation.x=-1.75*fl;P.j.knR.rotation.x=2.35*fl;P.j.knR.rotation.y=-.45*rot;
  let ck=0;if(pos){const u=t-5.2;if(u>0&&u<.35)ck=Math.sin(u/.35*Math.PI)}P.j.knR.rotation.z=.05*ck;P.root.updateMatrixWorld(true);
  A.doc(-.62,.55,Math.PI/2,.32,.02);A.touch('L',P.j.knR.localToWorld(V3(.05,0,.02)),V3(.3,-1,-.5));A.hand('R',P.j.anR.localToWorld(V3(0,-.05,-.06)),V3(-.4,-1,.6));
  if(pos&&t>5.1&&t<5.7)A.mark(P.j.knR.localToWorld(V3(.06,0,.02)),.07,.9);
  A.pain(pos&&t>5.2&&t<7.4?wp(P,'knR').add(V3(.04,.06,0)):null,'¡Clic! Dolor en la interlínea medial')}},
{id:'spurling',cat:'Osteoarticulares',n:'Maniobra de Spurling (cervical)',pos0:'sentado',dur:9,cam:[[1.1,1.65,1.25],[0,1.2,0]],
 vid:{yt:'3DP0ro1-CVE',ini:0,cred:'문영래 정형외과 병원 (prueba de compresión y rotación) · YouTube · licencia Creative Commons Atribución'},
 tech:'Paciente sentado. El médico se pone detrás, <b>extiende</b> el cuello del paciente y lo <b>inclina y rota hacia el lado</b> de los síntomas; luego aplica una <b>compresión axial</b> suave sobre la cabeza con las manos.',
 yes:'Reproduce el dolor que <b>baja por el brazo</b> (con hormigueo) del mismo lado: <b>radiculopatía cervical</b> por compresión de la raíz en el agujero de conjunción (hernia de disco, artrosis). Es muy específica pero poco sensible. El dolor que se queda solo en el cuello no cuenta como positivo.',
 no:'No aparece dolor irradiado al brazo (puede haber solo molestia en el cuello).',
 st:[[0,'Médico detrás del paciente.'],[1.4,'Extiende el cuello y lo inclina hacia el lado afectado…'],[3.4,'…y comprime suave sobre la cabeza.'],[4.6,'¿Baja el dolor por el brazo?']],
 f(t,pos,P,D,A){const e=K(t,[[.8,0],[3,1],[7.8,1],[8.7,0]]);P.j.neck.rotation.set(-.3*e,-.35*e,-.3*e);P.j.head.rotation.set(-.2*e,0,-.1*e);
  const c=K(t,[[3.2,0],[4,1],[7.4,1],[7.9,0]]);P.root.updateMatrixWorld(true);A.doc(0,-.46,0,.18,0);
  const top=P.j.head.localToWorld(V3(0,.22,0)),fw=P.j.head.localToWorld(V3(0,0,1)).sub(wp(P,'head'));
  A.touch('R',top.clone().add(V3(-.03,0,-.02)),V3(-1,0,-.4),{hd:fw,press:.006*c});A.touch('L',top.clone().add(V3(.03,.03,-.02)),V3(1,0,-.4),{hd:fw,off:.045,press:.006*c});
  A.pain(pos&&t>4.2&&t<7.6?P.j.elR.localToWorld(V3(0,-.08,0)):null,'Dolor que baja por el brazo')}},
{id:'hoffmann',cat:'Neurológicos',n:'Signo de Hoffmann',pos0:'sentado',dur:8,cam:[[.55,1.25,1.4],[-.3,.95,.4]],
 vid:[{yt:'e1gMvOAGDv8',ini:0,cred:'Professional Seminars · YouTube · licencia Creative Commons Atribución'},{yt:'3kj36UukWhE',ini:0,cred:'Physiopedia · YouTube · licencia Creative Commons Atribución'}],
 tech:'Con la mano del paciente relajada y la muñeca un poco hacia abajo, el médico sujeta el <b>dedo medio</b> entre sus dedos y da un <b>golpe rápido sobre la uña</b> (la "pellizca" hacia abajo y la suelta).',
 yes:'El <b>pulgar y el índice se flexionan</b> (se juntan) en respuesta: <b>hiperreflexia</b>, que sugiere lesión de la <b>primera motoneurona</b> por encima de C5–C6, sobre todo <b>mielopatía cervical</b> o esclerosis múltiple. Es el "Babinski del miembro superior", aunque menos específico (algunas personas sanas lo tienen leve y simétrico).',
 no:'Los dedos no se mueven.',
 st:[[0,'Mano relajada, muñeca un poco flexionada.'],[1.6,'Sujeta el dedo medio…'],[2.4,'¡Golpe rápido sobre la uña!'],[2.8,'¿Se flexionan el pulgar y el índice?']],
 f(t,pos,P,D,A){const up=K(t,[[0,0],[1.3,1],[7.2,1],[7.9,0]]);P.j.shR.rotation.x=-.15-.95*up;P.j.shR.rotation.z=.15-.45*up;P.j.elR.rotation.x=-.6+.35*up;P.j.wrR.rotation.x=.35*up;
  let tw=0;for(const h of [2.4,4.6]){const u=t-h;if(pos&&u>.05&&u<.4)tw=Math.max(tw,Math.sin((u-.05)/.35*Math.PI))}P.j.wrR.rotation.z=.12*tw;P.root.updateMatrixWorld(true);
  A.doc(-.9,.5,Math.PI/2,.28,.02);const tip=P.j.wrR.localToWorld(V3(0,-.13,0));A.touch('L',P.j.elR.localToWorld(V3(0,-.14,-.03)),V3(-.2,-1,-1));
  let f=0;for(const h of [2.4,4.6]){if(t>h-.3&&t<h)f=(t-h+.3)/.3;if(t>=h&&t<h+.12)f=1-(t-h)/.12}
  A.touch('R',tip,V3(-.3,-.6,1),{tip:1,off:.006+.025*f});
  if(pos&&tw>.1)A.mark(P.j.wrR.localToWorld(V3(.035,-.09,.02)),.06,.9*tw);
  A.pain(pos&&((t>2.5&&t<4)||(t>4.7&&t<6.4))?P.j.wrR.localToWorld(V3(.03,-.08,0)):null,'Pulgar e índice se flexionan')}},
{id:'chvostek',cat:'Metabólicos',n:'Signo de Chvostek (hipocalcemia)',pos0:'sentado',dur:8,cam:[[-.25,1.45,1.05],[-.08,1.3,.05]],
 vid:{yt:'bW0em6i0i1E',ini:0,cred:'Signos y Síndromes en Medicina · YouTube · licencia Creative Commons Atribución'},
 tech:'Con el paciente sentado y la cara relajada, el médico da <b>golpecitos</b> con el dedo o el martillo sobre el <b>nervio facial</b>, unos 2 cm por delante del lóbulo de la oreja, debajo del arco cigomático.',
 yes:'Se <b>contraen los músculos de la cara</b> del mismo lado: la comisura de la boca se tira hacia arriba (y, si es intenso, la nariz y el párpado). Indica <b>hiperexcitabilidad neuromuscular</b> por <b>hipocalcemia</b> (hipoparatiroidismo, tras cirugía de tiroides, déficit de vitamina D) o hipomagnesemia. Ojo: hasta ~10 % de personas sanas lo tienen leve; el de Trousseau es más específico.',
 no:'La cara no se mueve.',
 st:[[0,'Cara relajada.'],[1.4,'Golpecitos delante de la oreja (nervio facial)…'],[2.3,'¿Se contrae la comisura de la boca?']],
 f(t,pos,P,D,A){A.doc(-.5,.32,2.15,.1,0);const hdj=P.j.head;
  let a=0,tw=0;for(const h of [2,3.4,4.8]){if(t>h-.3&&t<h)a=Math.max(a,(t-h+.3)/.3);if(t>=h&&t<h+.15)a=Math.max(a,1-(t-h)/.15);if(pos&&t>h+.05&&t<h+.45)tw=Math.max(tw,Math.sin((t-h-.05)/.4*Math.PI))}
  hdj.rotation.z=.04*tw;P.root.updateMatrixWorld(true);const pt=hdj.localToWorld(V3(-.095,.09,.03));
  A.touch('R',pt,V3(-1,-.3,.4),{tip:1,off:.05*a});
  if(pos&&tw>.1)A.mark(hdj.localToWorld(V3(-.04,.03,.1)),.05,.9*tw);
  A.pain(pos&&t>2.1&&t<5.6?hdj.localToWorld(V3(-.06,.0,.12)):null,'La comisura se contrae')}},
{id:'trousseau',cat:'Metabólicos',n:'Signo de Trousseau (hipocalcemia)',pos0:'sentado',dur:11,fit:false,cam:[[-1.25,1.35,.75],[-.15,1.0,.25]],
 vid:{yt:'bW0em6i0i1E',ini:40,cred:'Signos y Síndromes en Medicina · YouTube · licencia Creative Commons Atribución'},
 tech:'Se coloca el <b>manguito del tensiómetro</b> en el brazo y se infla <b>20 mmHg por encima de la presión sistólica</b> durante <b>3 minutos</b>. La isquemia aumenta la excitabilidad de los nervios.',
 yes:'Aparece el <b>espasmo del carpo</b> ("mano de partero"): flexión de la muñeca y de las articulaciones metacarpofalángicas, dedos extendidos y pulgar aducido. Es más específico que Chvostek: positivo en la mayoría de las <b>hipocalcemias</b> (hipoparatiroidismo, poscirugía de tiroides) y en la alcalosis con calcio iónico bajo.',
 no:'La mano queda relajada pese a los 3 minutos de manguito inflado.',
 st:[[0,'Manguito en el brazo.'],[1.2,'Inflar por encima de la sistólica…'],[3,'Mantener 3 minutos (aquí, acelerado)…'],[5.4,'¿Aparece el espasmo del carpo?']],
 f(t,pos,P,D,A){const up=K(t,[[0,0],[1.2,1],[10.2,1],[10.9,0]]);P.j.shR.rotation.x=-.15-.55*up;P.j.shR.rotation.z=.15-.25*up;P.j.elR.rotation.x=-.6-.2*up;
  const sp=pos?K(t,[[4.6,0],[6,1],[9.6,1],[10.4,0]]):0;P.j.wrR.rotation.x=.9*sp;P.j.wrR.rotation.y=.3*sp;P.root.updateMatrixWorld(true);
  const inf=K(t,[[1.2,0],[2.8,1],[9.6,1],[10.4,0]]);A.cuff(P.j.shR,inf);
  A.doc(-.12,.7,Math.PI,.22,.04);A.touch('R',P.j.elR.localToWorld(V3(0,-.15,-.03)),V3(-1,-1,0));
  A.pain(pos&&t>6&&t<9.8?P.j.wrR.localToWorld(V3(0,-.07,.03)):null,'Espasmo del carpo')}}
];
