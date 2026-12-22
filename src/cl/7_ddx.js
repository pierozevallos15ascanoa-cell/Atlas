/* ===== 5. Diagnóstico diferencial por síntoma (algoritmos docentes originales, simplificados) ===== */
const L_=(dx,t,pedir,mis,lk)=>({dx,t,pedir,mis,lk});
const DDX=[
 {id:'torax',e:'💔',n:'Dolor torácico',c:'#ff7a8a',
  rojos:['Síndrome coronario agudo','Disección aórtica','Tromboembolia pulmonar','Neumotórax a tensión','Taponamiento cardiaco','Rotura esofágica (Boerhaave)'],
  preg:['Inicio (súbito o progresivo) y tiempo','Carácter: opresivo, punzante, desgarrante, urente','Irradiación: brazo, mandíbula, espalda','Relación con esfuerzo, respiración, postura, comidas','Síntomas acompañantes: disnea, sudoración, síncope, fiebre','Factores de riesgo cardiovascular y de trombosis'],
  exam:['Signos vitales y PA en <b>ambos brazos</b>','Ingurgitación yugular, ruidos cardiacos, soplos, frote','Auscultación pulmonar comparativa','Dolor a la palpación de la pared','Pantorrillas (TVP)'],
  pedir:['<b>ECG en &lt; 10 minutos</b>','Troponina (seriada)','Radiografía de tórax','Dímero D si la probabilidad de TEP es baja','Según la sospecha: angio-TC, ecocardiograma'],
  tree:{q:'¿Está inestable? (hipotensión, disnea grave, sudoración fría, confusión)',o:[['Sí',L_('Emergencia: piensa en las que matan','ABC, monitor, oxígeno si satura &lt; 90 %, vía venosa y ECG inmediato. Descarta SCA, disección, TEP, neumotórax a tensión y taponamiento.','ECG, troponina, ecografía a la cabecera')],
   ['No',{q:'¿Cómo es el dolor?',o:[
    ['Opresivo, retroesternal, irradiado al brazo o la mandíbula, con el esfuerzo',L_('Síndrome coronario agudo','El dolor isquémico típico. En diabéticos, mujeres y adultos mayores puede ser atípico (disnea, epigastralgia).','ECG (¿elevación del ST?), troponina seriada','isq','clinica.html#ecg/infarto')],
    ['Desgarrante, súbito, irradiado a la espalda, diferencia de PA entre brazos',L_('Disección aórtica','HTA mal controlada, Marfan. Mediastino ensanchado en la radiografía. <b>No anticoagular.</b>','Angio-TC de aorta')],
    ['Pleurítico (aumenta al respirar o toser)',{q:'¿Qué lo acompaña?',o:[
     ['Disnea súbita, taquicardia, factores de trombosis (cirugía, reposo, anticonceptivos, TVP)',L_('Tromboembolia pulmonar','Calcula Wells. Probabilidad baja → dímero D; alta → angio-TC.','Wells, dímero D, angio-TC','tvp')],
     ['Fiebre, tos con expectoración, crépitos',L_('Neumonía con pleuritis','Condensación al examen; calcula CURB-65.','Radiografía de tórax, hemograma','nac','clinica.html#pleuro/sind')],
     ['Disnea súbita, hemitórax hipersonoro sin murmullo, joven alto y delgado',L_('Neumotórax','A tensión (hipotensión, tráquea desviada): descompresión inmediata.','Radiografía o ecografía','ntx')],
     ['Mejora al inclinarse hacia adelante, frote pericárdico, cuadro viral previo',L_('Pericarditis aguda','ST elevado difuso con PR deprimido.','ECG, ecocardiograma, PCR',null,'clinica.html#ecg/trazos')]]}],
    ['Urente, retroesternal, después de comer o al acostarse; mejora con antiácidos',L_('Enfermedad por reflujo / esofágica','Diagnóstico después de descartar lo cardiaco.','Prueba con IBP; endoscopía si hay alarma','eap')],
    ['Localizado, se reproduce al presionar la pared',L_('Dolor musculoesquelético (costocondritis)','Diagnóstico de exclusión: primero un ECG normal.','ECG para descartar')],
    ['Joven ansioso con palpitaciones, hormigueo y sensación de muerte',L_('Crisis de pánico','Solo después de descartar causas orgánicas.','ECG, glucosa')]]}]]}},
 {id:'abd',e:'🫃',n:'Abdomen agudo',c:'#e9b949',
  rojos:['Peritonitis (abdomen en tabla, rebote)','Shock','Embarazo ectópico roto','Aneurisma de aorta roto','Isquemia mesentérica','IAM inferior que se presenta como epigastralgia'],
  preg:['Localización inicial y actual (¿migró?)','Inicio, carácter (cólico o continuo) e irradiación','Vómitos, deposiciones, gases','Fiebre, ictericia, síntomas urinarios','<b>FUR</b> y posibilidad de embarazo en toda mujer en edad fértil','Cirugías previas (bridas), alcohol, AINE'],
  exam:['Signos vitales','Inspección (distensión, hernias, cicatrices)','Auscultación antes de palpar','Palpación suave desde lo que no duele: defensa, rebote (Blumberg)','Murphy, McBurney, Rovsing, psoas, obturador, Giordano','Tacto rectal y examen ginecológico si corresponde'],
  pedir:['Hemograma, PCR','Amilasa/lipasa, perfil hepático','Examen de orina','<b>β-hCG</b> en mujeres en edad fértil','Ecografía; TC según la sospecha','ECG en el adulto mayor con dolor epigástrico'],
  tree:{q:'¿Dónde duele más?',o:[
   ['Fosa ilíaca derecha (empezó alrededor del ombligo)',L_('Apendicitis aguda','Dolor que migra + anorexia + fiebre baja + leucocitosis. Calcula Alvarado.','Hemograma, ecografía o TC','apen','signos.html#blumberg')],
   ['Hipocondrio derecho, después de comida grasa',{q:'¿Hay fiebre e ictericia?',o:[
    ['Solo fiebre y Murphy positivo',L_('Colecistitis aguda','Cálculo que obstruye el conducto cístico.','Ecografía: pared engrosada, cálculos, Murphy ecográfico','cole','signos.html#murphy')],
    ['Fiebre, ictericia y dolor (tríada de Charcot)',L_('Colangitis aguda','Urgencia: antibióticos y drenaje de la vía biliar (CPRE).','Perfil hepático colestásico, ecografía, hemocultivos',null,'imagenes.html#endo_papila')],
    ['Cólico sin fiebre que cede en horas',L_('Cólico biliar','Cálculos sin inflamación: colecistectomía programada.','Ecografía','cole')]]}],
   ['Epigastrio "en cinturón" hacia la espalda',L_('Pancreatitis aguda','Alcohol o cálculos. Lipasa &gt; 3 veces lo normal. Calcula BISAP.','Lipasa, ecografía (¿cálculos?), triglicéridos, calcio','pan')],
   ['Epigastrio, súbito "en puñalada", abdomen en tabla',L_('Úlcera péptica perforada','Antecedente de AINE o úlcera. Aire libre bajo el diafragma.','Radiografía de tórax de pie o TC','eap')],
   ['Hipogastrio o fosa ilíaca en mujer en edad fértil',{q:'¿Prueba de embarazo (β-hCG)?',o:[
    ['Positiva',L_('Embarazo ectópico hasta demostrar lo contrario','Con dolor y sangrado. Si hay shock: rotura → cirugía.','Ecografía transvaginal + β-hCG','ect')],
    ['Negativa',L_('Enfermedad pélvica inflamatoria, torsión ovárica, quiste roto o ITU','Fiebre + flujo + dolor a la movilización del cérvix = EPI. Dolor súbito con vómitos = torsión (urgencia).','Ecografía pélvica con Doppler, orina','itu')]]}],
   ['Fosa lumbar, cólico, irradiado a la ingle, con hematuria',L_('Cólico renal (litiasis)','Inquieto, no encuentra posición. Con fiebre: urgencia (pielonefritis obstructiva).','Orina, creatinina, ecografía o TC sin contraste','lit')],
   ['Difuso, distensión, vómitos, no elimina gases',L_('Obstrucción intestinal','Bridas, hernias, tumor. Ruidos metálicos al inicio y silencio al final.','Radiografía de abdomen (niveles hidroaéreos), TC',null,'imagenes.html#rx_abdomen')],
   ['Difuso, muy intenso pero con poco al examen, adulto mayor con FA',L_('Isquemia mesentérica','"Dolor desproporcionado al examen". Lactato alto. Mortalidad alta.','Lactato, angio-TC','arr')],
   ['Fosa ilíaca izquierda en adulto mayor, con fiebre',L_('Diverticulitis aguda','"Apendicitis del lado izquierdo".','Hemograma, TC con contraste')]]}},
 {id:'disnea',e:'😮‍💨',n:'Disnea',c:'#5ad1ff',
  rojos:['Saturación &lt; 90 %, uso de músculos accesorios, no puede hablar','Silencio auscultatorio en el asmático','Estridor (vía aérea alta)','Alteración de la conciencia o cianosis'],
  preg:['Tiempo de inicio (súbito, días, meses)','Ortopnea, disnea paroxística nocturna, edemas','Tos, fiebre, expectoración, sibilancias','Dolor torácico, palpitaciones','Tabaco, exposición laboral, alergias'],
  exam:['FR, SatO₂, PA, FC','Ingurgitación yugular, edemas, hepatomegalia','Síndrome pleuropulmonar (percusión, vibraciones, murmullo)','Crépitos, sibilancias','Palidez (anemia)'],
  pedir:['SatO₂ y gasometría','Radiografía de tórax','ECG, BNP o NT-proBNP','Hemograma','Espirometría en la disnea crónica'],
  tree:{q:'¿Desde cuándo?',o:[
   ['Súbita (minutos)',{q:'¿Qué lo acompaña?',o:[
    ['Dolor pleurítico, taquicardia, factores de trombosis',L_('Tromboembolia pulmonar','Pulmones "limpios" con hipoxemia.','Wells, dímero D, angio-TC','tvp')],
    ['Hemitórax hipersonoro sin murmullo',L_('Neumotórax','','Radiografía','ntx','clinica.html#pleuro/sind')],
    ['Sibilancias, urticaria, hipotensión tras exposición',L_('Anafilaxia','Adrenalina IM 0,5 mg (adulto) sin demora.','Diagnóstico clínico')],
    ['Dolor opresivo, crépitos bilaterales, espuma rosada',L_('Edema agudo de pulmón (cardiogénico)','IC descompensada o SCA.','ECG, troponina, radiografía, BNP','ic')]]}],
   ['Aguda (horas a días)',{q:'¿Qué encuentras?',o:[
    ['Fiebre, tos con expectoración, condensación',L_('Neumonía','Calcula CURB-65.','Radiografía, hemograma','nac')],
    ['Ortopnea, edemas, ingurgitación yugular, crépitos bibasales',L_('Insuficiencia cardiaca descompensada','Busca el desencadenante: infección, isquemia, FA, sal, abandono de fármacos.','BNP, radiografía, ecocardiograma','ic')],
    ['Sibilancias en asmático o EPOC',L_('Exacerbación de asma o EPOC','Broncodilatadores, corticoide; en EPOC, antibiótico si cambia el esputo.','Gasometría si es grave','asma')],
    ['Matidez en una base, murmullo abolido',L_('Derrame pleural','','Radiografía, ecografía, toracocentesis',null,'clinica.html#pleuro/sind')]]}],
   ['Crónica (semanas a meses)',{q:'¿Qué perfil tiene?',o:[
    ['Fumador con tos y expectoración crónicas',L_('EPOC','VEF₁/CVF &lt; 0,70 tras broncodilatador.','Espirometría','epoc')],
    ['Disnea de esfuerzo progresiva, edemas',L_('Insuficiencia cardiaca crónica','Clasifica con NYHA.','Ecocardiograma, BNP','ic')],
    ['Palidez, cansancio, taquicardia',L_('Anemia','','Hemograma','afe','clinica.html#lab/hem')],
    ['Crépitos finos tipo velcro, acropaquia',L_('Fibrosis pulmonar','','TC de alta resolución, espirometría (patrón restrictivo)',null,'clinica.html#pleuro/sind')]]}]]}},
 {id:'fiebre',e:'🌡️',n:'Fiebre',c:'#ff9f6b',
  rojos:['Hipotensión, FR ≥ 22, confusión (qSOFA ≥ 2)','Rigidez de nuca, petequias','Neutropenia febril','Lactante menor de 3 meses','Dengue con signos de alarma'],
  preg:['Tiempo de fiebre y patrón','Foco: tos, disuria, diarrea, dolor abdominal, piel, articulaciones','<b>Procedencia y viajes</b> (selva: malaria, dengue; valles interandinos: bartonelosis)','Contacto con TBC, conductas de riesgo (VIH)','Fármacos, inmunosupresión, dispositivos'],
  exam:['Signos vitales completos','Piel (exantema, petequias, celulitis)','Faringe, oídos, adenopatías','Pulmones, corazón (soplo nuevo: endocarditis)','Abdomen, Giordano, rigidez de nuca'],
  pedir:['Hemograma, PCR','Examen de orina','Hemocultivos si hay sepsis','Según el foco: radiografía, gota gruesa, NS1/IgM para dengue, punción lumbar'],
  tree:{q:'¿Tiene signos de gravedad? (hipotensión, confusión, rigidez de nuca, petequias, FR ≥ 22)',o:[
   ['Sí',{q:'¿Qué predomina?',o:[['Rigidez de nuca, cefalea, confusión',L_('Meningitis bacteriana','Antibiótico empírico sin demorar (ceftriaxona ± vancomicina) + dexametasona.','Hemocultivos, punción lumbar (TC antes si hay déficit focal)','men','signos.html#nuca')],['Hipotensión, taquicardia, foco infeccioso',L_('Sepsis / shock séptico','Antibiótico en la primera hora, cristaloides 30 mL/kg, lactato.','Lactato, hemocultivos, qSOFA','sep')]]}],
   ['No',{q:'¿Dónde está el foco?',o:[
    ['Respiratorio (tos, crépitos)',L_('Infección respiratoria / neumonía','','Radiografía si hay signos de neumonía','nac')],
    ['Urinario (disuria, Giordano positivo)',L_('Infección urinaria / pielonefritis','','Examen de orina y urocultivo','itu','signos.html#giordano')],
    ['Piel (placa roja, caliente, que avanza)',L_('Celulitis','Marca el borde para seguir la evolución.','Clínico','piel')],
    ['Procede de la selva o costa norte, mialgias, dolor retroocular',L_('Dengue','Busca signos de alarma (dolor abdominal, vómitos, sangrado, caída de plaquetas con hematocrito en ascenso).','NS1 / IgM, hemograma seriado','den')],
    ['Procede de la selva, escalofríos y sudoración cíclicos',L_('Malaria','<i>P. vivax</i> o <i>P. falciparum</i> (este último es el grave).','Gota gruesa','mal')],
    ['Sin foco más de 3 semanas, baja de peso, sudoración nocturna',L_('Fiebre de origen desconocido','Piensa en TBC, VIH, endocarditis y linfoma.','BK, VIH, hemocultivos, ecocardiograma, TC','tbc')]]}]]}},
 {id:'cefalea',e:'🤕',n:'Cefalea',c:'#b48cff',
  rojos:['Súbita, "la peor de su vida"','Fiebre y rigidez de nuca','Déficit neurológico focal o convulsión','Nueva en mayor de 50 años','Empeora al acostarse, con tos o vómitos (hipertensión intracraneal)','Embarazo o puerperio con HTA','Inmunosupresión'],
  preg:['¿Es nueva o es la de siempre?','Inicio, localización, carácter, intensidad','Náuseas, foto/fonofobia, aura','Desencadenantes (tos, esfuerzo, postura)','Uso de analgésicos (¿cuántos días al mes?)'],
  exam:['PA y temperatura','Fondo de ojo (papiledema)','Rigidez de nuca','Examen neurológico completo','Arterias temporales en mayores de 50'],
  pedir:['Nada si es primaria típica y el examen es normal','TC sin contraste ante banderas rojas','Punción lumbar si se sospecha meningitis o hemorragia con TC normal','VSG/PCR en mayores de 50'],
  tree:{q:'¿Tiene alguna bandera roja?',o:[
   ['Sí',{q:'¿Cuál?',o:[
    ['Súbita, en segundos, "la peor de su vida"',L_('Hemorragia subaracnoidea','Rotura de aneurisma. Puede tener rigidez de nuca.','TC sin contraste; si es normal, punción lumbar','acv')],
    ['Fiebre y rigidez de nuca',L_('Meningitis','','Hemocultivos, punción lumbar','men')],
    ['Déficit focal (hemiparesia, afasia)',L_('ACV o lesión ocupante de espacio','Hora de inicio de los síntomas: decide la trombólisis.','TC sin contraste urgente','acv','imagenes.html#tc_craneo')],
    ['Mayor de 50, dolor temporal, dolor al masticar, VSG alta',L_('Arteritis de células gigantes','Corticoides de inmediato: riesgo de ceguera.','VSG, PCR, biopsia de arteria temporal')],
    ['Empeora al acostarse, vómitos, papiledema',L_('Hipertensión intracraneal (tumor, hidrocefalia)','','TC o RM',null,'imagenes.html#rm_gbm')],
    ['Gestante o puérpera con PA alta',L_('Preeclampsia con criterios de severidad','Sulfato de magnesio y control de la PA.','Proteinuria, plaquetas, enzimas hepáticas','preec')]]}],
   ['No (es primaria)',{q:'¿Cómo es?',o:[
    ['Pulsátil, unilateral, con náuseas y fotofobia; puede tener aura',L_('Migraña','Dura 4–72 h y empeora con la actividad.','Ninguno si el examen es normal','mig')],
    ['Opresiva, bilateral, "en casco", sin náuseas',L_('Cefalea tensional','La más frecuente; no empeora con la actividad.','Ninguno')],
    ['Periorbitaria muy intensa, lagrimeo y rinorrea del mismo lado, en racimos',L_('Cefalea en racimos','Más en varones. Oxígeno al 100 % o sumatriptán en la crisis.','RM si es atípica')],
    ['Diaria, en quien toma analgésicos más de 10–15 días al mes',L_('Cefalea por abuso de analgésicos','Retirar el analgésico y prevenir la cefalea de fondo.','Ninguno')]]}]]}},
 {id:'sincope',e:'😵',n:'Síncope',c:'#9fe0b0',
  rojos:['Durante el esfuerzo o acostado','Sin pródromo, con palpitaciones o dolor torácico','Cardiopatía estructural o IC','Historia familiar de muerte súbita','ECG anormal (bloqueos, QT largo, preexcitación)'],
  preg:['¿Qué hacía? (de pie, esfuerzo, al pararse, al orinar o toser)','Pródromo: náuseas, sudor, visión borrosa','Testigos: duración, movimientos, color','Recuperación: rápida y completa o confusa','Fármacos (antihipertensivos, diuréticos, QT largo)'],
  exam:['PA acostado y de pie (a los 3 minutos)','Soplos (estenosis aórtica)','Examen neurológico','Lesiones por la caída, mordedura de lengua'],
  pedir:['<b>ECG en todos</b>','Glucosa, hemograma','Ecocardiograma si hay soplo o cardiopatía','Holter o monitor si se sospecha arritmia'],
  tree:{q:'¿Fue un síncope real? (pérdida breve de conciencia con recuperación rápida, completa y espontánea)',o:[
   ['No: hubo movimientos prolongados, confusión después y mordedura lateral de la lengua',L_('Crisis convulsiva','La confusión posictal y la mordedura lateral orientan a epilepsia.','Glucosa, electrolitos, EEG, neuroimagen','epi')],
   ['No: no se recupera solo o está confuso',L_('No es síncope: hipoglucemia, intoxicación, ACV, TEC','','Glucosa capilar de inmediato','dm1')],
   ['Sí',{q:'¿En qué situación?',o:[
    ['De pie mucho rato, calor, dolor o miedo, con pródromo',L_('Síncope vasovagal (reflejo)','El más frecuente y benigno. Educación y maniobras de contrapresión.','ECG')],
    ['Al ponerse de pie; toma antihipertensivos o está deshidratado',L_('Hipotensión ortostática','Caída ≥ 20 mmHg sistólica o ≥ 10 diastólica al pararse.','PA acostado y de pie')],
    ['Durante el esfuerzo, sin aviso, con palpitaciones o cardiopatía',L_('Síncope cardiaco (arritmia o estenosis aórtica)','Alto riesgo de muerte súbita: hospitalizar y monitorizar.','ECG, ecocardiograma, monitor','arr','clinica.html#ecg/trazos')],
    ['Al girar el cuello, afeitarse o con corbata ajustada',L_('Hipersensibilidad del seno carotídeo','Adultos mayores.','Masaje del seno carotídeo con monitor')],
    ['Con dolor torácico o disnea súbita',L_('TEP, SCA o disección','Síncope de causa grave.','ECG, troponina, angio-TC','tvp')]]}]]}}
];
let DSel=null,DPath=[];
function ddxNode(){let n=DDX.find(d=>d.id===DSel).tree;for(const i of DPath)n=n.o[i][1];return n}
function ddxView(el,sub){sub=sub||'';if(sub&&sub!=='reto'&&DSel!==sub){DSel=sub;DPath=[]}
 el.innerHTML=`<div class="sub" id="dsub"></div><div id="dbody"></div>`;
 subnav($('dsub'),[['','🧭 Elegir síntoma'],...DDX.map(d=>[d.id,d.e+' '+d.n]),['reto','🎮 Reto: ¿qué tiene?']],sub,k=>{setHash('ddx'+(k?'/'+k:''));if(k&&k!=='reto'){DSel=k;DPath=[]}ddxView(el,k)});
 const B=$('dbody');
 if(sub==='reto'){const qs=[];const walk=(n,d)=>{if(n.dx){if(n._p&&n._p.length>14)qs.push({q:`${d.e} <b>${d.n}</b>: ${n._p}. ¿Qué diagnóstico sospechas primero?`,o:[n.dx,...shuf(LEAVES.filter(x=>x.dx!==n.dx&&x.d===d.id).map(x=>x.dx)).slice(0,3)],x:n.t.replace(/<[^>]+>/g,'')});return}n.o.forEach(([lab,c])=>{if(c.dx)c._p=lab;walk(c,d)})};
  DDX.forEach(d=>walk(d.tree,d));quiz(B,qs.filter(q=>q.o.length===4),'cl_ddx','Reto: diagnóstico diferencial',10,()=>{setHash('ddx');ddxView(el,'')});return}
 if(!sub){B.innerHTML=`<div class="pan glass"><div class="kick">Así preguntan en clínica</div><h2>Elige el síntoma</h2><p>Cada síntoma tiene lo que <b>no te puedes perder</b>, qué preguntar, qué buscar al examen, qué pedir y un algoritmo para tocar paso a paso.</p><div class="cards">${DDX.map((d,i)=>`<button class="cardx" style="--i:${i};--c:${d.c}" data-d="${d.id}"><span class="e">${d.e}</span><b>${d.n}</b><small>${d.rojos.length} diagnósticos que no puedes perder</small></button>`).join('')}</div></div>`;
  B.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{setHash('ddx/'+b.dataset.d);DSel=b.dataset.d;DPath=[];ddxView(el,b.dataset.d)});return}
 const d=DDX.find(x=>x.id===sub);if(!d){ddxView(el,'');return}
 const lst=(t,a,cls)=>`<h3>${t}</h3>${a.map(x=>`<span class="pill ${cls||''}">${x}</span>`).join('')}`;
 B.innerHTML=`<div class="g2"><div class="pan glass"><div class="kick">Algoritmo <span class="tagE">simplificado</span></div><h2>${d.e} ${d.n}</h2><div id="dtree"></div></div>
  <div class="pan glass">${lst('🚨 No te puedes perder',d.rojos,'r')}<h3>❓ Qué preguntar</h3><ul style="margin:0;padding-left:20px;line-height:1.6">${d.preg.map(x=>`<li>${x}</li>`).join('')}</ul><h3>🩺 Qué buscar al examen</h3><ul style="margin:0;padding-left:20px;line-height:1.6">${d.exam.map(x=>`<li>${x}</li>`).join('')}</ul><h3>🧪 Qué pedir</h3><ul style="margin:0;padding-left:20px;line-height:1.6">${d.pedir.map(x=>`<li>${x}</li>`).join('')}</ul></div></div>`;
 const T=$('dtree');const draw=()=>{const n=ddxNode();let crumbs=[],m=d.tree;DPath.forEach((i,k)=>{crumbs.push([k,m.o[i][0]]);m=m.o[i][1]});
  T.innerHTML=`<div class="crumbs"><button data-c="-1">↺ Inicio</button>${crumbs.map(([k,t])=>`<button data-c="${k}">${t.length>34?t.slice(0,32)+'…':t}</button>`).join('')}</div>`+(n.dx?`<div class="res p" style="animation:rise .35s both"><b>Sospecha</b><span style="font-size:19px;font-weight:700">${n.dx}</span></div>${n.t?`<p>${n.t}</p>`:''}${n.pedir?`<div class="mrow"><b>Pide</b><span>${n.pedir}</span></div>`:''}${n.mis?`<a class="lnk2" href="fisiopatologia.html#${n.mis}">Misión de Fisiopatología →</a>`:''}${n.lk?`<a class="lnk2" href="${n.lk}">${/^signos/.test(n.lk)?'Signo animado en 3D':/^imagenes/.test(n.lk)?'Imagen real':'Ver en Clínica'} →</a>`:''}<div class="nav2"><button class="btn ghost" data-c="${DPath.length-2}">← Atrás</button></div>`:`<p style="font-size:17px;font-weight:600">${n.q}</p><div class="tree">${n.o.map(([t],i)=>`<button class="opt" data-o="${i}">${t}</button>`).join('')}</div>`);
  T.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{DPath.push(+b.dataset.o);draw()});T.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{DPath=DPath.slice(0,+b.dataset.c+1);draw()})};draw()}
const LEAVES=[];DDX.forEach(d=>{const w=n=>{if(n.dx){LEAVES.push({dx:n.dx,d:d.id});return}n.o.forEach(([,c])=>w(c))};w(d.tree)});
MOD.push({id:'ddx',ico:'🧭',n:'Diferencial por síntoma',build:ddxView});
