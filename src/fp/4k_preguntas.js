
/* ---------- más preguntas por tema (pedido de Piero: «agrega muchas más preguntas para estudiar») ----------
   [enunciado, [correcta, distractores…], explicación]; la primera opción es la correcta y se barajan al mostrarlas. */
const QPX={
receptor:[
 ['¿Qué hace un agonista inverso sobre un receptor con actividad constitutiva?',['Reduce la actividad basal del receptor','Activa el receptor al máximo posible','Bloquea el receptor sin efecto propio','Aumenta el número de receptores libres'],'El agonista inverso estabiliza la forma inactiva: baja la actividad que el receptor tenía sin ligando.'],
 ['La naloxona revierte la morfina. ¿Qué tipo de antagonismo es?',['Competitivo en el mismo receptor','Fisiológico, en un receptor distinto','Químico, por unión directa al fármaco','No competitivo e irreversible'],'Compite por el receptor μ; con más agonista se supera, por eso a veces hay que repetirla.'],
 ['¿Qué significa que un fármaco tenga alta afinidad?',['Se une al receptor con poca dosis','Produce siempre el efecto máximo','Tiene una vida media muy larga','Se elimina sin cambios por el riñón'],'La afinidad mide qué tan fácilmente se une (constante de disociación baja); la eficacia es otra cosa.'],
 ['La protamina neutraliza la heparina uniéndose a ella. ¿Qué tipo de antagonismo es?',['Químico','Competitivo','Fisiológico','Farmacocinético'],'Forma un complejo inactivo con la heparina sin pasar por ningún receptor.']],
metabolismo:[
 ['¿Qué alimento inhibe el CYP3A4 intestinal y sube los niveles de algunos fármacos?',['Jugo de toronja','Leche entera de vaca','Pan integral tostado','Café pasado sin azúcar'],'La toronja inhibe el CYP3A4 de la pared intestinal: aumenta estatinas, bloqueadores de calcio y otros.'],
 ['¿Qué fármaco es un inductor enzimático potente del CYP450?',['Carbamazepina','Claritromicina','Ketoconazol','Cimetidina'],'Carbamazepina, fenitoína, rifampicina y fenobarbital inducen; los macrólidos y azoles inhiben.'],
 ['¿Por qué el recién nacido es más sensible al cloranfenicol?',['Su glucuronidación es inmadura','Tiene más albúmina en sangre','Su riñón filtra más que el adulto','Su estómago es más ácido'],'Sin glucuronidar, el fármaco se acumula y causa el síndrome del niño gris.'],
 ['¿Qué metabolito tóxico del paracetamol se neutraliza con glutatión?',['NAPQI','Morfina-6-glucurónido','Acetaldehído','Ácido fórmico'],'En sobredosis el glutatión se agota y el NAPQI necrosa el hepatocito; la N-acetilcisteína lo repone.']],
clinica:[
 ['¿Qué estudio da la evidencia más sólida sobre la eficacia de un fármaco?',['Ensayo clínico aleatorizado','Serie de casos clínicos','Estudio de casos y controles','Opinión de expertos'],'La aleatorización reparte por igual los factores de confusión entre los grupos.'],
 ['¿Qué mide la DE50 (dosis efectiva 50)?',['Dosis que da efecto en la mitad','Dosis que mata a la mitad de animales','Dosis máxima tolerada en voluntarios','Dosis que satura todos los receptores'],'El índice terapéutico es DL50 (o DT50) / DE50.'],
 ['¿Qué fármaco requiere medir niveles en sangre por su margen estrecho?',['Litio','Amoxicilina','Paracetamol','Omeprazol'],'Litio, digoxina, vancomicina, aminoglucósidos y fenitoína se monitorizan.'],
 ['¿En qué fase de un ensayo se compara el fármaco con el tratamiento estándar en miles de pacientes?',['Fase III','Fase I','Fase II','Fase IV (poscomercialización)'],'La fase III confirma eficacia y seguridad antes de la aprobación.']],
factores:[
 ['¿Por qué los ancianos tienen más efectos de las benzodiacepinas liposolubles?',['Más grasa corporal y t½ más larga','Menos receptores GABA en el cerebro','Absorción oral mucho más rápida','Más albúmina en la sangre'],'El volumen de distribución de los liposolubles aumenta y el metabolismo hepático baja.'],
 ['¿Qué ajuste necesita la mayoría de fármacos de eliminación renal en la ERC?',['Bajar la dosis o alargar el intervalo','Subir la dosis de carga al doble','Pasar siempre a la vía intravenosa','No necesitan ningún ajuste de dosis'],'Se calcula la depuración de creatinina y se ajusta según la ficha técnica.'],
 ['¿Qué antibiótico se evita en niños por dañar el cartílago de crecimiento en estudios animales?',['Ciprofloxacino','Amoxicilina','Azitromicina','Trimetoprima-sulfametoxazol'],'Las quinolonas se reservan en pediatría para situaciones sin alternativa.'],
 ['¿Qué antibiótico tiñe los dientes si se da en el embarazo o a menores de 8 años?',['Tetraciclina','Penicilina G','Eritromicina','Cefazolina'],'Se une al calcio de los dientes y huesos en formación.']],
farmacocinetica:[
 ['¿Qué fracción de la dosis queda tras 3 vidas medias?',['12,5 %','25 %','50 %','6,25 %'],'Cada t½ deja la mitad: 100 → 50 → 25 → 12,5 %.'],
 ['¿Qué parámetro determina la dosis de mantenimiento?',['La depuración (clearance)','El volumen de distribución','La constante de absorción','El pKa del fármaco'],'Dosis de mantenimiento = depuración × concentración deseada; la de carga depende del Vd.'],
 ['¿Qué fármacos atraviesan mejor la barrera hematoencefálica?',['Liposolubles y no ionizados','Hidrosolubles y muy ionizados','Unidos a proteínas grandes','Polares con carga positiva'],'La barrera tiene uniones estrechas: pasan los pequeños y liposolubles.'],
 ['¿Qué ocurre con la fracción libre de un fármaco si baja la albúmina?',['Aumenta','Disminuye','No cambia','Se vuelve cero'],'Con menos albúmina queda más fármaco libre, que es el activo (p. ej., fenitoína).']],
farmacodinamica:[
 ['¿Qué segundo mensajero produce la vía Gq?',['IP3 y diacilglicerol','AMP cíclico y PKA','GMP cíclico y PKG','Óxido nítrico y calcio'],'Gq activa la fosfolipasa C, que forma IP3 (libera calcio) y DAG (activa la PKC).'],
 ['¿Qué receptor es un canal iónico activado por ligando?',['GABA-A','Muscarínico M2','β1 adrenérgico','Receptor de estrógenos'],'GABA-A deja pasar cloro al unirse el GABA; los muscarínicos y β son acoplados a proteína G.'],
 ['¿Qué proteína G inhibe la adenilato ciclasa?',['Gi','Gs','Gq','G12'],'Gi (receptores α2, M2, μ) baja el AMPc.'],
 ['¿Qué tipo de receptor tiene el cortisol?',['Intracelular, regula genes','Canal de sodio de la membrana','Tirosina cinasa de la membrana','Acoplado a proteína Gs en la membrana'],'El complejo hormona-receptor entra al núcleo y cambia la expresión de genes.']],
interacciones:[
 ['¿Qué ocurre si se combina claritromicina con simvastatina?',['Riesgo de rabdomiólisis','Pérdida del efecto de la estatina','Hipoglucemia grave','Hiperpotasemia'],'La claritromicina inhibe el CYP3A4 y sube mucho la simvastatina.'],
 ['¿Qué combinación puede causar síndrome serotoninérgico?',['Tramadol con sertralina','Paracetamol con omeprazol','Amoxicilina con ibuprofeno','Losartán con metformina'],'Ambos aumentan la serotonina: agitación, hipertermia, clonus y diarrea.'],
 ['¿Qué combinación aumenta el riesgo de sangrado con warfarina?',['Warfarina con fluconazol','Warfarina con rifampicina','Warfarina con vitamina K','Warfarina con carbamazepina'],'El fluconazol inhibe el CYP2C9 que metaboliza la warfarina; los otros bajan su efecto.'],
 ['¿Qué combinación suma el riesgo de QT largo?',['Azitromicina con haloperidol','Paracetamol con metamizol','Amoxicilina con ácido clavulánico','Omeprazol con sucralfato'],'Ambos prolongan el QT y pueden causar torsades de pointes.']],
autonomo:[
 ['¿Qué fármaco se usa en el shock anafiláctico por su acción α1 y β?',['Adrenalina','Dobutamina','Fenilefrina','Isoproterenol'],'La adrenalina contrae vasos (α1), abre bronquios (β2) y estabiliza mastocitos.'],
 ['¿Qué receptor bloquea la tamsulosina para facilitar la micción?',['α1A','β3 vesical','M3 del detrusor','α2 presináptico'],'Relaja el músculo liso del cuello vesical y la próstata.'],
 ['¿Qué efecto produce la atropina en el corazón?',['Taquicardia','Bradicardia','Bloqueo AV','Asistolia'],'Bloquea los receptores M2 del nodo sinusal: predomina el simpático.'],
 ['¿Qué fármaco revierte la parálisis por rocuronio uniéndose a él?',['Sugammadex','Neostigmina','Atropina','Succinilcolina'],'Sugammadex encapsula el rocuronio; la neostigmina aumenta la acetilcolina.']],
snc:[
 ['¿Qué ISRS tiene la vida media más larga y menos síndrome de suspensión?',['Fluoxetina','Paroxetina','Sertralina','Escitalopram'],'La fluoxetina y su metabolito duran días; la paroxetina da más síntomas al suspender.'],
 ['¿Qué efecto adverso grave puede dar la clozapina?',['Agranulocitosis','Hiperpotasemia','Fibrosis pulmonar','Ototoxicidad'],'Se controla el recuento de neutrófilos durante el tratamiento.'],
 ['¿Qué cuadro produce un antipsicótico con fiebre, rigidez y CPK muy alta?',['Síndrome neuroléptico maligno','Síndrome serotoninérgico leve','Hipertermia maligna por calor','Síndrome anticolinérgico'],'Se suspende el fármaco y se da dantroleno o bromocriptina con soporte.'],
 ['¿Qué antiepiléptico produce hiperplasia gingival e hirsutismo?',['Fenitoína','Levetiracetam','Lamotrigina','Gabapentina'],'También da ataxia y nistagmo con niveles altos.']],
cardio:[
 ['¿Qué efecto adverso grave puede causar un IECA en la cara y la lengua?',['Angioedema','Hiperplasia gingival','Rubor facial','Acné quístico'],'Se debe a la bradicinina; contraindica volver a usar IECA.'],
 ['¿Qué signo sugiere intoxicación por digoxina?',['Visión amarilla y náuseas','Tos seca y angioedema','Edema maleolar y rubor','Hiperglucemia y poliuria'],'También arritmias; aumenta con hipopotasemia e insuficiencia renal.'],
 ['¿Qué fármaco reduce la mortalidad en la IC con FE reducida?',['Sacubitril-valsartán','Furosemida en dosis alta','Digoxina oral diaria','Amlodipino de 10 mg'],'Junto con betabloqueador, antagonista de aldosterona e iSGLT2 forma los 4 pilares.'],
 ['¿Qué antiagregante bloquea el receptor P2Y12?',['Clopidogrel','Aspirina','Abciximab','Dipiridamol'],'Clopidogrel, prasugrel y ticagrelor bloquean el receptor de ADP de la plaqueta.']],
inflamacion:[
 ['¿Qué AINE se prefiere por menor riesgo cardiovascular cuando se necesita uno?',['Naproxeno','Diclofenaco','Celecoxib en dosis alta','Ketorolaco prolongado'],'El naproxeno tiene el perfil cardiovascular más favorable entre los AINE.'],
 ['¿Qué efecto adverso renal pueden causar los AINE?',['Lesión renal aguda','Cálculos de ácido úrico','Diabetes insípida','Poliquistosis renal'],'Las prostaglandinas mantienen el flujo renal cuando hay poco volumen; los AINE lo cortan.'],
 ['¿Qué efecto adverso de los corticoides crónicos obliga a bajar la dosis de forma gradual?',['Insuficiencia suprarrenal','Hipoglucemia grave nocturna','Hiperpotasemia sostenida','Bradicardia sinusal marcada'],'El eje hipotálamo-hipófisis-suprarrenal queda suprimido.'],
 ['¿Qué vitamina se da junto al metotrexato para reducir efectos adversos?',['Ácido fólico','Vitamina C','Vitamina A','Vitamina B12 IM'],'El folato reduce la mucositis y la toxicidad hepática y medular.']],
endocrino:[
 ['¿Qué antidiabético se suspende antes de un contraste yodado si la función renal está baja?',['Metformina','Sitagliptina','Insulina glargina','Empagliflozina'],'La metformina acumulada puede causar acidosis láctica.'],
 ['¿Qué efecto adverso es típico de las tiazolidinedionas?',['Edema y aumento de peso','Hipoglucemia grave frecuente','Pancreatitis aguda necrotizante','Infección genital por cándida'],'La pioglitazona retiene líquido; se evita en la insuficiencia cardiaca.'],
 ['¿Qué insulina tiene acción basal de unas 24 horas?',['Glargina','Regular (cristalina)','Lispro','Aspart'],'Glargina y degludec son basales; lispro y aspart, ultrarrápidas.'],
 ['¿Qué efecto adverso tienen los análogos de GLP-1 al inicio?',['Náuseas','Hipoglucemia grave','Aumento de peso','Hiperpotasemia'],'Retrasan el vaciamiento gástrico; se sube la dosis de a poco.']],
vias:[
 ['¿Qué vía se usa en un paro cardiaco si no hay acceso venoso?',['Intraósea','Intramuscular','Subcutánea','Rectal'],'La médula ósea drena a la circulación tan rápido como una vena.'],
 ['¿Por qué la vía sublingual es útil para la nitroglicerina?',['Evita el primer paso hepático','Prolonga el efecto por días','Protege al fármaco del ácido','Reduce la cefalea que produce'],'La mucosa drena a la vena cava superior sin pasar por el hígado.'],
 ['¿Qué vía tiene absorción más lenta y sostenida para la insulina basal?',['Subcutánea','Intravenosa','Intramuscular','Inhalada'],'El tejido celular subcutáneo tiene menos flujo que el músculo.'],
 ['¿Qué ventaja tiene la vía transdérmica?',['Niveles estables por días','Efecto inmediato en segundos','Sirve para cualquier fármaco','Biodisponibilidad siempre total'],'Los parches (fentanilo, nitroglicerina, nicotina) liberan el fármaco de forma continua.']],
ram:[
 ['¿Qué tipo de reacción es la dermatitis de contacto por níquel?',['Hipersensibilidad tipo IV','Hipersensibilidad tipo I','Hipersensibilidad tipo II','Hipersensibilidad tipo III'],'Es retardada, mediada por linfocitos T (48–72 h).'],
 ['La anemia hemolítica por penicilina con Coombs positivo es hipersensibilidad tipo:',['II','I','III','IV'],'Los anticuerpos se unen al fármaco pegado en la membrana del glóbulo rojo.'],
 ['¿Qué antibiótico produce el síndrome del hombre rojo si se infunde rápido?',['Vancomicina','Ceftriaxona','Gentamicina','Azitromicina'],'Libera histamina; se previene infundiendo en 1–2 horas.'],
 ['¿Qué gen se tamiza antes de dar abacavir para evitar hipersensibilidad?',['HLA-B*57:01','HLA-B27','HLA-DR4','HLA-A*31:01'],'Los portadores tienen alto riesgo de reacción grave.']],
toxicidad:[
 ['¿Cuál es el antídoto de la intoxicación por organofosforados?',['Atropina y pralidoxima','Naloxona y flumazenil','Fisostigmina y glucosa','Etanol y fomepizol'],'La atropina bloquea los muscarínicos; la pralidoxima reactiva la colinesterasa.'],
 ['¿Qué antídoto se usa en la sobredosis de warfarina con sangrado grave?',['Vitamina K y complejo protrombínico','Protamina en dosis altas por vía IV','Ácido tranexámico como única medida','Plaquetas y desmopresina en bolo'],'La vitamina K repone los factores; el complejo protrombínico actúa de inmediato.'],
 ['¿Qué hallazgo sugiere intoxicación por monóxido de carbono?',['Cefalea en varios de la misma casa','Miosis puntiforme y bradipnea','Midriasis con piel seca y caliente','Sialorrea, broncorrea y diarrea'],'La saturación del pulsioxímetro sale falsamente normal; se mide la carboxihemoglobina.'],
 ['¿Qué antídoto revierte la intoxicación por betabloqueadores refractaria a atropina?',['Glucagón','Flumazenil','Naloxona','Deferoxamina'],'El glucagón sube el AMPc del miocardio sin pasar por el receptor β.']],
drogas:[
 ['¿Qué signo es típico de la intoxicación por cocaína?',['Midriasis con hipertensión','Miosis con bradipnea','Bradicardia con hipotermia','Sialorrea con broncorrea'],'Es un cuadro simpaticomimético: taquicardia, hipertensión, hipertermia y agitación.'],
 ['¿Qué fármaco se evita en el dolor torácico por cocaína?',['Betabloqueador no selectivo','Benzodiacepina intravenosa','Aspirina masticada oral','Nitroglicerina sublingual'],'Dejaría la estimulación α sin oposición: más vasoconstricción coronaria.'],
 ['¿Qué fármaco sirve para mantener la abstinencia de opioides?',['Metadona','Naloxona','Flumazenil','Haloperidol'],'La metadona (o buprenorfina) evita la abstinencia y el craving.'],
 ['¿Qué benzodiacepina se prefiere en la abstinencia alcohólica con daño hepático?',['Lorazepam','Diazepam','Clordiazepóxido','Flurazepam'],'Lorazepam y oxazepam se glucuronidan sin metabolitos activos.']],
antimicro:[
 ['¿Qué efecto adverso es típico de los aminoglucósidos?',['Ototoxicidad y nefrotoxicidad','Rotura del tendón de Aquiles','Síndrome del hombre rojo','Hiperplasia gingival con hirsutismo'],'Se monitoriza la función renal y, en tratamientos largos, la audición.'],
 ['¿Qué antibiótico cubre anaerobios por debajo del diafragma?',['Metronidazol','Gentamicina','Aztreonam','Ceftriaxona sola'],'Metronidazol cubre Bacteroides fragilis y C. difficile.'],
 ['¿Qué antibiótico es de elección para la sífilis?',['Penicilina G benzatínica','Ciprofloxacino oral','Vancomicina intravenosa','Metronidazol oral'],'Treponema pallidum sigue siendo sensible a la penicilina.'],
 ['¿Qué antimicrobiano produce coloración naranja de la orina y las lágrimas?',['Rifampicina','Isoniazida','Etambutol','Pirazinamida'],'Es inofensivo, pero mancha los lentes de contacto.']],
digestivo:[
 ['¿Qué fármaco se usa para la encefalopatía hepática junto a la lactulosa?',['Rifaximina','Omeprazol','Loperamida','Metoclopramida'],'Antibiótico poco absorbible que reduce las bacterias productoras de amonio.'],
 ['¿Qué antiemético bloquea el receptor 5-HT3?',['Ondansetrón','Metoclopramida','Dimenhidrinato','Domperidona'],'Muy útil en las náuseas por quimioterapia.'],
 ['¿Qué antidiarreico está contraindicado en la diarrea con sangre y fiebre?',['Loperamida','Sales de rehidratación','Zinc','Racecadotrilo'],'Frenar el tránsito en una disentería favorece la invasión bacteriana.'],
 ['¿Qué laxante es osmótico y también se usa en la encefalopatía hepática?',['Lactulosa','Bisacodilo','Senósidos','Aceite mineral'],'Acidifica el colon y atrapa el amonio como amonio ionizado.']],
respiratorio:[
 ['¿Qué efecto adverso es típico de los β₂ agonistas inhalados en dosis altas?',['Temblor y taquicardia','Candidiasis oral','Boca seca y retención','Hiperpotasemia'],'Estimulan β₂ del músculo esquelético y algo de β₁ cardiaco.'],
 ['¿Qué efecto adverso local tiene el corticoide inhalado?',['Disfonía y candidiasis oral','Temblor fino y palpitaciones','Hipopotasemia marcada aguda','Glaucoma agudo de ángulo cerrado'],'Se previene enjuagando la boca y usando espaciador.'],
 ['¿Qué biológico se usa en el asma grave eosinofílica?',['Mepolizumab','Infliximab','Rituximab','Adalimumab'],'Bloquea la IL-5, que mantiene vivos a los eosinófilos.'],
 ['¿Qué antagonista de leucotrienos se usa en el asma?',['Montelukast','Zafirlukast inhalado','Omalizumab','Teofilina'],'Montelukast oral bloquea el receptor CysLT1.']],
abmapa:[
 ['¿Qué antibiótico cubre SARM por vía oral en infecciones de piel?',['Trimetoprima-sulfametoxazol','Amoxicilina-ácido clavulánico','Cefalexina en dosis alta','Penicilina V potásica oral'],'También doxiciclina o clindamicina según la sensibilidad local.'],
 ['¿Qué familia cubre Pseudomonas por vía intravenosa?',['Piperacilina-tazobactam','Ceftriaxona en dosis alta','Ampicilina-sulbactam','Cefazolina en infusión'],'También cefepima, ceftazidima, meropenem y aminoglucósidos.'],
 ['¿Qué antibiótico es de elección para Mycoplasma en adultos?',['Azitromicina','Cefalexina','Amoxicilina','Ceftriaxona'],'Mycoplasma no tiene pared: sirven macrólidos, doxiciclina o quinolonas.'],
 ['¿Qué antibiótico cubre Enterococcus faecalis sensible?',['Ampicilina','Ceftriaxona','Cefalexina','Aztreonam'],'Ninguna cefalosporina cubre enterococo.']]
};
Object.entries(QPX).forEach(([id,qs])=>{const t=TOPICS.find(x=>x.id===id);if(t)t.Q=(t.Q||[]).concat(qs)});
