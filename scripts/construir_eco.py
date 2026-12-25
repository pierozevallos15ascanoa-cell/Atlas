# Volumen de tejidos para el simulador de ecografía de procedimientos.html (pestaña POCUS).
#
# Convierte la anatomía real del maniquí en un volumen de etiquetas (un byte por vóxel de ~2,3 mm)
# que la página corta en vivo con el plano de la sonda para dibujar la ecografía:
#  - Real (BodyParts3D 4.0, © DBCLS, CC BY 4.0; pulmones de la 3.0, CC BY-SA 2.1 JP): hígado, bazo,
#    riñones, suprarrenales, páncreas, estómago, duodeno, yeyuno-íleon, colon y recto, vejiga, próstata,
#    vesícula y vías biliares, corazón (paredes, 4 cavidades, válvulas y músculos papilares), aorta y sus
#    ramas, cavas, porta y venas hepáticas, venas renales, esplénica y mesentérica, carótidas, yugulares,
#    subclavias, ilíacas y femorales, vasos pulmonares, tráquea, esófago, diafragma, músculos de la pared
#    y del cuello, huesos y cartílagos.  Piel: la del maniquí (MakeHuman CC0 ajustado a la piel real).
#  - Esquema (no existe en la fuente): tiroides, músculos rectos del abdomen, capas de la piel y la grasa
#    (por distancia a la piel), corteza / médula / seno renal (por distancia dentro del riñón) y los
#    espacios donde se junta el líquido libre, el derrame pericárdico y el pleural (por gravedad, para las
#    patologías que se encienden en la página).
#
# Uso, desde la raíz del repo:  python scripts/construir_eco.py /tmp/human-atlas /tmp/bp3d
#   -> eco.json  (cabecera + volumen comprimido con zlib en base64)
import sys,os,json,base64,zlib,re,numpy as np,trimesh
from scipy import ndimage as ndi
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import extraer_sistemas as E
ROOT=E.ROOT
CM=0.0196
PITCH=0.0045
LO=np.array([-0.31,-0.26,-0.33]);HI=np.array([0.31,1.36,0.25])
DIM=np.ceil((HI-LO)/PITCH).astype(int);print('dim',DIM,DIM.prod()/1e6,'M vóxeles')

# ---------- etiquetas ----------
T=dict(fuera=0,dermis=1,grasa=2,fondo=3,musculo=4,higado=5,bazo=6,corteza=7,medula=8,seno=9,pancreas=10,suprarrenal=11,
       estomago=12,delgado=13,colon=14,estomago_luz=33,delgado_luz=34,colon_luz=35,vejiga=15,prostata=16,pulmon=17,traquea=19,esofago=20,miocardio=21,vi=22,valva=23,vd=24,ai=25,ad=26,
       vesicula=27,hueso=28,cartilago=29,tiroides=30,diafragma=31)
# vasos: id -> (nombre, regex, tipo 'a'/'v'/'p', pista del sentido del flujo)
VASOS=[
 (40,'Aorta ascendente',r'^Ascending aorta$','a',(0,1,0)),(41,'Arco aórtico',r'^Arch of aorta$','a',(1,0,-.3)),
 (42,'Aorta torácica',r'^Descending thoracic aorta$','a',(0,-1,0)),(43,'Aorta abdominal',r'^Abdominal aorta$','a',(0,-1,0)),
 (44,'Tronco celíaco y AMS',r'^(Celiac trunk|Celiac artery|Trunk of superior mesenteric artery|Superior mesenteric artery)$','a',(0,-.5,1)),
 (45,'Arteria renal',r'^(Trunk of (left|right) renal artery|(Left|Right) renal artery)$','a',None),
 (46,'Arteria ilíaca',r'^(Left|Right) (common|external) iliac artery$','a',(0,-1,0)),(47,'Arteria femoral',r'^(Left|Right) femoral artery$','a',(0,-1,0)),
 (48,'Carótida',r'^(Left|Right) (common|internal) carotid artery$','a',(0,1,0)),(49,'Subclavia',r'^(Left|Right) subclavian artery$','a',None),
 (50,'Tronco braquiocefálico',r'^Brachiocephalic artery$','a',(0,1,0)),(51,'Arteria esplénica y hepática',r'^(Splenic artery|Common hepatic artery|Hepatic artery proper)$','a',None),
 (52,'Vena cava inferior',r'^Inferior vena cava$','v',(0,1,0)),(53,'Vena cava superior',r'^Superior vena cava$','v',(0,-1,0)),
 (54,'Venas hepáticas',r'^((Right|Middle|Left) hepatic vein|.*tributary of (right|middle|left) hepatic vein|Tributary of middle hepatic vein)$','v',(0,1,0)),
 (55,'Vena porta',r'^(Hepatic portal vein|Pre-hepatic portal vein|(Left|Right) portal vein|Trunk of (left|right) portal vein|.*branch of (left|right) portal vein)$','p',(0,1,0)),
 (56,'Vena esplénica y mesentérica',r'^(Splenic vein|Superior mesenteric vein)$','p',None),
 (57,'Vena renal',r'^(Left|Right) renal vein$','v',None),(58,'Vena ilíaca',r'^(Left|Right) (common|external) iliac vein$','v',(0,1,0)),
 (59,'Vena femoral',r'^(Left|Right) femoral vein$','v',(0,1,0)),(60,'Yugular interna',r'^(Left|Right) internal jugular vein$','v',(0,-1,0)),
 (61,'Subclavia y braquiocefálica',r'^(Left|Right) (subclavian|brachiocephalic) vein$','v',None),
 (62,'Tronco pulmonar',r'^(Pulmonary trunk|(Left|Right) pulmonary artery)$','a',None),(63,'Venas pulmonares',r'^(Left|Right) (superior|inferior) pulmonary vein$','v',None)]

