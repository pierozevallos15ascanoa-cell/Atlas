
/* ================= datos =================
   Procedimientos sobre el maniquí real de Semiología (semiologia.json). Coordenadas en unidades del maniquí
   (x: derecha del paciente = negativo; y: arriba; z: delante = positivo). 1 cm ≈ 0,0196 unidades.
   Reparos, sitios y capas: esquema docente con valores aproximados de un adulto. Todo el texto es original. */
const CM=0.0196;
const PR=[
 {id:'pl',n:'Punción lumbar',s:'L3–L4 o L4–L5',c:'#7fd3ff',side:'b',show:['huesos'],
  cam:{t:[0,.37,-.2],d:[.18,.12,-1],r:1.5},
  desc:'Se saca líquido cefalorraquídeo del espacio subaracnoideo, por debajo del final de la médula espinal.',
  ind:['Sospecha de meningitis o encefalitis','Sospecha de hemorragia subaracnoidea con TC normal','Medir la presión de apertura (hipertensión intracraneal idiopática)','Administrar fármacos o anestesia raquídea'],
  contra:['Signos de hipertensión intracraneal o lesión con efecto de masa (TC antes si hay déficit focal, papiledema, convulsión o Glasgow bajo)','Infección de la piel en el sitio','Coagulopatía o plaquetas muy bajas','Inestabilidad hemodinámica'],
  mat:['Trocar espinal 22G con mandril','Manómetro','4 tubos estériles','Antiséptico, campos, lidocaína al 1–2 %'],
  pos:'Decúbito lateral en posición fetal (rodillas al pecho, cuello flexionado) o sentado e inclinado hacia delante. Así se abren los espacios entre las apófisis espinosas. Aquí el maniquí está de pie solo para ver los reparos.',
  lm:[{n:'Cresta ilíaca',s:'b',x:-.17,y:.36},{n:'Cresta ilíaca',s:'b',x:.17,y:.36},{n:'Línea de Tuffier (L4)',s:'b',line:[[-.2,.36],[.2,.36]],c:'#e9b949'},
      {n:'Espinosa L3',s:'b',x:0,y:.41,c:'#cfe1ea'},{n:'Espinosa L4',s:'b',x:0,y:.355,c:'#cfe1ea'},{n:'Espinosa L5',s:'b',x:0,y:.30,c:'#cfe1ea'}],
  tg:[0,.383],
  check(p){const ax=Math.abs(p.x);if(p.z>-.08)return{msg:'Ese punto no está en la espalda. Gira el maniquí (o usa «Centrar»).',o:'nada'};
   if(ax>.03)return{msg:'Fuera de la línea media: la aguja chocaría con las láminas. Busca el centro, entre dos apófisis espinosas.',o:'hueso'};
   if(p.y>.44)return{msg:'Muy alto (L2 o más arriba). En el adulto la médula termina en L1–L2: podrías lesionarla. Baja hasta la línea de Tuffier.',o:'riesgo'};
   if(p.y<.30)return{msg:'Muy bajo: estás sobre el sacro. Sube un espacio.',o:'hueso'};
   const d=Math.min(Math.abs(p.y-.383),Math.abs(p.y-.328));
   if(d>.019)return{near:1,msg:'Estás sobre una apófisis espinosa: la aguja chocaría con hueso. Muévete un poco hacia el espacio entre dos espinosas.',o:'hueso'};
   return{ok:1,msg:p.y>.355?'Espacio L3–L4, justo encima de la línea de Tuffier.':'Espacio L4–L5, justo debajo de la línea de Tuffier.'}},
  dir:'cefalico',
  layers:[['Piel',.3,'#e6b39a','Primera pequeña resistencia.'],['Tejido subcutáneo',1.5,'#f2d39b','Grasa: avanza fácil. El grosor cambia mucho con el peso.'],
   ['Ligamento supraespinoso',.4,'#d9e3ea','Banda fibrosa sobre las puntas de las espinosas.'],['Ligamento interespinoso',1.6,'#c9d6e0','Resistencia firme y pareja: vas bien por la línea media.'],
   ['Ligamento amarillo',.5,'#e8d36a','La resistencia más dura… y luego un «pop» (pérdida de resistencia). Aquí paran los anestesiólogos para la epidural.'],
   ['Espacio epidural',.4,'#f0c89a','Grasa y plexo venoso. Si sale sangre, retira y vuelve a orientar.'],
   ['Duramadre y aracnoides',.1,'#b9a6e8','Segundo «pop» más sutil: atraviesas las meninges.'],
   ['Espacio subaracnoideo',1,'#8fd3ff','Retira el mandril: sale LCR gota a gota. Mide la presión de apertura (normal 6–20 cm H₂O, en decúbito lateral) y llena los tubos.']],
  fin:'LCR normal: claro como «agua de roca». Turbio = probable meningitis bacteriana; rosado o xantocrómico = sangre (punción traumática si se aclara del tubo 1 al 4; hemorragia subaracnoidea si no). Después: reposo opcional y analgesia; la cefalea pospunción mejora acostado y se reduce con agujas finas atraumáticas.',
  Q:[['¿Por qué la punción lumbar del adulto se hace en L3–L4 o L4–L5?',['La médula termina en L1–L2','Ahí la duramadre es más delgada','Ahí falta el ligamento amarillo','Ahí se acumula más LCR'],'El cono medular llega a L1–L2 en el adulto; por debajo, las raíces flotan en el LCR y se apartan de la aguja.'],
     ['¿Qué reparo marca la apófisis espinosa de L4?',['La línea entre las crestas ilíacas','La punta inferior de la escápula','La espina ilíaca anterosuperior','La altura del ombligo'],'La línea de Tuffier pasa por L4 o el espacio L4–L5.'],
     ['Paciente con fiebre, rigidez de nuca y hemiparesia derecha nueva. ¿Qué haces antes de la punción?',['TC de cráneo y antibiótico sin esperar','Punción lumbar inmediata sin imagen','Resonancia y antibiótico a las 24 h','Punción y antibiótico según el Gram'],'El déficit focal sugiere efecto de masa: TC antes de puncionar por el riesgo de herniación. El antibiótico no se retrasa.'],
     ['El LCR sale rosado en el tubo 1 y casi claro en el tubo 4. ¿Qué sugiere?',['Punción traumática','Hemorragia subaracnoidea','Meningitis bacteriana','Hipertensión intracraneal'],'Si la sangre se va aclarando entre tubos, viene de la punción. En la hemorragia subaracnoidea queda igual y hay xantocromía.']]},

 {id:'tc',n:'Toracocentesis',s:'Derrame pleural derecho',c:'#9be7c4',side:'b',show:['huesos','pulmon_lsd','pulmon_lm','pulmon_lid','higado'],
  cam:{t:[-.12,.66,-.2],d:[-.3,.08,-1],r:1.6},
  desc:'Se saca líquido del espacio pleural para estudiarlo (diagnóstica) o para aliviar la disnea (evacuadora).',
  ind:['Derrame pleural nuevo sin causa clara (diagnóstica)','Derrame con disnea (evacuadora)','Sospecha de empiema o derrame paraneumónico complicado'],
  contra:['Derrame muy pequeño (< 1 cm en la radiografía en decúbito lateral) sin guía ecográfica','Coagulopatía importante','Infección de la piel en el sitio','Ventilación mecánica: relativa (con ecografía)'],
  mat:['Ecógrafo (recomendado para marcar el sitio)','Aguja o catéter 18–20G, llave de tres vías y jeringa de 50 mL','Frascos: bioquímica, citología, cultivo, pH','Antiséptico, lidocaína'],
  pos:'Sentado, inclinado hacia delante y con los brazos apoyados en una mesa. Se punciona por la espalda, en la línea escapular o axilar posterior.',
  lm:[{n:'Punta de la escápula (T7)',s:'b',x:-.125,y:.651,c:'#cfe1ea'},{n:'Línea escapular',s:'b',line:[[-.125,.55],[-.125,.85]],c:'#cfe1ea'},
      {n:'Límite superior de la matidez',s:'b',line:[[-.05,.70],[-.24,.70]],c:'#e9b949'},{n:'Columna',s:'b',x:0,y:.62,c:'#cfe1ea'}],
  tg:[-.13,.63],
  check(p){if(p.z>-.05)return{msg:'Hazlo por la espalda, con el paciente sentado e inclinado hacia delante.',o:'nada'};
   if(p.x>-.02)return{msg:'El derrame es derecho: punciona en el hemitórax derecho.',o:'nada'};
   if(p.x>-.07)return{msg:'Muy cerca de la columna: ahí el paquete vasculonervioso intercostal no está protegido por el surco de la costilla. Ve a la línea escapular.',o:'riesgo'};
   if(p.y>.675)return{msg:'Muy alto: estás por encima del líquido. Saldría aire o nada y podrías causar un neumotórax. Baja 1–2 espacios bajo el límite de la matidez.',o:'nada'};
   if(p.y<.585)return{msg:'Muy bajo: por debajo del 9.º espacio puedes atravesar el diafragma y pinchar el hígado.',o:'nada'};
   if(p.x<-.2)return{near:1,msg:'Muy lateral para la espalda. Acércate a la línea escapular (o usa la axilar posterior).'};
   return{ok:1,msg:'Línea escapular, 1–2 espacios por debajo del límite superior de la matidez (7.º–8.º espacio intercostal).'}},
  dir:'normal',
  layers:[['Piel',.3,'#e6b39a','Primera resistencia.'],['Tejido subcutáneo',1.5,'#f2d39b','Grasa.'],['Músculos de la espalda',1.2,'#d98a7c','Dorsal ancho y serrato.'],
   ['Músculos intercostales',.8,'#c96f66','Entra por el <b>borde superior de la costilla inferior</b>: el paquete vasculonervioso (vena, arteria, nervio) corre por el borde inferior de cada costilla.'],
   ['Pleura parietal',.1,'#b9a6e8','Pequeño «pop». Duele si no anestesiaste bien la pleura.'],
   ['Líquido pleural',2,'#8fd3ff','Aspira: sale líquido. Mira su aspecto (seroso, turbio, purulento, hemático, lechoso) y llena los frascos.']],
  fin:'Clasifica con los criterios de Light: es exudado si proteína pleural/sérica > 0,5, LDH pleural/sérica > 0,6 o LDH pleural > 2/3 del límite superior sérico. No saques más de 1–1,5 L de una vez (edema por reexpansión). Radiografía o ecografía después para descartar neumotórax.',
  Q:[['¿Por qué la aguja entra por el borde superior de la costilla?',['El paquete vasculonervioso va por debajo','La pleura es más gruesa en ese borde','El periostio superior duele menos','La costilla inferior protege el pulmón'],'El paquete vasculonervioso corre en el surco del borde inferior de la costilla.'],
     ['¿Cuántos espacios por debajo del límite de la matidez se punciona?',['1–2 espacios','4–5 espacios','Al mismo nivel','3–4 espacios'],'Más arriba no hay líquido; mucho más abajo está el diafragma.'],
     ['Proteína pleural/sérica 0,7. ¿Qué tipo de derrame es?',['Exudado','Trasudado','Quilotórax','Indeterminado'],'Basta un criterio de Light para exudado.'],
     ['Tras sacar 2,5 L el paciente tose y tiene disnea y crépitos de ese lado. ¿Qué pasó?',['Edema pulmonar por reexpansión','Neumonía por la punción','Hemotórax por lesión intercostal','Neumotórax por entrada de aire'],'Por eso se recomienda no evacuar más de 1–1,5 L de una vez.']]},

 {id:'pa',n:'Paracentesis',s:'Fosa ilíaca izquierda',c:'#f2c14e',side:'f',show:['intestino','colon','vejiga'],
  cam:{t:[.07,.29,0],d:[.25,.1,1],r:1.35},
  desc:'Se saca líquido ascítico de la cavidad peritoneal para estudiarlo o para aliviar la distensión.',
  ind:['Ascitis nueva','Cirrosis con ascitis que ingresa, tiene fiebre, dolor o empeora (descartar peritonitis bacteriana espontánea)','Ascitis a tensión (evacuadora)'],
  contra:['Abdomen agudo quirúrgico','Infección de la pared en el sitio','La coagulopatía de la cirrosis no la contraindica (salvo CID o fibrinólisis)'],
  mat:['Aguja o catéter 18–20G','Frascos de bioquímica, recuento celular y cultivo (en frascos de hemocultivo)','Albúmina IV si se sacan más de 5 L','Antiséptico, lidocaína'],
  pos:'Decúbito supino, con la cabecera un poco elevada o algo inclinado hacia el lado de la punción, para que el líquido baje.',
  lm:[{n:'Ombligo',s:'f',x:-.006,y:.371},{n:'Espina ilíaca anterosuperior',s:'f',x:.215,y:.19,c:'#cfe1ea'},{n:'Línea ombligo–espina',s:'f',line:[[-.006,.371],[.215,.19]],c:'#e9b949'},
      {n:'Borde lateral del recto',s:'f',line:[[.075,.2],[.075,.46]],c:'#ff7a8a'},{n:'Arteria epigástrica inferior',s:'f',x:.055,y:.25,c:'#ff7a8a'}],
  tg:[.145,.25],
  check(p){if(p.z<0)return{msg:'Es por delante, con el paciente acostado.',o:'nada'};
   if(Math.abs(p.x)<.016&&p.y<.35&&p.y>.30)return{ok:1,msg:'Línea media, 2 cm bajo el ombligo, por la línea alba (sin vasos). También es válido; antes vacía la vejiga.'};
   if(p.y>.37)return{msg:'Muy alto: por encima del ombligo. Usa la fosa ilíaca izquierda.',o:'riesgo'};
   if(Math.abs(p.x)<.1)return{msg:'Muy medial: por dentro del borde lateral del recto corre la arteria epigástrica inferior. Ve más afuera.',o:'riesgo'};
   if(p.x<0)return{near:1,msg:'Fosa ilíaca derecha: se puede, pero ahí suele estar el ciego con gas (y la cicatriz de una apendicectomía). Se prefiere la izquierda.'};
   if(Math.hypot(p.x-.145,p.y-.25)<.04)return{ok:1,msg:'Fosa ilíaca izquierda, en el tercio externo de la línea entre el ombligo y la espina ilíaca anterosuperior, por fuera del recto.'};
   return{near:1,msg:'Busca el tercio externo de la línea ombligo–espina ilíaca anterosuperior izquierda.'}},
  dir:'normal',
  layers:[['Piel',.3,'#e6b39a','Técnica en Z: estira la piel 2 cm hacia abajo antes de entrar. Al soltarla, el trayecto queda en zigzag y no gotea ascitis después.'],
   ['Tejido subcutáneo',2,'#f2d39b','Grasa: avanza aspirando.'],['Músculos oblicuos y transverso',1.2,'#d98a7c','Por fuera del recto no hay vasos grandes.'],['Fascia transversalis',.1,'#d9e3ea','Lámina fibrosa delgada.'],
   ['Grasa preperitoneal',.4,'#f2d39b','Un poco más de grasa.'],['Peritoneo parietal',.1,'#b9a6e8','«Pop» y pérdida de resistencia.'],
   ['Líquido ascítico',2,'#8fd3ff','Sale líquido: amarillo claro en la cirrosis; turbio si hay infección; hemático en tumores o trauma.']],
  fin:'Pide recuento de células: ≥ 250 neutrófilos/mm³ = peritonitis bacteriana espontánea (antibiótico y albúmina). Calcula el GASA (albúmina sérica − ascítica): ≥ 1,1 g/dL = hipertensión portal. Si sacas más de 5 L, repón albúmina IV (6–8 g por litro extraído).',
  Q:[['¿Por qué se evita puncionar cerca del borde lateral del recto?',['Por la arteria epigástrica inferior','Por el bazo, que llega hasta ahí','Por el grosor del músculo recto','Por el trayecto del uréter izquierdo'],'Se punciona por fuera del recto o por la línea alba.'],
     ['¿Para qué sirve la técnica en Z?',['Evitar que gotee la ascitis','Reducir el dolor de la punción','Entrar más rápido al peritoneo','Alejarse de la vejiga llena'],'Al soltar la piel, el orificio de la piel y el del peritoneo ya no quedan alineados.'],
     ['Líquido ascítico con 400 neutrófilos/mm³ en un cirrótico febril. ¿Diagnóstico?',['Peritonitis bacteriana espontánea','Peritonitis bacteriana secundaria','Carcinomatosis peritoneal','Ascitis cirrótica no complicada'],'≥ 250 neutrófilos/mm³ basta para tratar.'],
     ['GASA de 1,8 g/dL. ¿Qué indica?',['Ascitis por hipertensión portal','Carcinomatosis peritoneal','Tuberculosis peritoneal','Ascitis por síndrome nefrótico'],'Un gradiente ≥ 1,1 g/dL indica hipertensión portal (cirrosis, insuficiencia cardíaca, Budd-Chiari).']]},

 {id:'cvc',n:'Vía venosa central yugular',s:'Yugular interna derecha',c:'#5a8cff',side:'f',show:['arterias','yugular','huesos'],
  cam:{t:[-.05,1.14,.02],d:[-.35,.15,1],r:0.62},
  desc:'Catéter en la vena yugular interna hasta la cava superior, con técnica de Seldinger. Hoy se hace guiado por ecografía.',
  ind:['Fármacos vasoactivos (noradrenalina) o irritantes','Sin acceso periférico posible','Medir presión venosa central o saturación venosa central','Hemodiálisis urgente, nutrición parenteral'],
  contra:['Infección en el sitio','Trombosis de esa vena','Coagulopatía grave (relativa: prefiere un sitio compresible como la femoral)'],
  mat:['Ecógrafo con sonda lineal y funda estéril','Kit de Seldinger: aguja, jeringa, guía metálica, bisturí, dilatador, catéter','Bata, guantes, gorro, mascarilla y campo grande (barrera máxima)','Clorhexidina, lidocaína, suero para purgar'],
  pos:'Trendelenburg (cabeza 15° abajo) para llenar la vena y evitar la embolia aérea; cabeza un poco girada al lado contrario.',
  lm:[{n:'Clavícula',s:'f',line:[[-.02,1.103],[-.15,1.11]],c:'#cfe1ea'},{n:'Cabeza esternal del ECM',s:'f',line:[[-.03,1.10],[-.062,1.19]],c:'#d98a7c',at:.35},{n:'Cabeza clavicular del ECM',s:'f',line:[[-.088,1.106],[-.062,1.19]],c:'#d98a7c',at:.3},
      {n:'Pulso carotídeo',s:'f',x:-.042,y:1.17,c:'#ff4d6d'},{n:'Pezón (hacia donde apunta la aguja)',s:'f',x:-.145,y:.80,c:'#e9b949'}],
  tg:[-.062,1.15],
  check(p){if(p.z<-.05)return{msg:'El acceso yugular es por delante del cuello.',o:'nada'};
   if(p.x>-.02)return{msg:'Usa el lado derecho: la yugular interna derecha va recta a la cava superior y no está el conducto torácico.',o:'riesgo'};
   if(p.y<1.115)return{msg:'Muy bajo, pegado a la clavícula: riesgo de neumotórax por la cúpula pleural. Sube al vértice del triángulo.',o:'riesgo'};
   if(p.x>-.048)return{msg:'Muy medial: ahí está la arteria carótida. La vena yugular interna va por fuera de la carótida.',o:'arteria'};
   if(p.x<-.092)return{msg:'Muy lateral: te alejas de la vena.',o:'nada'};
   if(p.y>1.19)return{near:1,msg:'Alto: es un acceso posible (anterior), pero el clásico es el vértice del triángulo.'};
   if(Math.hypot(p.x+.062,p.y-1.15)<.026)return{ok:1,msg:'Vértice del triángulo de Sedillot (entre las dos cabezas del esternocleidomastoideo y la clavícula), por fuera del pulso carotídeo.'};
   return{near:1,msg:'Cerca. Busca el vértice del triángulo que forman las dos cabezas del esternocleidomastoideo con la clavícula.'}},
  dir:'pezon',
  layers:[['Piel',.2,'#e6b39a','Entra con 30–45° hacia el pezón del mismo lado, aspirando todo el tiempo.'],['Tejido subcutáneo',.4,'#f2d39b','Poca grasa en el cuello.'],['Platisma',.2,'#d98a7c','Músculo muy delgado.'],
   ['Entre las cabezas del esternocleidomastoideo',.8,'#c96f66','Pasas por el triángulo, sin atravesar músculo grueso.'],['Vaina carotídea',.1,'#d9e3ea','Contiene la carótida (medial), la yugular interna (lateral) y el nervio vago (detrás).'],
   ['Vena yugular interna',1.2,'#4a7bff','Sangre <b>oscura y que no late</b> llena la jeringa. Si es roja y pulsátil, es la carótida: retira y comprime 10 minutos.']],
  fin:'Seldinger: 1) aguja en la vena; 2) pasa la guía metálica por la aguja (vigila arritmias en el monitor); 3) retira la aguja y deja la guía; 4) pequeño corte en la piel y dilatador; 5) catéter sobre la guía (unos 15–16 cm a la derecha); 6) retira la guía (¡nunca la sueltes!); 7) aspira y purga cada luz, fija y cubre. Radiografía: la punta debe quedar en la unión de la cava superior con la aurícula derecha y no debe haber neumotórax.',
  Q:[['¿Qué te dice que puncionaste la arteria y no la vena?',['Sangre roja y pulsátil','Sangre oscura sin pulso','Ausencia de reflujo','Tos al avanzar la aguja'],'Si es la carótida: retira, comprime y no dilates nunca.'],
     ['¿Por qué se pone al paciente en Trendelenburg?',['Llenar la vena y evitar embolia aérea','Disminuir el dolor durante la punción','Alejar la arteria carótida de la aguja','Reducir el riesgo de neumotórax'],'La presión venosa del cuello sube y no entra aire al abrir la aguja.'],
     ['¿Dónde debe quedar la punta del catéter yugular?',['Unión cava superior–aurícula derecha','Dentro del ventrículo derecho','En la vena subclavia homolateral','En el tronco venoso braquiocefálico'],'Dentro del ventrículo puede causar arritmias y perforación.'],
     ['¿Qué complicación es más propia de la vía subclavia y de una punción yugular muy baja?',['Neumotórax','Hematoma femoral','Retención urinaria','Lesión del nervio frénico'],'La cúpula pleural está justo detrás de la clavícula.']]},

 {id:'fem',n:'Vía venosa femoral',s:'Vena femoral derecha',c:'#4ad6c8',side:'f',show:['arterias','huesos'],
  cam:{t:[-.09,.04,.06],d:[-.2,.25,1],r:0.85},
  desc:'Acceso venoso central en la ingle: rápido y compresible, útil en la reanimación (no interrumpe las compresiones torácicas).',
  ind:['Reanimación cardiopulmonar y emergencias','Coagulopatía (sitio compresible)','Cuando no se puede el cuello ni el tórax'],
  contra:['Infección en la ingle','Trombosis venosa de ese miembro','Paciente que debe caminar (mayor riesgo de infección y trombosis si queda días)'],
  mat:['Ecógrafo (recomendado)','Kit de Seldinger','Barrera máxima, clorhexidina, lidocaína'],
  pos:'Decúbito supino con el muslo un poco abducido y en rotación externa.',
  lm:[{n:'Espina ilíaca anterosuperior',s:'f',x:-.215,y:.19,c:'#cfe1ea'},{n:'Tubérculo del pubis',s:'f',x:-.042,y:.06,c:'#cfe1ea'},{n:'Ligamento inguinal',s:'f',line:[[-.215,.19],[-.042,.06]],c:'#e9b949'},
      {n:'Nervio femoral',s:'f',x:-.128,y:-.018,c:'#ffd166'},{n:'Arteria femoral (pulso)',s:'f',x:-.105,y:.005,c:'#ff4d6d'}],
  tg:[-.085,0],
  check(p){if(p.z<0)return{msg:'Es por delante, en el pliegue inguinal.',o:'nada'};
   if(p.x>0)return{msg:'Usa la ingle derecha del maniquí.',o:'nada'};
   if(p.y>.045)return{msg:'Por encima del ligamento inguinal: si sangra no se puede comprimir y se forma un hematoma retroperitoneal. Baja 1–2 cm bajo el ligamento.',o:'riesgo'};
   if(p.y<-.05)return{msg:'Muy bajo: ahí la vena se hace profunda y se mete debajo de la arteria. Sube a 1–2 cm bajo el ligamento.',o:'arteria'};
   if(p.x<-.096)return{msg:'Ahí está el pulso: es la arteria femoral (y por fuera, el nervio). La vena va por dentro de la arteria: de fuera hacia dentro, nervio – arteria – vena.',o:'arteria'};
   if(p.x>-.066)return{near:1,msg:'Un poco medial: la vena está justo por dentro del pulso, a 1 cm.'};
   return{ok:1,msg:'1 cm por dentro del pulso femoral y 1–2 cm por debajo del ligamento inguinal.'}},
  dir:'cefalico45',
  layers:[['Piel',.3,'#e6b39a','Entra con 45° hacia la cabeza, aspirando.'],['Tejido subcutáneo',2,'#f2d39b','Grasa.'],['Fascia lata',.2,'#d9e3ea','Fascia del muslo.'],['Vaina femoral',.1,'#d9e3ea','Envuelve arteria y vena (el nervio queda por fuera).'],
   ['Vena femoral',1,'#4a7bff','Sangre oscura que no late: sigue con la guía (Seldinger).']],
  fin:'Mismos pasos de Seldinger que en la yugular, con un catéter más largo (20–24 cm). Es el acceso con más infecciones y trombosis: retíralo apenas se pueda. Si puncionas la arteria, comprime 10 minutos.',
  Q:[['Orden de fuera hacia dentro en la ingle:',['Nervio – arteria – vena','Vena – arteria – nervio','Arteria – vena – nervio','Arteria – nervio – vena'],'NAV de fuera hacia dentro: la vena es la más medial.'],
     ['¿Por qué no se punciona por encima del ligamento inguinal?',['El sangrado no se puede comprimir','Por encima no hay vena accesible','La punción es más dolorosa ahí','El nervio femoral está más expuesto'],'Por encima del ligamento la vena ya es ilíaca externa, dentro de la pelvis.'],
     ['¿Por qué se prefiere la femoral durante la reanimación?',['No interrumpe compresiones ni vía aérea','Tiene menor riesgo de infección','Es el trayecto más corto al corazón','Permite medir la presión venosa central'],'Está lejos del tórax y del cuello.']]},

 {id:'iot',n:'Intubación orotraqueal',s:'Laringoscopio de hoja curva',c:'#ff8fb0',side:'f',show:['laringe','huesos'],intub:true,
  cam:{t:[0,1.24,0],d:[.6,.05,1],r:0.7},
  desc:'Se pasa un tubo por la boca hasta la tráquea, entre las cuerdas vocales, para asegurar la vía aérea y ventilar.',
  ind:['Glasgow ≤ 8 o incapacidad de proteger la vía aérea','Insuficiencia respiratoria que no mejora con oxígeno o ventilación no invasiva','Obstrucción inminente (quemadura de vía aérea, anafilaxia)','Anestesia general'],
  contra:['Sin contraindicación absoluta en la emergencia; si no se puede intubar ni oxigenar: cricotiroidotomía','Sospecha de lesión cervical: inmovilización manual en línea'],
  mat:['Laringoscopio (hoja curva Macintosh 3–4) con luz que funcione','Tubos 7–8 (mujer–hombre) con fiador y balón probado','Bolsa-válvula-mascarilla, oxígeno, aspiración','Capnógrafo, fármacos de inducción y relajación (secuencia rápida)'],
  pos:'«Posición de olfateo»: almohada bajo la cabeza (flexión del cuello) y extensión de la cabeza, para alinear los ejes de la boca, la faringe y la laringe. El conducto auditivo debe quedar a la altura del esternón.',
  lm:[{n:'Cartílago tiroides',s:'f',x:0,y:1.252,c:'#cfe1ea'},{n:'Membrana cricotiroidea',s:'f',x:0,y:1.232,c:'#e9b949'},{n:'Cartílago cricoides',s:'f',x:0,y:1.215,c:'#cfe1ea'},{n:'Tráquea',s:'f',x:0,y:1.16,c:'#cfe1ea'}],
  fin:'Confirma: capnografía con onda en 6 respiraciones (lo más fiable), tórax que sube por igual, murmullo en ambos campos y nada en el epigastrio. Fija el tubo a unos 21 cm (mujer) o 23 cm (hombre) en la comisura y pide radiografía: la punta 3–5 cm encima de la carina. Si el murmullo solo se oye a la derecha, el tubo está en el bronquio derecho: retíralo 1–2 cm.',
  Q:[['¿Dónde se apoya la punta de la hoja curva (Macintosh)?',['En la vallécula','Debajo de la epiglotis','Sobre las cuerdas vocales','En la entrada del esófago'],'La hoja recta (Miller) es la que levanta directamente la epiglotis.'],
     ['¿Cómo se levanta el laringoscopio?',['Hacia arriba y adelante, como el mango','Haciendo palanca sobre los incisivos','Girando la muñeca hacia atrás','Hacia abajo y hacia el paciente'],'La palanca rompe dientes y no mejora la vista.'],
     ['¿Cuál es la forma más fiable de confirmar que el tubo está en la tráquea?',['Capnografía con onda sostenida','Vapor en el tubo al exhalar','Mejoría del color de la piel','Auscultación del epigastrio'],'El CO₂ espirado solo sale de los pulmones; el vapor también aparece en el esófago.'],
     ['Tras intubar, el murmullo vesicular solo se oye a la derecha. ¿Qué haces?',['Retirar el tubo 1–2 cm','Avanzar el tubo 2 cm más','Colocar un tubo de tórax izquierdo','Inflar más el balón del tubo'],'El bronquio derecho es más vertical y corto: ahí se va el tubo demasiado profundo.']]},
];

