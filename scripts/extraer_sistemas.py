# Genera los modelos 3D de los sistemas (renal, respiratorio, nervioso, endocrino, digestivo)
# y las vistas extra del cardiovascular (circulación pulmonar, aorta y sus ramas)
# con el mismo método que extraer_corazon.py.
#
# Fuentes:
#  - BodyParts3D 4.0 (© DBCLS, CC BY 4.0), copia procesada de github.com/ashemag/human-atlas (código MIT).
#  - Pulmones: BodyParts3D 3.0 (© DBCLS, CC BY-SA 2.1 Japón), STL del espejo
#    github.com/Kevin-Mattheus-Moerman/BodyParts3D. La versión 4.0 de human-atlas no trae los lóbulos.
#    Se alinean al sistema de coordenadas de la 4.0 con el árbol bronquial (97 % de sus vértices
#    quedan dentro de los lóbulos con la transformación de abajo).
#
# Uso, desde la raíz del repo:
#   git clone --depth 1 https://github.com/ashemag/human-atlas /tmp/human-atlas
#   mkdir -p /tmp/bp3d && for id in 7333 7337 7370 7371 7383; do curl -sfo /tmp/bp3d/FMA$id.stl \
#     https://raw.githubusercontent.com/Kevin-Mattheus-Moerman/BodyParts3D/HEAD/assets/BodyParts3D_data/stl/FMA$id.stl; done
#   python scripts/extraer_sistemas.py /tmp/human-atlas /tmp/bp3d [renal resp neuro endo dig cpulm aorta]
#
# Cada JSON lleva sus mallas (posiciones uint16 cuantizadas, normales int8, índices uint16 o uint32
# con i32=true, en base64), el material de cada malla ("mat") y los rótulos ("anchors").
import sys,os,re,json,base64,numpy as np,trimesh
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HA=sys.argv[1] if len(sys.argv)>1 else '/tmp/human-atlas'
V3=sys.argv[2] if len(sys.argv)>2 else '/tmp/bp3d'
ONLY=sys.argv[3:]
SRC=os.path.join(HA,'public','models')
P=json.load(open(os.path.join(SRC,'atlas.json')))['parts'];bufs={}
def load(p):
    if p['chunk'] not in bufs: bufs[p['chunk']]=open(os.path.join(SRC,f"body-{p['chunk']}.bin"),'rb').read()
    b=bufs[p['chunk']];n=p['vertexCount']
    return (np.frombuffer(b,np.float32,n*3,p['positions']).reshape(-1,3).astype(np.float64),
            np.frombuffer(b,np.int16,n*3,p['normals']).reshape(-1,3).astype(np.float32)/32767,
            np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3))
def parts(rx,sysf=None): return [p for p in P if re.search(rx,p['name']) and (not sysf or p['system'] in sysf)]
def verts(rx,sysf=None):
    ps=parts(rx,sysf)
    if not ps: raise SystemExit('sin partes para '+rx)
    return np.vstack([load(p)[0] for p in ps])

# BodyParts3D 3.0 (mm, z arriba, -y adelante) -> 4.0 de human-atlas (m, y arriba, +z adelante)
V3_OFF=np.array([0.0036,0.062,-0.0987])
def v3mesh(fma):
    m=trimesh.load(os.path.join(V3,f'FMA{fma}.stl'));v=m.vertices/1000.
    return trimesh.Trimesh(np.c_[v[:,0],v[:,2],-v[:,1]]+V3_OFF,m.faces,process=True)

# ---------- definición de cada sistema ----------
# grupos: (malla, material, regex | ('v3',[FMA...]), sistemas permitidos, recorte, máx. vértices)
#   recorte: None = sin recorte; o (margen_x, margen_y, margen_z) alrededor del núcleo
# rótulos: (texto, regex de la parte, dirección hacia donde buscar el punto de la superficie)
F=(0,0,1)  # adelante
SYSTEMS={
 'renal':dict(out='rinon.json',
  core=r'^((Left|Right) kidney|Urinary bladder)$',
  groups=[
   ('rinones','rinon',r'^(Left|Right) kidney$',None,None,0),
   ('suprarrenales','suprarrenal',r'^(Left|Right) adrenal gland$',None,None,0),
   ('arterias_renales','arteria',r'(renal artery|suprarenal artery)',('arterial',),None,0),
   ('venas_renales','vena',r'^(Left|Right) (renal|suprarenal) vein$',None,None,0),
   ('aorta','arteria',r'^(Abdominal aorta|Descending aorta|(Left|Right) common iliac artery)$',('arterial',),(.02,.0,.03),0),
   ('cava','vena',r'^(Inferior vena cava|(Left|Right) common iliac vein)$',('venous',),(.02,.0,.03),0),
   ('ureteres','ureter',r'^(Left|Right) ureter$',None,None,0),
   ('vejiga','vejiga',r'^(Urinary bladder|Urethra)$',None,None,0)],
  anchors=[('Riñón derecho',r'^Right kidney$',(-1,0,.3)),('Riñón izquierdo',r'^Left kidney$',(1,0,.3)),
   ('Glándula suprarrenal',r'^Right adrenal gland$',(0,1,.4)),('Arteria renal',r'^Trunk of left renal artery$',F),
   ('Vena renal izquierda',r'^Left renal vein$',F),('Aorta abdominal',r'^Abdominal aorta$',F),
   ('Vena cava inferior',r'^Inferior vena cava$',F),('Uréter',r'^Left ureter$',(1,0,1)),('Vejiga',r'^Urinary bladder$',F)]),
 'resp':dict(out='pulmones.json',
  core=('v3',[7333,7337,7370,7371,7383]),
  groups=[
   ('lobulo_superior_derecho','pulmon',('v3',[7333]),None,None,9000),
   ('lobulo_medio','pulmon',('v3',[7383]),None,None,7000),
   ('lobulo_inferior_derecho','pulmon',('v3',[7337]),None,None,9000),
   ('lobulo_superior_izquierdo','pulmon',('v3',[7370]),None,None,9000),
   ('lobulo_inferior_izquierdo','pulmon',('v3',[7371]),None,None,9000),
   ('traquea','via_aerea',r'^(Trachea|Left main bronchus|Right main bronchus proper)$',None,None,0),
   ('bronquios','bronquio',r'bronchial tree$',('respiratory',),None,0),
   ('laringe','cartilago',r'^(Thyroid cartilage|Cricoid cartilage|Epiglottis|(Left|Right) arytenoid cartilage)$',None,None,0),
   ('arterias_pulmonares','arteria_pulmonar',r'^(Pulmonary trunk|(Left|Right) pulmonary artery|Right upper lobar artery)$',('arterial',),None,0),
   ('venas_pulmonares','vena_pulmonar',r'^(Left|Right) (superior|inferior) pulmonary vein$',('venous',),None,0)],
  anchors=[('Tráquea',r'^Trachea$',F),('Laringe',r'^Thyroid cartilage$',F),
   ('Bronquio principal derecho',r'^Right main bronchus proper$',(-1,0,1)),
   ('Lóbulo superior derecho',('v3',[7333]),(-1,.6,1)),('Lóbulo medio',('v3',[7383]),(-.6,-.2,1)),
   ('Lóbulo inferior derecho',('v3',[7337]),(-1,-.8,.4)),('Lóbulo superior izquierdo',('v3',[7370]),(1,.4,1)),
   ('Lóbulo inferior izquierdo',('v3',[7371]),(1,-.8,.4)),('Arteria pulmonar',r'^Pulmonary trunk$',F)]),
 'neuro':dict(out='encefalo.json',
  core=r'^(White matter of (left|right) cerebral hemisphere|Cerebellum|Medulla oblongata)$',
  groups=[
   ('sustancia_blanca','blanca',r'^White matter of (left|right) cerebral hemisphere$',None,None,6000),
   ('frontal','frontal',r'^((Left|Right) (superior|middle|inferior) frontal gyrus|(Left|Right) precentral gyrus|Orbital gyrus)$',('nervous',),None,0),
   ('parietal','parietal',r'^(Left|Right) (postcentral gyrus|superior parietal lobule|supramarginal gyrus|angular gyrus)$',('nervous',),None,0),
   ('temporal','temporal',r'^((Anterior|Posterior) part of (left|right) superior temporal gyrus|(Left|Right) (middle|inferior) temporal gyrus|(Left|Right) (fusiform|parahippocampal) gyrus)$',('nervous',),None,0),
   ('occipital','occipital',r'^(Left|Right) occipital lobe$',('nervous',),None,0),
   ('insula_cingulo','limbico',r'^(Left|Right) (insula|cingulate gyrus)$',('nervous',),None,0),
   ('cerebelo','cerebelo',r'^Cerebellum$',('nervous',),None,9000),
   ('tronco','tronco',r'^(Midbrain|Peduncle of midbrain|Pons|Medulla oblongata)$',('nervous',),None,0),
   ('nucleos','nucleos',r'^((Left|Right) (thalamus|caudate nucleus|putamen|globus pallidus)|Hypothalamus)$',('nervous',),None,0),
   ('limbico','limbico',r'^((Left|Right) (hippocampus|amygdala|fornix of forebrain)|Commissure of fornix of forebrain|Mammillary body)$',('nervous',),None,0),
   ('cuerpo_calloso','blanca',r'^Corpus callosum$',('nervous',),None,0),
   ('ventriculos','ventriculo',r'^((Left|Right) lateral ventricle|Third ventricle|Fourth ventricle|Cerebral aqueduct)$',None,None,0),
   ('arterias','arteria',r'(cerebral artery|communicating artery|cerebellar artery|^Basilar artery$|^(Left|Right) (vertebral|internal carotid) artery$)',('arterial',),(.01,0,.01),0)],
  anchors=[('Lóbulo frontal',r'^Left superior frontal gyrus$',(1,.5,.6)),('Giro precentral (motor)',r'^Left precentral gyrus$',(1,.1,.5)),
   ('Giro postcentral (sensitivo)',r'^Left postcentral gyrus$',(1,-.2,-.4)),('Lóbulo parietal',r'^Left superior parietal lobule$',(.5,1,-1)),
   ('Lóbulo temporal',r'^Left middle temporal gyrus$',(1,-.3,.8)),('Lóbulo occipital',r'^Left occipital lobe$',(1,0,-1)),
   ('Cerebelo',r'^Cerebellum$',(1,-.3,-1)),('Tronco encefálico',r'^Pons$',(1,0,.6)),
   ('Tálamo',r'^Left thalamus$',(1,0,0)),('Ventrículo lateral',r'^Left lateral ventricle$',(1,.5,0)),('Hipocampo',r'^Left hippocampus$',(1,-.5,0))]),
 'endo':dict(out='endocrino.json',
  core=r'^(Pituitary gland|Pineal body|Hypothalamus|(Left|Right) adrenal gland|Parenchyma of pancreas|(Left|Right) lobe of thymus|(Left|Right) testis)$',
  groups=[
   ('hipofisis','hipofisis',r'^Pituitary gland$',None,None,0),
   ('hipotalamo','hipotalamo',r'^Hypothalamus$',('nervous',),None,0),
   ('pineal','pineal',r'^Pineal body$',None,None,0),
   ('timo','timo',r'^(Left|Right) lobe of thymus$',None,None,0),
   ('suprarrenales','suprarrenal',r'^(Left|Right) adrenal gland$',None,None,0),
   ('pancreas','pancreas',r'^Parenchyma of pancreas$',None,None,0),
   ('conducto_pancreatico','conducto',r'^Pancreatic duct$',None,None,0),
   ('testiculos','gonada',r'^(Left|Right) testis$',None,None,0),
   # contexto (se dibuja en modo fantasma)
   ('ctx_encefalo','contexto',r'^(White matter of (left|right) cerebral hemisphere|Cerebellum)$',('nervous',),None,5000),
   ('ctx_laringe','contexto',r'^(Thyroid cartilage|Cricoid cartilage|Trachea)$',None,None,0),
   ('ctx_rinones','contexto',r'^(Left|Right) kidney$',None,None,0),
   ('ctx_aorta','contexto',r'^(Arch of aorta|Ascending aorta|Descending thoracic aorta|Abdominal aorta|Descending aorta)$',('arterial',),None,0)],
  anchors=[('Hipófisis',r'^Pituitary gland$',F),('Hipotálamo',r'^Hypothalamus$',(-1,1,.3)),('Glándula pineal',r'^Pineal body$',(1,1,-1)),
   ('Timo',r'^Left lobe of thymus$',F),('Glándula suprarrenal',r'^Left adrenal gland$',(1,1,.3)),('Páncreas',r'^Parenchyma of pancreas$',F),
   ('Testículo',r'^Left testis$',F),('Cartílago tiroides (referencia)',r'^Thyroid cartilage$',F)]),
 'dig':dict(out='digestivo.json',
  core=r'^(Stomach|Duodenum|Ascending colon|Descending colon|Transverse colon|Rectum|Spleen|Caudate lobe of liver|Hepatovenous segment .*)$',
  groups=[
   ('esofago','esofago',r'^Esophagus$',None,(.05,.12,.05),0),
   ('estomago','estomago',r'^Stomach$',None,None,0),
   ('duodeno','intestino',r'^Duodenum$',None,None,0),
   ('yeyuno_ileon','intestino',r'^((Proximal|Middle|Distal) part of (jejunum|ileum)|Ileocecal junction)$',None,None,0),
   ('colon','colon',r'^(Ascending colon|Transverse colon|Descending colon|Rectum|Appendix)$',None,None,0),
   ('higado','higado',r'^(Hepatovenous segment .*|Caudate lobe of liver)$',None,None,0),
   ('vesicula','vesicula',r'^Gallbladder$',None,None,0),
   ('vias_biliares','biliar',r'(hepatic biliary tree|^Common hepatic duct$|^Cystic duct$|^(Left|Right) hepatic duct$|^Left duct of caudate lobe of liver$)',('digestive',),None,0),
   ('pancreas','pancreas',r'^Parenchyma of pancreas$',None,None,0),
   ('bazo','bazo',r'^Spleen$',None,None,0),
   ('porta','vena',r'^(Hepatic portal vein|Pre-hepatic portal vein|Splenic vein|Superior mesenteric vein)$',('venous',),None,0)],
  anchors=[('Esófago',r'^Esophagus$',F),('Estómago',r'^Stomach$',(1,.3,1)),('Hígado',r'^Hepatovenous segment IV$',(-.3,.3,1)),
   ('Vesícula biliar',r'^Gallbladder$',(-.5,-.5,1)),('Duodeno',r'^Duodenum$',(-1,0,1)),('Páncreas',r'^Parenchyma of pancreas$',F),
   ('Bazo',r'^Spleen$',(1,0,-.2)),('Colon transverso',r'^Transverse colon$',F),('Colon ascendente',r'^Ascending colon$',(-1,0,1)),
   ('Colon descendente',r'^Descending colon$',(1,0,1)),('Intestino delgado',r'^Middle part of jejunum$',F),('Recto',r'^Rectum$',F),
   ('Vena porta',r'^Hepatic portal vein$',F)]),
}

