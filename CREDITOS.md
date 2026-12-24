# Créditos y licencias

- **Corazón 3D** (`corazon.json`): BodyParts3D, © The Database Center for Life Science (DBCLS), licencia Creative Commons Atribución 4.0 (CC BY 4.0). https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
  Procesado a partir de la copia optimizada de https://github.com/ashemag/human-atlas (código bajo licencia MIT).
- **Riñón y vía urinaria, encéfalo, glándulas endocrinas y aparato digestivo** (`rinon.json`, `encefalo.json`, `endocrino.json`, `digestivo.json`), y vía aérea y vasos de `pulmones.json`: BodyParts3D 4.0, © The Database Center for Life Science (DBCLS), CC BY 4.0, procesado desde la misma copia de https://github.com/ashemag/human-atlas.
- **Pulmones** (los 5 lóbulos de `pulmones.json`): BodyParts3D 3.0, © The Database Center for Life Science (DBCLS), licencia Creative Commons Atribución-CompartirIgual 2.1 Japón (CC BY-SA 2.1 JP). Archivos STL del espejo https://github.com/Kevin-Mattheus-Moerman/BodyParts3D. Por la condición CompartirIgual, la geometría de los pulmones en `pulmones.json` se distribuye bajo esa misma licencia.
  Mitsuhashi N, Fujieda K, Tamura T, Kawamoto S, Takagi T, Okubo K. *BodyParts3D: 3D structure database for anatomical concepts.* Nucleic Acids Res. 2009;37:D782–D785.