/* ================= POCUS =================
   Ventanas sobre el maniquí (lado de la piel: f delante, b detrás, r/l costado derecho/izquierdo). Imágenes reales:
   las de Imágenes (img/eco_*, img/pmc_*) y las de scripts/construir_pocus.py (img/pocus_*). */
const W=[
 {id:'ruq',n:'Hepatorrenal',s:'Espacio de Morison · CSD',side:'r',y:.52,z:-.12,c:'#5ad1ff',p:'s',rot:45,tilt:0,d:16,
  how:'Línea axilar media–posterior derecha, 10.º–11.º espacio. La sonda sectorial cabe entre las costillas; indicador hacia la cabeza, algo oblicuo (siguiendo la costilla). Mira entre el hígado y el riñón.',
  v:[['Normal','img/eco_rinon.jpg','eco_rinon','Hígado arriba y riñón derecho debajo, pegados: la interfase es una línea brillante, sin franja negra entre ellos.'],
     ['Líquido libre','img/pocus_ruq_liquido.jpg','pocus_ruq_liquido','Franja negra (anecoica) entre el hígado y el riñón: líquido libre en el espacio de Morison. En el trauma es hemoperitoneo hasta demostrar lo contrario. Es la ventana más sensible del FAST.']]},
 {id:'luq',n:'Esplenorrenal',s:'CSI',side:'l',y:.58,z:-.08,c:'#b48cff',p:'c',rot:285,tilt:10,d:16,
  how:'Línea axilar posterior izquierda, más alta y más atrás que el lado derecho («los nudillos tocan la camilla»).',
  v:[['Normal','img/pocus_luq_normal.jpg','pocus_luq_normal','Bazo y riñón izquierdo sin líquido entre ellos. Mira también encima del bazo (espacio subfrénico): en este lado el líquido se junta primero ahí.']]},
 {id:'pel',n:'Pelvis',s:'Suprapúbica',side:'f',x:0,y:.07,c:'#f2c14e',p:'c',rot:90,tilt:-20,d:14,
  how:'Justo encima del pubis, en transversal y longitudinal. Se ve mejor con la vejiga llena.',
  v:[['Normal','img/eco_vejiga.jpg','eco_vejiga','Vejiga llena (negra, de bordes nítidos) sin líquido alrededor ni detrás.'],
     ['Líquido libre','img/pocus_pelvis_liquido.jpg','pocus_pelvis_liquido','Gran colección negra en la pelvis, detrás de la vejiga y el útero (fondo de saco): es el sitio más declive del abdomen en decúbito.']]},
 {id:'cor',n:'Corazón',s:'Paraesternal eje largo',side:'f',x:.0525,y:.84,c:'#ff6b81',p:'s',rot:35,tilt:0,d:16,
  how:'Borde izquierdo del esternón, 3.º–4.º espacio, con el indicador hacia el hombro derecho. En el trauma también sirve la subxifoidea.',
  v:[['Normal','img/eco_corazon.jpg','eco_corazon','Ventrículo izquierdo, válvulas mitral y aórtica y aurícula izquierda. El pericardio es una línea brillante pegada al corazón, sin espacio negro.'],
     ['Derrame pericárdico','img/pocus_taponamiento.jpg','pocus_taponamiento','Espacio negro que rodea al corazón: derrame pericárdico. Con hipotensión y colapso de las cavidades derechas, es taponamiento.']]},
 {id:'pud',n:'Pulmón derecho',s:'Anterior, 2.º–3.º espacio',side:'f',x:-.09,y:.86,c:'#6ff0c0',p:'l',rot:0,tilt:0,d:6,
  how:'Línea medioclavicular, 2.º–3.º espacio, sonda longitudinal: dos costillas y la línea pleural entre ellas.',lung:1},
 {id:'pui',n:'Pulmón izquierdo',s:'Anterior, 2.º–3.º espacio',side:'f',x:.09,y:.86,c:'#6ff0c0',p:'l',rot:15,tilt:0,d:6,
  how:'Igual que a la derecha. En el neumotórax el aire sube a la parte anterior del tórax.',lung:1},
 {id:'bas',n:'Base pulmonar',s:'Receso costofrénico derecho',side:'r',y:.63,z:-.09,c:'#8fd3ff',p:'c',rot:60,tilt:15,d:16,
  how:'Línea axilar media o posterior, por encima del diafragma (sube desde la ventana hepatorrenal).',
  v:[['Derrame pleural','img/eco_derrame.jpg','eco_derrame','Espacio negro encima del diafragma, con el pulmón colapsado flotando dentro: derrame pleural. Sin derrame, aquí el pulmón aireado tapa la imagen como una cortina.']]},
 {id:'ao',n:'Aorta abdominal',s:'Epigastrio',side:'f',x:0,y:.41,c:'#e9b949',p:'c',rot:90,comp:1,tilt:0,d:14,
  how:'Transversal en el epigastrio, siguiendo la aorta hasta su bifurcación, a la altura del ombligo. Comprime de forma gradual (C) para apartar el gas de las asas.',
  v:[['Normal (Doppler)','img/eco_aorta.jpg','eco_aorta','Aorta de calibre normal (menos de 3 cm) con flujo en el Doppler color.'],
     ['Aneurisma','img/pocus_aaa.jpg','pocus_aaa','Aorta de más de 3 cm con trombo en la pared: aneurisma de aorta abdominal. Con dolor e hipotensión, piensa en rotura.']]},
 {id:'sub',n:'Subxifoidea',s:'Corazón 4 cámaras desde abajo',side:'f',x:.045,y:.755,c:'#ff8fa3',req:'cor',p:'s',rot:240,tilt:-32,d:18,
  how:'Justo debajo del apéndice xifoides, la sonda casi plana sobre el abdomen y apuntando al hombro izquierdo. El hígado sirve de ventana. Es la ventana del FAST en el trauma.',v:[]},
 {id:'api',n:'Apical 4 cámaras',s:'Punta del corazón',side:'f',x:.08,y:.80,c:'#ff6b81',p:'s',rot:300,tilt:-32,d:18,
  how:'En el choque de la punta (5.º espacio, línea medioclavicular izquierda), apuntando al hombro derecho, con el indicador hacia la izquierda del paciente.',v:[]},
 {id:'vci',n:'Vena cava inferior',s:'Subxifoidea longitudinal',side:'f',x:-.025,y:.68,c:'#7aa7ff',p:'c',rot:0,tilt:0,d:16,
  how:'Debajo del xifoides, un poco a la derecha, en longitudinal: la cava entra en la aurícula derecha atravesando el hígado. Se mide 2 cm antes de la desembocadura de las venas hepáticas y se mira si colapsa al inspirar.',v:[]},
 {id:'ves',n:'Vesícula biliar',s:'Subcostal derecho',side:'f',x:-.11,y:.555,c:'#9fe870',p:'c',rot:320,tilt:0,d:14,
  how:'Bajo el reborde costal derecho, en la línea medioclavicular, siguiendo el reborde y apuntando hacia arriba. Pide que el paciente inspire hondo: la vesícula baja.',v:[]},
 {id:'tir',n:'Tiroides',s:'Cuello, transversal',side:'f',x:0,y:1.165,c:'#c49bff',p:'l',rot:90,tilt:0,d:4,
  how:'Sonda lineal transversal sobre la tráquea, debajo del cartílago cricoides: los dos lóbulos a los lados de la tráquea unidos por el istmo.',v:[]},
 {id:'cyg',n:'Carótida y yugular',s:'Cuello derecho, transversal',side:'f',x:-.06,y:1.165,c:'#ff9a6b',p:'l',rot:90,tilt:0,d:4,
  how:'Sonda lineal transversal al lado de la tráquea: la carótida (redonda, late) y la yugular interna por fuera (más grande, ovalada, se colapsa al apretar). Es la ventana para la vía central guiada.',v:[]},
 {id:'hig',n:'Hígado',s:'Subcostal derecho, oblicuo',side:'f',x:-.13,y:.55,c:'#c98a5a',p:'c',rot:330,tilt:-25,d:16,
  how:'Sonda convexa bajo el reborde costal derecho, casi paralela a él, con el indicador hacia la derecha del paciente y la cara apuntando hacia el hombro derecho. Pide que inspire hondo y barre en abanico de arriba abajo para recorrer todo el lóbulo derecho.',v:[]},
 {id:'rd',n:'Riñón derecho',s:'Flanco derecho, longitudinal',side:'r',y:.46,z:-.15,c:'#ffb36b',p:'s',rot:0,tilt:20,d:14,
  how:'Línea axilar media–posterior derecha, por debajo de las costillas, con el indicador hacia la cabeza y un poco hacia atrás (el riñón va oblicuo). Pide que inspire hondo: el riñón baja y sale de detrás de las costillas.',v:[]},
 {id:'ri',n:'Riñón izquierdo',s:'Flanco izquierdo, longitudinal',side:'l',y:.44,z:-.11,c:'#ffb36b',p:'s',rot:340,tilt:0,d:14,
  how:'Más alto y más atrás que el derecho, línea axilar posterior izquierda; el bazo hace de ventana arriba.',v:[]},
 {id:'esc',n:'Testículos',s:'Escroto, lineal (esquema)',esc:1,side:'f',x:-.024,y:-.072,c:'#f29ad8',p:'l',rot:0,tilt:0,d:5,
  how:'Sonda lineal sobre el escroto, primero en longitudinal y después en transversal, comparando siempre los dos lados (también con Doppler). El escroto es un esquema: el maniquí no lo trae.',v:[]},
];const LUNGV=[['Normal: líneas A','img/pocus_pulmon_lineas_a.jpg','pocus_pulmon_lineas_a','Línea pleural brillante entre las sombras de dos costillas y líneas horizontales repetidas debajo (líneas A). En vivo la pleura se desliza con la respiración.'],
 ['Modo M: orilla del mar','img/pmc_eco_orilla.jpg','pmc_eco_orilla','Arriba líneas quietas (pared) y abajo un granulado (pulmón que se mueve): hay deslizamiento pleural. En ese punto no hay neumotórax.'],
 ['Neumotórax: código de barras','img/pocus_pulmon_codigo_barras.jpg','pocus_pulmon_codigo_barras','Solo líneas horizontales en todo el trazo, sin granulado: no hay deslizamiento pleural. Sugiere neumotórax (el «punto pulmón» lo confirma).'],
 ['Líneas B','img/pmc_us_lineas_b.jpg','pmc_us_lineas_b','Líneas verticales brillantes que salen de la pleura hasta el fondo y borran las líneas A: síndrome intersticial (edema pulmonar, neumonía). Más de 3 por espacio es patológico. Si hay líneas B, ahí no hay neumotórax.']];
