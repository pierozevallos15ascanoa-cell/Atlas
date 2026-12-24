/* ===== 8. Casos clínicos integrados (pacientes ficticios, textos originales) =====
 Un paciente de principio a fin: llegada → anamnesis → examen → sospecha → exámenes → diagnóstico → tratamiento.
 Ítems de elección: [texto, resultado, utilidad (1 útil, 0 neutro, -1 no aporta), extra {lk:[url,texto], ecg:id, snd:archivo}] */
const CI=[
{id:'cole',p:'Mujer de 46 años',m:'Dolor en el lado derecho del abdomen desde ayer',fis:'cole',
 sv:{PA:'128/80',FC:104,FR:20,'T °C':38.3,'SatO₂':'93 %'},
 lleg:'Llega caminando, encorvada, con la mano bajo las costillas derechas. Dice que el dolor empezó anoche, después de una cena con frituras, y no la deja dormir.',
 tri:{q:'¿Qué haces al recibirla?',o:['Urgencia: evaluarla pronto, con vía venosa y analgesia (fiebre, taquicardia y dolor abdominal)','Que espere a la consulta externa de mañana','Reanimación inmediata: está en shock','Darle un analgésico y el alta'],x:'Fiebre con dolor abdominal y taquicardia es una urgencia, pero está estable: no está en shock.'},
 hx:[['¿Cómo empezó el dolor y adónde se va?','Empezó tras la cena; es constante, bajo las costillas derechas, y se va hacia el omóplato derecho.',1],
  ['¿Ha tenido dolores parecidos antes?','Sí: “cólicos” cortos después de comer grasas, que se le pasaban solos en una o dos horas.',1],
  ['¿Ha notado la orina oscura o los ojos amarillos?','No.',1],['¿Tiene fiebre o escalofríos?','Fiebre desde esta mañana, sin escalofríos fuertes.',1],
  ['¿Cuándo fue su última regla?','Hace dos semanas; usa DIU.',1],['¿Tiene tos o flema?','No.',0],['¿Le duelen las articulaciones?','No.',-1],['¿Viajó hace poco?','No.',-1]],
 ex:[['Mirar las escleras','Sin ictericia.',1],['Signo de Murphy','Positivo: corta la inspiración al presionar bajo el reborde costal derecho.',1,{lk:['signos.html#murphy','Ver la maniobra']}],
  ['Palpación del abdomen','Dolor y defensa localizada en el hipocondrio derecho; el resto del abdomen está blando.',1],['Puñopercusión lumbar','Negativa en ambos lados.',1],
  ['Auscultar los pulmones','Murmullo vesicular conservado, sin crépitos.',0],['Signo de Blumberg','Negativo.',0],['Reflejo rotuliano','Normal.',-1]],
 ddx:{q:'Con lo que tienes, ¿qué es lo más probable?',o:['Colecistitis aguda','Cólico biliar simple','Pielonefritis derecha','Hepatitis viral aguda'],x:'El cólico biliar dura menos de 6 horas y no da fiebre; aquí hay más de 12 horas de dolor, fiebre y Murphy positivo.'},
 lab:[['Ecografía abdominal','Vesícula distendida con cálculos, pared de 5 mm, líquido alrededor y Murphy ecográfico positivo.',1,{lk:['imagenes.html#eco_vb','Ver una vesícula en ecografía']}],
  ['Hemograma','Leucocitos 14 200/µL, 82 % neutrófilos.',1],['Bilirrubinas y perfil hepático','Bilirrubina total 1,1 mg/dL; fosfatasa alcalina y GGT normales.',1],
  ['Lipasa','Normal.',0],['Radiografía de tórax','Normal.',-1],['TC de cráneo','No hay ningún motivo para pedirla.',-1]],
 dx:{q:'¿Cuál es tu diagnóstico?',o:['Colecistitis aguda litiásica, leve (grado I de Tokio)','Colangitis aguda','Coledocolitiasis sin inflamación','Pancreatitis aguda biliar'],x:'No hay ictericia ni bilirrubina alta (lo que haría pensar en colangitis o cálculo en el colédoco) y la lipasa es normal. Leucocitos < 18 000, menos de 72 h y sin masa palpable: grado I.'},
 tx:{q:'¿Qué haces?',o:['Hospitalizar: ayuno, hidratación, analgesia, antibiótico y colecistectomía laparoscópica temprana','Alta con antiespasmódico y dieta sin grasas','CPRE de urgencia','Observar sin antibiótico y operar en 3 meses'],x:'La colecistectomía laparoscópica temprana (idealmente en las primeras 72 h) es el tratamiento de elección. La CPRE es para cálculos en el colédoco o colangitis.'},
 fin:[['fisiopatologia.html#cole','Misión: colecistitis'],['signos.html#murphy','Signo de Murphy en 3D'],['imagenes.html#eco_vb','Ecografía de vesícula']]},

{id:'nac',p:'Varón de 68 años',m:'Fiebre y tos con flema desde hace 3 días',fis:'nac',
 sv:{PA:'112/68',FC:108,FR:26,'T °C':38.9,'SatO₂':'84 % (aire)'},
 lleg:'Viene con su hija. Tose con flema de color óxido y se agarra el costado derecho al respirar. Es hipertenso y vive en Huancayo.',
 tri:{q:'¿Qué haces primero?',o:['Darle oxígeno y evaluarlo pronto: tiene hipoxemia incluso para la altura','Mandarlo a sacar placa y que vuelva','Nebulizarlo con salbutamol y dar el alta','Intubarlo de inmediato'],x:'A 3 200 m una saturación normal ronda el 90–92 %: 84 % es hipoxemia. Necesita oxígeno, pero está despierto y sin agotamiento: no hay que intubarlo.'},
 hx:[['¿Cómo es la tos y la flema?','Tos con flema amarillo-óxido y dolor punzante en el costado derecho al respirar hondo.',1],
  ['¿Está confundido o desorientado?','La hija dice que está lúcido, como siempre.',1],['¿Lo hospitalizaron o tomó antibióticos en los últimos 3 meses?','No.',1],
  ['¿Ha bajado de peso o suda de noche? ¿Contacto con TBC?','No ha bajado de peso ni conoce a nadie con TBC.',1],['¿Fuma?','Dejó de fumar hace 10 años.',0],
  ['¿Le arde al orinar?','No.',-1],['¿Se le hinchan los pies?','No.',0]],
 ex:[['Auscultar los pulmones','Crépitos finos y soplo tubario en la base derecha.',1,{snd:'crep_finos.wav'}],['Percutir el tórax','Matidez en la base derecha.',1],
  ['Vibraciones vocales','Aumentadas en la base derecha.',1,{lk:['clinica.html#pleuro','Síndromes pleuropulmonares']}],['Estado mental','Orientado en tiempo, espacio y persona.',1],
  ['Signo de Murphy','Negativo.',-1],['Signo de Godet','Sin edema.',0]],
 ddx:{q:'¿Qué síndrome pleuropulmonar tiene?',o:['Condensación (neumonía)','Derrame pleural','Neumotórax','Atelectasia'],x:'Matidez + vibraciones AUMENTADAS + soplo tubario = condensación. En el derrame las vibraciones están abolidas.'},
 lab:[['Radiografía de tórax','Consolidación en el lóbulo inferior derecho con broncograma aéreo, sin derrame.',1,{lk:['clinica.html#pleuro','Ver el esquema de condensación']}],
  ['Hemograma','Leucocitos 17 800/µL con desviación izquierda.',1],['Urea','Urea 48 mg/dL (BUN 22 mg/dL).',1],
  ['Gasometría arterial','PaO₂ 48 mmHg, PaCO₂ 30 mmHg, pH 7,46.',0],['Troponina','Normal.',0],['TC de cráneo','No aporta.',-1]],
 dx:{q:'¿Cuál es tu diagnóstico y gravedad?',o:['Neumonía adquirida en la comunidad, CURB-65 = 2 (urea y edad): hospitalizar','Neumonía CURB-65 = 0: tratamiento en casa','Neumonía CURB-65 = 4: UCI','Neumonía intrahospitalaria'],x:'C: no confuso (0). U: BUN > 19 mg/dL (1). R: FR 26 < 30 (0). B: PA normal (0). 65: tiene 68 años (1). Total 2 → hospitalizar.'},
 tx:{q:'¿Qué tratamiento indicas?',o:['Hospitalizar en sala: oxígeno, ceftriaxona + azitromicina EV e hidratación','Amoxicilina oral en casa','Meropenem + vancomicina en la UCI','Solo corticoides y nebulizaciones'],x:'Para una neumonía de la comunidad que se hospitaliza en sala: β-lactámico + macrólido. Los antibióticos de amplio espectro son para riesgo de gérmenes resistentes.'},
 fin:[['fisiopatologia.html#nac','Misión: neumonía'],['clinica.html#pleuro','Síndromes pleuropulmonares'],['semiologia.html#torax','Auscultar en el maniquí']]},

{id:'iam',p:'Varón de 58 años',m:'Dolor en el pecho desde hace 40 minutos',fis:'isq',
 sv:{PA:'100/64',FC:58,FR:20,'T °C':36.6,'SatO₂':'91 %'},
 lleg:'Entra pálido, sudoroso, con la mano empuñada sobre el esternón. Tiene diabetes y fuma una cajetilla al día.',
 tri:{q:'¿Qué haces primero?',o:['Prioridad máxima: ECG de 12 derivaciones en menos de 10 minutos y monitor','Que espere su turno: está hablando','Radiografía de tórax antes que nada','Darle un antiácido y observar'],x:'Todo dolor torácico sospechoso necesita ECG en menos de 10 minutos desde que llega.'},
 hx:[['¿Cómo es el dolor?','Opresivo, 8/10, desde hace 40 minutos, se va a la mandíbula; no cambia al respirar ni al moverse.',1],
  ['¿Qué enfermedades y hábitos tiene?','Diabetes tipo 2 hace 8 años, fuma; su padre se infartó a los 60.',1],['¿Tomó sildenafilo u otro fármaco para la erección?','No.',1],
  ['¿El dolor es desgarrante y se va a la espalda?','No, es opresivo, no desgarrante.',1],['¿Tuvo resfrío o fiebre estos días?','No.',0],
  ['¿Le duele si le presiono el pecho?','No.',0],['¿Cuándo fue su último control de la vista?','Hace un año.',-1]],
 ex:[['Presión en ambos brazos','102/64 derecho y 100/62 izquierdo: sin diferencia.',1],['Auscultar el corazón','Ruidos rítmicos, lentos, sin soplos ni frote.',1,{snd:'cor_apex.wav'}],
  ['Yugulares y pulmones','Yugulares algo ingurgitadas con pulmones limpios.',1],['Palpar el abdomen','Blando, no doloroso.',0],
  ['Prueba de Romberg','No corresponde ahora.',-1],['Signo de Murphy','Negativo.',-1]],
 ddx:{q:'¿Qué sospechas?',o:['Síndrome coronario agudo','Disección aórtica','Pericarditis aguda','Reflujo gastroesofágico'],x:'Dolor opresivo prolongado con irradiación, sudoración y factores de riesgo. La disección es desgarrante y suele dar diferencia de presión entre los brazos.'},
 lab:[['ECG de 12 derivaciones','Mira el trazado:',1,{ecg:'iamI'}],['Troponina ultrasensible','Elevada y en aumento a la hora.',1],
  ['Radiografía de tórax','Sin ensanchamiento del mediastino.',0],['Dímero D','No ayuda en este momento.',-1],['Hemograma','Normal.',0],['TC de cráneo','No aporta.',-1]],
 dx:{q:'¿Cuál es tu diagnóstico?',o:['IAM con elevación del ST de cara inferior (probable coronaria derecha), con posible infarto del VD','IAM anterior extenso','Pericarditis aguda','Angina estable'],x:'Elevación del ST en II, III y aVF con cambios recíprocos en DI-aVL. La hipotensión con yugulares ingurgitadas y pulmones limpios hace pensar en infarto del VD: pide V4R.'},
 tx:{q:'¿Qué haces?',o:['Código infarto: aspirina + inhibidor P2Y12 + heparina y angioplastia primaria (fibrinólisis si no hay sala a tiempo); sin nitratos por la hipotensión','Nitroglicerina sublingual repetida y morfina','Esperar la segunda troponina para decidir','Alta con omeprazol'],x:'En el IAM con elevación del ST el tiempo es músculo: reperfundir cuanto antes. Los nitratos pueden hundir la presión en el infarto del VD.'},
 fin:[['fisiopatologia.html#isq','Misión: cardiopatía isquémica'],['clinica.html#ecg/infarto','Infarto por territorio'],['farmacologia.html#cardio','Fármacos cardiovasculares']]},

{id:'cad',p:'Mujer de 19 años',m:'Vómitos, dolor de barriga y respiración rápida',fis:'cad',
 sv:{PA:'96/60',FC:122,FR:30,'T °C':36.9,'Glucemia':'486 mg/dL'},
 lleg:'La trae su madre. Tiene diabetes tipo 1 desde los 12 años. Respira rápido y hondo, y el aliento huele dulce.',
 tri:{q:'¿Qué haces primero?',o:['Vía venosa, glucemia y cetonas, y empezar suero fisiológico','Ponerle 20 unidades de insulina rápida subcutánea y el alta','Dextrosa al 5 % porque no ha comido','Esperar los resultados antes de hacer nada'],x:'Lo primero en la cetoacidosis es el volumen: suero fisiológico. La insulina va después y en infusión, cuando sabes el potasio.'},
 hx:[['¿Se ha puesto la insulina?','La dejó hace dos días porque no comía por la diarrea.',1],['¿Ha estado enferma estos días?','Diarrea y vómitos desde hace 3 días.',1],
  ['¿Toma mucha agua y orina mucho?','Sí, muchísima sed y orina a cada rato.',1],['¿Cuándo fue su última regla?','Hace 10 días.',1],
  ['¿Le duelen las rodillas?','No.',-1],['¿Viajó hace poco?','No.',0]],
 ex:[['Observar la respiración','Respiración de Kussmaul y aliento cetónico (a manzana).',1],['Estado de hidratación','Mucosas secas y llenado capilar de 3 segundos.',1],
  ['Palpar el abdomen','Dolor difuso, sin rebote.',1],['Escala de Glasgow','15/15.',1],['Signo de Babinski','No corresponde.',-1],['Signo de Murphy','Negativo.',0]],
 ddx:{q:'¿Qué sospechas?',o:['Cetoacidosis diabética','Estado hiperosmolar hiperglucémico','Gastroenteritis con deshidratación, sin más','Apendicitis aguda'],x:'Diabetes tipo 1, dejó la insulina, Kussmaul y aliento cetónico. El estado hiperosmolar es más típico de la diabetes tipo 2 y da muy poca cetosis.'},
 lab:[['Gasometría','pH 7,12; HCO₃⁻ 11 mEq/L; PaCO₂ 22 mmHg.',1,{lk:['clinica.html#lab/gas','Gasometría paso a paso']}],['Electrolitos','Na⁺ 131, K⁺ 5,6, Cl⁻ 98 mEq/L → anión gap = 131 − (98 + 11) = 22.',1],
  ['Cetonas en sangre','β-hidroxibutirato 5,8 mmol/L.',1],['Examen de orina','Glucosa y cetonas positivas.',0],['TC de abdomen','No hace falta.',-1],['Troponina','No aporta.',-1]],
 dx:{q:'¿Cuál es tu diagnóstico?',o:['Cetoacidosis diabética moderada, desencadenada por suspender la insulina durante una gastroenteritis','Cetoacidosis leve','Acidosis láctica por sepsis','Estado hiperosmolar'],x:'pH 7,00–7,24 con HCO₃⁻ 10–15 y alerta = moderada. El potasio parece alto, pero el total del cuerpo está bajo: bajará al poner insulina.'},
 tx:{q:'¿Cuál es el tratamiento?',o:['Suero fisiológico, luego insulina regular en infusión 0,1 U/kg/h (con K⁺ > 3,3), potasio cuando baje de ~5,2 y dextrosa cuando la glucosa llegue a ~250','Insulina subcutánea y alta','Bicarbonato a todos','Dextrosa sin insulina'],x:'Volumen, insulina, potasio y, al bajar la glucosa, dextrosa para seguir con la insulina hasta cerrar el anión gap. El bicarbonato solo con pH < 6,9.'},
 fin:[['fisiopatologia.html#cad','Misión: cetoacidosis'],['clinica.html#lab/elec','Anión gap'],['fisiopatologia.html#dm1','Misión: diabetes tipo 1']]},

{id:'men',p:'Varón de 21 años',m:'Dolor de cabeza intenso y fiebre desde hoy',fis:'men',
 sv:{PA:'108/70',FC:118,FR:22,'T °C':39.4,'Glasgow':'14'},
 lleg:'Universitario, vive en una residencia. Está echado con los ojos cerrados porque la luz le molesta; vomitó dos veces en el camino.',
 tri:{q:'¿Qué no debe retrasarse?',o:['Hemocultivos y antibiótico empírico (con dexametasona) en la primera hora, sin esperar la TC ni la punción','La resonancia magnética','La punción lumbar, aunque tarde dos horas','Esperar a que baje la fiebre para examinarlo'],x:'En la sospecha de meningitis bacteriana cada hora cuenta: el antibiótico no espera a la imagen.'},
 hx:[['¿Cómo es el dolor de cabeza?','Holocraneano, el peor de su vida, con fiebre desde la mañana.',1],['¿Dónde vive? ¿Alguien más está enfermo?','En una residencia universitaria; un compañero tuvo fiebre la semana pasada.',1],
  ['¿Le han salido manchas en la piel?','Unas manchitas rojas en las piernas desde hace unas horas.',1],['¿Ha convulsionado? ¿Tiene alguna enfermedad de las defensas?','No.',1],
  ['¿Le arde al orinar?','No.',-1],['¿Viajó a la selva?','No.',0]],
 ex:[['Rigidez de nuca','Positiva.',1,{lk:['signos.html#nuca','Ver la maniobra']}],['Kernig y Brudzinski','Ambos positivos.',1,{lk:['signos.html#kernig','Ver Kernig']}],
  ['Revisar la piel','Petequias en las piernas que no desaparecen al presionarlas.',1],['Fondo de ojo y focalidad','Sin edema de papila ni déficit focal.',1],
  ['Signo de Murphy','No corresponde.',-1],['Maniobra de Phalen','No corresponde.',-1]],
 ddx:{q:'¿Qué sospechas?',o:['Meningitis bacteriana (probablemente meningococo)','Hemorragia subaracnoidea','Migraña','Encefalitis viral'],x:'Fiebre, cefalea, rigidez de nuca y petequias en un joven que vive en una residencia: meningococo hasta que se demuestre lo contrario.'},
 lab:[['Hemocultivos','Tomados antes del antibiótico; luego crece Neisseria meningitidis.',1],
  ['Punción lumbar','Líquido turbio: 1 800 leucocitos/µL (90 % neutrófilos), proteínas 220 mg/dL, glucosa 20 mg/dL (glucemia 110); Gram: diplococos gramnegativos.',1],
  ['TC de cráneo (antes de la punción, si hay indicación)','Normal.',0,{lk:['imagenes.html#tc_craneo','Ver una TC de cráneo']}],['Hemograma','Leucocitos 21 000/µL y plaquetas 140 000/µL.',1],
  ['Ecografía abdominal','No aporta.',-1],['Radiografía de rodilla','No aporta.',-1]],
 dx:{q:'¿Cuál es tu diagnóstico?',o:['Meningitis bacteriana por meningococo','Meningitis viral','Meningitis tuberculosa','Hemorragia subaracnoidea'],x:'LCR con muchos neutrófilos, proteínas altas y glucosa baja (< 40 % de la glucemia) es bacteriano; el Gram muestra diplococos gramnegativos.'},
 tx:{q:'¿Qué indicas?',o:['Ceftriaxona EV a dosis de meninges + dexametasona empírica, aislamiento por gotitas y profilaxis a los contactos cercanos','Paracetamol y reposo en casa','Aciclovir solo','Esperar el cultivo para iniciar antibiótico'],x:'Antibiótico de inmediato. El meningococo se contagia por gotitas: sus contactos cercanos reciben profilaxis (ciprofloxacino, rifampicina o ceftriaxona).'},
 fin:[['fisiopatologia.html#men','Misión: meningitis'],['signos.html#nuca','Signos meníngeos en 3D'],['fisiopatologia.html#men/dx','Interpretar el LCR']]},

{id:'apen',p:'Varón de 16 años',m:'Dolor de barriga desde ayer',fis:'apen',
 sv:{PA:'118/74',FC:98,FR:18,'T °C':37.9,'SatO₂':'94 %'},
 lleg:'Camina despacio, inclinado hacia la derecha. Dice que el dolor empezó alrededor del ombligo y ahora está abajo a la derecha.',
 tri:{q:'¿Qué haces al recibirlo?',o:['Urgencia: evaluarlo pronto, sin dar de comer, con vía venosa','Darle un laxante','Que vuelva si empeora','Reanimación inmediata'],x:'Dolor abdominal que migra con fiebre: urgencia quirúrgica probable. Nada por boca hasta decidir.'},
 hx:[['¿Dónde empezó el dolor y dónde está ahora?','Empezó alrededor del ombligo hace 20 horas y se fue a la fosa ilíaca derecha.',1],
  ['¿Tiene hambre?','No, no ha querido comer nada.',1],['¿Vomitó? ¿Primero el dolor o el vómito?','Primero el dolor; después vomitó una vez.',1],
  ['¿Tiene diarrea? ¿Alguien en casa está enfermo?','No.',0],['¿Le arde al orinar?','No.',0],['¿Le duele la cabeza?','No.',-1]],
 ex:[['Punto de McBurney','Dolor intenso a la presión.',1,{lk:['signos.html#mcburney','Ver la maniobra']}],['Signo de Blumberg','Positivo: duele más al soltar.',1,{lk:['signos.html#blumberg','Ver la maniobra']}],
  ['Signo de Rovsing','Positivo.',1,{lk:['signos.html#rovsing','Ver la maniobra']}],['Signo del psoas','Positivo.',1,{lk:['signos.html#psoas','Ver la maniobra']}],
  ['Puñopercusión lumbar','Negativa.',0],['Signo de Babinski','No corresponde.',-1]],
 ddx:{q:'¿Qué sospechas?',o:['Apendicitis aguda','Gastroenteritis aguda','Linfadenitis mesentérica','Cólico renal derecho'],x:'Dolor que migra a la fosa ilíaca derecha, anorexia, vómito después del dolor y signos peritoneales.'},
 lab:[['Hemograma','Leucocitos 15 600/µL, 86 % neutrófilos.',1],['Examen de orina','Normal.',1],
  ['Ecografía abdominal','Apéndice no compresible de 9 mm con líquido alrededor.',1],['Radiografía de tórax','Normal.',0],['Troponina','No aporta.',-1],['TC de cráneo','No aporta.',-1]],
 dx:{q:'¿Qué puntaje de Alvarado tiene y qué significa?',o:['10: apendicitis muy probable','4: poco probable, observar','6: dudoso, repetir en 12 h','2: descartada'],x:'Migración 1 + anorexia 1 + náuseas/vómitos 1 + dolor en FID 2 + rebote 1 + fiebre 1 + leucocitosis 2 + neutrofilia 1 = 10.'},
 tx:{q:'¿Qué haces?',o:['Ayuno, hidratación, analgesia, antibiótico y apendicectomía hoy','Alta con antibiótico oral','Enema evacuante','Observar 48 horas en casa'],x:'La apendicectomía (laparoscópica si se puede) con antibiótico profiláctico es el tratamiento.'},
 fin:[['fisiopatologia.html#apen','Misión: apendicitis'],['signos.html#blumberg','Signos abdominales en 3D'],['fisiopatologia.html#apen/dx','Escala de Alvarado']]},

{id:'tep',p:'Mujer de 34 años',m:'Falta de aire de golpe hace 2 horas',fis:'tvp',
 sv:{PA:'118/76',FC:116,FR:28,'T °C':37.4,'SatO₂':'84 % (aire)'},
 lleg:'Llega respirando rápido, asustada. Toma anticonceptivos orales y hace 3 días llegó de un viaje de 10 horas en bus.',
 tri:{q:'¿Qué haces primero?',o:['Oxígeno, monitor, vía venosa y evaluación inmediata','Que espere: puede ser ansiedad','Darle un ansiolítico','Mandarla a casa con reposo'],x:'Disnea súbita con taquicardia e hipoxemia: nunca asumir ansiedad antes de descartar lo grave.'},
 hx:[['¿Cómo empezó?','De golpe, con dolor punzante en el costado al respirar.',1],['¿Qué medicamentos toma? ¿Viajó?','Anticonceptivos orales; viaje largo en bus hace 3 días.',1],
  ['¿Le duele o se le hinchó alguna pierna?','La pantorrilla izquierda está hinchada y le duele desde ayer.',1],['¿Ha tosido sangre?','Un poco de flema con hilillos de sangre.',1],
  ['¿Tiene fiebre con flema amarilla?','No.',0],['¿Le duelen las articulaciones?','No.',-1]],
 ex:[['Revisar las piernas','Pierna izquierda 3 cm más gruesa, edema con fóvea y dolor en el trayecto venoso.',1,{lk:['signos.html#godet','Signo de Godet']}],
  ['Auscultar los pulmones','Murmullo vesicular conservado, sin crépitos.',1],['Auscultar el corazón','Taquicardia; segundo ruido pulmonar reforzado.',1],
  ['Yugulares','No ingurgitadas.',0],['Signo de Murphy','No corresponde.',-1],['Signo de la ola','No corresponde.',-1]],
 ddx:{q:'¿Qué sospechas?',o:['Tromboembolismo pulmonar','Neumonía','Neumotórax','Crisis de ansiedad'],x:'Disnea súbita, dolor pleurítico, hemoptisis, taquicardia, TVP clínica y factores de riesgo (estrógenos y viaje largo).'},
 lab:[['AngioTC de tórax','Defectos de llenado en la arteria pulmonar derecha y sus ramas lobares.',1],
  ['Ecografía Doppler de la pierna','Venas femoral y poplítea izquierdas no compresibles, con trombo.',1,{lk:['imagenes.html#eco_tvp','Ver la TVP en ecografía']}],
  ['ECG','Mira el trazado:',1,{ecg:'tep'}],['Troponina y ecocardiograma','Troponina normal; ventrículo derecho de tamaño normal.',1],
  ['Dímero D','Elevado, pero con probabilidad alta no hacía falta: se va directo a la angioTC.',0],['TC de cráneo','No aporta.',-1]],
 dx:{q:'¿Cuál es tu diagnóstico?',o:['TEP agudo sin inestabilidad hemodinámica, con TVP femoropoplítea izquierda (Wells alto)','TEP masivo con shock','Neumonía con derrame','Neumotórax espontáneo'],x:'Wells: signos de TVP 3 + otro diagnóstico menos probable 3 + FC > 100 1,5 + hemoptisis 1 = 8,5. Presión normal, VD normal y troponina normal: sin inestabilidad.'},
 tx:{q:'¿Qué indicas?',o:['Anticoagular (heparina de bajo peso molecular o rivaroxabán/apixabán) y suspender los anticonceptivos con estrógenos','Trombólisis de inmediato','Solo aspirina','Antibióticos'],x:'La trombólisis se reserva para el TEP con shock. Anticoagulación al menos 3 meses (factor de riesgo transitorio).'},
 fin:[['fisiopatologia.html#tvp','Misión: TVP y TEP'],['clinica.html#ecg/trazos','ECG del TEP'],['farmacologia.html#cardio','Anticoagulantes en 3D']]},

{id:'preec',p:'Mujer de 27 años, 35 semanas de embarazo',m:'Dolor de cabeza y ve lucecitas',fis:'preec',
 sv:{PA:'168/112',FC:92,FR:18,'T °C':36.8,'SatO₂':'94 %'},
 lleg:'Primer embarazo. Desde anoche tiene dolor de cabeza que no se le pasa con paracetamol y ve “estrellitas”.',
 tri:{q:'¿Qué haces primero?',o:['Emergencia obstétrica: repetir la presión en 15 minutos, vía venosa y evaluar a la madre y al feto','Darle paracetamol y control en una semana','Mandarla al oftalmólogo','Decirle que el edema es normal'],x:'PA ≥ 160/110 con cefalea y escotomas en el tercer trimestre es una emergencia.'},
 hx:[['¿Cómo es el dolor de cabeza? ¿Ve borroso?','No cede con paracetamol y ve escotomas (lucecitas).',1],['¿Le duele la boca del estómago?','Sí, desde anoche.',1],
  ['¿Siente moverse al bebé?','Sí, normal.',1],['¿Cómo estaba su presión antes?','Normal en los controles hasta las 30 semanas.',1],['¿Le arde al orinar?','No.',0],['¿Tiene tos?','No.',-1]],
 ex:[['Repetir la presión','166/110 a los 15 minutos.',1],['Reflejos osteotendinosos','Rotulianos vivos (3+), sin clonus.',1,{lk:['signos.html#rotuliano','Reflejo rotuliano']}],
  ['Latidos fetales','140 por minuto.',1],['Edema de piernas','Godet 2+.',0],['Palpar el hipocondrio derecho','Leve dolor.',0],['Prueba de Romberg','No corresponde.',-1]],
 ddx:{q:'¿Qué sospechas?',o:['Preeclampsia con criterios de severidad','Hipertensión crónica','Migraña','Hipertensión gestacional sin daño de órgano'],x:'Hipertensión nueva después de las 20 semanas con síntomas neurológicos y dolor epigástrico.'},
 lab:[['Índice proteína/creatinina en orina','0,9 (positivo si ≥ 0,3).',1],['Hemograma con plaquetas','Plaquetas 128 000/µL.',1],
  ['TGO, TGP y LDH','TGO 62, TGP 58 U/L, LDH 480 U/L.',1],['Monitoreo fetal','Reactivo.',1],['Creatinina','0,8 mg/dL.',0],['TC de cráneo','No hace falta.',-1]],
 dx:{q:'¿Cuál es tu diagnóstico?',o:['Preeclampsia con criterios de severidad (PA ≥ 160/110, cefalea con escotomas, dolor epigástrico), sin HELLP','Síndrome HELLP completo','Eclampsia','Preeclampsia sin criterios de severidad'],x:'Para HELLP harían falta plaquetas < 100 000, TGO > 70 y LDH > 600. No ha convulsionado: no es eclampsia.'},
 tx:{q:'¿Qué indicas?',o:['Sulfato de magnesio (impregnación y mantenimiento), antihipertensivo rápido (labetalol EV o nifedipino oral) y terminar el embarazo al estabilizarla','Solo reposo en casa','Diurético para el edema','Esperar a las 40 semanas'],x:'El magnesio previene la eclampsia; la meta de PA es ~140–150/90–100. A partir de las 34 semanas con criterios de severidad se termina el embarazo; los corticoides son para < 34 semanas.'},
 fin:[['fisiopatologia.html#preec','Misión: preeclampsia'],['signos.html#rotuliano','Reflejo rotuliano'],['farmacologia.html#endocrino','Fármacos en obstetricia']]}];