# --- cardiovascular: vistas extra (la primera vista, el corazón, sale de extraer_corazon.py) ---
HEART=r'^Wall of (ventricle|left atrium|right atrium)$'
LOBES=('v3',[7333,7337,7370,7371,7383])
SYSTEMS['cpulm']=dict(out='circulacion_pulmonar.json',
  core=LOBES,
  groups=[
   ('arterias_pulmonares','arteria_pulmonar',r'^(Pulmonary trunk|(Left|Right) pulmonary artery|.*lobar artery|.*lingular artery|.*segmental artery)$',('arterial',),(.01,.01,.01),0),
   ('venas_pulmonares','vena_pulmonar',r'^((Left|Right) (superior|inferior) pulmonary vein|.*lingular vein|.*segmental vein)$',('venous',),(.01,.01,.01),0),
   ('corazon','corazon',HEART,None,None,6000),
   ('ctx_vasos','contexto',r'^(Ascending aorta|Arch of aorta|Superior vena cava|Inferior vena cava)$',None,(.01,.0,.01),0),
   ('ctx_pulmones','contexto',LOBES,None,None,8000),
   ('ctx_traquea','contexto',r'^(Trachea|Left main bronchus|Right main bronchus proper)$',None,None,0)],
  anchors=[('Tronco pulmonar',r'^Pulmonary trunk$',F),('Arteria pulmonar derecha',r'^Right pulmonary artery$',(-1,.3,.5)),
   ('Arteria pulmonar izquierda',r'^Left pulmonary artery$',(1,.5,0)),('Ventrículo derecho',r'^Wall of ventricle$',(-.6,-.3,1)),
   ('Aurícula izquierda',r'^Wall of left atrium$',(.3,0,-1)),('Vena pulmonar superior derecha',r'^Right superior pulmonary vein$',(-1,0,-.3)),
   ('Venas pulmonares izquierdas',r'^Left inferior pulmonary vein$',(1,0,-.3)),('Arterias segmentarias',r'^Left anterior basal segmental artery$',(1,-1,.3)),
   ('Lóbulo superior derecho',('v3',[7333]),(-1,.8,.6)),('Lóbulo inferior izquierdo',('v3',[7371]),(1,-.8,.2))])
SYSTEMS['aorta']=dict(out='aorta.json',
  core=r'^(Ascending aorta|Arch of aorta|Descending thoracic aorta|Abdominal aorta|(Left|Right) (common|external) iliac artery|(Left|Right) common carotid artery)$',
  groups=[
   ('aorta','arteria',r'^(Ascending aorta|Arch of aorta|Descending thoracic aorta|Descending aorta|Abdominal aorta)$',('arterial',),None,0),
   ('supraaorticos','arteria',r'^(Brachiocephalic artery|(Left|Right) (common carotid|subclavian|vertebral) artery)$',('arterial',),(.03,.03,.03),0),
   ('toracicas','arteria',r'^(Posterior intercostal arteries|(Left|Right) (superior intercostal|internal thoracic|first posterior intercostal|second posterior intercostal) artery)$',('arterial',),(.03,.03,.03),6000),
   ('viscerales','arteria',r'^(Celiac artery|Celiac trunk|Common hepatic artery|Hepatic artery proper|Superior mesenteric artery|Trunk of superior mesenteric artery|Inferior mesenteric artery|Trunk of (left|right) renal artery|(Left|Right) renal artery|(Left|Right) (middle|inferior) suprarenal artery)$',('arterial',),None,0),
   ('iliacas','arteria',r'^(Left|Right) (common|external|internal) iliac artery$',('arterial',),None,0),
   ('ctx_corazon','contexto',HEART,None,None,5000),
   ('ctx_rinones','contexto',r'^(Left|Right) kidney$',None,None,3000),
   ('ctx_traquea','contexto',r'^(Trachea|Left main bronchus|Right main bronchus proper)$',None,None,0)],
  anchors=[('Aorta ascendente',r'^Ascending aorta$',(-1,0,1)),('Arco aórtico',r'^Arch of aorta$',(0,1,.3)),
   ('Tronco braquiocefálico',r'^Brachiocephalic artery$',(-1,1,0)),('Carótida común izquierda',r'^Left common carotid artery$',(0,1,0)),
   ('Subclavia izquierda',r'^Left subclavian artery$',(1,.5,0)),('Aorta torácica descendente',r'^Descending thoracic aorta$',(1,0,0)),
   ('Arterias intercostales',r'^Posterior intercostal arteries$',(-1,0,0)),('Tronco celíaco',r'^Celiac trunk$',F),
   ('Mesentérica superior',r'^Superior mesenteric artery$',F),('Arteria renal',r'^Trunk of left renal artery$',(1,0,0)),
   ('Aorta abdominal',r'^Abdominal aorta$',(1,0,.5)),('Mesentérica inferior',r'^Inferior mesenteric artery$',F),
   ('Ilíaca común',r'^Right common iliac artery$',(-1,0,0)),('Ilíaca externa',r'^Left external iliac artery$',(1,-1,0))])