W.forEach(w=>{if(w.lung)w.v=LUNGV});
/* reto eFAST: f = ventanas alteradas */
const RS=[
 {t:'Motociclista de 24 años, choque frontal. PA 84/50, FC 126. Dolor abdominal difuso.',f:{ruq:1,pel:1}},
 {t:'Mujer de 30 años con dolor pélvico súbito y atraso menstrual. PA 88/56, palidez.',f:{pel:1}},
 {t:'Varón de 19 años con herida punzante en el 4.º espacio paraesternal izquierdo. PA 80/60, yugulares ingurgitadas.',f:{cor:1}},
 {t:'Varón de 35 años golpeado en el hemitórax derecho. Disnea, SatO₂ 86 %, murmullo disminuido a la derecha.',f:{pud:1}},
 {t:'Varón de 45 años, caída de 3 metros. PA 118/72, FC 96. Dolor en la cadera.',f:{}},
 {t:'Ciclista de 28 años atropellado. Dolor torácico izquierdo y abdominal. PA 86/52.',f:{pui:1,ruq:1}},
 {t:'Mujer de 62 años, choque lateral del auto. PA 90/60, FC 118. Dolor en el flanco derecho.',f:{ruq:1}},
 {t:'Varón de 52 años con dolor torácico tras caer de una escalera. PA 124/80, SatO₂ 97 %.',f:{}},
];
const REQ=['ruq','luq','pel','cor','pud','pui'];