- **Circulación pulmonar** (`circulacion_pulmonar.json`) y **aorta y sus ramas** (`aorta.json`): BodyParts3D 4.0, © DBCLS, CC BY 4.0 (misma copia de human-atlas); los pulmones de referencia de la circulación pulmonar son de BodyParts3D 3.0, © DBCLS, CC BY-SA 2.1 Japón.
- **Arterias del cuerpo, venas del cuerpo y miembro inferior** (`arterias.json`, `venas.json`, `miembro_inferior.json`): BodyParts3D 4.0, © DBCLS, CC BY 4.0.
- **Aparato locomotor y reproductor** (`esqueleto.json`, `musculos.json`, `hombro.json`, `rodilla.json`, `reproductor.json`): BodyParts3D 4.0, © DBCLS, CC BY 4.0 (misma copia de human-atlas), reducidos de resolución y coloreados por regiones. BodyParts3D es un modelo masculino: no incluye útero ni ovarios.
- **Plexo braquial y nervios del miembro superior** (`plexo_braquial.json`, `nervios_msup.json`, `scripts/construir_plexo.py`): los nervios son un **esquema original** trazado con código sobre estructuras reales (forámenes, escalenos, 1.ª costilla, clavícula, arterias, húmero, retináculo flexor, huesos de la mano) de BodyParts3D 4.0 (© DBCLS, CC BY 4.0), que no incluye nervios periféricos.
- **Plexo lumbosacro y nervios del miembro inferior** (`plexo_lumbosacro.json`, `nervios_mi.json`, `scripts/construir_nervios_mi.py`): nervios como **esquema original** trazado sobre huesos, psoas, piriforme y arterias reales de BodyParts3D 4.0 (© DBCLS, CC BY 4.0).
- **Aparato reproductor femenino** (`reproductor_f.json`, `scripts/construir_reproductor_f.py`): útero, trompas, ovarios, vagina, ligamentos y arterias uterinas y ováricas son un **esquema original** hecho con código; la pelvis, el sacro, la vejiga, el recto y las arterias ilíacas son de BodyParts3D 4.0 (© DBCLS, CC BY 4.0).
- **Cerebelo** (`cerebelo.json`): cerebelo de alta resolución de BodyParts3D 3.0 (© DBCLS, CC BY-SA 2.1 Japón), alineado al de la 4.0; tronco encefálico, 4.º ventrículo, tienda del cerebelo y arterias de BodyParts3D 4.0 (CC BY 4.0). La división en lóbulos, los pedúnculos y los núcleos profundos son un esquema original.
- **Médula espinal y cortes transversales** (`medula.json`, `medula_corte.json`, `medula_corte_t.json`, `medula_corte_l.json`): vértebras, discos, sacro, tronco encefálico y arterias vertebrales de BodyParts3D 4.0 (© DBCLS, CC BY 4.0). La médula, las meninges, las raíces, los ganglios, los nervios espinales y los vasos espinales son un esquema original trazado por el conducto vertebral calculado en esas vértebras (en el corte torácico también el tronco simpático).
- **Vistas extra de renal, respiratorio, endocrino y digestivo** (`rinon_vasos.json`, `bronquios.json`, `laringe.json`, `hipofisis.json`, `higado.json`, `pancreas_duodeno.json`): BodyParts3D 4.0, © DBCLS, CC BY 4.0; los pulmones de referencia de `bronquios.json` son de BodyParts3D 3.0 (CC BY-SA 2.1 Japón).
- **Corte coronal del riñón** (`rinon_corte.json`): contorno, mitad posterior del riñón, vasos renales y trayecto del uréter de BodyParts3D 4.0 (© DBCLS, CC BY 4.0). Corteza, pirámides, columnas, cálices, pelvis y vasos intrarrenales son un esquema original.
- **Tiroides y paratiroides** (`tiroides.json`): laringe, tráquea, esófago, carótidas, yugulares y arterias tiroideas inferiores de BodyParts3D 4.0 (© DBCLS, CC BY 4.0). La glándula tiroides, las paratiroides, el nervio laríngeo recurrente y la llegada de las arterias a la glándula son un esquema original apoyado sobre esa geometría (BodyParts3D no incluye la tiroides).
- **Bacteria en corte** (`bacteria.json`, sistema Infecciones): esquema original hecho con código (`scripts/construir_bacteria.py`), sin datos de terceros. Proporciones aproximadas de *E. coli*; el grosor de las capas está exagerado.
- **Semiología** (`semiologia.json`, `semiologia.html`): el cuerpo visible es la malla base de **MakeHuman** (recursos bajo CC0 1.0, https://github.com/makehumancommunity/makehuman), posada y ajustada por código a la piel real de BodyParts3D; piel de referencia, órganos, arterias, tendones y huesos de BodyParts3D 4.0 (© DBCLS, CC BY 4.0); lóbulos pulmonares de BodyParts3D 3.0 (© DBCLS, CC BY-SA 2.1 Japón). Los puntos de exploración, la proyección de órganos sobre la piel y las regiones del abdomen se calculan por código sobre esa anatomía; los textos son originales. Los sonidos sin la marca "real" se sintetizan en el navegador según la descripción de los libros de semiología.
- **Sonidos reales de Semiología** (carpeta `snd/`, recortados, filtrados y normalizados por `scripts/construir_sonidos.py`; todos de niños y adolescentes):
  - Ruidos cardiacos y soplos (`cor_apex`, `cor_base`, `soplo_holo`, `soplo_eyec`): **CirCor DigiScope Phonocardiogram Dataset** v1.0.3, PhysioNet, licencia Open Data Commons Attribution 1.0 (ODC-By), https://physionet.org/content/circor-heart-sound/1.0.3/ (registros 85136_MV, 84987_PV, 85261_TV y 85002_AV). Oliveira J, Renna F, Costa PD, Nogueira M, Oliveira C, Ferreira C, et al. *The CirCor DigiScope Dataset: From Murmur Detection to Murmur Classification.* IEEE J Biomed Health Inform. 2022;26(6):2524–2535. Goldberger A, et al. *PhysioBank, PhysioToolkit, and PhysioNet.* Circulation. 2000;101(23):e215–e220.
  - Ruidos respiratorios (`ves`, `crep_finos`, `crep_gruesos`, `sibilancias`, `roncus`, `estridor`): **SPRSound**, SJTU Paediatric Respiratory Sound Database, licencia CC BY 4.0, https://github.com/SJTU-YONGFU-RESEARCH-GRP/SPRSound. Zhang Q, Zhang J, Yuan J, Huang H, Zhang Y, Zhang B, et al. *SPRSound: Open-Source SJTU Paediatric Respiratory Sound Database.* IEEE Trans Biomed Circuits Syst. 2022;16(5):867–881.
- **Imágenes** (`imagenes.html`, carpeta `img/`): radiografías y tomografía reales, anonimizadas por la fuente, descargadas del **NCI Imaging Data Commons** (Fedorov A, et al. *National Cancer Institute Imaging Data Commons.* RadioGraphics. 2023;43(12):e230180) y procedentes de **The Cancer Imaging Archive** (Clark K, et al. *The Cancer Imaging Archive (TCIA).* J Digit Imaging. 2013;26(6):1045–1057). Colecciones:
  - Tórax normal y marcapasos: **TCGA-BLCA**, CC BY 3.0, https://doi.org/10.7937/K9/TCIA.2016.8LNG8XDR
  - Derrame pleural y cardiomegalia con DAI: **LIDC-IDRI**, CC BY 3.0, https://doi.org/10.7937/K9/TCIA.2015.LO9QL9SX (Armato SG III, et al. Med Phys. 2011;38:915–931)
  - Atelectasia: **ACRIN-NSCLC-FDG-PET** (ACRIN 6668), CC BY 3.0, https://doi.org/10.7937/TCIA.2019.30ILQFCL
  - Neumonía por COVID-19: **COVID-19-AR**, CC BY 4.0, https://doi.org/10.7937/TCIA.2020.PY71-5978
  - TC de tórax: **Mediastinal-Lymph-Node-SEG**, CC BY 4.0, https://doi.org/10.7937/QVAZ-JA09
  Cambios: recorte, ajuste de ventana, cambio de tamaño y conversión a JPG (`scripts/construir_imagenes.py`). Los rótulos, mediciones y textos son originales del atlas, con fines docentes; no son el informe radiológico de esos pacientes.
- **TC de abdomen, RM de cerebro y mamografía** (`img/tc_abd_*.jpg`, `img/tc_nodulo_*.jpg`, `img/tc_meta_*.jpg`, `img/rx_abdomen.jpg`, `img/rx_mieloma.jpg`, `img/rx_pelvis.jpg`, `img/rx_rodilla.jpg`, `img/tc_craneo_*.jpg`, `img/rm_gbm_*.jpg`, `img/mg_*.jpg`, `scripts/construir_imagenes2.py`): NCI Imaging Data Commons / TCIA. TC de abdomen: **C4KC-KiTS**, CC BY 3.0, https://doi.org/10.7937/TCIA.2019.IX49E8NX (Heller N, et al.). RM de cerebro: **UPENN-GBM**, CC BY 4.0, https://doi.org/10.7937/TCIA.709X-DN49 (Bakas S, et al. Sci Data. 2022;9:453). Mamografía: **CBIS-DDSM**, CC BY 3.0, https://doi.org/10.7937/K9/TCIA.2016.7O02S9CY (Lee RS, et al. Sci Data. 2017;4:170177). TC de tórax con nódulo: **Lung-PET-CT-Dx**, CC BY 4.0, https://doi.org/10.7937/TCIA.2020.NNC2-0461. TC de metástasis hepáticas: **Colorectal-Liver-Metastases**, CC BY 4.0, https://doi.org/10.7937/QXK2-QG03. TC trifásica del hígado con hepatocarcinoma (`img/tc_hcc_*.jpg`): **HCC-TACE-Seg**, CC BY 4.0, https://doi.org/10.7937/TCIA.5FNA-0924 (Moawad AW, et al.), paciente HCC_003. TC de columna, reconstrucción sagital (`img/tc_columna_sag.jpg`): **Spine-Mets-CT-SEG**, CC BY 4.0, https://doi.org/10.7937/KH36-DS04, paciente 13843; los niveles vertebrales salen de su segmentación. TC de cráneo sin contraste: **CMB-CRC**, CC BY 4.0, https://doi.org/10.7937/DJG7-GZ87. Radiografías de abdomen y de cráneo con mieloma: **CMB-MML** (Cancer Moonshot Biobank – Multiple Myeloma), CC BY 4.0, https://doi.org/10.7937/SZKB-SW39. Cambios: corte elegido, ventana o contraste, recorte y cambio de tamaño. Rótulos y textos originales.
- **Ecografías** (`img/eco_*.jpg`, `scripts/construir_eco_endo.py`): imágenes reales del NCI Imaging Data Commons / The Cancer Imaging Archive, colecciones del Cancer Moonshot Biobank, licencia CC BY 4.0: **CMB-CRC** (https://doi.org/10.7937/DJG7-GZ87; abdomen, eco-Doppler venoso y ecocardiograma), **CMB-LCA** (https://doi.org/10.7937/3CX3-S132; derrame pleural) y **CMB-MEL** (https://doi.org/10.7937/GWSP-WH72; tiroides). Datos anonimizados por la fuente. Aneurisma de aorta abdominal (`img/eco_aaa_*.jpg`): **CPTAC-STAD**, CC BY 4.0, https://doi.org/10.7937/JW9A-8K71. Vesícula biliar (`img/eco_vb_*.jpg`): **CPTAC-AML**, CC BY 4.0, https://doi.org/10.7937/tcia.2019.b6foe619.
- **Microscopía de médula ósea** (`img/mic_*.jpg`, `scripts/construir_medula.py`): campos de aspirados de médula ósea teñidos con May-Grünwald-Giemsa, con las células clasificadas por consenso de hematólogos, de la colección **BoneMarrowWSI-PediatricLeukemia** del NCI Imaging Data Commons, licencia CC BY 4.0, https://doi.org/10.5281/zenodo.14933087. Recortes de 1000 × 750 px a resolución completa; los rótulos se tradujeron al español.
- **Histología normal** (`img/his_*.jpg`): cortes con hematoxilina y eosina de tejidos de donantes del proyecto **GTEx** (Genotype-Tissue Expression), distribuidos por el NCI Imaging Data Commons, licencia CC BY 4.0, https://doi.org/10.5281/zenodo.11099099. Rótulos docentes puestos a mano.
- **Videos de endoscopía** (`vid/*.mp4`, `scripts/construir_videos.py`): videos etiquetados de **HyperKvasir** (misma cita y licencia CC BY 4.0, de https://osf.io/mh9sj): 21 videos (línea Z, retroflexión gástrica, papila de Vater/CPRE, úlcera gástrica sangrante con hemostasia, Barrett, cáncer de esófago, cáncer gástrico, ectasia vascular antral, ligadura de várices, pólipos gástricos, ciego, resección de pólipo con asa, inyección con colorante, clip en el tallo de un pólipo, colitis ulcerosa, cáncer colorrectal, parásitos, preparación mala y buena, prótesis de colon y anastomosis). Cambios hechos: recortados, recomprimidos, sin el audio original y, en algunos, tapado el recuadro del navegador del colonoscopio. Los subtítulos, la narración y las preguntas son textos originales de este atlas.
- **Endoscopías** (`img/endo_*.jpg`): **HyperKvasir**, licencia CC BY 4.0, descargadas del repositorio oficial en OSF (https://osf.io/mh9sj). Borgli H, Thambawita V, Smedsrud PH, Hicks S, Jha D, Eskeland SL, et al. *HyperKvasir, a comprehensive multi-class image and video dataset for gastrointestinal endoscopy.* Sci Data. 2020;7:283. https://doi.org/10.1038/s41597-020-00622-y. Cambio hecho: se tapó con negro el recuadro verde del navegador del colonoscopio (ScopeGuide) en algunas imágenes.
- **Corazón por dentro** (`corazon_interior.json`): cavidades de BodyParts3D 4.0 (© DBCLS, CC BY 4.0). El **sistema de conducción** es un esquema original, trazado por código sobre esa geometría real.
- **Receptor β2-adrenérgico–Gs** (`receptor.json`, `datos/3SN6.pdb`): PDB 3SN6. Rasmussen SG, DeVree BT, Zou Y, Kruse AC, Chung KY, Kobilka TS, et al. *Crystal structure of the β2 adrenergic receptor–Gs protein complex.* Nature. 2011;477:549–555. Datos del PDB bajo dominio público (CC0 1.0). Se excluyeron la lisozima T4 fusionada y el nanobody.
- **GDP, GTP y AMPc**: geometría generada con RDKit.
- **Fondo** (`fondo.jpg`) y diseño de la interfaz: originales, generados por código.
- **Three.js** (MIT), cargado desde jsDelivr.
- `referencias/`: imágenes de inspiración de estilo de terceros. **No forman parte del sitio y no deben publicarse.**

- **Videos reales de signos** (`vid/sg_*.webm`, en `signos.html`; se ven primero y los maniquíes 3D quedan en la esquina). Todos de material suplementario publicado con licencia **CC BY 4.0**, vía Figshare. Cambios: recortados a la maniobra, sin audio, recomprimidos (y en dedo-nariz, algo más de contraste).
  - `sg_clonus.webm`: Chung SJ y col. *Subcortical and brainstem hemiatrophy accompanied by iron deposition in a patient with hemiparkinsonism*. BMC Neurology, 2021. Additional file 1, https://doi.org/10.6084/m9.figshare.13710374.v1
  - `sg_cajon.webm`: Zhao GL, Lyu JY, Liu CQ, Wu JG y col. *A modified anterior drawer test for anterior cruciate ligament ruptures*. J Orthop Surg Res, 2021. Additional file 1, https://doi.org/10.6084/m9.figshare.14431571.v1
  - `sg_dedonariz.webm`: Pedroso JL, Pinto WBVR, Barsottini OGP, Oliveira ASB y col. *Should we investigate mitochondrial disorders in progressive adult-onset undetermined ataxias?* Cerebellum & Ataxias, 2020. Additional file 1, https://doi.org/10.6084/m9.figshare.12858831.v1

- **Videos de YouTube en signos** (incrustados con el reproductor oficial `youtube-nocookie`, no descargados ni modificados). Todos con licencia **Creative Commons Atribución (CC BY)**, filtro de YouTube confirmado a mano. Autor (canal) y video original:
  - Rigidez de nuca, Kernig y Brudzinski: «meningitis "clinical examination"», Omar Al-Qaysi, https://www.youtube.com/watch?v=Dtw2Zzjhdaw
  - Lasègue: «Straight Leg Raise Assessment», Coach Jon F, https://www.youtube.com/watch?v=OpH-_4ACrjk
  - Romberg: «How to Perform the Romberg Test», Nursing School Explained, https://www.youtube.com/watch?v=LdotzLj_69I
  - Rotuliano: «Patellar Reflex Assessment Demonstration», Nursing School Explained, https://www.youtube.com/watch?v=T1fFGXnXgH0
  - Murphy: «Murphy's Sign», Omar Al-Qaysi, https://www.youtube.com/watch?v=G6fUImZKNPA
  - Fóvea: «Pitting Edema», Ali Haider MD, https://www.youtube.com/watch?v=SqnKNhqHerU
  - Cajón anterior: «Lachman Test vs. Anterior Drawer Test for the Knee», Professional Seminars, https://www.youtube.com/watch?v=31ILRucGeQA
  - Patrick (FABER): «Faber Test», massageview, https://www.youtube.com/watch?v=GqxsMYkvVxA
  - Thomas: «The Modified Thomas Test», Physiopedia, https://www.youtube.com/watch?v=egcIQLotnFg
  - Phalen: «How to Perform Phalen's Test for Carpal Tunnel Syndrome», Professional Seminars, https://www.youtube.com/watch?v=YofkY_LsaEY
  - Tinel: «Wrist Nerve Compression: Clinical Tests That Reveal Carpal Tunnel», Professional Seminars, https://www.youtube.com/watch?v=NCXfFTW_s_I
  - Babinski: «Babinski Reflex Assessment Demonstration», Nursing School Explained, https://www.youtube.com/watch?v=Ltt0VS2Lyps
  - Rovsing, psoas y obturador: «P2 Advanced Maneuvers (a)», Practice of Medicine, https://www.youtube.com/watch?v=LFJabHDRndU
  - Signo de la ola y matidez cambiante: «Clinical Examination: Ascites transmitted thrill Shifting Dullness», Omar Al-Qaysi, https://www.youtube.com/watch?v=aM_pKUGPbxA
  - Lachman: «How to Perform the Lachman's Test for ACL Tears», Professional Seminars, https://www.youtube.com/watch?v=AdYjAgEA52o
  - McMurray: «How to do a McMurray's Test to Assess for Meniscal Tears», Professional Seminars, https://www.youtube.com/watch?v=quG5Qp-_UDE
  - Spurling: «Structural Evaluation of the Cervical Spine: Neck Compression-Rotation Test», 문영래 정형외과 병원, https://www.youtube.com/watch?v=3DP0ro1-CVE
  - Hoffmann: «Hoffman's Sign: A Simple Test for Upper Motor Neuron Lesions», Professional Seminars, https://www.youtube.com/watch?v=e1gMvOAGDv8
  - Hoffmann (2): «Hoffman's Test – Detecting Upper Motor Neurone Signs», Physiopedia, https://www.youtube.com/watch?v=3kj36UukWhE
  - Chvostek y Trousseau: «Hipocalcemia [Signo de Chvostek y Trousseau]», Signos y Síndromes en Medicina, https://www.youtube.com/watch?v=bW0em6i0i1E
  - Finkelstein: «How to perform the Finkelstein's Test for De Quervain's Tenosynovitis», Professional Seminars, https://www.youtube.com/watch?v=BmsGay2y7qk

## Farmacología (`farmacologia.html`)
Todas las escenas son esquemas originales dibujados con código para este atlas; los textos y preguntas son de elaboración propia. La bibliografía del curso (Goodman & Gilman, Velázquez, Katzung) se usó solo como guía de contenidos: no se reproducen textos ni figuras.

### Estructuras 3D de la página de Farmacología (Protein Data Bank, dominio público CC0)
- 3SN6 — Receptor β2-adrenérgico con Gs. Rasmussen et al., Nature 477:549 (2011).
- 2V0M — CYP3A4 con ketoconazol. Ekroos y Sjögren, PNAS 103:13682 (2006).
- 2BXD — Albúmina sérica humana con warfarina. Ghuman et al., J Mol Biol 353:38 (2005).
- 4EY7 — Acetilcolinesterasa humana con donepezilo. Cheung et al., J Med Chem 55:10282 (2012).
- 6HUP — Receptor GABA-A α1β3γ2 con diazepam y GABA. Masiulis et al., Nature 565:454 (2019).
- 1O86 — Enzima convertidora de angiotensina con lisinopril. Natesh et al., Nature 421:551 (2003).
- 3LN1 — COX-2 con celecoxib. Wang et al., Bioorg Med Chem Lett 20:7159 (2010).
- 2PRG — PPAR-γ con rosiglitazona y SRC-1. Nolte et al., Nature 395:137 (1998).
- 4XP4 — Transportador de dopamina de Drosophila con cocaína. Wang, Penmatsa y Gouaux, Nature 521:322 (2015).
- 8EF6 — Receptor opioide μ con morfina y Gi. Zhuang et al., Cell 185:4361 (2022).
- 6WV3 — VKOR humana con warfarina (solo la VKOR; se quitó la proteína fluorescente de fusión). Liu et al., Science 371:eabc5667 (2021).
- 3OCN — PBP3 de Pseudomonas aeruginosa con ceftazidima. Sainsbury et al., J Mol Biol 405:173 (2011).
- 2XCT — ADN girasa de S. aureus con ciprofloxacino y ADN. Bax et al., Nature 466:935 (2010).
- 6XG5 — Dihidrofolato reductasa de E. coli con trimetoprima y NADPH. Manna et al., Nat Commun 12:2949 (2021).
- 1BT5 — β-lactamasa TEM-1 con imipenem. Maveyraud et al., J Am Chem Soc 120:9748 (1998).
- 5YLU — bomba de protones gástrica (H⁺/K⁺-ATPasa) con vonoprazán. Abe et al., Nature 556:214 (2018).
- 1T05 — transcriptasa inversa del VIH-1 con tenofovir difosfato y ADN. Tuske et al., Nat Struct Mol Biol 11:469 (2004).
- 6CM4 — receptor D2 de dopamina con risperidona. Wang et al., Nature 555:269 (2018).
- 5I6X — transportador de serotonina humano con paroxetina. Coleman et al., Nature 532:334 (2016).
- 2W26 — factor Xa con rivaroxabán. Roehrig et al., J Med Chem 48:5900 (2005).
- 1HWK — HMG-CoA reductasa humana con atorvastatina. Istvan y Deisenhofer, Science 292:1160 (2001).
- 3GWS — receptor de hormona tiroidea β con T3. Nascimento et al., J Mol Biol 360:586 (2006).
- 1N5X — xantina oxidorreductasa bovina con febuxostat (TEI-6720). Okamoto et al., J Biol Chem 278:1848 (2003).
- 1ZW5 — farnesil-difosfato sintasa humana con ácido zoledrónico. Kavanagh et al., Proc Natl Acad Sci USA 103:7829 (2006).
- 2HU4 — neuraminidasa N1 con oseltamivir. Russell et al., Nature 443:45 (2006).
- 2KI5 — timidina cinasa del virus herpes simple 1 con aciclovir. Bennett et al., FEBS Lett 443:121 (1999).
- 4RET — Na⁺/K⁺-ATPasa con digoxina. Laursen et al., Proc Natl Acad Sci USA 112:1755 (2015).
- 8S9B — canal de sodio Nav1.7 humano con lacosamida. Wu et al., Nat Commun 14:3224 (2023).
- 1M2Z — Receptor de glucocorticoides humano con dexametasona y un péptido de TIF2. Bledsoe et al., Cell 110:93 (2002).
- 4DAJ — Receptor muscarínico M3 con tiotropio (sin la lisozima T4 de fusión). Kruse et al., Nature 482:552 (2012).
- 4ZUD — Receptor AT1 humano con olmesartán (sin la proteína BRIL de fusión). Zhang et al., J Biol Chem 290:29127 (2015).
- 8WE8 — Canal de calcio Cav1.2 humano con amlodipino (solo la subunidad α1). Gao et al., Cell 186:5363 (2023). https://doi.org/10.1016/j.cell.2023.10.007
- 4AMJ — Receptor β1-adrenérgico de pavo (estabilizado) con carvedilol. Warne et al., Structure 20:841 (2012).
- 8FHO — Cotransportador Na⁺-Cl⁻ (NCC) humano con politiazida. Fan et al., Nature 614:788 (2023).
- 5MWY — Receptor mineralocorticoide con eplerenona. Bamberg et al., PLoS One 13:e0193380 (2018).
- 6PXV — Receptor de insulina humano con insulina. Uchikawa et al., eLife 8:e48630 (2019).
- 7VSI — SGLT2–MAP17 humano con empagliflozina. Niu et al., Nature 601:280 (2022).
- 7KI0 — Receptor de GLP-1 con semaglutida y Gs (sin el nanobody). Zhang et al., Cell Rep 36:109374 (2021).
- 1X70 — DPP-4 humana con sitagliptina. Kim et al., J Med Chem 48:141 (2005).
- 6BAA — Canal KATP de la célula β (Kir6.2 + SUR1) con glibenclamida; se muestra 1 de las 4 SUR1. Martin et al., eLife 6:e31054 (2017).

**Recorrido del fármaco** (`recorrido.json`, modo "🚀 Recorrido" de `farmacologia.html`): piel de MakeHuman (CC0 1.0) y órganos y arterias de BodyParts3D 4.0 (© DBCLS, CC BY 4.0), tomados de `semiologia.json`; pulmones de BodyParts3D 3.0 (© DBCLS, CC BY-SA 2.1 Japón; esa geometría sigue bajo CC BY-SA 2.1 JP); cerebro y cerebelo de `encefalo.json` (BodyParts3D 4.0, CC BY 4.0), escalados y colocados dentro de la cabeza. Las mallas están simplificadas (`scripts/construir_recorrido.py`). Las rutas del fármaco por el cuerpo, el capilar, los glóbulos rojos, la albúmina, la membrana, el núcleo y el ADN son esquemas originales hechos con código. Las proteínas y la posición del fármaco en su bolsillo son las estructuras reales del PDB listadas arriba. Los datos de farmacocinética (unión a proteínas, biodisponibilidad, vida media, metabolismo) son valores de referencia aproximados redactados de forma original.

**Signos y maniobras** (`signos.html`): los maniquíes del médico y del paciente, la cama y las animaciones son esquemas originales hechos con código (Three.js). **Fisiopatología** (`fisiopatologia.html`) e **Infecciones**: textos y diagramas originales; la bibliografía solo sirvió de guía. La recomendación sobre metformina e iSGLT2/arGLP-1 sigue el consenso ADA/EASD 2026 sobre el manejo de la diabetes tipo 2.
