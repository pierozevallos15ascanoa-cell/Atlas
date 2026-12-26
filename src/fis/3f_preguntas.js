
/* ---------- más preguntas por misión (pedido de Piero: «agrega muchas más preguntas para estudiar») ----------
   [enunciado, [correcta, distractor, distractor, distractor], 0, explicación]: las opciones se barajan al mostrarlas.
   Se suman a D[id].Q; el reto de cada misión toma 5 al azar, así cambia en cada intento. */
const QFX={
afe:[
 ['¿Qué valor de la capacidad total de fijación de hierro (TIBC) esperas en la anemia ferropénica?',['Aumentada','Disminuida','Normal siempre','Indetectable'],0,'El hígado fabrica más transferrina cuando faltan los depósitos: la TIBC sube y la saturación baja.'],
 ['Mujer de 32 años con anemia microcítica y ferritina baja. ¿Qué causa debes buscar primero?',['Pérdida menstrual abundante','Déficit de vitamina B12','Hemólisis autoinmune','Insuficiencia renal crónica'],0,'En la mujer en edad fértil la menstruación abundante es la causa más común; en el varón y la posmenopáusica, el sangrado digestivo.'],
 ['¿Qué signo de la uña es propio de la ferropenia crónica?',['Coiloniquia','Hipocratismo digital','Líneas de Beau','Uñas mitad y mitad'],0,'La uña se adelgaza y se curva hacia arriba por la falta de hierro en los tejidos.']],
ameg:[
 ['¿Qué hallazgo neurológico aparece en la falta de B12 y no en la de folato?',['Pérdida de la vibración y la posición','Temblor de reposo en una mano y un pie','Rigidez en rueda dentada en los brazos','Afasia de expresión con hemiparesia'],0,'La B12 se necesita para la mielina: se dañan los cordones posteriores y laterales (degeneración combinada subaguda).'],
 ['¿Qué anticuerpos apoyan el diagnóstico de anemia perniciosa?',['Anti-factor intrínseco','Anti-transglutaminasa','Anti-mitocondriales','Anti-músculo liso'],0,'Los anticuerpos contra el factor intrínseco (y contra la célula parietal) impiden absorber la B12 en el íleon.'],
 ['¿Por qué no se da ácido fólico solo a un paciente con déficit de B12?',['Corrige la anemia y deja avanzar la neuropatía','Empeora la anemia y desencadena una hemólisis','Bloquea la absorción intestinal del hierro oral','Produce una hiperpotasemia grave al iniciar'],0,'El folato rellena la vía del ADN pero no la de la mielina: la sangre mejora y la neuropatía sigue.']],
lla:[
 ['¿Qué hallazgo del frotis es típico de la leucemia mieloide aguda?',['Bastones de Auer','Células en canasta','Esferocitos','Dianocitos'],0,'Los bastones de Auer son gránulos azurófilos alineados en los mieloblastos.'],
 ['¿Qué leucemia aguda se asocia a coagulación intravascular diseminada al diagnóstico?',['Promielocítica (M3)','Linfoblástica B','Monoblástica (M5)','Eritroleucemia (M6)'],0,'Los gránulos del promielocito activan la coagulación; se trata con ácido transretinoico de urgencia.'],
 ['Niño de 4 años con palidez, petequias, dolor óseo y hepatoesplenomegalia. ¿Qué examen confirma el diagnóstico?',['Aspirado de médula ósea','Ecografía abdominal','Gota gruesa','Electroforesis de hemoglobina']  ,0,'El aspirado muestra ≥ 20 % de blastos y permite la inmunofenotipificación.']],
hta:[
 ['¿Qué daño de órgano blanco da un fondo de ojo con cruces arteriovenosos y arterias en hilo de cobre?',['Retinopatía hipertensiva','Retinopatía diabética proliferativa','Desprendimiento de retina','Oclusión de la arteria central']  ,0,'La presión alta engruesa la pared arteriolar: la arteria comprime la vena en los cruces.'],
 ['Joven de 25 años con HTA resistente e hipopotasemia espontánea. ¿Qué causa secundaria buscas primero?',['Hiperaldosteronismo primario','Hipotiroidismo primario autoinmune','Síndrome nefrótico por cambios mínimos','Insuficiencia aórtica crónica grave'],0,'La aldosterona retiene sodio y elimina potasio; se pide el cociente aldosterona/renina.'],
 ['¿Qué antihipertensivo prefieres en un hipertenso con diabetes y albuminuria?',['IECA o ARA II','Betabloqueador','Diurético de asa','Alfabloqueador'],0,'Bloquear la angiotensina II baja la presión dentro del glomérulo y reduce la albuminuria.']],
ic:[
 ['¿Qué péptido se eleva por estiramiento del ventrículo y ayuda al diagnóstico de IC?',['BNP o NT-proBNP','Troponina I','Procalcitonina','Mioglobina'],0,'El miocardio estirado libera BNP; un valor bajo hace poco probable la IC.'],
 ['¿Qué ruido cardiaco es típico de la IC con ventrículo dilatado?',['Tercer ruido (galope)','Chasquido de apertura','Clic mesosistólico','Desdoblamiento fijo del R2'],0,'El R3 se produce por la llegada rápida de sangre a un ventrículo dilatado y con volumen alto.'],
 ['¿Qué mecanismo explica el edema en la IC?',['Activación del SRAA con retención de sodio','Pérdida de albúmina por la orina','Obstrucción de los vasos linfáticos','Aumento de la permeabilidad capilar'],0,'El riñón percibe poco flujo, activa renina–angiotensina–aldosterona y retiene sal y agua.']],
isq:[
 ['ST elevado en DII, DIII y aVF. ¿Qué arteria está ocluida con más frecuencia?',['Coronaria derecha','Descendente anterior','Circunfleja','Tronco de la izquierda'],0,'La cara inferior la irriga la coronaria derecha en la mayoría de las personas.'],
 ['¿Qué marcador se eleva a las 3–4 horas y es el más específico de necrosis miocárdica?',['Troponina','CK total','Mioglobina','LDH'],0,'La troponina cardiaca es específica del miocardio y queda alta 7–10 días.'],
 ['En un IAM con ST elevado, ¿cuál es el tiempo puerta-balón ideal?',['Menos de 90 minutos','Menos de 6 horas','Menos de 24 horas','Menos de 12 horas'],0,'La angioplastia primaria debe hacerse en menos de 90 min (o fibrinólisis en menos de 30 si no hay hemodinamia).']],
arr:[
 ['FA de inicio hace 2 horas con hipotensión y dolor torácico. ¿Qué haces?',['Cardioversión eléctrica sincronizada','Digoxina por vía oral','Anticoagular y esperar 3 semanas','Amiodarona oral en dosis de carga'],0,'La FA con inestabilidad hemodinámica se cardiovierte de inmediato.'],
 ['¿Qué pulso es característico de la fibrilación auricular?',['Irregular sin ningún patrón','Regular y lento por bloqueo','Alternante, uno fuerte y uno débil','Bisferiens, con dos picos por latido'],0,'Los impulsos auriculares caóticos llegan al nodo AV al azar: el pulso no sigue ningún patrón.'],
 ['¿Qué anticoagulante oral NO necesita control con INR?',['Apixabán','Warfarina','Acenocumarol','Fenprocumón'],0,'Los anticoagulantes directos (apixabán, rivaroxabán, dabigatrán) tienen dosis fija sin INR.']],
tvp:[
 ['¿Qué hallazgo del ECG es el más frecuente en la tromboembolia pulmonar?',['Taquicardia sinusal','Patrón S1Q3T3','Bloqueo de rama izquierda','Ondas Q en V1–V4'],0,'El S1Q3T3 es clásico pero raro; lo más común es la taquicardia sinusal.'],
 ['¿Qué estudio confirma la TEP en un paciente estable?',['Angiotomografía pulmonar','Radiografía de tórax','Ecocardiograma transtorácico','Gasometría arterial'],0,'La angio-TC muestra el trombo en las arterias pulmonares.'],
 ['TEP con hipotensión persistente sin contraindicaciones. ¿Qué tratamiento das?',['Trombólisis sistémica','Solo heparina de bajo peso','Filtro de vena cava de inicio','Aspirina y observación'],0,'La TEP de alto riesgo (con shock) se tromboliza para destapar la arteria.']],
valv:[
 ['¿Qué pulso se palpa en la estenosis aórtica grave?',['Parvus et tardus','Saltón (en martillo de agua)','Bisferiens','Paradójico'],0,'La válvula estrecha deja pasar poca sangre y lenta: pulso pequeño y tardío.'],
 ['¿Qué causa la insuficiencia mitral aguda tras un infarto inferior?',['Rotura de un músculo papilar','Calcificación del anillo mitral','Fiebre reumática de inicio agudo','Prolapso de la válvula por Marfan'],0,'El músculo papilar posteromedial (irrigado por una sola arteria) puede romperse días después del IAM.'],
 ['¿Qué soplo se ausculta en la estenosis aórtica?',['Mesosistólico en foco aórtico','Holosistólico en el ápex','Diastólico en el borde esternal','Continuo infraclavicular'],0,'Es eyectivo, en crescendo-decrescendo, irradiado a las carótidas.']],
dlp:[
 ['¿Qué lipoproteína se mide como meta principal del tratamiento?',['LDL','HDL','VLDL','Quilomicrones'],0,'El colesterol LDL se relaciona directamente con la aterosclerosis; las metas se fijan según el riesgo.'],
 ['¿Qué complicación aguda produce un triglicérido mayor de 1000 mg/dL?',['Pancreatitis aguda','Infarto de miocardio','Colecistitis alitiásica','Trombosis venosa'],0,'Los triglicéridos muy altos se hidrolizan en el páncreas y lo inflaman.'],
 ['¿Qué efecto adverso de las estatinas obliga a medir la CPK si hay dolor muscular?',['Miopatía o rabdomiólisis','Hiperpotasemia grave','Agranulocitosis aguda','Hipotiroidismo primario'],0,'Las estatinas pueden dañar el músculo; con CPK > 10 veces el límite se suspenden.']],
erc:[
 ['¿Qué alteración ósea-mineral es típica de la ERC avanzada?',['Fósforo alto y calcio bajo','Fósforo bajo y calcio alto','Fósforo y calcio altos','Fósforo y calcio normales'],0,'El riñón no elimina fósforo ni activa la vitamina D: sube la PTH (hiperparatiroidismo secundario).'],
 ['¿Qué tamaño renal esperas en la ecografía de una ERC avanzada?',['Riñones pequeños y ecogénicos','Riñones grandes y lisos','Un riñón grande y uno ausente','Riñones normales siempre'],0,'La fibrosis encoge los riñones; excepciones: diabetes, poliquistosis y amiloidosis.'],
 ['¿Cuál es una indicación urgente de diálisis?',['Pericarditis urémica','Creatinina de 3 mg/dL','Anemia de 10 g/dL','Proteinuria de 2 g/día'],0,'Pericarditis, encefalopatía, hiperpotasemia o acidosis refractarias y sobrecarga de volumen son indicaciones urgentes.']],
lra:[
 ['¿Qué criterio KDIGO define una lesión renal aguda?',['Creatinina +0,3 mg/dL en 48 h','Creatinina mayor de 1,0 mg/dL','Urea mayor de 40 mg/dL en ayunas','Diuresis menor de 1 litro al día'],0,'También: creatinina 1,5 veces la basal en 7 días u orina < 0,5 mL/kg/h por 6 horas.'],
 ['¿Qué fármacos son nefrotóxicos y causan necrosis tubular?',['Aminoglucósidos','Betabloqueadores','Inhibidores de bomba','Benzodiacepinas'],0,'Gentamicina y amikacina se acumulan en el túbulo proximal; también el contraste yodado.'],
 ['Paciente con LRA prerrenal por vómitos. ¿Qué tratamiento corrige la causa?',['Hidratación con cristaloides','Furosemida en bolo intravenoso','Hemodiálisis urgente el primer día','Restricción estricta de líquidos'],0,'Si el riñón está sano, recuperar el volumen restablece el flujo renal.']],
hk:[
 ['¿Qué medida desplaza el potasio dentro de la célula en minutos?',['Insulina con glucosa','Gluconato de calcio','Resina de intercambio','Restricción de potasio'],0,'La insulina activa la Na⁺/K⁺-ATPasa; también los β2 agonistas y el bicarbonato.'],
 ['¿Qué causa de "hiperpotasemia" es falsa y debe descartarse?',['Hemólisis de la muestra','Insuficiencia renal aguda','Uso de espironolactona','Acidosis metabólica'],0,'Si los glóbulos rojos se rompen en el tubo liberan potasio: se repite la muestra.'],
 ['¿Qué ECG indica hiperpotasemia grave con riesgo de paro?',['QRS ancho con onda sinusoidal','Onda U prominente','QT largo con T plana','Bloqueo AV de primer grado'],0,'Primero T picudas, luego P aplanada, QRS ancho y patrón sinusoidal previo a la FV.']],
itu:[
 ['¿Qué tratamiento das a una mujer no embarazada con cistitis no complicada?',['Nitrofurantoína por 5 días','Ceftriaxona IV por 7 días','Amikacina IM por 10 días','Vancomicina oral por 14 días'],0,'Nitrofurantoína o fosfomicina son de primera línea; se evita la quinolona si hay alternativa.'],
 ['¿Qué hallazgo del sedimento orienta a pielonefritis?',['Cilindros leucocitarios','Cilindros hialinos aislados','Cristales de oxalato de calcio','Cilindros céreos anchos'],0,'Los cilindros de leucocitos se forman en el túbulo: la infección está en el riñón.'],
 ['¿Qué bacteria urinaria produce ureasa y cálculos de estruvita?',['Proteus mirabilis','Escherichia coli','Enterococcus faecalis','Staphylococcus saprophyticus'],0,'La ureasa alcaliniza la orina y precipita fosfato amónico magnésico (coraliformes).']],
glom:[
 ['¿Cuál es la causa más frecuente de síndrome nefrótico en niños?',['Enfermedad de cambios mínimos','Nefropatía por IgA','Glomeruloesclerosis diabética','Nefritis lúpica clase IV'],0,'Responde muy bien a corticoides; en el microscopio óptico el glomérulo se ve normal.'],
 ['¿Qué complemento esperas en la glomerulonefritis posestreptocócica?',['C3 bajo transitorio','C3 alto persistente','C4 muy elevado','C3 y C4 normales'],0,'Los inmunocomplejos consumen C3; se normaliza en 6–8 semanas.'],
 ['¿Qué complicación trombótica es propia del síndrome nefrótico?',['Trombosis de la vena renal','Infarto esplénico arterial','Embolia grasa','Trombosis portal por cirrosis'],0,'Se pierde antitrombina III por la orina y el hígado fabrica más factores: hipercoagulabilidad.']],
lit:[
 ['¿Qué cálculo es radiolúcido en la radiografía simple?',['Ácido úrico','Oxalato de calcio','Fosfato de calcio','Estruvita'],0,'El ácido úrico no se ve en la placa, pero sí en la TC sin contraste.'],
 ['¿Qué tamaño de cálculo ureteral suele expulsarse solo?',['Menor de 5 mm','Mayor de 10 mm','Entre 15 y 20 mm','Mayor de 2 cm'],0,'Los menores de 5 mm se eliminan en la mayoría; los de 5–10 mm se ayudan con tamsulosina.'],
 ['Cólico renal con fiebre y uropatía obstructiva. ¿Qué es lo urgente?',['Descomprimir la vía urinaria','Analgesia y esperar la expulsión','Litotricia extracorpórea inmediata','Solo antibiótico oral en casa'],0,'Un riñón obstruido e infectado puede llevar a sepsis: se drena y se dan antibióticos.']],
asma:[
 ['¿Qué hallazgo de la espirometría confirma asma?',['VEF1 que mejora ≥ 12 % con broncodilatador','VEF1/CVF normal antes y después del broncodilatador','Capacidad vital muy baja que no cambia','Difusión de monóxido de carbono muy disminuida'],0,'La obstrucción reversible (≥ 12 % y ≥ 200 mL) es la marca del asma.'],
 ['Según GINA, ¿qué tratamiento de rescate se prefiere en adultos?',['Budesonida-formoterol a demanda','Salbutamol solo a demanda siempre','Teofilina oral de liberación rápida','Montelukast oral cuando haya crisis'],0,'El corticoide inhalado con formoterol reduce las crisis graves frente al salbutamol solo.'],
 ['En una crisis asmática, ¿qué PaCO₂ es un signo de alarma?',['Normal o alta','Baja por hiperventilación','Muy baja con alcalosis','No se interpreta'],0,'Al inicio la PaCO₂ baja; si se normaliza o sube, el paciente se está agotando.']],
epoc:[
 ['¿Qué cifra de VEF1/CVF tras broncodilatador confirma obstrucción en la EPOC?',['Menor de 0,70','Mayor de 0,80','Igual a 1,0','Menor de 0,90'],0,'Un cociente < 0,70 después del broncodilatador indica obstrucción persistente.'],
 ['¿Qué intervención aumenta la supervivencia en la EPOC con hipoxemia crónica?',['Oxígeno más de 15 horas al día','Corticoide oral permanente en dosis baja','Antibiótico profiláctico todo el año','Mucolíticos diarios por vía oral'],0,'El oxígeno domiciliario largo prolonga la vida si la PaO₂ es ≤ 55 mmHg.'],
 ['¿Qué déficit genético da enfisema en jóvenes no fumadores?',['Alfa-1 antitripsina','Fibrosis quística','Discinesia ciliar','Déficit de IgA']  ,0,'Sin alfa-1 antitripsina la elastasa de los neutrófilos destruye las paredes alveolares.']],
nac:[
 ['¿Qué germen atípico causa neumonía en jóvenes con anemia hemolítica por crioaglutininas?',['Mycoplasma pneumoniae','Legionella pneumophila','Klebsiella pneumoniae','Haemophilus influenzae'],0,'Mycoplasma da cuadros leves con tos seca y a veces crioaglutininas.'],
 ['NAC en un adulto sano sin comorbilidades. ¿Tratamiento ambulatorio de elección?',['Amoxicilina en dosis altas','Ceftriaxona IV','Vancomicina con meropenem','Levofloxacino con amikacina'],0,'La amoxicilina cubre al neumococo; se agrega macrólido o se cambia según el riesgo.'],
 ['¿Qué germen sugiere una neumonía con esputo en "jalea de grosella" en un alcohólico?',['Klebsiella pneumoniae','Streptococcus pneumoniae','Chlamydia pneumoniae','Pneumocystis jirovecii'],0,'Klebsiella causa neumonía necrotizante del lóbulo superior en alcohólicos.']],
ntx:[
 ['¿Quién tiene más riesgo de neumotórax espontáneo primario?',['Varón joven, alto y delgado que fuma','Mujer obesa de 60 años','Niño con asma bien controlada','Anciano con insuficiencia cardiaca'],0,'Se rompen pequeñas bulas apicales; fumar aumenta mucho el riesgo.'],
 ['¿Qué ruido respiratorio esperas en el lado del neumotórax?',['Murmullo vesicular abolido','Crépitos finos en la base','Soplo tubario','Sibilancias espiratorias']  ,0,'El aire entre las pleuras aleja el pulmón de la pared: no se transmite el murmullo.'],
 ['¿Dónde se coloca la aguja de descompresión en el adulto según ATLS?',['5.º espacio, línea axilar media','1.er espacio, línea paraesternal izquierda','8.º espacio, línea escapular posterior','3.er espacio, línea axilar posterior baja'],0,'La pared es más delgada en el 4.º–5.º espacio axilar medio; el 2.º espacio medioclavicular es la alternativa clásica.']],
tbc:[
 ['¿Qué esquema se usa en la TB sensible en el Perú (fase intensiva)?',['HRZE: isoniazida, rifampicina, pirazinamida, etambutol','Isoniazida y rifampicina solamente durante 6 meses','Estreptomicina y etambutol diarios por 2 meses','Levofloxacino, linezolid y bedaquilina de inicio'],0,'2 meses con HRZE y luego 4 meses con HR (en el Perú, 3 veces por semana o diario según la norma).'],
 ['¿Qué efecto adverso de la isoniazida se previene con piridoxina?',['Neuropatía periférica','Neuritis óptica','Ototoxicidad','Orina color naranja'],0,'La isoniazida agota la vitamina B6; se da piridoxina en riesgo (diabéticos, gestantes, desnutridos).'],
 ['¿Qué prueba molecular detecta el bacilo y la resistencia a rifampicina en horas?',['Xpert MTB/RIF','Baciloscopía seriada','Cultivo en Löwenstein-Jensen','PPD (prueba de tuberculina)'],0,'Xpert amplifica ADN del bacilo y busca mutaciones del gen rpoB.']],
acv:[
 ['¿Qué arteria se afecta si hay hemiparesia con predominio en la pierna?',['Cerebral anterior','Cerebral media','Cerebral posterior','Basilar'],0,'La cerebral anterior irriga la cara medial del hemisferio, donde está representada la pierna.'],
 ['¿Qué presión no se debe superar antes de trombolisar con alteplasa?',['185/110 mmHg','220/120 mmHg','140/90 mmHg','160/100 mmHg'],0,'Si supera 185/110 se baja antes; tras la trombólisis se mantiene menor de 180/105.'],
 ['¿Qué examen pides para buscar el origen de un ACV embólico?',['Ecocardiograma y Holter','Electroencefalograma de 24 horas','Punción lumbar con citoquímico','Potenciales evocados visuales'],0,'Se buscan fibrilación auricular paroxística y trombos o fuentes cardiacas de émbolos.']],
epi:[
 ['¿Qué fármaco es de primera línea en el estado epiléptico?',['Benzodiacepina intravenosa','Fenitoína por vía oral','Carbamazepina por sonda','Propofol como primer paso'],0,'Se empieza con benzodiacepina; si sigue, se pasa a fenitoína, levetiracetam o valproato IV.'],
 ['Crisis con mirada fija de 10 segundos, varias veces al día, en una niña de 7 años. ¿Qué es?',['Crisis de ausencia','Crisis tónico-clónica','Crisis focal motora','Síncope vasovagal'],0,'El EEG muestra punta-onda a 3 Hz; se trata con etosuximida o valproato.'],
 ['¿Qué antiepiléptico empeora las ausencias y las mioclonías?',['Carbamazepina','Valproato','Levetiracetam','Lamotrigina'],0,'La carbamazepina y la fenitoína pueden agravar las epilepsias generalizadas de ausencias.']],
park:[
 ['¿Qué tríada motora define el parkinsonismo?',['Bradicinesia, rigidez y temblor','Ataxia, nistagmo y disartria','Paresia, espasticidad y Babinski','Corea, distonía y tics'],0,'La bradicinesia es obligatoria; se suman rigidez y/o temblor de reposo.'],
 ['¿Qué inclusión neuronal es típica del Parkinson?',['Cuerpos de Lewy','Ovillos neurofibrilares','Cuerpos de Pick','Cuerpos de Negri'],0,'Son agregados de alfa-sinucleína en las neuronas de la sustancia negra.'],
 ['¿Qué fármaco antiemético puede causar parkinsonismo?',['Metoclopramida','Ondansetrón','Dimenhidrinato','Domperidona'],0,'La metoclopramida bloquea receptores D2 en el cerebro; la domperidona casi no cruza la barrera.']],
alz:[
 ['¿Qué proteína forma las placas seniles?',['Beta-amiloide','Tau hiperfosforilada','Alfa-sinucleína','Proteína priónica'],0,'Las placas son extracelulares de beta-amiloide; los ovillos son de tau, dentro de la neurona.'],
 ['¿Qué fármaco se agrega en el Alzheimer moderado a grave?',['Memantina','Levodopa','Haloperidol','Pramipexol'],0,'La memantina bloquea el receptor NMDA y reduce la excitotoxicidad por glutamato.'],
 ['¿Qué distingue al delirium de la demencia?',['Inicio brusco y atención fluctuante','Curso lento a lo largo de varios años','Memoria remota conservada al principio','Ausencia de una causa orgánica tratable'],0,'El delirium empieza en horas o días, fluctúa y tiene una causa médica tratable.']],
mig:[
 ['¿Qué característica es típica de la cefalea migrañosa?',['Pulsátil, unilateral y con fotofobia','Opresiva, bilateral y sin náuseas','En estallido, la peor de su vida','Periorbitaria con lagrimeo y ptosis'],0,'Dura 4–72 horas y empeora con la actividad física.'],
 ['¿Qué fármaco previene la migraña frecuente?',['Propranolol','Sumatriptán','Ergotamina','Ketorolaco'],0,'Propranolol, topiramato o amitriptilina se usan como profilaxis; el triptán es para la crisis.'],
 ['¿Qué signo de alarma en una cefalea obliga a pedir imagen?',['Inicio súbito después de los 50 años','Antecedente familiar de migraña con aura','Alivio de la cefalea con el sueño','Náuseas y fotofobia en todas las crisis'],0,'Inicio tardío, en estallido, con fiebre, déficit focal o papiledema exigen descartar causa secundaria.']],
dm2:[
 ['¿Qué glucosa en ayunas diagnostica diabetes?',['Mayor o igual a 126 mg/dL','Mayor o igual a 100 mg/dL','Mayor o igual a 110 mg/dL','Mayor o igual a 200 mg/dL'],0,'Se confirma con una segunda prueba; 200 o más es el corte de la glucosa al azar con síntomas o de la PTOG a las 2 horas.'],
 ['¿Qué efecto adverso es propio de los inhibidores de SGLT2?',['Infecciones genitales micóticas','Hipoglucemia frecuente','Aumento de peso','Edema por retención de sodio'],0,'La glucosa en la orina favorece la candidiasis genital.'],
 ['¿Cada cuánto se examina el fondo de ojo en un diabético tipo 2?',['Al diagnóstico y luego cada año','Solo cuando pierde la visión','Cada 5 años','A los 10 años del diagnóstico'],0,'En la DM2 la retinopatía puede existir al diagnóstico porque la enfermedad empezó antes.']],
cad:[
 ['¿Qué alteración ácido-base define la cetoacidosis?',['Acidosis metabólica con anión gap alto','Alcalosis metabólica hipoclorémica','Acidosis respiratoria aguda','Acidosis con anión gap normal'],0,'Los cetoácidos (β-hidroxibutirato y acetoacetato) son aniones no medidos.'],
 ['¿Cuándo se agrega dextrosa a los líquidos en la cetoacidosis?',['Cuando la glucosa baja a 200–250 mg/dL','Desde el primer minuto, junto con la insulina','Nunca, porque empeora la acidosis','Cuando el potasio sube por encima de 5 mEq/L'],0,'Se sigue con insulina para cerrar el anión gap y se da glucosa para no causar hipoglucemia.'],
 ['¿Qué diferencia al estado hiperosmolar de la cetoacidosis?',['Glucosa mayor de 600 sin mucha cetosis','Glucosa menor de 250 con muchas cetonas','pH menor de 7,0 con respiración de Kussmaul','Ocurre sobre todo en niños con DM1 nueva'],0,'En la DM2 queda algo de insulina que frena la cetogénesis; predomina la deshidratación.']],
dm1:[
 ['¿Qué anticuerpo apoya el diagnóstico de diabetes tipo 1?',['Anti-GAD','Anti-TPO','Anti-péptido citrulinado','Anti-ADN de doble cadena'],0,'Anti-GAD, anti-insulina, anti-IA2 y anti-ZnT8 indican autoinmunidad contra la célula β.'],
 ['¿Qué examen refleja la reserva de insulina propia?',['Péptido C','Hemoglobina glicada','Fructosamina','Glucosa en ayunas'],0,'El péptido C se libera junto con la insulina endógena; en la DM1 está bajo.'],
 ['Niño con DM1 tembloroso, sudoroso y confuso. Glucosa 45 mg/dL, consciente. ¿Qué das?',['15 g de glucosa por vía oral','Insulina rápida subcutánea','Glucagón intramuscular de entrada','Solución salina IV'],0,'Si traga, 15 g de azúcar y control en 15 min; glucagón si no puede tragar.']],
supr:[
 ['¿Qué prueba se usa para tamizar el síndrome de Cushing?',['Cortisol tras 1 mg de dexametasona','Cortisol a las 8 a. m. en una sola muestra','ACTH plasmática a cualquier hora del día','Aldosterona en orina de 24 horas'],0,'En la persona sana la dexametasona suprime el cortisol; en el Cushing no.'],
 ['¿Qué alteración electrolítica es típica de la enfermedad de Addison?',['Hiponatremia con hiperpotasemia','Hipernatremia con hipopotasemia','Hipercalcemia con hipofosfatemia','Hipomagnesemia aislada'],0,'Falta aldosterona: se pierde sodio y se retiene potasio.'],
 ['¿Qué signo cutáneo sugiere Cushing?',['Estrías violáceas anchas','Hiperpigmentación de pliegues','Vitíligo simétrico','Eritema en alas de mariposa'],0,'El exceso de cortisol adelgaza la piel; las estrías son anchas (> 1 cm) y oscuras.']],
hipo:[
 ['¿Qué anticuerpo es típico de la tiroiditis de Hashimoto?',['Anti-peroxidasa (anti-TPO)','Anti-receptor de TSH estimulante','Anti-músculo liso de alto título','Anti-ribonucleoproteína (anti-RNP)'],0,'Los anti-TPO marcan la autoinmunidad que destruye la glándula.'],
 ['¿Qué alteración del perfil lipídico produce el hipotiroidismo?',['Colesterol LDL alto','HDL muy alto','Triglicéridos muy bajos','LDL muy bajo'],0,'Hay menos receptores de LDL en el hígado; se corrige con levotiroxina.'],
 ['¿Qué cuadro grave del hipotiroidismo se trata en UCI?',['Coma mixedematoso','Tormenta tiroidea','Crisis addisoniana','Cetoacidosis diabética'],0,'Hipotermia, bradicardia y alteración de la conciencia; se da levotiroxina IV e hidrocortisona.']],
hiper:[
 ['¿Qué signo ocular es propio de la enfermedad de Graves?',['Exoftalmos','Ptosis palpebral','Miosis unilateral','Anisocoria fija'],0,'Los anticuerpos inflaman la grasa y los músculos de la órbita.'],
 ['¿Qué fármaco controla rápido las palpitaciones y el temblor del hipertiroidismo?',['Propranolol','Levotiroxina','Yodo radiactivo','Metformina'],0,'El betabloqueador alivia los síntomas adrenérgicos mientras actúa el antitiroideo.'],
 ['¿Cómo está la captación de yodo en la tiroiditis subaguda?',['Baja','Alta y difusa','Alta en un nódulo','Alta en varios nódulos'],0,'La glándula inflamada libera hormona guardada, pero no fabrica: la captación baja.']],
eap:[
 ['¿Qué complicación da dolor súbito en todo el abdomen y aire bajo el diafragma?',['Perforación de la úlcera','Hemorragia digestiva alta','Estenosis pilórica','Penetración al páncreas'],0,'El aire libre (neumoperitoneo) se ve en la radiografía de tórax de pie.'],
 ['¿Qué síntoma sugiere estenosis pilórica por úlcera crónica?',['Vómitos de comida de días anteriores','Diarrea acuosa abundante por la noche','Disfagia progresiva para los sólidos','Pirosis que calma al acostarse'],0,'La cicatriz estrecha el píloro; aparece saciedad precoz y vómitos de retención.'],
 ['¿Qué síndrome produce úlceras múltiples y diarrea por gastrina muy alta?',['Zollinger-Ellison','Mallory-Weiss','Boerhaave','Peutz-Jeghers'],0,'Un gastrinoma estimula una enorme secreción de ácido.']],
hp:[
 ['¿Qué prueba no invasiva detecta la infección activa por H. pylori?',['Test de aliento con urea','Serología IgG','Hemograma completo','Prueba de sangre oculta'],0,'El aliento y el antígeno en heces indican infección actual; la serología queda positiva años.'],
 ['¿Qué linfoma se asocia a H. pylori y puede remitir al erradicarlo?',['Linfoma MALT gástrico','Linfoma de Burkitt abdominal','Linfoma de Hodgkin clásico','Linfoma T cutáneo (micosis)'],0,'La estimulación crónica del tejido linfoide gástrico origina el MALT.'],
 ['¿Qué medicamento hay que suspender 2 semanas antes del test de aliento?',['Omeprazol','Paracetamol','Losartán','Metformina'],0,'Los IBP bajan la carga bacteriana y dan falsos negativos.']],
hep:[
 ['¿Qué anticuerpo indica inmunidad por vacuna contra la hepatitis B?',['Anti-HBs aislado','Anti-HBc IgM aislado','HBeAg con anti-HBe','HBsAg con anti-HBc'],0,'La vacuna solo tiene antígeno de superficie: produce anti-HBs sin anti-HBc.'],
 ['¿Qué hepatitis es más grave en embarazadas del tercer trimestre?',['Hepatitis E','Hepatitis A','Hepatitis C','Hepatitis D aislada'],0,'La hepatitis E puede causar insuficiencia hepática fulminante en la gestante.'],
 ['¿Qué virus necesita al de la hepatitis B para replicarse?',['Hepatitis D','Hepatitis A','Hepatitis E','Hepatitis C'],0,'El virus delta usa el HBsAg como envoltura; la vacuna de la B también protege de la D.']],
hda:[
 ['¿Qué escala estima el riesgo en la hemorragia digestiva alta antes de la endoscopía?',['Glasgow-Blatchford','Child-Pugh-Turcotte','Ranson a las 48 horas','Alvarado modificada'],0,'Usa urea, hemoglobina, presión, pulso y comorbilidades; un puntaje 0–1 permite alta precoz.'],
 ['¿Qué causa de HDA ocurre tras vómitos intensos por un desgarro de la mucosa?',['Síndrome de Mallory-Weiss','Lesión de Dieulafoy','Gastropatía portal','Esofagitis eosinofílica'],0,'El desgarro está en la unión esofagogástrica y suele cesar solo.'],
 ['¿En cuánto tiempo debe hacerse la endoscopía en una HDA no variceal estable?',['En las primeras 24 horas','En la primera semana','Después de 72 horas','Solo si vuelve a sangrar'],0,'La endoscopía precoz (< 24 h) permite tratar y estratificar el riesgo.']],
cir:[
 ['¿Qué hallazgo del líquido ascítico define peritonitis bacteriana espontánea?',['Neutrófilos ≥ 250/mm³','Proteínas mayores de 3 g/dL','Glucosa mayor de 100 mg/dL','Linfocitos mayores de 50 %'],0,'Se trata con cefalosporina de 3.ª generación y albúmina.'],
 ['¿Qué fármaco previene el primer sangrado de várices grandes?',['Propranolol o carvedilol','Omeprazol en dosis alta','Furosemida','Lactulosa'],0,'El betabloqueador no selectivo baja la presión portal; la ligadura es la alternativa.'],
 ['¿Qué examen se pide cada 6 meses para tamizar hepatocarcinoma en el cirrótico?',['Ecografía abdominal','Colonoscopía completa','Biopsia hepática percutánea','Endoscopía digestiva alta'],0,'La ecografía (con o sin alfafetoproteína) cada 6 meses detecta tumores pequeños.']],
apen:[
 ['¿Dónde se localiza el punto de McBurney?',['A un tercio de la EIAS en la línea ombligo–EIAS','En el punto medio entre el ombligo y el pubis','En el borde costal derecho, línea medioclavicular','En el cuadrante inferior izquierdo, sobre el sigma'],0,'Es la proyección habitual de la base del apéndice.'],
 ['¿Qué escala clínica estima la probabilidad de apendicitis?',['Alvarado','Ranson','Glasgow-Blatchford','Centor-McIsaac'],0,'Suma migración del dolor, anorexia, náuseas, McBurney, rebote, fiebre, leucocitosis y desviación.'],
 ['¿Qué es lo indicado en una apendicitis aguda no complicada en un adulto?',['Apendicectomía','Solo analgésicos y alta','Colonoscopía urgente','Esperar 72 horas']  ,0,'La apendicectomía (de preferencia laparoscópica) es el tratamiento estándar.']],
cole:[
 ['¿Qué dato de la ecografía apoya la colecistitis aguda?',['Pared engrosada y líquido perivesicular','Vesícula pequeña y contraída sin cálculos','Colédoco de 4 mm sin dilatación','Pólipo de 3 mm sin sombra acústica'],0,'Se suman cálculo impactado, Murphy ecográfico y pared mayor de 4 mm.'],
 ['¿Qué tríada define la colangitis aguda (Charcot)?',['Fiebre, ictericia y dolor en hipocondrio derecho','Fiebre, diarrea y dolor en la fosa iliaca derecha','Ictericia, prurito intenso y coluria sin fiebre','Vómitos, distensión abdominal y estreñimiento'],0,'Con hipotensión y confusión se completa la péntada de Reynolds.'],
 ['¿Cuándo se opera una colecistitis aguda en un paciente apto?',['Colecistectomía en la primera semana','Siempre después de 3 meses de enfriar','Solo si la vesícula llega a perforarse','Nunca, porque basta con el antibiótico'],0,'La cirugía precoz (idealmente < 72 h) reduce complicaciones y días de hospitalización.']],
pan:[
 ['¿Qué criterio diagnostica pancreatitis aguda?',['Lipasa mayor de 3 veces el límite','Lipasa mayor de 1,5 veces el límite','Amilasa urinaria normal en 24 horas','Bilirrubina total mayor de 2 mg/dL'],0,'Se necesitan 2 de 3: dolor típico, lipasa o amilasa ≥ 3 veces y hallazgos de imagen.'],
 ['¿Qué signo cutáneo indica pancreatitis hemorrágica?',['Equimosis en los flancos','Arañas vasculares en el tórax','Eritema palmar bilateral','Púrpura palpable en las piernas'],0,'La sangre retroperitoneal migra a los flancos (Grey Turner) o al ombligo (Cullen).'],
 ['¿Cuándo se inicia la dieta oral en la pancreatitis leve?',['Precozmente, cuando la tolere','Solo tras normalizar la lipasa','Después de 7 días de ayuno','Nunca antes de la TC'],0,'La nutrición precoz protege la barrera intestinal y acorta la estancia.']],
vih:[
 ['¿Qué esquema de inicio se usa en el Perú para el VIH?',['Tenofovir, lamivudina y dolutegravir','Zidovudina sola en dosis altas diarias','Efavirenz con nevirapina cada 12 horas','Lopinavir con ritonavir como único fármaco'],0,'TLD en una sola pastilla diaria es el esquema de primera línea.'],
 ['¿Qué infección oportunista da lesiones cerebrales con realce en anillo con CD4 < 100?',['Toxoplasmosis','Criptococosis','Leucoencefalopatía multifocal','Neurosífilis'],0,'Toxoplasma gondii forma abscesos múltiples; se trata con pirimetamina y sulfadiazina.'],
 ['¿Qué examen mide el éxito del tratamiento antirretroviral?',['Carga viral indetectable','Western blot negativo','Prueba rápida negativa','Hemograma normal'],0,'Indetectable = intransmisible; los CD4 suben más lento.']],
mal:[
 ['¿Qué examen es el estándar para el diagnóstico de malaria?',['Gota gruesa y frotis','Hemocultivo seriado','Prueba de Widal en suero','Serología IgG para Plasmodium'],0,'La gota gruesa detecta el parásito; el frotis identifica la especie.'],
 ['¿Qué especie de Plasmodium predomina en la Amazonía peruana?',['P. vivax','P. malariae','P. ovale','P. knowlesi'],0,'P. vivax es la más frecuente; P. falciparum causa los casos graves.'],
 ['¿Qué fármaco se usa en la malaria grave por P. falciparum?',['Artesunato IV','Cloroquina oral','Primaquina oral','Doxiciclina sola'],0,'El artesunato intravenoso reduce la mortalidad frente a la quinina.']],
sep:[
 ['¿Qué cifra de lactato apoya el diagnóstico de shock séptico?',['Mayor de 2 mmol/L con vasopresor','Mayor de 0,5 mmol/L sin vasopresor','Menor de 1 mmol/L tras los líquidos','Mayor de 10 mmol/L de forma obligatoria'],0,'Shock séptico: vasopresor para PAM ≥ 65 y lactato > 2 pese a líquidos adecuados.'],
 ['¿Cuánto cristaloide se da en la primera hora de la sepsis con hipotensión?',['30 mL/kg','5 mL/kg','100 mL/kg','No se dan líquidos'],0,'Luego se ajusta según la respuesta (presión, perfusión, lactato).'],
 ['¿Qué muestra se toma antes del antibiótico sin retrasarlo?',['Hemocultivos','Biopsia de médula','Punción lumbar siempre','Cultivo de heces'],0,'Dos hemocultivos antes del antibiótico, sin demorar su inicio más de una hora.']],
piel:[
 ['¿Qué germen causa con más frecuencia la erisipela?',['Streptococcus pyogenes','Staphylococcus epidermidis','Pseudomonas aeruginosa','Escherichia coli'],0,'El estreptococo del grupo A invade la dermis superficial y los linfáticos.'],
 ['¿Qué antibiótico oral usas en la celulitis no purulenta leve?',['Cefalexina','Metronidazol','Ciprofloxacino','Nitrofurantoína'],0,'Cubre estreptococo y estafilococo sensible a meticilina.'],
 ['¿Qué factor local predispone a celulitis de la pierna?',['Tiña o intertrigo entre los dedos','Uso de lentes de contacto blandas','Vacuna antitetánica reciente','Dieta alta en proteínas animales'],0,'Las fisuras entre los dedos son la puerta de entrada de las bacterias.']],
men:[
 ['¿Qué antibiótico empírico das a un adulto de 30 años con meningitis bacteriana?',['Ceftriaxona con vancomicina','Amoxicilina oral en dosis altas','Metronidazol intravenoso solo','Gentamicina sola intramuscular'],0,'Cubre neumococo resistente y meningococo; mayores de 50 años o inmunodeprimidos suman ampicilina por Listeria.'],
 ['¿Cuándo se pide TC antes de la punción lumbar?',['Déficit focal, convulsión o papiledema','Fiebre mayor de 38 °C desde el ingreso','Rigidez de nuca como único hallazgo','Cefalea intensa sin ningún otro dato'],0,'Si hay sospecha de masa o hipertensión endocraneana; no se retrasa el antibiótico.'],
 ['¿Qué germen causa meningitis en neonatos y ancianos y no lo cubre la ceftriaxona?',['Listeria monocytogenes','Neisseria meningitidis','Streptococcus pneumoniae','Haemophilus influenzae'],0,'Listeria es resistente a cefalosporinas: se agrega ampicilina.']],
den:[
 ['¿Qué signo de alarma del dengue obliga a hospitalizar?',['Dolor abdominal intenso y continuo','Fiebre de 39 °C en el primer día','Dolor retroocular con mialgias','Erupción pruriginosa en la convalecencia'],0,'Otros: vómitos persistentes, sangrado de mucosas, letargia, hepatomegalia y hematocrito que sube.'],
 ['¿En qué fase del dengue hay más riesgo de shock?',['Fase crítica, al bajar la fiebre','Primeras 24 horas de fiebre','Fase de recuperación tardía','Antes de que empiece la fiebre'],0,'Entre los días 3 y 7, al caer la fiebre, aumenta la fuga capilar.'],
 ['¿Qué prueba usas después del 5.º día de enfermedad?',['IgM contra dengue','Antígeno NS1','PCR en tiempo real','Prueba del torniquete sola'],0,'El NS1 y la PCR sirven en los primeros días; la IgM aparece después.']],
ar:[
 ['¿Qué anticuerpo es el más específico de la artritis reumatoide?',['Anti-CCP (péptido citrulinado)','Factor reumatoide IgM de título alto','Anticuerpos antinucleares positivos','Anti-Smith de alto título en suero'],0,'El factor reumatoide es sensible pero menos específico; el anti-CCP predice erosiones.'],
 ['¿Qué deformidad de los dedos es típica de la artritis reumatoide avanzada?',['Cuello de cisne','Nódulos de Heberden','Dedos en salchicha','Tofos en el pabellón']  ,0,'También en ojal y desviación cubital por daño de cápsulas y tendones.'],
 ['¿Qué examen se pide antes de iniciar metotrexato?',['Función hepática y hemograma','Densitometría ósea','Electromiografía','Ecocardiograma de esfuerzo'],0,'El metotrexato puede dañar hígado y médula; se da con ácido fólico.']],
gota:[
 ['¿Qué articulación se afecta en el primer ataque de gota con más frecuencia?',['Primera metatarsofalángica','Rodilla con derrame a tensión','Muñeca del lado dominante','Hombro con bursitis subacromial'],0,'La podagra es la forma más clásica de inicio.'],
 ['¿Qué fármaco calma rápido un ataque agudo de gota?',['Colchicina o un AINE','Alopurinol en dosis alta','Febuxostat de inicio','Probenecid'],0,'Los que bajan el ácido úrico no se inician en plena crisis sin cobertura antiinflamatoria.'],
 ['¿Qué diurético eleva el ácido úrico y puede precipitar gota?',['Hidroclorotiazida','Espironolactona','Acetazolamida','Manitol intravenoso'],0,'Las tiazidas y los de asa compiten con el urato por la secreción tubular.']],
les:[
 ['¿Qué anticuerpo es muy específico del lupus?',['Anti-Smith','Anti-Ro aislado','Anti-histonas','Anti-centrómero'],0,'El anti-Sm y el anti-ADN de doble cadena son específicos; el ANA es sensible.'],
 ['¿Qué lupus se asocia a anticuerpos anti-histona?',['Lupus inducido por fármacos','Lupus neonatal con bloqueo','Lupus discoide crónico','Nefritis lúpica proliferativa'],0,'Hidralazina, procainamida e isoniazida pueden inducirlo; mejora al suspender el fármaco.'],
 ['¿Qué anticuerpo materno causa bloqueo cardiaco congénito?',['Anti-Ro (SSA)','Anti-Smith','Anti-ADN de doble cadena','Anti-cardiolipina'],0,'Los anti-Ro cruzan la placenta y dañan el sistema de conducción fetal.']],
op:[
 ['¿Qué fractura es típica de la osteoporosis posmenopáusica?',['Aplastamiento vertebral','Fractura de la clavícula','Fractura del cráneo','Fractura de la rótula'],0,'También de cadera y radio distal (Colles) con traumas mínimos.'],
 ['¿Qué suplemento se recomienda junto al tratamiento de la osteoporosis?',['Calcio y vitamina D','Hierro y ácido fólico','Vitamina B12 y zinc','Potasio y magnesio'],0,'Sin calcio y vitamina D suficientes los fármacos funcionan peor.'],
 ['¿Qué efecto adverso raro tienen los bisfosfonatos de uso prolongado?',['Osteonecrosis de mandíbula','Hiperpotasemia persistente','Neuritis óptica bilateral','Fibrosis pulmonar progresiva'],0,'También fractura atípica de fémur; por eso se hacen pausas tras 3–5 años.']],
pti:[
 ['¿Qué hallazgo del hemograma define la PTI?',['Plaquetas bajas con el resto normal','Pancitopenia con blastos','Anemia hemolítica con esquistocitos','Leucocitosis con eosinofilia'],0,'Es una trombocitopenia aislada por anticuerpos contra las plaquetas.'],
 ['¿Qué tratamiento de primera línea das en una PTI del adulto con sangrado?',['Corticoides','Transfusión de plaquetas sola','Esplenectomía inmediata','Aspirina en dosis baja']  ,0,'Prednisona o dexametasona; la inmunoglobulina IV si se necesita subir rápido.'],
 ['¿Qué causa secundaria de trombocitopenia buscas en un adulto con PTI?',['VIH y hepatitis C','Hipotiroidismo y anemia','Diabetes y dislipidemia','Asma y rinitis'],0,'Se piden serologías de VIH y VHC, y en algunos casos H. pylori.']],
hemof:[
 ['¿Qué factor falta en la hemofilia A?',['Factor VIII','Factor IX','Factor de von Willebrand','Factor VII'],0,'La hemofilia B es por déficit de factor IX.'],
 ['¿Qué fármaco está contraindicado en un hemofílico con dolor?',['Aspirina','Paracetamol','Tramadol','Morfina'],0,'La aspirina inhibe las plaquetas y aumenta el sangrado.'],
 ['¿Cómo está el recuento de plaquetas en la hemofilia?',['Normal','Muy bajo','Muy alto','Ausente'],0,'Las plaquetas funcionan: falla la cascada de coagulación (TTPa largo).']],
preec:[
 ['¿Qué cifra de presión define preeclampsia con criterio de severidad?',['160/110 mmHg o más','140/90 mmHg aislada','130/80 mmHg','120/80 mmHg con edema'],0,'También son criterios: plaquetas < 100 000, creatinina alta, transaminasas el doble, edema pulmonar o síntomas neurológicos.'],
 ['¿Qué signo indica toxicidad por sulfato de magnesio?',['Pérdida del reflejo rotuliano','Hiperreflexia con clonus agotable','Taquicardia con fiebre y sudoración','Midriasis bilateral sin respuesta'],0,'Se vigilan reflejos, respiración y diuresis; el antídoto es el gluconato de calcio.'],
 ['¿Qué fármaco previene la preeclampsia en gestantes de alto riesgo?',['Aspirina en dosis baja','Enalapril en dosis baja','Atenolol de liberación lenta','Furosemida en dosis diaria'],0,'Se inicia entre las 12 y 16 semanas y se mantiene hasta las 36.']],
hpp:[
 ['¿Qué cifra define hemorragia posparto en un parto vaginal?',['500 mL o más','100 mL o más','250 mL o más','2 litros o más'],0,'En cesárea el corte es 1000 mL; también cuenta la pérdida con signos de hipovolemia.'],
 ['¿Qué es lo primero ante un útero blando tras el parto?',['Masaje uterino y oxitocina','Histerectomía inmediata','Antibiótico de amplio espectro','Legrado uterino'],0,'La atonía se trata con masaje bimanual y uterotónicos.'],
 ['¿Qué fármaco se da en las primeras 3 horas para reducir la muerte por HPP?',['Ácido tranexámico','Vitamina K','Heparina','Metilergonovina siempre'],0,'1 g IV en 10 minutos, repetible; reduce la mortalidad por sangrado.']],
ect:[
 ['¿Cuál es el mayor factor de riesgo de embarazo ectópico?',['Ectópico previo o daño tubárico','Ser el primer embarazo de la mujer','Uso de vitaminas prenatales con hierro','Edad menor de 20 años al concebir'],0,'También enfermedad pélvica inflamatoria, cirugía tubárica y fertilización asistida.'],
 ['¿Qué tríada clásica sugiere embarazo ectópico?',['Amenorrea, dolor pélvico y sangrado vaginal','Fiebre, disuria y dolor lumbar unilateral','Náuseas, vómitos y cefalea matutina intensa','Prurito vulvar, flujo blanco y dispareunia'],0,'Se confirma con β-hCG y ecografía transvaginal.'],
 ['Ectópico roto con hipotensión. ¿Qué haces?',['Cirugía de urgencia','Metotrexato intramuscular','Observación con β-hCG seriadas','Reposo y analgésicos'],0,'El sangrado intraabdominal con inestabilidad exige laparoscopía o laparotomía.']],
dgest:[
 ['¿Qué tratamiento inicial tiene la diabetes gestacional?',['Dieta y actividad física','Insulina desde el diagnóstico','Glibenclamida siempre','Inhibidores de SGLT2'],0,'Si no se logran las metas, se agrega insulina.'],
 ['¿Qué complicación neonatal es típica del hijo de madre diabética?',['Hipoglucemia al nacer','Hiperglucemia persistente','Anemia ferropénica','Hipotiroidismo congénito'],0,'El páncreas fetal produce mucha insulina y al cortar el cordón falta la glucosa materna.'],
 ['¿Qué se recomienda a la madre 4–12 semanas después del parto?',['PTOG de 75 g','Ningún control más','Insulina de por vida','Biopsia pancreática'],0,'Tiene alto riesgo de DM2: se reevalúa tras el parto y luego cada 1–3 años.']],
sop:[
 ['¿Qué hallazgo ecográfico es criterio de ovario poliquístico?',['20 o más folículos en un ovario','Un quiste simple de 3 cm','Endometrio de 4 mm','Un folículo dominante de 18 mm'],0,'O volumen ovárico mayor de 10 mL; no se usa en adolescentes cercanas a la menarquia.'],
 ['¿Qué tratamiento regula el ciclo y el hirsutismo si no busca embarazo?',['Anticonceptivos combinados','Letrozol en los días 3 a 7','Clomifeno en dosis alta continua','Oxitocina subcutánea semanal'],0,'Bajan los andrógenos libres y protegen el endometrio.'],
 ['¿Qué alteración metabólica se asocia al SOP?',['Resistencia a la insulina','Hipoglucemia crónica en ayunas','Hipercalcemia con cálculos','Hipotiroidismo de origen central'],0,'La insulina alta estimula los andrógenos ováricos; aumenta el riesgo de DM2.']],
ccu:[
 ['¿Qué tipos de VPH causan la mayoría de cánceres de cuello?',['16 y 18','6 y 11','1 y 2','31 y 33 solamente'],0,'Los tipos 6 y 11 causan verrugas genitales; 16 y 18 son los oncogénicos más frecuentes.'],
 ['¿Qué edad se prioriza para la vacuna contra el VPH en el Perú?',['Niñas y niños de 9 a 13 años','Mujeres mayores de 45 años','Solo mujeres embarazadas','Recién nacidos'],0,'La vacuna funciona mejor antes del inicio de la vida sexual.'],
 ['¿Qué examen se hace tras una inspección visual con ácido acético positiva?',['Colposcopía con biopsia','Mamografía bilateral de control','Ecografía renal y de vías urinarias','Resonancia magnética de cráneo'],0,'La colposcopía guía la biopsia; en "ver y tratar" se usa crioterapia directa.']],
bronq:[
 ['¿A qué edad es típica la bronquiolitis?',['Menores de 2 años','Entre 5 y 10 años','Adolescentes','Adultos jóvenes'],0,'El pico está entre los 2 y 6 meses.'],
 ['¿Qué tratamiento NO se recomienda de rutina en la bronquiolitis?',['Salbutamol nebulizado','Aspiración de secreciones nasales','Oxígeno si la saturación es baja','Hidratación adecuada'],0,'Broncodilatadores y corticoides no han mostrado beneficio; el manejo es de soporte.'],
 ['¿Qué dato obliga a hospitalizar a un lactante con bronquiolitis?',['Apneas o saturación baja','Rinorrea abundante','Tos seca nocturna','Fiebre de 38 °C un día'],0,'También dificultad respiratoria marcada y rechazo de la alimentación.']],
eda:[
 ['¿Qué plan corresponde a un niño letárgico que no puede beber?',['Plan C: hidratación intravenosa','Plan A: tratamiento en su casa','Plan B: sales orales en el centro','Solo zinc oral y observación en casa'],0,'La deshidratación grave se trata con lactato de Ringer o salina IV.'],
 ['¿Qué dato sugiere diarrea disentérica?',['Sangre en las heces','Heces acuosas abundantes','Vómitos aislados','Fiebre sin heces'],0,'La disentería (Shigella) se trata con antibiótico (azitromicina o ciprofloxacino).'],
 ['¿Qué alimentación se recomienda durante la diarrea en un lactante?',['Seguir con la lactancia materna','Suspender la lactancia por 48 horas','Solo agua hervida','Dar jugos azucarados'],0,'La lactancia mantiene la nutrición y acorta la enfermedad.']],
cfeb:[
 ['¿Qué edad es típica de las convulsiones febriles?',['Entre 6 meses y 5 años','En las primeras 4 semanas de vida','Entre los 8 y los 12 años de edad','En la adolescencia, tras la pubertad'],0,'Fuera de esa edad hay que buscar otra causa.'],
 ['¿Cuál es el pronóstico de la convulsión febril simple?',['Bueno, con bajo riesgo de epilepsia','Daño cerebral permanente en muchos casos','Epilepsia en la mayoría de los niños','Retraso del desarrollo en casi todos'],0,'El riesgo de epilepsia es solo algo mayor que en la población general.'],
 ['¿Qué dato obliga a descartar meningitis con punción lumbar en un lactante con convulsión y fiebre?',['Fontanela abombada o letargia que no cede','Antecedente familiar de convulsiones febriles','Fiebre de 38,5 °C medida en la axila','Convulsión generalizada de 1 minuto'],0,'También si recibió antibióticos o es menor de 12 meses sin vacunas completas.']],
shock:[
 ['¿Qué tipo de shock tiene presión venosa central baja y piel fría?',['Hipovolémico','Cardiogénico','Obstructivo por taponamiento','Neurogénico'],0,'Falta volumen: las venas están vacías y hay vasoconstricción periférica.'],
 ['¿Qué shock cursa con bradicardia e hipotensión tras una lesión medular alta?',['Neurogénico','Séptico','Hipovolémico','Anafiláctico'],0,'Se pierde el tono simpático: vasodilatación sin taquicardia compensadora.'],
 ['¿Qué índice de choque sugiere shock oculto?',['Mayor de 0,9','Menor de 0,5','Igual a 0,3','Menor de 0,1'],0,'Es la frecuencia cardiaca dividida entre la presión sistólica.']],
iha:[
 ['¿Qué examen refleja mejor la función de síntesis hepática en la IHA?',['Tiempo de protrombina (INR)','Fosfatasa alcalina','Gamma-glutamil transferasa','Amilasa'],0,'Los factores de coagulación tienen vida media corta: el INR sube pronto.'],
 ['¿Qué hongo silvestre causa insuficiencia hepática aguda?',['Amanita phalloides','Penicillium notatum','Candida albicans','Aspergillus niger'],0,'Las amatoxinas destruyen los hepatocitos; también hay que pensar en paracetamol y hepatitis.'],
 ['¿Qué tratamiento definitivo tiene la IHA grave que no mejora?',['Trasplante hepático','Lactulosa sola','Diálisis peritoneal','Interferón'],0,'Los criterios del King\'s College ayudan a decidir el trasplante.']],
eii:[
 ['¿Qué parte del tubo digestivo afecta siempre la colitis ulcerosa?',['El recto','El íleon terminal','El esófago','El estómago'],0,'Empieza en el recto y sube de forma continua; el Crohn puede afectar cualquier tramo y en parches.'],
 ['¿Qué complicación grave de la colitis ulcerosa da distensión del colon y toxicidad?',['Megacolon tóxico','Fístula enterovesical','Absceso perianal','Estenosis ileal'],0,'Colon > 6 cm con fiebre y taquicardia; puede perforarse.'],
 ['¿Qué anticuerpo es más frecuente en la colitis ulcerosa?',['p-ANCA','ASCA','Anti-transglutaminasa','Anti-mitocondriales'],0,'Los ASCA son más típicos de la enfermedad de Crohn.']]
};
Object.entries(QFX).forEach(([id,qs])=>{if(D[id])D[id].Q=(D[id].Q||[]).concat(qs)});