def semi(name):
    d=json.load(open(os.path.join(ROOT,'semiologia.json')))
    m=[x for x in d['meshes'] if x['name']==name][0]
    q=np.frombuffer(base64.b64decode(m['pos']),dtype=np.uint16).reshape(-1,3).astype(float)
    p=np.array(m['min'])+q/65535*(np.array(m['max'])-np.array(m['min']))
    raw=base64.b64decode(m['idx']);dt=np.uint32 if m.get('i32') else np.uint16
    return trimesh.Trimesh(p,np.frombuffer(raw,dtype=dt).reshape(-1,3),process=False)
# marco del maniquí: v_maniquí = (v_4.0 - C)*S ; se mide con órganos reales que semiologia.json guarda tal cual
_a=[];_b=[]
for nm,rx in (('bazo',r'^Spleen$'),('vesicula',r'^Gallbladder$'),('estomago',r'^Stomach$')):
    r=trimesh.util.concatenate(E.src_mesh(rx,None)).vertices;q=semi(nm).vertices
    _a.append(np.ptp(q,0)/np.ptp(r,0));_b.append((r.min(0),q.min(0)))
S=float(np.median(np.concatenate(_a)));C=np.mean([rm-qm/S for rm,qm in _b],0)
print('marco S',S,'C',C,'dispersión',np.round(np.concatenate(_a),4),flush=True)
def tf(m): return trimesh.Trimesh((np.asarray(m.vertices)-C)*S,m.faces,process=False)
def tfp(pos): return (pos-C)*S
def src_mesh(rx,sysf=None): return [tf(m) for m in E.src_mesh(rx,sysf)]
def load_part(p):
    pos,nor,idx=E.load(p);return trimesh.Trimesh(tfp(pos),idx,process=False),tfp(pos)
def ms(rx,sysf=None):
    m=src_mesh(rx,sysf)
    if not m: raise SystemExit('sin partes: '+rx)
    return trimesh.util.concatenate(m)
def surf(mesh,dens=3.0):
    """Vóxeles que toca la superficie (puntos repartidos por área)."""
    A=mesh.area;n=int(min(4e6,max(2000,A/(PITCH/dens)**2)))
    p,_=trimesh.sample.sample_surface(mesh,n,seed=1)
    p=np.vstack([p,mesh.vertices])
    i=np.floor((p-LO)/PITCH).astype(int);ok=np.all((i>=0)&(i<DIM),1);i=i[ok]
    g=np.zeros(DIM,bool);g[i[:,0],i[:,1],i[:,2]]=True;return g
def solid(mesh,sig=.7,close=1):
    g=surf(mesh)
    if close: g=ndi.binary_closing(g,iterations=close)
    g=ndi.binary_fill_holes(g)|g
    if sig: g=ndi.gaussian_filter(g.astype(np.float32),sig)>.45
    return g
