<script>
{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const d=new Date();$('today').textContent=d.toLocaleDateString('es-PE',{weekday:'short',day:'numeric',month:'short',year:'numeric'});

const IC={
 cardio:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M5 12h3l2-3 2 6 2-3h5"/>',
 renal:'<path d="M15 4c-4 0-7 3.5-7 8s3 8 7 8c2.5 0 3.5-2 2.5-4-1-1.7-2.5-2.3-2.5-4s1.5-2.3 2.5-4C18.5 6 17.5 4 15 4z"/><path d="M9 12H5v6"/>',
 resp:'<path d="M12 3v8M12 11l-3 2M12 11l3 2"/><path d="M9 7C5 8 4 13 4 17c0 2 1.5 3 3 2.5S9 17 9 14V7zM15 7c4 1 5 6 5 10 0 2-1.5 3-3 2.5S15 17 15 14V7z"/>',
 neuro:'<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
 endo:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
 dig:'<path d="M9 3v4c0 2-3 3-3 7a6 6 0 0 0 6 6c3.5 0 6-2.5 6-6 0-3-2-4.5-4.5-4.5-2 0-2.5 1.5-2.5 3"/>',
 loc:'<path d="M8.5 7.5l8 8M7.5 8.5l8 8"/><circle cx="6" cy="8" r="2"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="18" r="2"/><circle cx="18" cy="16" r="2"/>',
 repro:'<circle cx="10" cy="14" r="5"/><path d="M14 10l6-6M15 4h5v5"/>',
 inf:'<rect x="6" y="8" width="12" height="8" rx="4"/><path d="M6 12H3M18 12h3M9 8L7 5M15 8l2-3M9 16l-2 3M15 16l2 3"/>',
 fd:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1"/>',
 fc:'<path d="M4 18c3 0 3-6 6-6s3 6 6 6 3-12 4-12"/><path d="M4 20h16"/>',
 sna:'<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7.5 7.5L11 16.5M16.5 7.5L13 16.5M8 6h8"/>',
 int:'<path d="M4 8h12l-3-3M20 16H8l3 3"/>',
 ram:'<path d="M12 4L2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>',
 esp:'<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20c0-3 2.5-6 5-6s5 3 5 6M14 20c0-2 1.5-4 3-4s3 2 3 4"/>'};
const LAYERS=['Anatomía','Semiología','Fisiopatología','Fármacos','Imágenes'];
const LAYER_TXT={
 'Anatomía':'Estructura real: órganos, vasos, células y receptores, con sus relaciones.',
 'Semiología':'Signos y síntomas, examen físico y hallazgos clave. Toca para abrir Semiología.',
 'Fisiopatología':'La cadena del daño, misión por misión. Toca para abrir las misiones de este sistema.',
 'Fármacos':'Dónde actúa cada familia, en 3D y con su recorrido por el cuerpo. Toca para abrir.',
 'Imágenes':'Radiografía, eco, TC y endoscopía reales con anotaciones. Toca para abrir.'};
const SYS=[
 {id:'cardio',name:'Cardiovascular',views:[
   {name:'Corazón'},
   {name:'Circulación pulmonar',org:'cpulm',title:'Circulación pulmonar',desc:'Del ventrículo derecho al pulmón y de vuelta a la aurícula izquierda: tronco y arterias pulmonares (azul, sangre pobre en oxígeno) hasta las ramas segmentarias, y venas pulmonares (rojo, sangre oxigenada).'},
   {name:'Aorta y sus ramas',org:'aorta',title:'Aorta y sus ramas',desc:'Aorta ascendente, arco con los troncos supraaórticos, aorta torácica con las intercostales, y aorta abdominal con el tronco celíaco, mesentéricas, renales e ilíacas.'},
   {name:'Arterias del cuerpo',org:'arterias',title:'Arterias del cuerpo',desc:'Todo el árbol arterial sobre el esqueleto: acércate para seguir cada pulso, de la carótida a la pedia. En azul, las arterias pulmonares.'},
   {name:'Venas del cuerpo',org:'venas',title:'Venas del cuerpo',desc:'Cavas, yugulares, ácigos, venas superficiales del brazo y safenas. En morado, el sistema porta; en rojo, las venas pulmonares.'},
   {name:'Miembro inferior',org:'mi',title:'Vasos del miembro inferior',desc:'Femoral, poplítea, tibiales y pedia, con las venas profundas (azul oscuro), superficiales (celeste: safenas) y perforantes. Clave para TVP y enfermedad arterial periférica.'}],
  title:'Corazón y grandes vasos',kick:'Sistema cardiovascular',desc:'Corazón real reconstruido de un adulto. Gíralo, mira las coronarias y usa “Ver interior” para ver válvulas y músculos papilares.',meta:[['Vista','Anterior'],['Módulos','5 capas']],temas:['Hipertensión arterial','Insuficiencia cardiaca','Cardiopatía isquémica','Arritmias','Dislipidemia','Trombosis venosa y TEP','Valvulopatías'],drugs:['IECA','ARA II','Betabloqueantes','Calcioantagonistas','Tiazidas','Estatinas','Nitratos']},
 {id:'renal',name:'Renal',views:[{name:'Riñones y vía urinaria'},
   {name:'Vasos del riñón',org:'rvasc',title:'Vascularización del riñón',desc:'Riñón izquierdo real en vidrio: la arteria renal se divide en el hilio en una división anterior y otra posterior, y de ellas salen las ramas segmentarias (superior, anterior, inferior, posterior). Son arterias terminales: si se ocluye una, se infarta su segmento.'},
   {name:'Corte coronal',org:'rcorte',title:'Riñón: corte coronal',desc:'Esquema sobre el contorno real del riñón izquierdo: corteza y columnas renales, pirámides medulares con sus papilas, cálices menores y mayores, pelvis y seno renal, y las arterias interlobares, arcuatas e interlobulillares. Las papilas vierten la orina en los cálices menores.'}],
  title:'Riñón y vía urinaria',kick:'Sistema renal',desc:'Riñones reales con arteria y vena renal, uréteres y vejiga. Usa “Ver interior” para ver las ramas segmentarias que entran por el hilio.',meta:[['Vista','Anterior'],['Módulos','5 capas']],temas:['Enfermedad renal crónica','Lesión renal aguda','Infección urinaria','Litiasis renal','Síndrome nefrítico y nefrótico','Hiperpotasemia'],drugs:['Diuréticos de asa','Tiazidas','Ahorradores de K⁺','Inhibidores de AC']},
 {id:'resp',name:'Respiratorio',views:[{name:'Pulmones'},
   {name:'Bronquios por segmento',org:'bronq',title:'Árbol bronquial segmentario',desc:'Cada color es un segmento broncopulmonar (S1 a S10), con el mismo color a derecha e izquierda. A la izquierda el apical y el posterior forman el apicoposterior y la língula ocupa el lugar del lóbulo medio. Útil para localizar neumonías, atelectasias y drenaje postural.'},
   {name:'Laringe',org:'laringe',title:'Laringe',desc:'Cartílagos (tiroides, cricoides, aritenoides, corniculados), epiglotis, hioides, membranas y los músculos intrínsecos. Usa “Ver interior” para ver los ligamentos vocales. El ligamento cricotiroideo es el sitio de la cricotirotomía.'}],
  title:'Pulmones y vía aérea',kick:'Sistema respiratorio',desc:'Pulmones reales por lóbulos, laringe, tráquea y árbol bronquial. Usa “Ver interior” para seguir los bronquios hasta cada segmento.',meta:[['Vista','Anterior'],['Módulos','5 capas']],temas:['Asma','EPOC','Neumonía','Tuberculosis','Neumotórax'],drugs:['Agonistas β₂','Corticoides inhalados','Antimuscarínicos','Antituberculosos']},
 {id:'neuro',name:'Nervioso',views:[{name:'Encéfalo'},
   {name:'Cerebelo',org:'cereb',title:'Cerebelo y tronco encefálico',desc:'Cerebelo real en alta resolución con sus folias: vermis, hemisferios, amígdalas y flóculo (división en lóbulos aproximada), pedúnculos y 4.º ventrículo. Usa “Ver interior” para ver los núcleos profundos: dentado, interpuestos y fastigio.'},
   {name:'Médula espinal',org:'medula',title:'Médula espinal',desc:'Médula dentro del conducto vertebral real (C1–sacro): intumescencias, cono medular, cola de caballo, saco dural y los 31 pares de nervios espinales con sus raíces y ganglios. Acércate para ver cada nivel.'},
   {name:'Corte cervical (C6)',org:'mcorte',title:'Médula: corte cervical',desc:'Corte a nivel C6 dentro de la vértebra real: astas anterior y posterior, comisura gris, conducto ependimario, cordones, meninges (pia, aracnoides, duramadre), espacio subaracnoideo y epidural, raíces y ganglio. El asta lateral solo existe de T1 a L2.'},
   {name:'Corte torácico (T6)',org:'mcorte_t',title:'Médula: corte torácico',desc:'Médula torácica dentro de la vértebra T6 real: poca sustancia gris, astas delgadas y asta lateral (neuronas simpáticas preganglionares), con el tronco simpático y los ramos comunicantes. El ramo anterior es el nervio intercostal.'},
   {name:'Corte lumbar',org:'mcorte_l',title:'Médula: corte lumbar',desc:'Intumescencia lumbar a la altura de la vértebra T12 real: astas anteriores y posteriores grandes (miembro inferior), poca sustancia blanca y solo fascículo grácil. Los segmentos medulares quedan más arriba que su vértebra.'},
   {name:'Plexo braquial',org:'plexo',title:'Plexo braquial',desc:'Esquema trazado sobre la anatomía real: raíces C5–T1 que salen entre los escalenos anterior y medio, troncos superior, medio e inferior sobre la 1.ª costilla, divisiones detrás de la clavícula y cordones lateral (verde), posterior (naranja) y medial (azul) alrededor de la arteria axilar. Ramas: musculocutáneo, mediano (sus dos raíces forman una “M” delante de la arteria), cubital, radial y axilar; también el supraescapular, el torácico largo (escápula alada si se lesiona) y el frénico (C3–C5) sobre el escaleno anterior.'},
   {name:'Nervios del miembro superior',org:'nervios_msup',title:'Nervios del miembro superior',desc:'Esquema sobre huesos y arterias reales del brazo derecho. Mediano (morado): con la arteria braquial, entre las cabezas del pronador redondo y por el túnel carpiano a los dedos 1–3½. Cubital (azul): detrás del epicóndilo medial (“el hueso de la risa”) y por el canal de Guyon a los dedos 4½–5. Radial (naranja): da la vuelta por detrás del húmero en el canal de torsión (fractura de la diáfisis → mano caída), luego rama superficial y profunda (interósea posterior). Axilar: rodea el cuello quirúrgico (fractura o luxación de hombro).'}],title:'Encéfalo',kick:'Sistema nervioso',desc:'Encéfalo real coloreado por lóbulos. Usa “Ver interior” para ver tálamo, núcleos basales, sistema límbico y ventrículos.',meta:[['Vista','Lateral'],['Módulos','5 capas']],temas:['Accidente cerebrovascular','Epilepsia','Parkinson','Migraña','Enfermedad de Alzheimer'],drugs:['Antiepilépticos','Levodopa','Triptanes','Benzodiacepinas']},
 {id:'endo',name:'Endocrino',views:[{name:'Glándulas endocrinas'},
   {name:'Hipófisis e hipotálamo',org:'hipofisis',title:'Hipófisis e hipotálamo',desc:'La hipófisis, unida al hipotálamo por el tallo, justo debajo del quiasma óptico y entre las carótidas internas. Por eso un adenoma hipofisario da hemianopsia bitemporal.'},
   {name:'Tiroides y paratiroides',org:'tiroides',title:'Tiroides y paratiroides',desc:'Esquema apoyado sobre la laringe y la tráquea reales: lóbulos derecho e izquierdo, istmo sobre los anillos traqueales 2.º a 4.º, las cuatro paratiroides en la cara posterior y el nervio laríngeo recurrente en el surco traqueoesofágico (riesgo en la tiroidectomía). Usa “Ver interior” para ver la cara posterior.'}],
  title:'Glándulas endocrinas',kick:'Sistema endocrino',desc:'Hipófisis, hipotálamo, pineal, timo, suprarrenales, páncreas y testículos en su posición real. La tiroides (esquema) está en su propia vista.',meta:[['Vista','Anterior'],['Módulos','5 capas']],temas:['Diabetes mellitus tipo 2','Diabetes mellitus tipo 1','Cetoacidosis diabética','Hipotiroidismo','Hipertiroidismo','Cushing e insuficiencia suprarrenal'],drugs:['Metformina','Insulinas','Sulfonilureas','iSGLT2','Levotiroxina']},
 {id:'dig',name:'Digestivo',views:[{name:'Aparato digestivo'},
   {name:'Hígado por segmentos',org:'higado',title:'Hígado: segmentos de Couinaud',desc:'Los 8 segmentos reales, cada uno con su color. Las venas hepáticas corren entre los segmentos y las ramas de la porta, la arteria y el conducto biliar entran por su centro. Usa “Ver interior” para ver esos vasos.'},
   {name:'Páncreas, duodeno y vías biliares',org:'pancreas',title:'Páncreas, duodeno y vías biliares',desc:'Cabeza del páncreas en el marco duodenal, conducto pancreático, vesícula y conductos biliares, bazo, y la irrigación del tronco celíaco y la mesentérica superior, con la confluencia esplenoportal detrás del páncreas.'}],
  title:'Estómago, hígado e intestino',kick:'Sistema digestivo',desc:'Del esófago al recto, con el hígado por segmentos, vesícula, vías biliares, páncreas y bazo. Usa “Ver interior” para ver la vena porta y las vías biliares.',meta:[['Vista','Anterior'],['Módulos','5 capas']],temas:['Enfermedad ácido-péptica','Helicobacter pylori','Hepatitis','Cirrosis','Apendicitis aguda','Colecistitis aguda','Pancreatitis aguda','Hemorragia digestiva alta'],drugs:['IBP','Antagonistas H₂','Antieméticos','Laxantes']},
 {id:'loc',name:'Locomotor',views:[{name:'Esqueleto'},
   {name:'Músculos del cuerpo',org:'musculos',title:'Músculos del cuerpo',desc:'Los músculos superficiales reales, cada región con su color, sobre el esqueleto en gris: cuello, pectoral y serrato, oblicuo externo, trapecio y dorsales, deltoides, brazo y antebrazo, glúteos, muslo (cuádriceps, sartorio, aductores, isquiotibiales) y pierna (gemelos, sóleo, tibial anterior). Gíralo para ver la espalda.'},
   {name:'Hombro y manguito rotador',org:'hombro',title:'Hombro y manguito rotador',desc:'Hombro derecho real: los 4 músculos del manguito rotador (supraespinoso, infraespinoso, redondo menor y subescapular, cada uno con su color), deltoides, bíceps, tríceps, redondo mayor y coracobraquial sobre escápula, húmero y clavícula. Usa “Ver interior” para ver el manguito debajo del deltoides. El supraespinoso es el que más se rompe.'},
   {name:'Rodilla y pierna',org:'rodilla',title:'Rodilla y pierna',desc:'Miembro inferior izquierdo real: cuádriceps hasta la rótula, sartorio y grácil (pata de ganso), isquiotibiales, cintilla iliotibial, poplíteo, gemelos y sóleo hasta el tendón de Aquiles, y el compartimento anterior de la pierna. Usa “Ver interior” para ver fémur, rótula, tibia y peroné. BodyParts3D no trae meniscos ni ligamentos cruzados.'}],
  title:'Esqueleto',kick:'Aparato locomotor',desc:'Esqueleto real de un adulto, coloreado por regiones: cráneo, columna con sus discos, tórax con los cartílagos costales, miembros superiores, pelvis y miembros inferiores. Las otras vistas muestran los músculos, el hombro y la rodilla.',meta:[['Vista','Anterior'],['Módulos','4 vistas']],temas:['Artritis reumatoide','Gota','Lupus eritematoso sistémico','Osteoporosis'],drugs:['AINE','Colchicina','Metotrexato','Bisfosfonatos','Corticoides']},
 {id:'repro',name:'Reproductor',views:[{name:'Masculino'},
   {name:'Femenino (esquema)',org:'repro_f',title:'Aparato reproductor femenino',desc:'Esquema hecho con código sobre la pelvis real (BodyParts3D no trae estos órganos): útero en anteversoflexión entre la vejiga y el recto, con fondo, cuerpo y cuello; trompas con istmo, ampolla y fimbrias que abrazan el ovario; ovarios en la fosa ovárica; ligamentos redondo y ovárico; vagina; y arterias uterinas (cruzan por encima del uréter, “el agua pasa bajo el puente”) y ováricas. Usa “Ver interior” para ver la cavidad endometrial. El embarazo ectópico más común es en la ampolla.'}],title:'Aparato reproductor masculino',kick:'Aparato reproductor',desc:'Órganos reales en la pelvis: testículos con epidídimo, conductos deferentes que suben y rodean el uréter hasta las vesículas seminales, próstata bajo la vejiga atravesada por la uretra, cuerpos cavernosos y cuerpo esponjoso con el glande. BodyParts3D es un modelo masculino: el aparato femenino está en la vista siguiente, como esquema sobre la pelvis real.',meta:[['Vista','Anterior'],['Módulos','2 vistas']],temas:['Preeclampsia','Hemorragia posparto','Embarazo ectópico','Diabetes gestacional','Síndrome de ovario poliquístico','Cáncer de cuello uterino'],drugs:['Oxitocina','Misoprostol','Sulfato de magnesio','Letrozol','Inhibidores de la 5α-reductasa','Bloqueantes α₁']},
 {id:'inf',name:'Infecciones',title:'Bacteria y antimicrobianos',kick:'Enfermedades infecciosas',desc:'Bacilo gramnegativo (tipo E. coli) en corte: cada capa es el blanco de un antibiótico. Betalactámicos → PBP de la pared; aminoglucósidos y macrólidos → ribosoma; quinolonas → ADN girasa. Los plásmidos llevan la resistencia.',meta:[['Vista','Celular'],['Módulos','5 capas']],temas:['Neumonía adquirida en la comunidad','Infección urinaria','Sepsis','Infecciones de piel','Meningitis bacteriana','Dengue','Tuberculosis','Infección por VIH','Malaria'],drugs:['Betalactámicos','Macrólidos','Quinolonas','Aminoglucósidos']}
];
const PHARM=[
 {id:'fd',name:'Farmacodinámica',title:'Fármaco, receptor y señal',kick:'Farmacología general',desc:'Estructura real del receptor β2-adrenérgico unido a la proteína Gs, obtenida por cristalografía. Sigue la señal paso a paso.',temas:['Tipos de receptores','Agonistas y antagonistas','Curva dosis–respuesta','Potencia y eficacia'],drugs:['Salbutamol (agonista β2)','Adrenalina','Propranolol (antagonista)','Agonista parcial','Agonista inverso']},
 {id:'fc',name:'Farmacocinética',title:'El viaje del fármaco',kick:'Farmacología general',desc:'Absorción, distribución, metabolismo y excreción sobre el cuerpo.',temas:['Absorción y biodisponibilidad','Distribución y unión a proteínas','Metabolismo hepático (CYP450)','Excreción renal','Vida media'],drugs:['Vía oral','Vía IV','Profármacos','Inductores CYP','Inhibidores CYP']},
 {id:'sna',name:'Sistema nervioso autónomo',title:'Simpático y parasimpático',kick:'Farmacología general',desc:'Receptores α, β, nicotínicos y muscarínicos, órgano por órgano.',temas:['Agonistas adrenérgicos','Bloqueantes adrenérgicos','Colinérgicos','Anticolinérgicos'],drugs:['Adrenalina','Propranolol','Atropina','Neostigmina']},
 {id:'int',name:'Interacciones',title:'Cuando dos fármacos se cruzan',kick:'Farmacología general',desc:'Interacciones cinéticas y dinámicas que cambian el efecto.',temas:['Interacciones farmacocinéticas','Interacciones farmacodinámicas','Sinergia y antagonismo'],drugs:['Warfarina','Rifampicina','Ketoconazol']},
 {id:'ram',name:'Reacciones adversas',title:'Efectos no deseados',kick:'Farmacología general',desc:'Tipos de RAM, toxicidad y farmacovigilancia.',temas:['Clasificación de RAM','Hipersensibilidad','Toxicidad por dosis','Farmacovigilancia'],drugs:['Penicilinas','AINE','Aminoglucósidos']},
 {id:'esp',name:'Poblaciones especiales',title:'Ajustar la dosis a la persona',kick:'Farmacología general',desc:'Embarazo, niños, adulto mayor y falla renal o hepática.',temas:['Embarazo y lactancia','Pediatría','Adulto mayor','Insuficiencia renal y hepática'],drugs:['Ajuste por TFG','Categorías de riesgo']}
];

let seen=new Set();try{seen=new Set(JSON.parse(localStorage.getItem('atlas-seen')||'[]'))}catch(_){}
const seenIn=s=>s.temas.filter(t=>seen.has(t)).length;
let view=location.hash==='#farmacologia'?'farmacologia':'sistemas', cur=0, sub=0, subOf=-1, layer='Anatomía';
{const m=location.hash.match(/^#s-([a-z]+)(?:-(\d+))?$/);if(m){const i=SYS.findIndex(x=>x.id===m[1]);if(i>=0){cur=i;sub=Math.min(+(m[2]||0),(SYS[i].views||[0]).length-1);subOf='sistemas'+i}}}   // enlace directo: #s-<sistema>-<vista>

function renderUI(){
  const list=view==='sistemas'?SYS:PHARM, it=list[cur];
  if(subOf!==view+cur){sub=0;subOf=view+cur}const vw=view==='sistemas'&&it.views?it.views[sub]:null;
  $('tab-sistemas').setAttribute('aria-selected',view==='sistemas');
  $('tab-farmacologia').setAttribute('aria-selected',view==='farmacologia');
  $('rail').innerHTML=`<h3>${view==='sistemas'?'Sistemas':'Temas generales'}</h3>`+list.map((s,i)=>`<button data-i="${i}" aria-current="${i===cur}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[s.id]||''}</svg><span><b>${esc(s.name)}</b><small>${seenIn(s)} / ${s.temas.length} temas</small></span><span class="go">›</span></button>`).join('')+'<div class="keys"><span><kbd>↑↓</kbd>Elegir</span><span><kbd>Esc</kbd>Salir</span></div>';
  $('kicker').textContent=it.kick;$('title').textContent=vw&&vw.title||it.title;$('desc').textContent=vw&&vw.desc||it.desc;
  $('orgnav').hidden=!vw;if(vw){const n=it.views.length;$('orgdots').innerHTML=it.views.map((v,i)=>`<button data-s="${i}" aria-label="${esc(v.name)}" aria-current="${i===sub}"></button>`).join('');$('orgnext').textContent=it.views[(sub+1)%n].name}
  $('meta').innerHTML=(it.meta||[['Tema','General'],['Vista','Molecular']]).map(([k,v])=>`<div>${esc(k)}<b>${esc(v)}</b></div>`).join('');
  $('layer-sys').textContent=it.name;
  $('layers').innerHTML=LAYERS.map(l=>`<button aria-pressed="${l===layer}" data-l="${l}">${l}</button>`).join('');
  $('layer-txt').textContent=LAYER_TXT[layer];
  $('t-h').textContent=view==='sistemas'?'Temas del sistema':'Subtemas';
  $('d-h').textContent=view==='sistemas'?'Fármacos clave':'Ejemplos';
  const FIS={'Artritis reumatoide':'ar','Gota':'gota','Lupus eritematoso sistémico':'les','Osteoporosis':'op','Preeclampsia':'preec','Hemorragia posparto':'hpp','Embarazo ectópico':'ect','Diabetes gestacional':'dgest','Síndrome de ovario poliquístico':'sop','Cáncer de cuello uterino':'ccu','Cushing e insuficiencia suprarrenal':'supr','Hiperpotasemia':'hk','Cetoacidosis diabética':'cad','Hemorragia digestiva alta':'hda','Valvulopatías':'valv','Neumotórax':'ntx','Enfermedad de Alzheimer':'alz','Trombosis venosa y TEP':'tvp','Malaria':'mal','Infección por VIH':'vih','Pancreatitis aguda':'pan','Síndrome nefrítico y nefrótico':'glom','Apendicitis aguda':'apen','Colecistitis aguda':'cole','Meningitis bacteriana':'men','Dengue':'den','Hipertensión arterial':'hta','Insuficiencia cardiaca':'ic','Cardiopatía isquémica':'isq','Arritmias':'arr','Dislipidemia':'dlp','Enfermedad renal crónica':'erc','Lesión renal aguda':'lra','Infección urinaria':'itu','Litiasis renal':'lit','Asma':'asma','EPOC':'epoc','Neumonía':'nac','Neumonía adquirida en la comunidad':'nac','Tuberculosis':'tbc','Accidente cerebrovascular':'acv','Epilepsia':'epi','Parkinson':'park','Migraña':'mig','Diabetes mellitus tipo 2':'dm2','Diabetes mellitus tipo 1':'dm1','Hipotiroidismo':'hipo','Hipertiroidismo':'hiper','Enfermedad ácido-péptica':'eap','Helicobacter pylori':'hp','Hepatitis':'hep','Cirrosis':'cir','Sepsis':'sep','Infecciones de piel':'piel'};
  $('t-p').textContent=view==='sistemas'?'Toca una enfermedad para abrir su misión de fisiopatología.':'Toca un tema para marcarlo como visto.';
  $('temas').innerHTML=it.temas.map(t=>FIS[t]&&view==='sistemas'?`<li><a class="fis" href="fisiopatologia.html#${FIS[t]}" data-t="${esc(t)}" aria-pressed="${seen.has(t)}">${esc(t)}<span>▶</span></a></li>`:`<li><button data-t="${esc(t)}" aria-pressed="${seen.has(t)}">${esc(t)}</button></li>`).join('');
  const all=[...SYS,...PHARM].reduce((n,x)=>n+x.temas.length,0),k=seen.size;
  $('lv').textContent=1+Math.floor(k/5);$('xp-t').textContent=`Nivel ${1+Math.floor(k/5)} · ${k} de ${all} temas`;$('xp-b').style.width=(k/all*100).toFixed(1)+'%';
  const FL={loc:'inflamacion',repro:'endocrino',inf:'antimicro',cardio:'cardio',renal:'cardio',resp:'respiratorio',neuro:'snc',endo:'endocrino',dig:'digestivo',fd:'receptor',fc:'farmacocinetica',sna:'autonomo',int:'interacciones',ram:'ram',esp:'factores'},fl=FL[it.id];
  $('drugs').innerHTML=it.drugs.map(t=>`<span>${esc(t)}</span>`).join('')+(fl?`<a class="flink" href="farmacologia.html#${fl}">${view==='sistemas'?'Fármacos de este sistema':'Este tema en Farmacología'} →</a>`:'');
  if(window.setScene)setScene();
}
function setSub(i){const it=SYS[cur];if(!it.views)return;sub=(i+it.views.length)%it.views.length;renderUI();const c=document.querySelector('#stage canvas');if(c){c.classList.remove('swap');void c.offsetWidth;c.classList.add('swap')}}
$('b-next').onclick=()=>setSub(sub+1);
$('orgdots').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setSub(+b.dataset.s)});
$('rail').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cur=+b.dataset.i;renderUI()});
$('temas').addEventListener('click',e=>{const a=e.target.closest('a.fis');if(a){seen.add(a.dataset.t);try{localStorage.setItem('atlas-seen',JSON.stringify([...seen]))}catch(_){}return}const b=e.target.closest('button');if(!b)return;const t=b.dataset.t;seen.has(t)?seen.delete(t):seen.add(t);try{localStorage.setItem('atlas-seen',JSON.stringify([...seen]))}catch(_){}renderUI()});
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;const n=(view==='sistemas'?SYS:PHARM).length;if(e.key==='ArrowDown'){cur=(cur+1)%n;renderUI();e.preventDefault()}if(e.key==='ArrowUp'){cur=(cur-1+n)%n;renderUI();e.preventDefault()}});
$('layers').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const l=b.dataset.l,it=(view==='sistemas'?SYS:PHARM)[cur];
  const FL2={loc:'inflamacion',repro:'endocrino',cardio:'cardio',renal:'cardio',resp:'respiratorio',neuro:'snc',endo:'endocrino',dig:'metabolismo',inf:'farmacocinetica',fd:'receptor',fc:'farmacocinetica',sna:'autonomo',int:'interacciones',ram:'ram',esp:'factores'};
  const SEMG={loc:'semiologia.html#articular',cardio:'semiologia.html#precordio',resp:'semiologia.html#torax',dig:'semiologia.html#abdomen',renal:'semiologia.html#abdomen',neuro:'semiologia.html#reflejos',endo:'semiologia.html#cuello',inf:'signos.html#infecciones'},IMGG={loc:'imagenes.html#rx_huesos',repro:'imagenes.html#his_normal',cardio:'imagenes.html#cardio',endo:'imagenes.html#eco_tiroides',resp:'imagenes.html#normal',renal:'imagenes.html#eco_hidro',dig:'imagenes.html#tc_abd',neuro:'imagenes.html#tc_craneo',inf:'imagenes.html#covid'};
  const go2={'Semiología':view==='sistemas'&&SEMG[it.id]||'semiologia.html','Fisiopatología':'fisiopatologia.html'+(view==='sistemas'?'#m-'+(it.id==='repro'?'go':it.id):''),'Fármacos':'farmacologia.html#'+(FL2[it.id]||'receptor'),'Imágenes':view==='sistemas'&&IMGG[it.id]||'imagenes.html'}[l];
  if(go2){location.href=go2;return}layer=l;renderUI()});