PULM_A=r'^(Pulmonary trunk|(Left|Right) pulmonary artery|.*lobar artery|.*lingular artery|.*segmental artery)$'
PULM_V=r'^((Left|Right) (superior|inferior) pulmonary vein|.*lingular vein|.*segmental vein)$'
PORTA=r'^(Hepatic portal vein|Pre-hepatic portal vein|Splenic vein|Superior mesenteric vein|Inferior mesenteric vein|.*(gastric|gastroepiploic|colic|Ileocolic|Ileal|Sigmoid|Superior rectal|Pancreaticoduodenal) vein|Ileal vein)$'
BODY=r'^(Left|Right) (femur|tibia|fibula|hip bone|patella|calcaneus)$|^(Sacrum|Seventh cervical vertebra)$'
SYSTEMS['arterias']=dict(out='arterias.json',core=BODY,
  groups=[
   ('arterias','arteria',r'.',('arterial',),None,0),
   ('arterias_pulmonares','arteria_pulmonar',PULM_A,('arterial',),None,6000),
   ('corazon','corazon',HEART,None,None,4000),
   ('ctx_esqueleto','contexto',r'.',('skeletal',),None,9000)],
  exclude=PULM_A,maxv_total=('arterias',38000),
  anchors=[('Carótida común',r'^Right common carotid artery$',(-1,0,.5)),('Subclavia',r'^Left subclavian artery$',(1,.4,0)),
   ('Arco aórtico',r'^Arch of aorta$',(0,1,0)),('Axilar',r'^Right axillary artery$',(-1,0,0)),('Braquial',r'^Right brachial artery$',(-1,0,.4)),
   ('Radial',r'^Right radial artery$',(-1,0,.6)),('Cubital (ulnar)',r'^Left ulnar artery$',(1,0,.6)),('Aorta abdominal',r'^Abdominal aorta$',F),
   ('Ilíaca externa',r'^Left external iliac artery$',(1,0,.4)),('Femoral',r'^Right femoral artery$',(-.5,0,1)),
   ('Poplítea',r'^Left popliteal artery$',(1,0,-1)),('Tibial anterior',r'^Right anterior tibial artery$',(-1,0,1)),
   ('Tibial posterior',r'^Left posterior tibial artery$',(1,0,-1)),('Dorsal del pie (pedia)',r'^Right dorsalis pedis artery$',(0,1,1))])
SYSTEMS['venas']=dict(out='venas.json',core=BODY,
  groups=[
   ('venas','vena',r'.',('venous',),None,0),
   ('porta','porta',PORTA,('venous',),None,5000),
   ('venas_pulmonares','vena_pulmonar',PULM_V,('venous',),None,5000),
   ('corazon','corazon',HEART,None,None,4000),
   ('ctx_esqueleto','contexto',r'.',('skeletal',),None,9000)],
  exclude=PULM_V+'|'+PORTA[1:-1].join(['(',')'])+'|^Hepatovenous',maxv_total=('venas',36000),
  anchors=[('Vena cava superior',r'^Superior vena cava$',(-1,0,1)),('Vena cava inferior',r'^Inferior vena cava$',(-1,0,.5)),
   ('Yugular interna',r'^Right internal jugular vein$',(-1,0,.5)),('Subclavia',r'^Left subclavian vein$',(1,.3,.5)),
   ('Braquiocefálica izquierda',r'^Left brachiocephalic vein$',(0,1,1)),('Ácigos',r'^Azygos vein$',(-1,0,-1)),
   ('Cefálica',r'^Right cephalic vein$',(-1,0,.5)),('Basílica',r'^Left basilic vein$',(1,0,.5)),('Mediana cubital',r'^Right median cubital vein$',F),
   ('Vena porta',r'^Hepatic portal vein$',F),('Femoral',r'^Right femoral vein$',(-.5,0,1)),('Safena mayor',r'^Left great saphenous vein$',(1,0,1)),
   ('Poplítea',r'^Right popliteal vein$',(-1,0,-1)),('Safena menor',r'^Left small saphenous vein$',(1,0,-1))])
RLEG=r'^Right (femur|tibia|fibula|patella|calcaneus|talus|hip bone)$'
SYSTEMS['mi']=dict(out='miembro_inferior.json',core=RLEG,
  groups=[
   ('arterias','arteria',r'.',('arterial',),(.01,.0,.01),0),
   ('venas_profundas','vena',r'.',('venous',),(.01,.0,.01),0),
   ('venas_superficiales','vena_sup',r'(saphenous|Dorsal venous arch|superficial epigastric|Set of dorsal digital veins)',('venous',),(.03,.0,.03),0),
   ('huesos','hueso',r'.',('skeletal',),(.0,.0,.0),0)],
  exclude_in={'venas_profundas':r'(saphenous|Dorsal venous arch|superficial epigastric|Set of dorsal digital veins)'},
  anchors=[('Arteria femoral',r'^Right femoral artery$',(-.3,0,1)),('Poplítea',r'^Right popliteal artery$',(0,0,-1)),
   ('Tibial anterior',r'^Right anterior tibial artery$',(-.3,0,1)),('Tibial posterior',r'^Right posterior tibial artery$',(.3,0,-1)),
   ('Dorsal del pie (pedia)',r'^Right dorsalis pedis artery$',(0,1,1)),('Circunfleja femoral lateral',r'^Right lateral circumflex femoral artery$',(-1,0,.3)),
   ('Vena femoral',r'^Right femoral vein$',(.5,0,1)),('Vena poplítea',r'^Right popliteal vein$',(.3,0,-1)),
   ('Safena mayor',r'^Right great saphenous vein$',(1,0,.3)),('Safena menor',r'^Right small saphenous vein$',(-.3,-.3,-1)),
('Fémur',r'^Right femur$',(-1,.5,0)),('Tibia',r'^Right tibia$',(1,-.2,.6))])

# ---------- vistas extra de renal, respiratorio, endocrino y digestivo ----------
SYSTEMS['rvasc']=dict(slice=True,out='rinon_vasos.json',core=r'^Left kidney$',
  groups=[
   ('rinon','rinon',r'^Left kidney$',None,None,0),
   ('arterias','arteria',r'([Ll]eft renal artery|^Left (inferior|middle) suprarenal artery$)',('arterial',),None,0),
   ('aorta','arteria',r'^(Abdominal aorta|Descending aorta)$',('arterial',),(.03,.0,.03),0),
   ('vena_renal','vena',r'^Left (renal|suprarenal) vein$',None,(.06,.02,.04),0),
   ('cava','vena',r'^Inferior vena cava$',('venous',),(.09,.0,.04),0),
   ('ureter','ureter',r'^Left ureter$',None,(.02,.04,.02),0),
   ('suprarrenal','suprarrenal',r'^Left adrenal gland$',None,None,0)],
  anchors=[('Arteria renal izquierda',r'^Trunk of left renal artery$',F),('División anterior',r'^Anterior division of left renal artery$',F),
   ('División posterior',r'^Posterior division of left renal artery$',(0,0,-1)),('Rama segmentaria superior',r'^Superior segmental branch of left renal artery$',(0,1,0)),
   ('Rama segmentaria inferior',r'^Inferior segmental branch of left renal artery$',(0,-1,0)),('Rama segmentaria posterior',r'^Posterior segmental branch of left renal artery$',(0,0,-1)),
   ('Rama ureteral',r'^Ureteric segment of left renal artery$',(1,-1,0)),('Vena renal izquierda',r'^Left renal vein$',F),
   ('Riñón izquierdo',r'^Left kidney$',(1,0,.2)),('Uréter',r'^Left ureter$',(0,-1,.3)),('Glándula suprarrenal',r'^Left adrenal gland$',(0,1,0)),
   ('Aorta abdominal',r'^Abdominal aorta$',(-1,0,.5))])
BSEG=[('bseg1',r'^(Right|Left) apical segmental bronchial tree$'),('bseg2',r'^(Right|Left) posterior segmental bronchial tree$'),
 ('bseg3',r'^(Right|Left) anterior segmental bronchial tree$'),('bseg4',r'^(Lateral segmental|Superior lingular) bronchial tree$'),
 ('bseg5',r'^(Medial segmental|Inferior lingular) bronchial tree$'),('bseg6',r'^(Right|Left) superior segmental bronchial tree$'),
 ('bseg7',r'^(Right|Left) medial basal segmental bronchial tree$'),('bseg8',r'^(Right|Left) anterior basal segmental bronchial tree$'),
 ('bseg9',r'^(Right|Left) lateral basal segmental bronchial tree$'),('bseg10',r'^(Right|Left) posterior basal segmental bronchial tree$')]