def parts_solid(rx,sysf=None,sig=.7):
    """Rellena cada parte por separado (así no se cierran huecos entre partes vecinas)."""
    ps=src_mesh(rx,sysf)
    if not ps: raise SystemExit('sin partes: '+rx)
    g=np.zeros(DIM,bool)
    for m in ps:
        if len(m.faces): g|=solid(m,sig)
    return g

L=np.zeros(DIM,np.uint8)
def put(mask,v,only=None):
    if only is not None: mask=mask&np.isin(L,only)
    L[mask]=v

# ---------- piel, dermis y grasa ----------
skin=semi('piel')
# dentro de la piel, corte por corte (la piel es cerrada; se quedan el tronco y las piernas, no los brazos)
from skimage.draw import polygon as _poly
inside=np.zeros(DIM,bool)
for j in range(DIM[1]):
    y=LO[1]+(j+.5)*PITCH
    sec=skin.section(plane_origin=[0,y,0],plane_normal=[0,1,0])
    if sec is None: continue
    for path in sec.discrete:
        q=np.asarray(path)
        if len(q)<3 or abs(q[:,0].mean())>.25: continue
        rr,cc=_poly((q[:,0]-LO[0])/PITCH-.5,(q[:,2]-LO[2])/PITCH-.5,(DIM[0],DIM[2]))
        inside[rr,j,cc]^=True
print('dentro',inside.sum(),flush=True)
xs=LO[0]+(np.arange(DIM[0])+.5)*PITCH;ys=LO[1]+(np.arange(DIM[1])+.5)*PITCH;zs=LO[2]+(np.arange(DIM[2])+.5)*PITCH
X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij')
inside&=np.abs(X)<.305   # sin los brazos
dsk=ndi.distance_transform_edt(inside)*PITCH/CM   # cm hasta la piel
tfat=np.where(Y>1.12,.5,np.where((Z>-.02)&(Y>-.05)&(Y<.75),1.7,np.where(Z<-.12,1.2,1.0)))
L[inside]=T['fondo'];L[inside&(dsk<tfat+.25)]=T['grasa'];L[inside&(dsk<.22)]=T['dermis']
print('piel lista',flush=True)

# ---------- músculos ----------
MUS=r'^((Left|Right) )?(psoas major|iliacus|sternocleidomastoid|sternothyroid|sternohyoid|omohyoid|thyrohyoid|scalenus (anterior|medius|posterior)|serratus anterior|pectoralis minor|external oblique|transversus thoracis|levator scapulae|splenius (capitis|cervicis)|iliocostalis (cervicis|lumborum|thoracis)|longissimus (capitis|cervicis|thoracis)|platysma)$|pectoralis major$|trapezius$|longus colli$|intercostal muscle$'
def mus_parts():
    out=[]
    for p in E.P:
        n=re.sub(r'^(Left|Right) ','',p['name'])
        if re.search(MUS,p['name'],re.I) or re.search(r'(pectoralis major|trapezius|longus colli|intercostal muscle)$',p['name'],re.I):
            out.append(load_part(p)[0])
    return out
for m in mus_parts():
    g=solid(m,sig=0) if m.area>0 else None
    if g is not None: put(g&inside,T['musculo'])
# rectos del abdomen (esquema: BodyParts3D no los trae)
rect=inside&(np.abs(X)>.007)&(np.abs(X)<.125)&(Y>.03)&(Y<.73)&(Z>0)&(dsk>=tfat+.25)&(dsk<tfat+1.25)
put(rect,T['musculo'],only=[T['fondo'],T['grasa']])
dia=surf(ms(r'^Diaphragm$'),4);dia=ndi.binary_dilation(dia)&inside;put(dia,T['diafragma'])
print('músculos listos',flush=True)

# ---------- órganos ----------
lung=np.zeros(DIM,bool)
for f in (7333,7337,7370,7371,7383): lung|=solid(tf(E.v3mesh(f)),sig=.8)
lung&=inside;put(lung,T['pulmon'])
ORG=[('higado',r'^(Hepatovenous segment .*|Caudate lobe of liver)$'),('bazo',r'^Spleen$'),('suprarrenal',r'^(Left|Right) adrenal gland$'),
     ('pancreas',r'^(Pancreas|Parenchyma of pancreas)$'),('estomago',r'^Stomach$'),('delgado',r'^(Duodenum|(Proximal|Middle|Distal) part of (jejunum|ileum)|Ileocecal junction)$'),
     ('colon',r'^(Cecum|Ascending colon|Transverse colon|Descending colon|Sigmoid colon|Rectum|Appendix)$'),('vejiga',r'^Urinary bladder$'),
     ('prostata',r'^(Prostate|(Left|Right) seminal vesicle)$'),('esofago',r'^Esophagus$'),('traquea',r'^Trachea$')]
