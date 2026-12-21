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

b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def src_mesh(sel,sysf,ex=None):
    """Devuelve una lista de trimesh (en coordenadas 4.0) para un regex o una selección v3."""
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
        if maxv and len(m.vertices)>maxv:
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