SYSTEMS['bronq']=dict(out='bronquios.json',core=r'(bronchial tree$|^Trachea$)',
  groups=[('traquea','via_aerea',r'^(Trachea|Left main bronchus|Right main bronchus proper)$',None,None,0)]+
   [(m,m,rx,('respiratory',),None,0) for m,rx in BSEG]+[('ctx_pulmones','contexto',LOBES,None,None,8000)],
  anchors=[('Tráquea',r'^Trachea$',F),('Bronquio principal izquierdo',r'^Left main bronchus$',(1,0,1)),
   ('Apical (S1)',r'^Right apical segmental bronchial tree$',(0,1,0)),('Posterior (S2)',r'^Right posterior segmental bronchial tree$',(-1,0,-1)),
   ('Anterior (S3)',r'^Right anterior segmental bronchial tree$',(-.5,0,1)),('Lateral, lóbulo medio (S4)',r'^Lateral segmental bronchial tree$',(-1,0,1)),
   ('Medial, lóbulo medio (S5)',r'^Medial segmental bronchial tree$',(0,-.3,1)),('Lingular superior (S4)',r'^Superior lingular bronchial tree$',(1,0,1)),
   ('Lingular inferior (S5)',r'^Inferior lingular bronchial tree$',(1,-.5,1)),('Superior del inferior (S6)',r'^Left superior segmental bronchial tree$',(1,0,-1)),
   ('Basal medial (S7)',r'^Right medial basal segmental bronchial tree$',(1,-1,0)),('Basal anterior (S8)',r'^Right anterior basal segmental bronchial tree$',(-.5,-1,1)),
   ('Basal lateral (S9)',r'^Left lateral basal segmental bronchial tree$',(1,-1,0)),('Basal posterior (S10)',r'^Right posterior basal segmental bronchial tree$',(-.5,-1,-1))])
SYSTEMS['laringe']=dict(slice=True,out='laringe.json',core=r'^(Thyroid cartilage|Cricoid cartilage|Epiglottis|Hyoid bone)$',
  groups=[
   ('cartilagos','cartilago',r'^(Thyroid cartilage|Cricoid cartilage|(Left|Right) (arytenoid|corniculate|cuneiform) cartilage)$',None,None,0),
   ('epiglotis','epiglotis',r'^Epiglottis$',None,None,0),
   ('hioides','hueso',r'^Hyoid bone$',None,None,0),
   ('membranas','ligamento',r'^((Left|Right) (thyrohyoid membrane|lateral thyrohyoid ligament)|Median (thyrohyoid|cricothyroid) ligament|Thyro-epiglottic ligament|Hyo-epiglottic ligament)$',None,None,0),
   ('cuerdas','cuerda',r'^(Left|Right) vocal ligament$',None,None,0),
   ('musculos','musculo',r'^((Oblique|Straight) part of (left|right) cricothyroid|(Left|Right) (posterior crico-arytenoid|lateral crico-arytenoid|thyro-arytenoid|vocalis|oblique arytenoid|aryepiglotticus)|Transverse arytenoid)$',None,None,16000),
   ('traquea','via_aerea',r'^Trachea$',None,(.01,.04,.01),0)],
  anchors=[('Hueso hioides',r'^Hyoid bone$',(0,1,1)),('Epiglotis',r'^Epiglottis$',(0,1,0)),('Membrana tirohioidea',r'^Left thyrohyoid membrane$',(1,0,1)),
   ('Cartílago tiroides',r'^Thyroid cartilage$',F),('Músculo cricotiroideo',r'^Straight part of left cricothyroid$',(1,-.3,1)),
   ('Cartílago cricoides',r'^Cricoid cartilage$',(-1,0,.4)),('Ligamento cricotiroideo (cricotirotomía)',r'^Median cricothyroid ligament$',F),
   ('Cartílago aritenoides',r'^Left arytenoid cartilage$',(1,1,-1)),('Cricoaritenoideo posterior',r'^Left posterior crico-arytenoid$',(0,0,-1)),
   ('Cuerda vocal (lig. vocal)',r'^Left vocal ligament$',(0,1,.3)),('Tráquea',r'^Trachea$',(0,-1,1))])
SYSTEMS['hipofisis']=dict(slice=True,amargin=.006,out='hipofisis.json',core=r'^(Pituitary gland|Optic chiasm|Hypothalamus|Mammillary body)$',
  groups=[
   ('hipofisis','hipofisis',r'^Pituitary gland$',None,None,0),
   ('hipotalamo','hipotalamo',r'^Hypothalamus$',('nervous',),None,0),
   ('mamilares','limbico',r'^Mammillary body$',None,None,0),
   ('quiasma','nervio',r'^(Optic chiasm|(Left|Right) optic (nerve|tract))$',None,(.008,.01,.008),0),
   ('tercer_ventriculo','ventriculo',r'^Third ventricle$',None,None,0),
   ('carotidas','arteria',r'(internal carotid artery$|communicating artery$|^Sphenoid part of|anterior cerebral artery$|posterior cerebral artery$|^Basilar artery$)',('arterial',),(.012,.012,.012),0),
   ],
  anchors=[('Hipófisis',r'^Pituitary gland$',(0,-1,.6)),('Hipotálamo',r'^Hypothalamus$',(-1,.4,0)),('Quiasma óptico',r'^Optic chiasm$',(0,1,1)),
   ('Nervio óptico',r'^Left optic nerve$',(1,0,1)),('Cintilla óptica',r'^Right optic tract$',(-1,0,-1)),('Cuerpos mamilares',r'^Mammillary body$',(0,-1,-1)),
   ('Tercer ventrículo',r'^Third ventricle$',(0,1,0)),('Carótida interna',r'^Left internal carotid artery$',(1,0,0))])
COU=[('cou1',r'^Caudate lobe of liver$'),('cou2',r'^Hepatovenous segment II$'),('cou3',r'^Hepatovenous segment III$'),('cou4',r'^Hepatovenous segment (IV|IX)$'),
 ('cou5',r'^Hepatovenous segment V$'),('cou6',r'^Hepatovenous segment VI$'),('cou7',r'^Hepatovenous segment VII$'),('cou8',r'^Hepatovenous segment VIII$')]
LIVER=r'^(Hepatovenous segment .*|Caudate lobe of liver)$'
SYSTEMS['higado']=dict(out='higado.json',core=LIVER,
  groups=[(m,m,rx,None,None,0) for m,rx in COU]+[
   ('venas_hepaticas','vena',r'((Left|Middle|Right) hepatic vein$|tributary of (left|middle|right) hepatic vein$|^Tributary of)',('venous',),None,0),
   ('porta','porta',r'(portal vein$)',('venous',),(.0,.0,.0),0),
   ('arterias','arteria',r'(hepatic artery$|^Hepatic artery proper$|segmental hepatic artery$)',('arterial',),None,0),
   ('vias_biliares','biliar',r'(hepatic biliary tree$|^Common hepatic duct$|^Cystic duct$|^(Left|Right) hepatic duct$)',('digestive',),None,0),
   ('vesicula','vesicula',r'^Gallbladder$',None,None,0),
   ('cava','vena',r'^Inferior vena cava$',('venous',),(.0,.0,.0),0)],
  anchors=[('I (caudado)',r'^Caudate lobe of liver$',(0,-.3,-1)),('II',r'^Hepatovenous segment II$',(1,.5,0)),('III',r'^Hepatovenous segment III$',(1,-.3,1)),
   ('IV',r'^Hepatovenous segment IV$',(0,0,1)),('V',r'^Hepatovenous segment V$',(-.3,-1,1)),('VI',r'^Hepatovenous segment VI$',(-1,-1,.5)),
   ('VII',r'^Hepatovenous segment VII$',(-1,0,-1)),('VIII',r'^Hepatovenous segment VIII$',(-.3,1,0)),
   ('Vena hepática media',r'^Middle hepatic vein$',(0,1,0)),('Vena porta',r'^Hepatic portal vein$',(0,-1,0)),('Vesícula biliar',r'^Gallbladder$',(0,-1,1)),
   ('Vena cava inferior',r'^Inferior vena cava$',(0,1,-1))])
SYSTEMS['pancreas']=dict(slice=True,out='pancreas_duodeno.json',core=r'^(Duodenum|Parenchyma of pancreas|Spleen|Gallbladder)$',
  groups=[
   ('duodeno','intestino',r'^Duodenum$',None,None,0),
   ('pancreas','pancreas',r'^Parenchyma of pancreas$',None,None,0),
   ('conducto','conducto',r'^Pancreatic duct( tree)?$',None,None,0),
   ('vesicula','vesicula',r'^Gallbladder$',None,None,0),
   ('vias_biliares','biliar',r'(^Common hepatic duct$|^Cystic duct$|^(Left|Right) hepatic duct$)',('digestive',),None,0),
   ('bazo','bazo',r'^Spleen$',None,None,0),
   ('arterias','arteria',r'^(Celiac trunk|Celiac artery|Splenic artery|Common hepatic artery|Hepatic artery proper|Trunk of gastroduodenal artery|(Left|Right) gastric artery|.*pancreaticoduodenal artery|(Dorsal|Great|Inferior|Caudal) pancreatic artery|Superior mesenteric artery|Trunk of superior mesenteric artery|Abdominal aorta)$',('arterial',),(.02,.03,.02),0),
   ('porta','porta',r'^(Hepatic portal vein|Pre-hepatic portal vein|Splenic vein|Superior mesenteric vein|Pancreaticoduodenal vein)$',('venous',),(.02,.03,.02),0),
   ('ctx_estomago','contexto',r'^Stomach$',None,None,4000)],
  anchors=[('Cabeza del páncreas',r'^Parenchyma of pancreas$',(-1,-.3,.5)),('Cola del páncreas',r'^Parenchyma of pancreas$',(1,.3,0)),
   ('Conducto pancreático (Wirsung)',r'^Pancreatic duct$',F),('Duodeno',r'^Duodenum$',(-1,0,.4)),('Vesícula biliar',r'^Gallbladder$',(-.5,0,1)),
   ('Conducto cístico',r'^Cystic duct$',F),('Conducto hepático común',r'^Common hepatic duct$',(0,1,1)),('Bazo',r'^Spleen$',(1,0,0)),
   ('Tronco celíaco',r'^Celiac trunk$',F),('Arteria esplénica',r'^Splenic artery$',(0,1,0)),('Gastroduodenal',r'^Trunk of gastroduodenal artery$',F),
   ('Vena porta',r'^Hepatic portal vein$',(0,1,0)),('Vena esplénica',r'^Splenic vein$',(0,-1,-1)),('Mesentérica superior',r'^Superior mesenteric vein$',(0,-1,1))])