CACHE='/tmp/eco_anat.npz'
if os.path.exists(CACHE) and '--rehacer' not in sys.argv:
    z=np.load(CACHE,allow_pickle=True);L[:]=z['L'];inside=z['inside'];kid=z['kid'];VI=z['VI'].item();print('anatomía desde la caché',flush=True)
else:
    for k,rx in ORG:
        put(parts_solid(rx,sig=1.0 if k=='vejiga' else .7)&inside,T[k]);print(' ',k,flush=True)
    # luz del tubo digestivo: lo que queda a más de ~3 mm de la pared
    for k in ('estomago','delgado','colon'):
        m=L==T[k];L[m&ndi.binary_erosion(m)]=T[k+'_luz']
    # riñones: corteza, médula (pirámides) y seno, por distancia hacia dentro
    kid=parts_solid(r'^(Left|Right) kidney$',sig=.8)&inside
    dk=ndi.distance_transform_edt(kid)*PITCH/CM
    put(kid,T['corteza']);put(kid&(dk>.55),T['medula']);put(kid&(dk>1.0),T['seno'])
    print('órganos listos',flush=True)
    # corazón: paredes, 4 cavidades, papilares y válvulas
    put(parts_solid(r'^Wall of (ventricle|left atrium|right atrium)$')&inside,T['miocardio'])
    for k,rx in (('vi','left ventricle'),('vd','right ventricle'),('ai','left atrium'),('ad','right atrium')):
        put(parts_solid(r'^Cavity of '+rx+'$',sig=.6)&inside,T[k])
    put(parts_solid(r'papillary muscle',('muscular',),sig=0)&inside,T['miocardio'])
    val=np.zeros(DIM,bool)
    for p in E.parts(r'(leaflet of (mitral|tricuspid) valve|cusp of (aortic|pulmonary) valve)$'):
        val|=surf(load_part(p)[0],4)
    put(val&inside,T['valva'])
    VI={}
    for vid,nom,rx,tp,hint in VASOS:
        ps=E.parts(rx)
        if not ps: print('  sin vaso',nom);continue
        g=np.zeros(DIM,bool)
        for p in ps: g|=solid(load_part(p)[0],sig=.5)
        g&=inside;put(g,vid);VI[vid]=dict(n=nom,t=tp)
        print('  vaso',nom,int(g.sum()),flush=True)
    put(parts_solid(r'^(Gallbladder|Cystic duct|Common hepatic duct|(Left|Right) hepatic duct)$',sig=.6)&inside,T['vesicula'])
    bones=np.zeros(DIM,bool);cart=np.zeros(DIM,bool)
    for p in E.parts(r'(rib$|costal cartilage$|^Manubrium$|^Body of sternum$|^Xiphoid process$|clavicle$|scapula$|hip bone$|^Sacrum$|^Coccyx$|vertebra$|humerus$|femur$|^Hyoid bone$|^Thyroid cartilage$|^Cricoid cartilage$|^Mandible$)',('skeletal',)):
        m,_=load_part(p);g=solid(m,sig=0,close=0)   # sin cierre: las costillas no engordan
        if re.search(r'cartilage$',p['name']): cart|=g
        else: bones|=g
    put(bones&inside,T['hueso']);put(cart&inside,T['cartilago'])
    print('corazón, vasos y huesos listos',flush=True)
    np.savez_compressed(CACHE,L=L,inside=inside,kid=kid,VI=np.array(VI,dtype=object))

# tiroides (esquema): dos lóbulos y el istmo pegados a la cara anterolateral de la tráquea real, bajo el
# cartílago cricoides, por dentro de las carótidas (fuera de la caché, para poder ajustarla sin rehacer todo)
L[L==T['tiroides']]=T['fondo']
tr=ms(r'^Trachea$').vertices;cr=ms(r'^Cricoid cartilage$').vertices
ytop=cr[:,1].min();seg=tr[(tr[:,1]<ytop)&(tr[:,1]>ytop-.06)];tc=seg.mean(0);trr=(seg[:,0].max()-seg[:,0].min())/2
th=np.zeros(DIM,bool)
for sx in (-1,1):
    c=np.array([tc[0]+sx*(trr+.004),ytop-.045,tc[2]+.017]);r=np.array([.013,.045,.017])
    th|=(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2)<1