const CIST=[['lleg','Llegada'],['hx','Anamnesis'],['ex','Examen'],['ddx','Sospecha'],['lab','Exámenes'],['dx','Diagnóstico'],['tx','Tratamiento'],['fin','Resultado']];
const CIN={hx:4,ex:4,lab:3};
function ciMax(c){const best=k=>c[k].map(x=>x[2]).sort((a,b)=>b-a).slice(0,CIN[k]).reduce((s,u)=>s+Math.max(0,u)*5,0);return 10+best('hx')+best('ex')+10+best('lab')+15+15}
function ciPts(u){return u>0?5:u<0?-3:0}
function casosView(el,sub){
 const c=CI.find(x=>x.id===sub);
 if(!c){setHash('casos');el.innerHTML=`<div class="pan glass"><div class="kick">Casos integrados</div><h2>Un paciente de principio a fin</h2><p>Recibes al paciente, eliges qué preguntar, qué examinar y qué exámenes pedir (con un límite, como en la guardia), y decides el diagnóstico y el tratamiento. Cada paso enlaza a la parte del Atlas donde está explicado. Los pacientes son ficticios.</p></div>
  <div class="mgrid" style="margin-top:14px">${CI.map((x,i)=>`<button class="mcard" style="--i:${i}" data-c="${x.id}"><span class="e">${i+1}</span><span><b>${x.p}</b><small>${x.m}</small><span class="s">${starStr(PT.best['cl_caso_'+x.id]||0)}</span></span></button>`).join('')}</div>`;
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{setHash('casos/'+b.dataset.c);casosView(el,b.dataset.c);scrollTo({top:0})});return}
 const S={st:0,pts:0,got:{},pick:{hx:[],ex:[],lab:[]}},max=ciMax(c);
 const sv=()=>`<div class="ci-sv">${Object.entries(c.sv).map(([k,v])=>`<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>`;
 const extra=e=>!e?'':(e.lk?`<a class="lnk2" href="${e.lk[0]}">${e.lk[1]} →</a>`:'')+(e.snd?`<button class="lnk2 ci-snd" data-s="${e.snd}">▶ Escuchar</button>`:'')+(e.ecg?`<canvas class="ci-ecg" data-e="${e.ecg}"></canvas>`:'');
 function step(){const k=CIST[S.st][0];
  el.innerHTML=`<div class="pan glass ci"><div class="ci-top"><button class="btn ghost" id="ci-back">← Casos</button><div><div class="kick">Caso ${CI.indexOf(c)+1} · ${CIST[S.st][1]}</div><h2 style="margin:4px 0 0">${c.p}</h2><p style="margin:2px 0 0;color:var(--mute)">${c.m}</p></div><span class="sp"></span><b class="ci-pts">${S.pts} pts</b></div>
   <div class="rbar">${CIST.map((s,j)=>`<s class="${j<S.st?'ok':j===S.st?'cur':''}" title="${s[1]}"></s>`).join('')}</div>${sv()}<div id="ci-b"></div></div>`;
  $('ci-back').onclick=()=>casosView(el);const B=$('ci-b');
  if(k==='lleg'||k==='ddx'||k==='dx'||k==='tx'){const Q=k==='lleg'?c.tri:c[k],val=k==='lleg'?10:k==='ddx'?10:15,ops=shuf(Q.o.map((t,i)=>({t,ok:!i})));
   B.innerHTML=`${k==='lleg'?`<p class="ci-lleg">${c.lleg}</p>`:''}${k==='ddx'||k==='dx'?ciResumen():''}<p style="font-size:17px"><b>${Q.q}</b></p><div class="opts">${ops.map((o,j)=>`<button data-j="${j}">${o.t}</button>`).join('')}</div><div id="ci-x"></div>`;
   B.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{if(B.querySelector('.opts button.ok'))return;const o=ops[+b.dataset.j];B.querySelectorAll('.opts button').forEach((x,j)=>{if(ops[j].ok)x.classList.add('ok')});
    if(o.ok){S.pts+=val;award(Math.round(val/5),b)}else b.classList.add('bad');
    $('ci-x').innerHTML=`<div class="res ${o.ok?'n':'p'}" style="margin-top:12px"><b>${o.ok?'Correcto':'No exactamente'}</b>${Q.x}</div><div class="nav2"><span class="sp"></span><button class="btn" id="ci-n">Siguiente →</button></div>`;$('ci-n').onclick=()=>{S.st++;step()};$('ci-n').focus()});return}
  if(k==='fin'){const p=Math.max(0,S.pts)/max,st=stars(p);if(st>(PT.best['cl_caso_'+c.id]||0)){PT.best['cl_caso_'+c.id]=st;save()}
   const miss=['hx','ex','lab'].flatMap(q=>c[q].filter((x,i)=>x[2]>0&&!S.pick[q].includes(i)).map(x=>x[0]));
   B.innerHTML=`<h2>${Math.max(0,S.pts)} de ${max} puntos</h2><p style="font-size:26px;color:var(--gold);margin:4px 0">${starStr(st)}</p><p>${p>=.9?'Manejo de primera: así se presenta en la guardia.':p>=.65?'Buen manejo; revisa lo que se te pasó.':'Vuelve a intentarlo leyendo con calma cada paso.'}</p>
    ${miss.length?`<div class="res p"><b>También te habría servido</b>${miss.join(' · ')}</div>`:''}<h3>Para repasar este caso</h3><div>${c.fin.map(([u,t])=>`<a class="lnk2" href="${u}">${t} →</a>`).join('')}</div>
    <div class="nav2"><button class="btn" id="ci-r">↻ Repetir</button><span class="sp"></span><button class="btn ghost" id="ci-o">Otro caso</button></div>`;
   $('ci-r').onclick=()=>casosView(el,c.id);$('ci-o').onclick=()=>casosView(el);return}
  // elegir: anamnesis, examen, exámenes
  const L=c[k],n=CIN[k],order=S.order&&S.order[k]||(S.order=Object.assign(S.order||{},{[k]:shuf(L.map((_,i)=>i))}))[k];
  const lbl={hx:['¿Qué le preguntas?','preguntas'],ex:['¿Qué examinas?','maniobras'],lab:['¿Qué exámenes pides?','exámenes']}[k];
  function draw(){const left=n-S.pick[k].length;
   B.innerHTML=`<p style="font-size:17px;margin-bottom:4px"><b>${lbl[0]}</b></p><p style="color:var(--mute);margin-top:0">Elige hasta ${n} ${lbl[1]}: te quedan <b style="color:var(--gold)">${left}</b>. Lo que no aporta resta puntos.</p>
    <div class="ci-ch">${order.map(i=>{const x=L[i],on=S.pick[k].includes(i);return`<div class="ci-it${on?' on':''}${on&&x[3]&&x[3].ecg?' wide':''}"><button data-i="${i}" ${on||!left?'disabled':''}>${x[0]}</button>${on?`<div class="ci-r ${x[2]>0?'g':x[2]<0?'b':''}">${x[1]}${extra(x[3])}<em>${x[2]>0?'+5 · útil':x[2]<0?'−3 · no aportaba':'0 · no cambia la decisión'}</em></div>`:''}</div>`}).join('')}</div>
    <div class="nav2"><span class="sp"></span><button class="btn" id="ci-n">${left?'Continuar con lo que tengo →':'Continuar →'}</button></div>`;
   B.querySelectorAll('.ci-it>button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;S.pick[k].push(i);const u=L[i][2];S.pts+=ciPts(u);if(u>0)award(2,b);draw()});
   B.querySelectorAll('.ci-snd').forEach(b=>b.onclick=()=>play(b.dataset.s));
   B.querySelectorAll('.ci-ecg').forEach(cv=>{const E=ECGS.find(e=>e.id===cv.dataset.e);if(E)drawECG(cv,E)});
   $('ci-n').onclick=()=>{S.st++;step();scrollTo({top:0})}}
  draw()}
 function ciResumen(){const r=['hx','ex','lab'].flatMap(k=>S.pick[k].map(i=>c[k][i])).filter(x=>x[2]>=0);return r.length?acc('Lo que sabes hasta ahora',ul(r.map(x=>`<b>${x[0].replace(/^¿|\?$/g,'')}:</b> ${x[1]}`)),false):''}
 step()}
MOD.push({id:'casos',ico:'🩺',n:'Casos integrados',build:casosView});