# ---------- aparato locomotor y reproductor (pedido del usuario, dic. 2026) ----------
SK=('skeletal',)
CRANEO=r'^(Frontal bone|Occipital bone|Sphenoid bone|Ethmoid|Vomer|Mandible|Hyoid bone|(Left|Right) (parietal|temporal|zygomatic|nasal|palatine) bone|(Left|Right) maxilla|.*secondary .*tooth)$'
COLUMNA=r'^(Atlas|Axis|.*(cervical|thoracic|lumbar) vertebra|Sacrum)$'
DISCOS=r'^Intervertebral disk.*$'
TORAX=r'^(Manubrium|Body of sternum|Xiphoid process|(Left|Right) [a-z]+ rib)$'
CCOST=r'^(Left|Right) [a-z]+ costal cartilage$'
MSUP=r'^((Left|Right) (clavicle|scapula|humerus|radius|ulna|scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate|[a-z]+ metacarpal bone)|.*phalanx of (left|right) (thumb|index finger|middle finger|ring finger|little finger))$'
PELVIS=r'^(Left|Right) hip bone$'
MINF=r'^((Left|Right) (femur|patella|tibia|fibula|talus|calcaneus|cuboid bone|(medial|intermediate|lateral) cuneiform bone|[a-z]+ metatarsal bone)|Navicular bone of (left|right) foot|Sesamoid bone of (left|right) foot|.*phalanx of (left|right) (big|second|third|fourth|little) toe)$'
SYSTEMS['loc']=dict(out='esqueleto.json',core=r'^((Left|Right) (femur|tibia|humerus)|Frontal bone|Sacrum|Occipital bone|(Left|Right) calcaneus)$',
  groups=[('craneo','hueso_craneo',CRANEO,None,None,9000),('columna','hueso_columna',COLUMNA,SK,None,9000),('discos','disco',DISCOS,None,None,2500),
   ('torax','hueso_torax',TORAX,SK,None,7000),('cartilagos_costales','cartilago',CCOST,None,None,2500),
   ('miembro_superior','hueso_msup',MSUP,SK,None,12000),('pelvis','hueso_pelvis',PELVIS,None,None,5000),('miembro_inferior','hueso_minf',MINF,SK,None,13000)],
  amargin=.3,
  anchors=[('Cráneo',r'^Frontal bone$',(0,1,1)),('Mandíbula',r'^Mandible$',(0,-1,1)),('Clavícula',r'^Right clavicle$',(-.3,1,1)),('Esternón',r'^Body of sternum$',F),
   ('Costillas',r'^Left sixth rib$',(1,0,.6)),('Húmero',r'^Right humerus$',(-1,0,.3)),('Radio',r'^Right radius$',(-1,0,1)),('Cúbito',r'^Right ulna$',(-1,0,-1)),
   ('Columna lumbar',r'^Third lumbar vertebra$',(0,0,-1)),('Pelvis (coxal)',r'^Left hip bone$',(1,.4,.5)),('Sacro',r'^Sacrum$',(0,0,-1)),
   ('Fémur',r'^Left femur$',(1,0,.4)),('Rótula',r'^Left patella$',F),('Tibia',r'^Left tibia$',(0,0,1)),('Peroné',r'^Left fibula$',(1,0,0)),('Calcáneo',r'^Left calcaneus$',(0,-1,-1))])
MUS=lambda rx:r'^((Left|Right) )?('+rx+r')$'
SYSTEMS['musculos']=dict(out='musculos.json',core=r'^((Left|Right) (femur|tibia|humerus)|Frontal bone|Sacrum|(Left|Right) calcaneus)$',amargin=.3,
  groups=[('ctx_esqueleto','contexto',r'^((Left|Right) (femur|tibia|fibula|humerus|radius|ulna|clavicle|hip bone|[a-z]+ rib)|Frontal bone|Occipital bone|Mandible|Sacrum|(Left|Right) (parietal|temporal) bone|.*(cervical|thoracic|lumbar) vertebra)$',SK,None,9000),
   ('cabeza_cuello','m_cuello',MUS('sternocleidomastoid|platysma|splenius capitis|scalenus anterior|scalenus medius|omohyoid|sternohyoid|digastric|mylohyoid'),None,None,5000),
   ('pectoral','m_pecho',r'^((Abdominal|Clavicular|Sternocostal) part of (left|right) pectoralis major|(Left|Right) (serratus anterior|pectoralis minor))$',None,None,6000),
   ('abdomen','m_abdomen',MUS('external oblique'),None,None,4000),
   ('espalda','m_espalda',r'^((Ascending|Descending|Transverse) part of (left|right) trapezius|(Left|Right) (rhomboid major|rhomboid minor|teres major|infraspinatus muscle|supraspinatus|iliocostalis lumborum|longissimus thoracis))$',None,None,7000),
   ('deltoides','m_hombro',r'^(Acromial|Clavicular|Spinal) part of (left|right) deltoid$',None,None,3000),
   ('brazo','m_brazo',r'^((Long|Short) head of (left|right) biceps brachii|(Long|Lateral|Medial) head of (left|right) triceps brachii|(Left|Right) (brachialis|coracobrachialis))$',None,None,6000),
   ('antebrazo','m_antebrazo',MUS('brachioradialis|flexor carpi radialis|palmaris longus|flexor digitorum superficialis|extensor digitorum|extensor carpi radialis longus|extensor carpi radialis brevis|extensor carpi ulnaris|Humeral head of (left|right) flexor carpi ulnaris|Humeral head of (left|right) pronator teres'),None,None,7000),
   ('gluteos','m_gluteo',MUS('gluteus maximus|gluteus medius'),None,None,4000),
   ('muslo_anterior','m_muslo',MUS('rectus femoris|vastus lateralis|vastus medialis|sartorius|adductor longus|gracilis|pectineus|tensor fasciae latae'),None,None,8000),
   ('muslo_posterior','m_isquio',r'^((Long|Short) head of (left|right) biceps femoris|(Left|Right) (semitendinosus|semimembranosus))$',None,None,5000),
   ('pierna','m_pierna',r'^((Lateral|Medial) head of (left|right) gastrocnemius|(Left|Right) (soleus|tibialis anterior|fibularis longus|extensor digitorum longus|calcaneal tendon))$',None,None,7000)],
  anchors=[('Esternocleidomastoideo',r'^(Left|Right) sternocleidomastoid$',(1,0,1)),('Pectoral mayor',r'^Sternocostal part of left pectoralis major$',F),
   ('Deltoides',r'^Acromial part of right deltoid$',(-1,.3,0)),('Bíceps braquial',r'^Long head of right biceps brachii$',(-.4,0,1)),('Tríceps braquial',r'^Long head of left triceps brachii$',(.5,0,-1)),
   ('Oblicuo externo',r'^(Left|Right) external oblique$',(1,0,1)),('Trapecio',r'^Descending part of left trapezius$',(0,1,-1)),('Glúteo mayor',r'^(Left|Right) gluteus maximus$',(0,0,-1)),
   ('Cuádriceps (recto femoral)',r'^(Left|Right) rectus femoris$',F),('Sartorio',r'^(Left|Right) sartorius$',F),('Isquiotibiales',r'^Long head of left biceps femoris$',(.3,0,-1)),
   ('Gastrocnemio',r'^Medial head of left gastrocnemius$',(0,0,-1)),('Tibial anterior',r'^(Left|Right) tibialis anterior$',F),('Braquiorradial',r'^(Left|Right) brachioradialis$',(-1,0,1))])
R=lambda rx:r'^(Right )?('+rx+r')$'
SYSTEMS['hombro']=dict(out='hombro.json',core=r'^Right (humerus|scapula|clavicle)$',amargin=.15,
  groups=[('huesos','hueso',r'^Right (humerus|scapula|clavicle)$',None,None,8000),
   ('supraespinoso','m_supra',R('supraspinatus'),None,None,0),('infraespinoso','m_infra',R('infraspinatus muscle'),None,None,0),('redondo_menor','m_redmen',R('teres minor'),None,None,0),
   ('subescapular','m_subesc',R('subscapularis'),None,None,0),('redondo_mayor','m_redmay',R('teres major'),None,None,0),
   ('deltoides','m_hombro',r'^(Acromial|Clavicular|Spinal) part of right deltoid$',None,None,0),
   ('biceps','m_biceps',r'^(Long|Short) head of right biceps brachii$',None,None,0),('triceps','m_triceps',r'^(Long|Lateral|Medial) head of right triceps brachii$',None,None,0),
   ('coracobraquial','m_coraco',R('coracobrachialis'),None,None,0)],
  anchors=[('Supraespinoso',R('supraspinatus'),(0,1,0)),('Infraespinoso',R('infraspinatus muscle'),(0,0,-1)),('Redondo menor',R('teres minor'),(-.3,-.3,-1)),
   ('Subescapular',R('subscapularis'),(.3,0,1)),('Redondo mayor',R('teres major'),(0,-1,-1)),('Deltoides',r'^Acromial part of right deltoid$',(-1,.3,0)),
   ('Bíceps braquial',r'^Long head of right biceps brachii$',F),('Tríceps braquial',r'^Long head of right triceps brachii$',(0,0,-1)),
   ('Húmero',r'^Right humerus$',(-1,-1,0)),('Escápula',r'^Right scapula$',(.5,0,-1)),('Clavícula',r'^Right clavicle$',(0,1,1)),('Acromion',r'^Right scapula$',(-1,1,0))])