ist=(np.abs(X-tc[0])<trr+.006)&(np.abs(Y-(ytop-.035))<.011)&(Z>tc[2]+trr*.6)&(Z<tc[2]+trr+.012)
th=(th|ist)&inside;put(th,T['tiroides'],only=[T['fondo'],T['grasa'],T['musculo']])
print('tiroides',int(th.sum()),'trr',round(float(trr),4),flush=True)

# riñón derecho: en la malla de origen sale aplanado (≈ 0,4 cm de grosor), sin médula ni seno.
# Se reemplaza por el izquierdo en espejo, centrado donde estaba el derecho (esquema: queda ≈ 2 cm más bajo).
_lab,_n=ndi.label(kid)
if _n>=2:
    _sz=[(_lab==i).sum() for i in range(1,_n+1)];_ids=np.argsort(_sz)[::-1][:2]+1
    _mL,_mR=[(_lab==i) for i in sorted(_ids,key=lambda i:-np.argwhere(_lab==i)[:,0].mean())]
    if ndi.distance_transform_edt(_mR).max()<3:
        _M=_mL[::-1].copy();_sh=np.round(np.argwhere(_mR).mean(0)-np.argwhere(_M).mean(0)).astype(int)+[-3,-3,4]   # ajuste: menos choque con psoas/cuadrado lumbar
        _M=np.roll(_M,tuple(_sh),axis=(0,1,2))&inside
        _free=np.isin(L,[T['fondo'],T['grasa'],T['musculo'],T['corteza'],T['delgado'],T['colon'],T['delgado_luz'],T['colon_luz']])
        L[_mR&~_M&np.isin(L,[T['corteza'],T['medula'],T['seno']])]=T['fondo']
        _M&=_free|_mR;kid=(kid&~_mR)|_M
        _dk=ndi.distance_transform_edt(_M)*PITCH/CM
        L[_M]=T['corteza'];L[_M&(_dk>.55)]=T['medula'];L[_M&(_dk>1.0)]=T['seno']
        print('riñón derecho en espejo',int(_mR.sum()),'->',int(_M.sum()),flush=True)

# diafragma delgado: solo la capa pegada al pulmón (o a la base del corazón); el resto pasa al tejido vecino
_d=L==T['diafragma'];_keep=_d&ndi.binary_dilation(np.isin(L,[T['pulmon']]),iterations=1)
_rest=_d&~_keep
if _rest.any():
    _src=np.where(_d,0,L);_idx=ndi.distance_transform_edt(_src==0,return_distances=False,return_indices=True)
    L[_rest]=_src[tuple(i[_rest] for i in _idx)]
print('diafragma',int(_d.sum()),'->',int((L==T['diafragma']).sum()),flush=True)

# ---------- volumen de patologías (P), aparte: 0 = nada ----------
#  1..63   líquido libre: 1 + región*21 + paso (región 0 Morison, 1 pelvis, 2 esplenorrenal; paso = vóxeles desde el inicio)
#  64..79  pericardio: 64 + distancia al corazón en vóxeles
#  96..159 pleura: 96 + lado*32 + altura(cm)*2 + profundo
P=np.zeros(DIM,np.uint8)
def centro(m): return np.array(np.nonzero(m)).mean(1)
def contacto(a,b):
    da=ndi.distance_transform_edt(~a);db=ndi.distance_transform_edt(~b);s=da+db
    s[~inside]=1e9;i=np.unravel_index(np.argmin(s),s.shape);return np.array(i)
