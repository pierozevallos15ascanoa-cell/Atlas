/* ---------- pertenencias del paciente (pedido de Piero, con la foto de referencia de una habitación de hospital) ----------
   Un bolso o mochila en la silla junto a la cama, con objetos que dan pistas (medicamentos, recetas, papeles) sin decir el diagnóstico.
   Se agrega como punto `a:'bolso'` (no es punto clave: no cambia la nota). */
const PERT={
torax:['Billetera y bolsa de la farmacia (la trajo su esposa)','Una caja de <b>atorvastatina 20 mg</b> casi sin usar y un blíster de <b>losartán 50 mg</b> con varias semanas salteadas. Una cajetilla de cigarrillos a medio usar. Un ticket de control de presión del mes pasado: 162/98 mmHg.'],
abdomen:['Mochila del colegio','Cuadernos, un táper con el almuerzo de ayer sin comer y una tira de <b>paracetamol 500 mg</b> a la que le faltan 2 pastillas. Ningún otro medicamento.'],
pulmon:['Cartera de la paciente','Una receta de hace 3 años por <b>quimioterapia</b> (terminada) con el sello de un instituto oncológico, y un blíster de <b>tramadol</b>. Una nota de su hija: «Mamá, no subas las escaleras sola».'],
neuro:['Mochila de la universidad','Laptop, apuntes y una cartilla de vacunas incompleta: no figura ninguna dosis contra el meningococo. Un mensaje impreso del comité de la residencia estudiantil: «se reportó un compañero hospitalizado la semana pasada».'],
metab:['Cartera de la paciente','Un glucómetro con las últimas lecturas «HI» y 412 mg/dL, una pluma de <b>insulina glargina</b> sin abrir desde hace 4 días y una pluma de <b>insulina rápida</b> vacía. Tiras reactivas de cetonas sin usar.'],
obst:['Bolso de maternidad','Ropita de bebé, su carné de control prenatal con las presiones de las últimas visitas: 118/76, 124/80 y, hace una semana, 138/88 con la anotación «edema +». Un frasco de <b>sulfato ferroso</b> y otro de <b>calcio</b>.'],
itu:['Cartera de la paciente','Un blíster de <b>anticonceptivos orales</b> y otro de <b>fenazopiridina</b> que compró sin receta hace 4 días. Un resultado de urocultivo de hace 8 meses: <i>E. coli</i> sensible a nitrofurantoína.'],
nac:['Bolso que trajo su hija','Su carné de vacunas: no tiene la vacuna antineumocócica ni la de la influenza de este año. Un frasco de <b>metformina</b> y un inhalador de rescate que casi no usa.'],
asma:['Mochila de la paciente','Un inhalador de <b>salbutamol</b> casi vacío (lo usó 8 veces desde la mañana) y otro de <b>budesonida</b> sin abrir. Guantes de limpieza y un frasco de lejía mezclado con detergente en una botella.'],
epoc:['Bolsa de tela del paciente','Dos cajetillas de cigarrillos, un inhalador de <b>tiotropio</b> y otro de <b>salbutamol</b>. Una receta de oxígeno domiciliario que nunca llegó a recoger y una radiografía antigua dentro de un sobre.'],
icc:['Cartera de la paciente','Un pastillero semanal: <b>furosemida 40 mg</b> sin tomar desde hace 5 días (anotado «me hace orinar mucho»), <b>enalapril</b> y <b>carvedilol</b>. Una bolsa de aceitunas y una sopa instantánea.'],
fa:['Maletín del paciente','<b>Metformina</b>, <b>enalapril</b> y un reloj inteligente que muestra la alerta «ritmo irregular» desde ayer a las 7:12. Ningún anticoagulante.'],
hiperk:['Bolsa que trajo su esposa','El carné de hemodiálisis con las fechas: la última sesión fue hace 5 días (lunes, miércoles y viernes; faltó dos veces). Un blíster de <b>losartán</b>, otro de <b>espironolactona</b> y una bolsa de plátanos.'],
tep:['Bolso de la paciente','El informe de alta de la cirugía de cadera de hace 10 días, con la indicación de <b>enoxaparina</b> por 30 días; la caja de jeringas está casi llena. Un blíster de <b>anticonceptivos orales</b>.'],
vesicula:['Cartera de la paciente','Un blíster de <b>hioscina</b> al que le faltan varias pastillas («para los cólicos de siempre») y una ecografía de hace 2 años con la nota «control con cirugía», nunca atendida.'],
pancreas:['Billetera y celular del paciente','Una pulsera de entrada a una fiesta de anoche y una boleta de una licorería. Un frasco de <b>omeprazol</b> que no toma.'],
hda:['Mochila del paciente','Un frasco grande de <b>ibuprofeno 400 mg</b> casi vacío, una caja de <b>aspirina 100 mg</b> y una receta de traumatología por «gonartrosis». No toma ningún protector gástrico.'],
acv:['Maletín del paciente','<b>Amlodipino</b>, <b>atorvastatina</b> y <b>warfarina</b> que dejó hace 3 semanas «porque le salían moretones». Una nota de su hijo con la hora exacta en que lo vio bien por última vez: 9:40 a. m.'],
dengue:['Mochila de viaje','Repelente casi vacío, boletos de bus de ida y vuelta a Satipo y un blíster de <b>ibuprofeno</b> que le recomendaron en la farmacia: tomó 4 pastillas. Ningún otro medicamento.'],
anemia:['Cartera de la paciente','Toallas higiénicas nocturnas en gran cantidad, un calendario menstrual con reglas de 8–9 días marcadas, y una caja de <b>sulfato ferroso</b> que dejó por el estreñimiento.'],
aortica:['Bolsa del paciente','Un frasco de <b>nitroglicerina sublingual</b> recién comprado, un blíster de <b>amlodipino</b> y una cita para «ecocardiograma» de hace 6 meses que nunca usó.'],
neumotorax:['Mochila del paciente','Una cajetilla de cigarrillos, un vaporizador y un carné de gimnasio. Ningún medicamento.'],
cirrosis:['Bolsa de tela del paciente','Una botella de aguardiente vacía, un frasco de <b>espironolactona</b> recetado hace un año y sin abrir, y una receta de <b>propranolol</b> nunca comprada.'],
hipoglu:['Bolso que trajo su esposa','El pastillero: <b>glibenclamida 5 mg</b> (2 veces al día) y <b>enalapril</b>. Un análisis de hace 2 meses con creatinina de 1,9 mg/dL. El desayuno de hoy, intacto, en un táper.'],
hipotiroid:['Cartera de la paciente','Una bufanda gruesa, laxantes de venta libre y un informe de hace 2 años de «tratamiento con yodo radiactivo» por un problema de tiroides anterior. No toma ningún medicamento.'],
cardio_iam_ant:['Cartera de la paciente','<b>Metformina</b>, <b>empagliflozina</b> y <b>losartán</b>. Un blíster de antiácidos que tomó dos veces en la última hora «porque pensé que era la gastritis».'],
bav:['Maletín del paciente','Un pastillero con <b>enalapril</b> y <b>atorvastatina</b>, sin otros medicamentos. Una nota de su nieta: «el abuelo se cayó dos veces esta semana, sin aviso, y se levantó solo al ratito».'],
hemiparesia_hip:['Bolso de deporte de la paciente','Ropa de gimnasio, una pesa y un blíster de <b>paracetamol</b> que no le hizo efecto. Un informe antiguo de una tía con «aneurisma cerebral».'],
tbc:['Mochila del paciente','Una caja de <b>amoxicilina</b> que tomó 7 días sin mejorar, un jarabe para la tos y una carta del centro de salud que le pide traer muestras de esputo, nunca llevada.'],
artritis:['Bolsa del paciente','<b>Hidroclorotiazida 25 mg</b> y <b>enalapril</b>, una boleta de una parrillada de ayer con varias cervezas, y un informe de hace un año con ácido úrico de 9,2 mg/dL.'],
hemorragia_pp:['Bolso de maternidad','Su carné prenatal: segundo parto, peso fetal estimado alto, polihidramnios en la última ecografía y anemia leve tratada con hierro. La hoja del parto: «trabajo de parto prolongado, 14 horas».']
};
ST.forEach(s=>{const b=PERT[s.id];if(b&&!s.hot.some(h=>h.a==='bolso')){const i=s.hot.findIndex(h=>h.fin);const h={a:'bolso',n:'Pertenencias · '+b[0],txt:b[1],pert:1};if(i>=0)s.hot.splice(i,0,h);else s.hot.push(h)}});