SYSTEMS['rodilla']=dict(out='rodilla.json',core=r'^Left (femur|tibia|fibula|patella)$',amargin=.15,
  groups=[('huesos','hueso',r'^(Left (femur|patella|tibia|fibula)|Interosseous membrane of left leg)$',None,None,9000),
   ('cuadriceps','m_cuadri',r'^Left (rectus femoris|vastus lateralis|vastus medialis|vastus intermedius)$',None,None,8000),
   ('sartorio','m_sartorio',r'^Left (sartorius|gracilis)$',None,None,0),
   ('isquiotibiales','m_isquio',r'^((Long|Short) head of left biceps femoris|Left (semitendinosus|semimembranosus))$',None,None,6000),
   ('cintilla_iliotibial','ligamento',r'^Left (iliotibial tract|tensor fasciae latae)$',None,None,0),
   ('gastrocnemio','m_gemelo',r'^(Lateral|Medial) head of left gastrocnemius$',None,None,0),('soleo','m_soleo',r'^Left (soleus|plantaris)$',None,None,0),
   ('popliteo','m_popliteo',r'^Left popliteus$',None,None,0),('tendon_calcaneo','tendon',r'^Left calcaneal tendon$',None,None,0),
   ('compartimento_anterior','m_tibant',r'^Left (tibialis anterior|extensor digitorum longus|extensor hallucis longus|fibularis longus|fibularis brevis)$',None,None,6000)],
  anchors=[('Fémur',r'^Left femur$',(1,0,.2)),('Rótula',r'^Left patella$',F),('Tibia',r'^Left tibia$',(-.3,0,1)),('Peroné',r'^Left fibula$',(1,0,0)),
   ('Recto femoral',r'^Left rectus femoris$',F),('Vasto medial',r'^Left vastus medialis$',(-1,0,.6)),('Vasto lateral',r'^Left vastus lateralis$',(1,0,.3)),
   ('Sartorio',r'^Left sartorius$',(-1,0,.4)),('Bíceps femoral',r'^Long head of left biceps femoris$',(.6,0,-1)),('Semitendinoso',r'^Left semitendinosus$',(-.5,0,-1)),
   ('Cintilla iliotibial',r'^Left iliotibial tract$',(1,0,0)),('Gastrocnemio',r'^Medial head of left gastrocnemius$',(0,0,-1)),('Sóleo',r'^Left soleus$',(-1,0,-.4)),
   ('Poplíteo',r'^Left popliteus$',(0,0,-1)),('Tendón de Aquiles',r'^Left calcaneal tendon$',(0,0,-1)),('Tibial anterior',r'^Left tibialis anterior$',(.3,0,1))])
SYSTEMS['repro']=dict(out='reproductor.json',core=r'^(Prostate|(Left|Right) testis|Glans penis|Urinary bladder|(Left|Right) seminal vesicle)$',amargin=.12,
  groups=[('testiculos','testiculo',r'^(Left|Right) testis$',None,None,0),('epididimos','epididimo',r'^(Left|Right) epididymis$',None,None,0),
   ('conductos_deferentes','deferente',r'^(Left|Right) deferent duct$',None,None,0),('vesiculas_seminales','vesicula_sem',r'^(Left|Right) seminal vesicle$',None,None,0),
   ('prostata','prostata',r'^Prostate$',None,None,0),('cuerpos_cavernosos','cavernoso',r'^Corpus cavernosum of penis$',None,None,0),
   ('cuerpo_esponjoso','esponjoso',r'^(Corpus spongiosum of penis|Glans penis)$',None,None,0),('uretra','ureter',r'^Urethra$',None,None,0),
   ('vejiga','vejiga',r'^Urinary bladder$',None,None,0),('ureteres','ureter',r'^(Left|Right) ureter$',None,(.04,.0,.04),0),
   ('arterias','arteria',r'^((Left|Right) (dorsal artery of penis|internal iliac artery|external iliac artery)|(Left|Right) testicular artery)$',('arterial',),(.05,.02,.05),0),
   ('venas','vena',r'^(Deep dorsal vein of penis|Superficial dorsal vein of penis|(Left|Right) superficial dorsal vein of penis)$',None,None,0),
   ('ctx_pelvis','contexto',r'^((Left|Right) hip bone|Sacrum|(Left|Right) femur)$',SK,(.06,.04,.06),7000)],
  anchors=[('Testículo',r'^Right testis$',(-1,0,.4)),('Epidídimo',r'^Left epididymis$',(1,0,-.4)),('Conducto deferente',r'^Left deferent duct$',(1,.4,0)),
   ('Vesícula seminal',r'^Left seminal vesicle$',(1,0,-1)),('Próstata',r'^Prostate$',(0,-1,1)),('Cuerpo cavernoso',r'^Corpus cavernosum of penis$',(1,0,1)),
   ('Cuerpo esponjoso',r'^Corpus spongiosum of penis$',(0,-1,0)),('Glande',r'^Glans penis$',F),('Uretra',r'^Urethra$',(0,-1,1)),('Vejiga',r'^Urinary bladder$',(0,1,1)),
   ('Sínfisis del pubis',r'^Left hip bone$',(-1,0,1))])

# ---------- vistas añadidas (dic. 2026): ojo, cráneo, columna, mano, pie, boca, diafragma, bazo y timo ----------
RE=lambda rx:r'^Right ('+rx+r')$'
SYSTEMS['ojo']=dict(out='ojo.json',core=r'^Right (sclera|lateral rectus|medial rectus|levator palpebrae superioris|lacrimal gland)$',amargin=.05,
  groups=[('esclera','esclera',RE('sclera'),None,None,0),('cornea','cornea',RE('cornea'),None,None,0),('iris','iris',RE('iris|corona ciliaris'),None,None,0),
   ('cristalino','cristalino',r'^(Right lens|Suspensory ligament of right lens)$',None,None,0),('vitreo','vitreo',RE('vitreous body'),None,None,0),
   ('retina','retina',r'^(Optic part of right retina|Right choroid)$',None,None,0),
   ('rectos','m_recto',RE('(superior|inferior|lateral|medial) rectus'),None,None,0),('oblicuos','m_oblicuo',r'^(Right (superior|inferior) oblique|Trochlea of right superior oblique)$',None,None,0),
   ('elevador','m_elevador',r'^(Right levator palpebrae superioris|Tendon of right levator palpebrae superioris)$',None,None,0),('anillo','tendon',RE('common tendinous ring'),None,None,0),
   ('n_optico','nv_optico',r'^(Right optic nerve|Optic chiasm|(Left|Right) optic tract)$',('nervous',),None,0),
   ('n_oculomotor','nv_iii',r'^((Superior|Inferior) branch of right oculomotor nerve|Right ciliary ganglion)$',None,None,0),('n_troclear','nv_iv',RE('trochlear nerve'),None,None,0),
   ('n_oftalmico','nv_v1',RE('(ophthalmic|frontal|nasociliary|lacrimal|supra-orbital|supratrochlear|infratrochlear|long ciliary) nerve'),None,None,0),
   ('lagrimal','lagrimal',RE('lacrimal gland|lacrimal sac|lacrimal canaliculus|nasolacrimal duct'),None,None,0),
   ('arteria','arteria',RE('ophthalmic artery'),('arterial',),None,0),('parpados','tarso',r'^Tarsal plate of right (upper|lower) eyelid$',None,None,0),
   ('ctx_orbita','contexto',r'^(Right (zygomatic bone|maxilla|lacrimal bone|nasal bone)|Frontal bone|Sphenoid bone|Ethmoid)$',SK,(.025,.025,.03),6000)],
  anchors=[('Esclerótica',RE('sclera'),(-1,0,.2)),('Córnea',RE('cornea'),F),('Iris',RE('iris'),(0,.5,1)),('Cristalino',RE('lens'),(0,-.5,1)),('Retina',r'^Optic part of right retina$',(0,0,-1)),
   ('Recto superior',RE('superior rectus'),(0,1,0)),('Recto inferior',RE('inferior rectus'),(0,-1,0)),('Recto lateral (VI par)',RE('lateral rectus'),(-1,0,0)),('Recto medial',RE('medial rectus'),(1,0,0)),
   ('Oblicuo superior (IV par)',RE('superior oblique'),(.6,1,0)),('Oblicuo inferior',RE('inferior oblique'),(0,-1,.6)),('Elevador del párpado',RE('levator palpebrae superioris'),(0,1,.4)),
   ('Nervio óptico (II)',RE('optic nerve'),(0,-.3,-1)),('Quiasma óptico',r'^Optic chiasm$',(0,1,0)),('Nervio oculomotor (III)',r'^Superior branch of right oculomotor nerve$',(0,1,-1)),
   ('Nervio troclear (IV)',RE('trochlear nerve'),(0,1,-1)),('Nervio oftálmico (V1)',RE('ophthalmic nerve'),(0,0,-1)),('Glándula lagrimal',RE('lacrimal gland'),(-1,1,0)),
   ('Saco lagrimal',RE('lacrimal sac'),(1,0,1)),('Arteria oftálmica',RE('ophthalmic artery'),(0,-1,-1))])