kidL=kid&(X>0);kidR=kid&(X<0)
seedM=contacto(L==T['higado'],kidR);seedS=contacto(L==T['bazo'],kidL)
bl=L==T['vejiga'];bi=np.array(np.nonzero(bl))
seedP=np.array([int(bi[0].mean()),int(bi[1].mean()),int(bi[2].min())-1])   # fondo de saco: detrás de la vejiga
VISC=[T[k] for k in ('higado','bazo','corteza','delgado','colon','vejiga','estomago','prostata')]
peri_org=np.isin(L,VISC);borde=peri_org&~ndi.binary_erosion(peri_org)
ok=inside&(Y<.80)&(Y>-.06)&((L==T['fondo'])|borde)
reg=np.full(DIM,255,np.uint8);stp=np.zeros(DIM,np.uint8);cur=np.zeros(DIM,bool)
for r,sd in enumerate((seedM,seedP,seedS)):
    b=np.zeros(DIM,bool);b[tuple(np.clip(sd,0,DIM-1))]=True;b=ndi.binary_dilation(b,iterations=2)&ok
    if not b.any(): b=np.zeros(DIM,bool);b[tuple(np.clip(sd,0,DIM-1))]=True
    reg[b]=r;cur|=b
for k in range(1,21):
    for r in range(3):
        nb=ndi.binary_dilation(reg==r)&ok&~cur
        reg[nb]=r;stp[nb]=k;cur|=nb
m=cur;P[m]=1+reg[m].astype(np.int32)*21+stp[m]
print('líquido libre',[int(((reg==r)&m).sum()) for r in range(3)],flush=True)
cor=np.isin(L,[T['miocardio'],T['vi'],T['vd'],T['ai'],T['ad'],T['valva']])
dc=ndi.distance_transform_edt(~cor)
band=(dc>0)&(dc<16)&inside&np.isin(L,[T['fondo'],T['pulmon'],T['grasa']])
P[band]=64+np.minimum(dc[band],15).astype(np.uint8)
lung=L==T['pulmon']
dl=ndi.distance_transform_edt(lung)*PITCH/CM
for sd,side in ((0,X<0),(1,X>0)):
    mm=lung&side
    if not mm.any(): continue
    zmin=Z[mm].min();ymin=Y[mm].min()
    h=((Z-zmin)*1.0+(Y-ymin)*.5)/CM
    sel=mm&(h<16)&(P==0)
    P[sel]=96+sd*32+np.minimum(h[sel],15).astype(np.uint8)*2+(dl[sel]>1.6)
print('espacios listos',flush=True)

# ---------- sentido del flujo (Doppler): distancia geodésica dentro de los vasos ----------
# arterias: crece desde la raíz aórtica; venas: crece desde la aurícula derecha (el flujo va hacia ella);
# porta: crece desde la confluencia esplenomesentérica (flujo hepatópeto); tronco pulmonar desde el VD.
def geo(mask,seed,steps=400):
    d=np.full(DIM,-1,np.int16);cur=seed&mask;d[cur]=0
    sl=tuple(slice(max(0,a.min()-2),a.max()+3) for a in np.nonzero(mask))
    M=mask[sl];C_=cur[sl];D=d[sl]
    for k in range(1,steps):
        nb=ndi.binary_dilation(C_)&M&~C_
        if not nb.any(): break
        D[nb]=k;C_|=nb
    d[sl]=D;return d
art=np.isin(L,[40,41,42,43,44,45,46,47,48,49,50,51])
ven=np.isin(L,[52,53,54,57,58,59,60,61])
por=np.isin(L,[55,56]);pul=L==62;pv=L==63
dil=lambda m,n=2:ndi.binary_dilation(m,iterations=n)
FL=np.zeros(tuple(DIM)+(3,),np.float32);FM=np.zeros(DIM,bool)
for mask,seed,sg in ((art,dil(L==T['vi'],3)|dil(L==T['valva'],2),1),(ven,dil(L==T['ad'],3),-1),(pul,dil(L==T['vd'],3),1),(pv,dil(L==T['ai'],3),-1),
                     (por,dil((L==56),1)&dil(L==55,2),1)):
    if not mask.any(): continue
    if not (seed&mask).any():
        # sin contacto: siembra en la parte del vaso más cercana a la semilla
        ds=ndi.distance_transform_edt(~seed);ds[~mask]=1e9;seed=np.zeros(DIM,bool);seed[np.unravel_index(np.argmin(ds),DIM)]=True
    d=geo(mask,seed).astype(np.float32)
    # partes no alcanzadas (vasos sueltos): cada componente se siembra en su punto más cercano a la semilla
    lab_,n=ndi.label(mask&(d<0))
    if n:
        ds=ndi.distance_transform_edt(~seed)
        for c in range(1,n+1):
            cm=lab_==c
            if cm.sum()<4: continue
            q=np.where(cm,ds,1e9);sd=np.zeros(DIM,bool);sd[np.unravel_index(np.argmin(q),DIM)]=True
            dd=geo(cm,sd,200).astype(np.float32);d[cm]=dd[cm]+ds[np.unravel_index(np.argmin(q),DIM)]
    w=mask.astype(np.float32);dv=np.where(mask,np.maximum(d,0),0)
    num=ndi.gaussian_filter(dv,1.2);den=ndi.gaussian_filter(w,1.2)+1e-6;sm=num/den
    g=np.stack(np.gradient(sm),-1)*sg
    nrm_=np.linalg.norm(g,axis=-1,keepdims=True)+1e-9
    FL[mask]=(g/nrm_)[mask];FM|=mask