function go(v){view=v;cur=0;try{history.replaceState(null,'','#'+v)}catch(_){location.hash=v}renderUI()}
$('tab-sistemas').onclick=()=>go('sistemas');
$('tab-farmacologia').onclick=()=>go('farmacologia');
addEventListener('hashchange',()=>{const v=location.hash==='#farmacologia'?'farmacologia':'sistemas';if(v!==view){view=v;cur=0;renderUI()}});
renderUI();

/* ---------- fondo de filamentos de luz ---------- */
if(!(window.atlasFondo&&atlasFondo($('bgfx')))){const cv=$('bgfx'),cx=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let W,H,P=[];
 const cols=['rgba(150,200,255,.7)','rgba(110,150,255,.6)','rgba(235,243,255,.8)','rgba(170,130,255,.55)'];
 function size(){W=cv.width=Math.round(innerWidth*1.12);H=cv.height=Math.round(innerHeight*1.12);cx.fillStyle='#070912';cx.fillRect(0,0,W,H);const n=innerWidth<760?380:900;P=Array.from({length:n},()=>spawn({}))}
 function spawn(p){p.x=Math.random()*W;p.y=Math.random()*H;p.l=60+Math.random()*220;p.c=cols[Math.random()*cols.length|0];p.w=Math.random()<.08?1.6:.7;return p}
 const ang=(x,y,t)=>Math.sin(x*.0019+t*.00008)*1.9+Math.cos(y*.0024-t*.00006)*1.7+Math.sin((x-y)*.0009)*1.3-.6;
 function step(t){cx.globalCompositeOperation='source-over';cx.fillStyle='rgba(7,9,18,.045)';cx.fillRect(0,0,W,H);cx.globalCompositeOperation='lighter';
  const B={};for(const p of P){const a=ang(p.x,p.y,t),nx=p.x+Math.cos(a)*1.7,ny=p.y+Math.sin(a)*1.7;(B[p.c+'|'+p.w]||(B[p.c+'|'+p.w]=[])).push(p.x,p.y,nx,ny);p.x=nx;p.y=ny;
   if(Math.random()<.0025){cx.fillStyle='rgba(255,205,120,.9)';cx.beginPath();cx.arc(p.x,p.y,1.4,0,7);cx.fill()}
   if(--p.l<0||p.x<0||p.y<0||p.x>W||p.y>H)spawn(p)}
  for(const k in B){const [c,w]=k.split('|'),L=B[k];cx.strokeStyle=c;cx.lineWidth=+w;cx.beginPath();for(let i=0;i<L.length;i+=4){cx.moveTo(L[i],L[i+1]);cx.lineTo(L[i+2],L[i+3])}cx.stroke()}}
 size();addEventListener('resize',()=>{clearTimeout(size.t);size.t=setTimeout(size,200)});
 if(still){for(let i=0;i<160;i++)step(i*16)}else{const loop=t=>{if(!document.body.classList.contains('focus'))step(t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
}