SYSTEMS['craneo']=dict(out='craneo.json',core=r'^(Frontal bone|Occipital bone|Mandible|(Left|Right) (parietal|temporal) bone)$',amargin=.05,
  groups=[('frontal','h_frontal',r'^Frontal bone$',None,None,0),('parietales','h_parietal',r'^(Left|Right) parietal bone$',None,None,0),('temporales','h_temporal',r'^(Left|Right) temporal bone$',None,None,0),
   ('occipital','h_occipital',r'^Occipital bone$',None,None,0),('esfenoides','h_esfenoides',r'^Sphenoid bone$',None,None,0),('etmoides','h_etmoides',r'^Ethmoid$',None,None,0),
   ('cigomaticos','h_cigoma',r'^(Left|Right) zygomatic bone$',None,None,0),('maxilares','h_maxilar',r'^(Left|Right) maxilla$',None,None,0),
   ('huesos_cara','h_cara',r'^((Left|Right) (nasal|lacrimal|palatine) bone|Vomer|(Left|Right) inferior nasal concha)$',None,None,0),
   ('mandibula','h_mandibula',r'^Mandible$',None,None,0),('hioides','h_hioides',r'^Hyoid bone$',None,None,0),
   ('dientes','diente',r'secondary (incisor|canine|premolar|molar) tooth$',None,None,8000)],
  anchors=[('Frontal',r'^Frontal bone$',(0,.6,1)),('Parietal',r'^Right parietal bone$',(-.5,1,0)),('Temporal',r'^Right temporal bone$',(-1,0,0)),('Occipital',r'^Occipital bone$',(0,0,-1)),
   ('Esfenoides (ala mayor)',r'^Sphenoid bone$',(-1,0,.4)),('Etmoides',r'^Ethmoid$',(0,0,1)),('Cigomático',r'^Right zygomatic bone$',(-1,0,1)),('Maxilar',r'^Left maxilla$',(.5,-.5,1)),
   ('Hueso nasal',r'^Right nasal bone$',(0,.3,1)),('Mandíbula',r'^Mandible$',(0,-1,1)),('Rama de la mandíbula',r'^Mandible$',(-1,0,-.6)),('Hueso hioides',r'^Hyoid bone$',(0,-1,1)),
   ('Dientes',r'^Right upper central secondary incisor tooth$',F),('Apófisis mastoides',r'^Right temporal bone$',(-.6,-1,-.6))])
SYSTEMS['columna']=dict(out='columna.json',core=r'^(Atlas|Sacrum)$',amargin=.08,
  groups=[('cervicales','v_cerv',r'^(Atlas|Axis|(Third|Fourth|Fifth|Sixth|Seventh) cervical vertebra)$',None,None,0),
   ('toracicas','v_tor',r'^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) thoracic vertebra$',None,None,14000),
   ('lumbares','v_lum',r'^(First|Second|Third|Fourth|Fifth) lumbar vertebra$',None,None,9000),('sacro','v_sacro',r'^Sacrum$',None,None,0),
   ('discos','disco',r'^Intervertebral disk of ',None,None,9000),('ctx_costillas','contexto',r'^(Left|Right) (first|second|twelfth|eleventh) rib$',SK,None,3000)],
  anchors=[('Atlas (C1)',r'^Atlas$',(-1,0,0)),('Axis (C2)',r'^Axis$',(0,0,1)),('C7 (prominente)',r'^Seventh cervical vertebra$',(0,0,-1)),('T1',r'^First thoracic vertebra$',(-1,0,0)),
   ('T6',r'^Sixth thoracic vertebra$',(0,0,-1)),('T12',r'^Twelfth thoracic vertebra$',(-1,0,0)),('L1',r'^First lumbar vertebra$',(0,0,1)),('L3',r'^Third lumbar vertebra$',(-1,0,0)),
   ('L5',r'^Fifth lumbar vertebra$',(0,0,1)),('Disco L4–L5',r'^Intervertebral disk of fourth lumbar vertebra$',(1,0,.5)),('Sacro',r'^Sacrum$',(0,0,-1)),
   ('Apófisis espinosa',r'^Fourth thoracic vertebra$',(0,-.3,-1)),('Apófisis transversa',r'^Second lumbar vertebra$',(1,0,0)),('Primera costilla',r'^Left first rib$',(1,0,.5))])
SYSTEMS['mano']=dict(out='mano.json',core=r'^(Right (scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate|[a-z]+ metacarpal bone)|.*phalanx of right (thumb|index finger|middle finger|ring finger|little finger))$',amargin=.05,
  groups=[('carpo','h_carpo',RE('scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate'),None,None,0),('metacarpo','h_metacarpo',RE('[a-z]+ metacarpal bone'),None,None,0),
   ('falanges','h_falange',r'phalanx of right (thumb|index finger|middle finger|ring finger|little finger)$',None,None,0),
   ('radio_cubito','contexto',RE('radius|ulna'),SK,(.01,.03,.01),3000),
   ('tenar','m_tenar',r'^(Right (abductor pollicis brevis|opponens pollicis|flexor pollicis brevis)|Superficial head of right flexor pollicis brevis|(Oblique|Transverse) head of right adductor pollicis)$',None,None,0),
   ('hipotenar','m_hipotenar',r'^(Abductor digiti minimi|Flexor digiti minimi brevis|Opponens digiti minimi) of right hand$',None,None,0),
   ('interoseos','m_interoseo',r'^Set of (dorsal interossei|palmar interossei|lumbricals) of right hand$',None,None,0),
   ('flexores','tendon',RE('flexor digitorum superficialis|flexor digitorum profundus|flexor pollicis longus'),None,(.01,.03,.01),0),
   ('retinaculo','ligamento',r'^Flexor retinaculum of right wrist$',None,None,0),('arterias','arteria',r'^Right (deep palmar arch|radial artery|ulnar artery)$',('arterial',),(.01,.03,.01),0)],
  anchors=[('Escafoides',RE('scaphoid'),(-1,0,.3)),('Semilunar',RE('lunate'),(0,0,1)),('Piramidal',RE('triquetral'),(1,0,-.5)),('Pisiforme',RE('pisiform'),(.5,0,1)),
   ('Trapecio',RE('trapezium'),(-1,0,.5)),('Trapezoide',RE('trapezoid'),(0,0,-1)),('Grande (capitato)',RE('capitate'),(0,0,-1)),('Ganchoso',RE('hamate'),(1,0,.5)),
   ('Metacarpianos',RE('third metacarpal bone'),(0,0,-1)),('Falanges',r'^Proximal phalanx of right middle finger$',(0,0,-1)),('Eminencia tenar',RE('abductor pollicis brevis'),(-1,0,1)),
   ('Eminencia hipotenar',r'^Abductor digiti minimi of right hand$',(1,0,1)),('Interóseos',r'^Set of dorsal interossei of right hand$',(0,0,-1)),('Retináculo flexor (túnel carpiano)',r'^Flexor retinaculum of right wrist$',F),
   ('Arco palmar profundo',r'^Right deep palmar arch$',F),('Arteria radial',RE('radial artery'),(-1,0,0))])
LF=lambda rx:r'^Left ('+rx+r')$'
SYSTEMS['pie']=dict(out='pie.json',core=r'^(Left (talus|calcaneus|cuboid bone|(medial|intermediate|lateral) cuneiform bone|[a-z]+ metatarsal bone)|Navicular bone of left foot|.*phalanx of left (big|second|third|fourth|little) toe)$',amargin=.05,
  groups=[('tarso','h_tarso',r'^(Left (talus|calcaneus|cuboid bone|(medial|intermediate|lateral) cuneiform bone)|Navicular bone of left foot)$',None,None,0),
   ('metatarso','h_metatarso',LF('[a-z]+ metatarsal bone'),None,None,0),('falanges','h_falange',r'phalanx of left (big|second|third|fourth|little) toe$|^Sesamoid bone of left foot$',None,None,0),
   ('tibia_perone','contexto',LF('tibia|fibula'),SK,(.01,.04,.01),3000),('aquiles','tendon',LF('calcaneal tendon'),None,(.01,.04,.01),0),
   ('plantares','m_plantar',r'^(Left (abductor hallucis|flexor digitorum brevis)|Abductor digiti minimi of left foot|(Lateral|Medial) head of left flexor hallucis brevis|(Oblique|Transverse) head of left adductor hallucis|.* lumbrical of left foot|.* plantar interosseous of left foot|Flexor digiti minimi brevis of left foot)$',None,None,0),
   ('tendones','m_tendon',LF('tibialis posterior|fibularis longus|flexor hallucis longus|tibialis anterior|extensor hallucis longus'),None,(.01,.04,.01),0),
   ('ligamento','ligamento',LF('long plantar ligament'),None,None,0),('arterias','arteria',r'^Left (dorsalis pedis artery|posterior tibial artery|plantar arch|anterior tibial artery)$',('arterial',),(.01,.04,.01),0)],
  anchors=[('Astrágalo',LF('talus'),(0,1,0)),('Calcáneo',LF('calcaneus'),(0,-.3,-1)),('Navicular',r'^Navicular bone of left foot$',(-1,.5,0)),('Cuboides',LF('cuboid bone'),(1,0,0)),
   ('Cuneiformes',LF('medial cuneiform bone'),(-1,.5,0)),('Metatarsianos',LF('second metatarsal bone'),(0,1,0)),('Quinto metatarsiano',LF('fifth metatarsal bone'),(1,0,0)),
   ('Falanges',r'^Proximal phalanx of left big toe$',(0,1,0)),('Tendón de Aquiles',LF('calcaneal tendon'),(0,0,-1)),('Abductor del dedo gordo',LF('abductor hallucis'),(-1,-1,0)),
   ('Flexor corto de los dedos',LF('flexor digitorum brevis'),(0,-1,0)),('Tibial posterior',LF('tibialis posterior'),(-1,0,-.3)),('Peroneo largo',LF('fibularis longus'),(1,0,0)),
   ('Ligamento plantar largo',LF('long plantar ligament'),(0,-1,0)),('Arteria pedia',LF('dorsalis pedis artery'),(0,1,0)),('Arteria tibial posterior',LF('posterior tibial artery'),(-1,0,-1))])