# cavidades: el flujo se calcula en la página (llenado en diástole, eyección en sístole)
def octa(v):
    v=v/np.maximum(np.abs(v).sum(-1,keepdims=True),1e-9);x,y,z=v[...,0],v[...,1],v[...,2]
    ox=np.where(z<0,(1-np.abs(y))*np.sign(x+1e-9),x);oy=np.where(z<0,(1-np.abs(x))*np.sign(y+1e-9),y)
    return np.clip(np.round((ox*.5+.5)*254)+1,1,255).astype(np.uint8),np.clip(np.round((oy*.5+.5)*254)+1,1,255).astype(np.uint8)
fx,fy=octa(FL);fx[~FM]=0;fy[~FM]=0
print('flujo listo',int(FM.sum()),flush=True)

# ---------- referencias para la página ----------
w=lambda i:[round(float(LO[a]+(i[a]+.5)*PITCH),4) for a in range(3)]
gb=np.array(np.nonzero(L==T['vesicula']))
gbz=gb[:,np.argmin(gb[1])]
ao=np.array(np.nonzero(L==43));aoc=[]
for yi in range(ao[1].min(),ao[1].max()+1,3):
    s_=ao[:,ao[1]==yi]
    if s_.shape[1]: aoc.append(w([s_[0].mean(),yi,s_[2].mean()]))
bi=np.array(np.nonzero(L==T['vejiga']))
CAV={k:w(centro(L==T[k])) for k in ('vi','vd','ai','ad')}
# cálculo: dentro de la vesícula, en la parte más declive del fondo (lejos de la pared)
_gb=L==T['vesicula'];_dg=ndi.distance_transform_edt(_gb)
_c=np.array(np.nonzero(_dg>=max(2,_dg.max()*.55)));_k=np.argsort(_c[1])[:max(1,_c.shape[1]//6)];CALC=w(_c[:,_k].mean(1))
apex=np.array(np.nonzero(L==T['vi']));ap=apex[:,np.argmax(apex[0]*0.6-apex[1]*0.5+apex[2]*0.5)]
meta=dict(source='BodyParts3D 4.0 © DBCLS (CC BY 4.0; pulmones de la 3.0, CC BY-SA 2.1 JP); piel: MakeHuman (CC0). Tiroides, rectos del abdomen, capas de la piel, zonas del riñón, luz intestinal y espacios de líquido: esquema.',
  lo=[round(float(v),4) for v in LO],pitch=PITCH,dim=[int(v) for v in DIM],T=T,vasos={int(k):v for k,v in VI.items()},
  ref=dict(calculo=CALC,corazon=w(centro(cor)),cav=CAV,apex=w(ap),vesicula_fondo=w(gbz),aorta=aoc,rinones=[w(centro(kidR)),w(centro(kidL))],
           vejiga=w(centro(L==T['vejiga'])),morison=w(seedM),pelvis=w(seedP),esplenorrenal=w(seedS)))
def pack(a): return base64.b64encode(zlib.compress(np.ascontiguousarray(a.transpose(2,1,0)).tobytes(),9)).decode()   # x más rápido, luego y, luego z
meta['vol']=pack(L);meta['pat']=pack(P);meta['fx']=pack(fx);meta['fy']=pack(fy)
json.dump(meta,open(os.path.join(ROOT,'eco.json'),'w'),separators=(',',':'),ensure_ascii=False)
np.save('/tmp/eco_L.npy',L);np.save('/tmp/eco_P.npy',P)
print('eco.json',round(os.path.getsize(os.path.join(ROOT,'eco.json'))/1e6,2),'MB; etiquetas',np.unique(L).size)