SYSTEMS['boca']=dict(out='boca.json',core=r'(secondary (incisor|canine|premolar|molar) tooth|^Tongue)$',amargin=.04,
  groups=[('incisivos','d_incisivo',r'secondary incisor tooth$',None,None,0),('caninos','d_canino',r'secondary canine tooth$',None,None,0),
   ('premolares','d_premolar',r'secondary premolar tooth$',None,None,0),('molares','d_molar',r'secondary molar tooth$',None,None,0),
   ('encias','encia',r'^Gingiva of (upper|lower) jaw$',None,None,0),('lengua','lengua',r'^Tongue$',None,None,0),
   ('m_lengua','m_lengua',r'^(Left|Right) (genioglossus|hyoglossus)$',None,None,0),('paladar','m_paladar',r'^((Left|Right) (levator veli palatini|tensor veli palatini|palatopharyngeus)|Uvular muscle)$',None,None,0),
   ('hioides','h_hioides',r'^Hyoid bone$',None,None,0),('ctx_huesos','contexto',r'^(Mandible|(Left|Right) maxilla|(Left|Right) palatine bone)$',SK,(.02,.02,.02),6000)],
  anchors=[('Incisivo central',r'^Right upper central secondary incisor tooth$',F),('Incisivo lateral',r'^Left upper lateral secondary incisor tooth$',F),('Canino',r'^Right lower secondary canine tooth$',(-.5,-.3,1)),
   ('Primer premolar',r'^Left upper first secondary premolar tooth$',(1,0,.3)),('Primer molar',r'^Right lower first secondary molar tooth$',(-1,0,0)),('Segundo molar',r'^Left upper second secondary molar tooth$',(1,0,-.3)),
   ('Encía',r'^Gingiva of lower jaw$',(0,-1,1)),('Lengua',r'^Tongue$',(0,1,.3)),('Geniogloso',r'^Left genioglossus$',(0,-1,.4)),('Hiogloso',r'^Right hyoglossus$',(-1,-.3,0)),
   ('Úvula',r'^Uvular muscle$',(0,-1,-1)),('Elevador del velo del paladar',r'^Left levator veli palatini$',(1,0,-1)),('Hioides',r'^Hyoid bone$',(0,-1,1)),('Mandíbula',r'^Mandible$',(0,-1,.6))])
SYSTEMS['diafragma']=dict(out='diafragma.json',core=r'^(Diaphragm|(Left|Right) first rib|Manubrium)$',amargin=.15,
  groups=[('diafragma','m_diafragma',r'^Diaphragm$',None,None,0),('intercostales_ext','m_ic_ext',r'^[Ee]xternal intercostal muscle$',None,None,9000),
   ('intercostales_int','m_ic_int',r'^([Ii]nternal|[Ii]nnermost) intercostal muscle$',None,None,9000),('escalenos','m_escaleno',r'^(Left|Right) scalenus (anterior|medius|posterior)$',None,None,0),
   ('ecm','m_cuello',r'^(Left|Right) sternocleidomastoid$',None,None,0),('esofago','esofago',r'^Esophagus$',None,(.02,.02,.03),0),
   ('aorta','arteria',r'^(Thoracic aorta|Abdominal aorta|Descending aorta)$',('arterial',),(.02,.02,.03),0),('cava','vena',r'^Inferior vena cava$',('venous',),(.02,.02,.03),0),
   ('ctx_torax','contexto',r'^((Left|Right) [a-z]+ rib|Body of sternum|Manubrium|Xiphoid process|(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) thoracic vertebra|First lumbar vertebra|Second lumbar vertebra|Third lumbar vertebra)$',SK,None,9000)],
  anchors=[('Diafragma (cúpula derecha)',r'^Diaphragm$',(-.6,1,0)),('Centro tendinoso',r'^Diaphragm$',(0,1,.3)),('Pilares del diafragma',r'^Diaphragm$',(0,-1,-.6)),
   ('Intercostales externos',r'^[Ee]xternal intercostal muscle$',(1,.3,.6)),('Intercostales internos',r'^([Ii]nternal|[Ii]nnermost) intercostal muscle$',(-1,-.3,.6)),
   ('Escaleno anterior',r'^Right scalenus anterior$',(-.4,0,1)),('Esternocleidomastoideo',r'^Left sternocleidomastoid$',(1,0,1)),('Esófago (hiato esofágico)',r'^Esophagus$',(0,-1,0)),
   ('Aorta (hiato aórtico)',r'^(Thoracic aorta|Descending aorta)$',(0,-1,-1)),('Vena cava inferior',r'^Inferior vena cava$',(-1,0,0)),('Esternón',r'^Body of sternum$',F)])
SYSTEMS['bazo_timo']=dict(out='bazo_timo.json',core=r'^(Spleen|(Left|Right) lobe of thymus)$',amargin=.12,
  groups=[('bazo','bazo',r'^Spleen$',None,None,0),('timo','timo',r'^(Left|Right) lobe of thymus$',None,None,0),
   ('a_esplenica','arteria',r'^Splenic artery$',('arterial',),None,0),('v_esplenica','vena',r'^Splenic vein$',('venous',),None,0),
   ('estomago','estomago',r'^Stomach$',None,None,4000),('ctx_torax','contexto',r'^((Left|Right) [a-z]+ rib|Body of sternum|Manubrium|Xiphoid process)$',SK,None,8000)],
  anchors=[('Bazo',r'^Spleen$',(1,0,.3)),('Hilio esplénico',r'^Spleen$',(-1,0,.6)),('Arteria esplénica',r'^Splenic artery$',(0,1,1)),('Vena esplénica',r'^Splenic vein$',(0,-1,0)),
   ('Timo',r'^Left lobe of thymus$',F),('Estómago',r'^Stomach$',F),('Costillas 9–11 (bazo debajo)',r'^Left tenth rib$',(1,0,0))])

b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def src_mesh(sel,sysf,ex=None):
    """Devuelve una lista de trimesh (en coordenadas 4.0) para un regex o una selección v3."""
    if callable(sel): return sel()
    if isinstance(sel,tuple): return [v3mesh(f) for f in sel[1]]
    out=[]
    for p in parts(sel,sysf):
        if ex and re.search(ex,p['name']): continue
        pos,nor,idx=load(p);out.append(trimesh.Trimesh(pos,idx,vertex_normals=nor,process=False))
    return out
def build(cfg):
    core=src_mesh(cfg['core'],None);allv=np.vstack([m.vertices for m in core])
    mn=allv.min(0);mx=allv.max(0);C=(mn+mx)/2;S=3.4/(mx-mn).max()
    res={'source':cfg.get('source',''),'meshes':[],'anchors':{}};total=0
    for name,mat,sel,sysf,crop,maxv in cfg['groups']:
        ex=cfg.get('exclude_in',{}).get(name) or (cfg.get('exclude') if mat in('arteria','vena') else None)
        if cfg.get('maxv_total',('',0))[0]==name: maxv=cfg['maxv_total'][1]
        ms=src_mesh(sel,sysf,ex)
        if not ms: raise SystemExit(f'{name}: sin partes')
        if crop and cfg.get('slice'):  # corte limpio con 6 planos (sin bordes dentados)
            lo=mn-np.array(crop);hi=mx+np.array(crop);kept=[]
            for m in ms:
                for ax in range(3):
                    for sg,org_ in ((1,lo),(-1,hi)):
                        if m is None or not len(m.faces): break
                        nrm=np.zeros(3);nrm[ax]=sg
                        m=trimesh.intersections.slice_mesh_plane(m,nrm,org_)
                if m is not None and len(m.faces): kept.append(m)
            ms=kept
        elif crop:
            lo=mn-np.array(crop);hi=mx+np.array(crop);kept=[]
            for m in ms:
                cen=m.triangles_center;keep=np.all((cen>=lo)&(cen<=hi),1)
                if keep.any():
                    sub=m.submesh([np.where(keep)[0]],append=True);kept.append(sub)
            ms=kept
        m=trimesh.util.concatenate(ms)
        if crop and not cfg.get('slice'):  # quita fragmentos sueltos de los cortes
            comps=m.split(only_watertight=False,repair=False)
            if len(comps)>1: m=trimesh.util.concatenate([c for c in comps if len(c.faces)>=max(40,0.01*len(m.faces))])
        if maxv and len(m.vertices)>maxv and len(m.faces)>maxv*2:
            m=m.simplify_quadric_decimation(face_count=int(maxv*2))
        v=((np.asarray(m.vertices)-C)*S).astype(np.float32)
        n=np.asarray(m.vertex_normals,np.float32);f=np.asarray(m.faces)
        lo2=v.min(0);hi2=v.max(0);q=np.round((v-lo2)/np.maximum(hi2-lo2,1e-9)*65535).astype(np.uint16)
        nn=np.clip(np.round(n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-6)*127),-127,127).astype(np.int8)
        big=len(v)>65535
        e=dict(name=name,mat=mat,min=lo2.round(5).tolist(),max=hi2.round(5).tolist(),pos=b64(q),nor=b64(nn),idx=b64(f.astype(np.uint32 if big else np.uint16)))
        if big:e['i32']=True
        res['meshes'].append(e);total+=len(v);print(f'  {name}: {len(v)} vértices')
    for label,sel,d in cfg['anchors']:
        pts=np.vstack([mm.vertices for mm in src_mesh(sel,None)])
        am=cfg.get('amargin',.05);ins=np.all((pts>=mn-am)&(pts<=mx+am),1)
        if ins.sum()>10: pts=pts[ins]  # p. ej. un "set" que trae los dos miembros
        c=pts.mean(0);ext=pts.max(0)-pts.min(0)
        d=np.array(d,float);tgt=c+d/np.linalg.norm(d)*ext.max()
        p=pts[np.argmin(((pts-tgt)**2).sum(1))]
        res['anchors'][label]=[round(float(x),3) for x in (p-C)*S]
    print(f'  total {total} vértices')
    return res
if __name__=='__main__':
    for key,cfg in SYSTEMS.items():
        if ONLY and key not in ONLY: continue
        print(key,'->',cfg['out'])
        cfg['source']='BodyParts3D, © DBCLS'+(' (pulmones: BodyParts3D 3.0, CC BY-SA 2.1 JP)' if key in('resp','cpulm') else '')+', CC BY 4.0'
        out=build(cfg);path=os.path.join(ROOT,cfg['out'])
        json.dump(out,open(path,'w'),separators=(',',':'),ensure_ascii=False);print(f'  {os.path.getsize(path)/1e6:.2f} MB')
