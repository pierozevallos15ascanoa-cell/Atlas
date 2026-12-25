# Modelos para la radiografía simulada (pestaña «Rayos X» de procedimientos.html).
#
# La página proyecta mallas cerradas con WebGL: suma, por cada píxel, el largo que el rayo recorre dentro de
# cada malla (cara de atrás + , cara de adelante −) multiplicado por la atenuación de su tejido.  Por eso
# aquí todo se guarda como mallas **cerradas y bien orientadas**, en el marco del maniquí (el de semiologia.json):
#  - Real (BodyParts3D 4.0, © DBCLS, CC BY 4.0): todo el esqueleto y los cartílagos costales (en alta), tráquea,
#    bronquios principales y árboles bronquiales segmentarios (aire; dicen a qué lóbulo pertenecen).
#  - Real, rehecho cerrado (vóxeles de 2,5 mm + marching cubes): los 5 lóbulos pulmonares, el corazón, hígado,
#    bazo, riñones, estómago, colon, intestino delgado y vejiga del maniquí.
#  - Esquema (no existe en la fuente): el árbol vascular pulmonar dentro de cada pulmón (las «marcas pulmonares»),
#    hecho con colonización del espacio desde las arterias y venas pulmonares reales del hilio, con grosor por la
#    ley de Murray.
# La piel (el contorno del cuerpo) se toma de semiologia.json en la página.
#
# Uso, desde la raíz del repo:  python scripts/construir_rx.py /tmp/human-atlas /tmp/bp3d   -> rx.json
import sys,os,json,base64,re,numpy as np,trimesh
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure
import fast_simplification as fs
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import extraer_sistemas as E
ROOT=E.ROOT;CM=0.0196

def semi(name):
    d=json.load(open(os.path.join(ROOT,'semiologia.json')))
    m=[x for x in d['meshes'] if x['name']==name][0]
    q=np.frombuffer(base64.b64decode(m['pos']),dtype=np.uint16).reshape(-1,3).astype(float)
    p=np.array(m['min'])+q/65535*(np.array(m['max'])-np.array(m['min']))
    raw=base64.b64decode(m['idx']);dt=np.uint32 if m.get('i32') else np.uint16
    return trimesh.Trimesh(p,np.frombuffer(raw,dtype=dt).reshape(-1,3),process=False)
# marco del maniquí (igual que construir_eco.py): v = (v_4.0 − C)·S
_a=[];_b=[]
for nm,rx in (('bazo',r'^Spleen$'),('vesicula',r'^Gallbladder$'),('estomago',r'^Stomach$')):
    r=trimesh.util.concatenate(E.src_mesh(rx,None)).vertices;q=semi(nm).vertices
    _a.append(np.ptp(q,0)/np.ptp(r,0));_b.append((r.min(0),q.min(0)))
S=float(np.median(np.concatenate(_a)));C=np.mean([rm-qm/S for rm,qm in _b],0)
print('marco',S,C,flush=True)
def tf(v): return (np.asarray(v)-C)*S

def orient(m):
    """Cerrada y con las caras hacia afuera (si no, el grosor sale negativo)."""
    m=trimesh.Trimesh(m.vertices,m.faces,process=True)
    trimesh.repair.fix_winding(m)
    if m.is_watertight and m.volume<0: m.invert()
    return m
def simp(m,target):
    if len(m.faces)<=target: return m
    v,f=fs.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.int32),target_reduction=1-target/len(m.faces))
    return trimesh.Trimesh(v,f,process=True)

def cerrar(mesh,pitch=.005*.5/0.0196*0.0196,sig=1.0,target=6000,rellenar=True):
    """Rehace una malla abierta como sólido cerrado: vóxeles → relleno → marching cubes (pitch en unidades del maniquí)."""
    pitch=0.0025/0.51*1.0   # 2,5 mm
    lo=mesh.bounds[0]-6*pitch;hi=mesh.bounds[1]+6*pitch;dim=np.ceil((hi-lo)/pitch).astype(int)+1
    A=mesh.area;n=int(min(4e6,max(200000,A/(pitch/6)**2)))
    p,_=trimesh.sample.sample_surface(mesh,n,seed=1);p=np.vstack([p,mesh.vertices])
    i=np.clip(np.floor((p-lo)/pitch).astype(int),0,dim-1);g=np.zeros(dim,bool);g[i[:,0],i[:,1],i[:,2]]=True
    g=ndi.binary_closing(g,iterations=2)
    if rellenar: g=ndi.binary_fill_holes(g)|g
    f=ndi.gaussian_filter(g.astype(np.float32),sig)
    v,fc,_,_=measure.marching_cubes(f,.5,spacing=(pitch,)*3)
    m=trimesh.Trimesh(v+lo,fc[:,::-1],process=True)
    # quedarse con las piezas grandes
    ps=m.split(only_watertight=False);ps=[q for q in ps if len(q.faces)>200] or ps
    m=trimesh.util.concatenate(ps)
    return orient(simp(m,target))

OUT=[]
def add(name,mat,m,extra=None,ori=True):
    m=orient(m) if ori else m
    v=np.asarray(m.vertices);f=np.asarray(m.faces)
    if len(v)>65535: raise SystemExit(f'{name}: demasiados vértices {len(v)}')
    lo=v.min(0);hi=v.max(0);q=np.round((v-lo)/np.maximum(hi-lo,1e-9)*65535).astype(np.uint16)
    o=dict(name=name,mat=mat,min=[round(float(x),5) for x in lo],max=[round(float(x),5) for x in hi],
           pos=base64.b64encode(q.tobytes()).decode(),idx=base64.b64encode(f.astype(np.uint16).tobytes()).decode())
    if extra: o.update(extra)
    OUT.append(o);return m

def base():
    global cur,nv,ix
    # ---------- huesos y cartílagos (4.0, en alta) ----------
    nb=0;grp={}
    for p in E.parts(r'.',('skeletal',)):
        nm=p['name']
        if re.search(r'(disk|meniscus|ligament|tendon|membrane|labrum)',nm,re.I): continue
        pos,nor,idx=E.load(p);m=trimesh.Trimesh(tf(pos),idx,process=True)
        if len(m.faces)<20: continue
        cart=bool(re.search(r'cartilage',nm,re.I))
        k=('cart' if cart else 'hueso');grp.setdefault(k,[]).append(m)
    for k,ms in grp.items():
        # se juntan de a varias piezas en mallas de < 65 mil vértices
        cur=[];nv=0;ix=0
        def flush():
            global cur,nv,ix
            if not cur: return
            mm=trimesh.util.concatenate(cur);add(f'{k}{ix}',k,mm);ix+=1;cur=[];nv=0
        for m in ms:
            m=orient(simp(m,max(300,int(len(m.faces)*.55))))
            if nv+len(m.vertices)>60000: flush()
            cur.append(m);nv+=len(m.vertices)
        flush();print(k,len(ms),'piezas',flush=True)

    # ---------- vía aérea (aire) ----------
    LOBE={'Right apical':'lsd','Right posterior':'lsd','Right anterior':'lsd','Right lateral':'lm','Right medial':'lm','Medial':'lm',
          'Right superior':'lid','Right medial basal':'lid','Right anterior basal':'lid','Right lateral basal':'lid','Right posterior basal':'lid',
          'Left apicoposterior':'lsi','Left anterior':'lsi','Superior lingular':'lsi','Inferior lingular':'lsi',
          'Left superior':'lii','Left anterior basal':'lii','Left medial basal':'lii','Left lateral basal':'lii','Left posterior basal':'lii','Left anteromedial basal':'lii'}
    tr=[];br={}
    for p in E.parts(r'(^Trachea$|main bronchus|lobar bronch|bronchial tree)'):
        nm=p['name'];pos,nor,idx=E.load(p);m=trimesh.Trimesh(tf(pos),idx,process=True)
        lob=None
        for k2,v2 in LOBE.items():
            if nm.startswith(k2+' segmental') or nm.startswith(k2+' bronchial') : lob=v2
        if re.search('Trachea|main bronchus',nm): tr.append(m)
        else: br.setdefault(lob or 'x',[]).append(m)
    add('traquea','aire',cerrar(trimesh.util.concatenate(tr),target=5000))
    for lob,ms in br.items(): add('bronquios_'+lob,'bronquio',orient(trimesh.util.concatenate(ms)),{'lob':lob})
    print('vía aérea',{k:len(v) for k,v in br.items()},flush=True)

    # ---------- órganos del maniquí, cerrados ----------
    LOB={};SOL={}
    for nm,mat,tg in (('corazon','corazon',12000),('higado','higado',12000),('bazo','bazo',2500),('rinones','rinon',3000),('estomago','estomago',3000),
                      ('colon','colon',8000),('intestino','delgado',8000),('vejiga','vejiga',1500)):
        m0=trimesh.Trimesh(semi(nm).vertices,semi(nm).faces,process=True)
        m=orient(simp(m0,tg)) if m0.is_watertight else cerrar(m0,target=tg)
        if not m.is_watertight: m=cerrar(m0,target=tg)
        add(nm,mat,m);SOL[nm]=m
        print(nm,len(m.faces),m.is_watertight,round(m.volume,5),flush=True)
    # lóbulos en una sola rejilla: sin el mediastino (corazón, grandes vasos, esófago, tráquea) y sin pisarse entre sí
    # (si se pisan, el aire se cuenta dos veces y el corazón se ve gris)
    pitch=0.0025/0.51;lo=np.array([-.30,.58,-.26]);hi=np.array([.30,1.20,.22]);dim=np.ceil((hi-lo)/pitch).astype(int)+1
    def vox(mesh,fill=True,close=2):
        n=int(min(4e6,max(200000,mesh.area/(pitch/6)**2)));p,_=trimesh.sample.sample_surface(mesh,n,seed=1);p=np.vstack([p,mesh.vertices])
        i=np.floor((p-lo)/pitch).astype(int);ok=np.all((i>=0)&(i<dim),1);i=i[ok];g=np.zeros(dim,bool);g[i[:,0],i[:,1],i[:,2]]=True
        if close: g=ndi.binary_closing(g,iterations=close)
        return ndi.binary_fill_holes(g)|g if fill else g
    med=vox(SOL['corazon'],close=0)
    for p in E.parts(r'^(Ascending aorta|Arch of aorta|Descending thoracic aorta|Pulmonary trunk|(Left|Right) pulmonary artery|Superior vena cava|Inferior vena cava|Esophagus|Trachea|(Left|Right) main bronchus proper|(Left|Right) brachiocephalic vein|Brachiocephalic artery)$'):
        pos,nor,idx=E.load(p);med|=vox(trimesh.Trimesh(tf(pos),idx,process=True),close=1)
    med=ndi.binary_dilation(med,iterations=1);usado=med.copy()
    for nm,tg in (('pulmon_lsd',15000),('pulmon_lid',15000),('pulmon_lm',9000),('pulmon_lsi',15000),('pulmon_lii',15000)):
        g=vox(cerrar(semi(nm),target=20000),close=1)&~usado;usado|=g
        f=ndi.gaussian_filter(g.astype(np.float32),.8)
        v,fc,_,_=measure.marching_cubes(f,.5,spacing=(pitch,)*3)
        m=trimesh.Trimesh(v+lo,fc[:,::-1],process=True);ps=[q for q in m.split(only_watertight=False) if len(q.faces)>300]
        mc=trimesh.util.concatenate(ps)
        for t2 in (tg,int(tg*1.3),int(tg*.8),int(tg*1.6),int(tg*.65)):
            m=orient(simp(mc,t2))
            if m.is_watertight: break
        k=nm.split('_')[1];add(nm,'lobulo',m,{'lob':k});LOB[k]=m
        print(nm,len(m.faces),m.is_watertight,round(m.volume,5),flush=True)

    return OUT,LOB
import pickle
CACHE='/tmp/rx_cache.pkl'
if os.path.exists(CACHE) and '--rehacer' not in sys.argv:
    OUT,LOBV=pickle.load(open(CACHE,'rb'));LOB={k:trimesh.Trimesh(v,f,process=False) for k,(v,f) in LOBV.items()}
    print('caché',len(OUT),flush=True)
else:
  OUT,LOB=base()
  LOBV={k:(np.asarray(m.vertices),np.asarray(m.faces)) for k,m in LOB.items()}
  pickle.dump((OUT,LOBV),open(CACHE,'wb'))
# ---------- árbol vascular pulmonar (esquema) ----------
class Dentro:
    """Prueba de 'dentro' con una rejilla de vóxeles (más liviana que contains); cada lóbulo se rellena por separado."""
    def __init__(s,meshes,pitch=.004):
        b0=np.min([m.bounds[0] for m in meshes],0);b1=np.max([m.bounds[1] for m in meshes],0)
        s.lo=b0-3*pitch;s.p=pitch;dim=np.ceil((b1+3*pitch-s.lo)/pitch).astype(int)+1;s.dim=dim;s.g=np.zeros(dim,bool)
        for mesh in meshes:
            n=int(min(4e6,max(200000,mesh.area/(pitch/6)**2)));q,_=trimesh.sample.sample_surface(mesh,n,seed=2)
            i=np.clip(np.floor((q-s.lo)/pitch).astype(int),0,dim-1);g=np.zeros(dim,bool);g[i[:,0],i[:,1],i[:,2]]=True
            g=ndi.binary_fill_holes(ndi.binary_closing(g,iterations=2));s.g|=ndi.binary_erosion(g,iterations=1)
    def __call__(s,p):
        i=np.floor((np.asarray(p)-s.lo)/s.p).astype(int);ok=np.all((i>=0)&(i<s.dim),1);r=np.zeros(len(i),bool)
        r[ok]=s.g[i[ok,0],i[ok,1],i[ok,2]];return r
def mesh_tree(nodes,par,rad,sides=6):
    V=[];F=[];ang=np.linspace(0,2*np.pi,sides,endpoint=False)
    for i in range(len(nodes)):
        j=par[i]
        if j<0: continue
        a=nodes[j];b=nodes[i];d=b-a;L=np.linalg.norm(d)
        if L<1e-6: continue
        d/=L;u=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);w=np.cross(d,u)
        r0=rad[i]*1.08;r1=rad[i]
        ring0=a+r0*(np.cos(ang)[:,None]*u+np.sin(ang)[:,None]*w);ring1=b+r1*(np.cos(ang)[:,None]*u+np.sin(ang)[:,None]*w)
        o=len(V);V.extend(ring0);V.extend(ring1);V.append(a);V.append(b);ca=o+2*sides;cb=ca+1
        for k in range(sides):
            k2=(k+1)%sides
            F.append([o+k,o+k2,o+sides+k2]);F.append([o+k,o+sides+k2,o+sides+k])
            F.append([ca,o+k2,o+k]);F.append([cb,o+sides+k,o+sides+k2])
    m=trimesh.Trimesh(np.array(V),np.array(F),process=False)
    return m
def colonizar(root,attr,dirs0,D=.009,di=.09,dk=.011,itmax=500):
    nodes=[np.array(root)];par=[-1]
    # tronco inicial hacia el pulmón
    tA=cKDTree(attr)
    for s in range(40):
        nodes.append(nodes[-1]+dirs0*D);par.append(len(nodes)-2)
        if s>=2 and tA.query(nodes[-1])[0]<di*.6: break
    A=attr.copy();seen=set();NMAX=14000
    for it in range(itmax):
        if len(A)==0: break
        t=cKDTree(np.array(nodes));dd,ii=t.query(A,distance_upper_bound=di)
        ok=np.isfinite(dd)
        if not ok.any(): break
        grow={}
        for a,i in zip(A[ok],ii[ok]):
            v=a-nodes[i];v/=np.linalg.norm(v)+1e-9;grow.setdefault(i,[]).append(v)
        added=0
        for i,vs in grow.items():
            d=np.mean(vs,0);n=np.linalg.norm(d)
            if n<.3: d=vs[0];n=1.0   # tirones opuestos: sigue al primero (si no, se repite el mismo nodo)
            p=nodes[i]+d/n*D;key=tuple(np.round(p/(D*.4)).astype(int))
            if key in seen: continue
            seen.add(key);nodes.append(p);par.append(i);added+=1
        if len(nodes)>NMAX: break
        t=cKDTree(np.array(nodes));kill=t.query(A)[0]<dk;A=A[~kill]
        if not added: break
    nodes=np.array(nodes);par=np.array(par)
    # radios por la ley de Murray (r^2.7 se suma hacia el tronco)
    ch=[[] for _ in nodes]
    for i,j in enumerate(par):
        if j>=0: ch[j].append(i)
    rad=np.zeros(len(nodes));rl=0.065*CM  # 0,65 mm en las puntas
    for i in range(len(nodes)-1,-1,-1):
        rad[i]=rl if not ch[i] else (np.sum(rad[ch[i]]**2.7))**(1/2.7)
    return nodes,par,rad
hil={}
for side,rxa,rxv,sg in (('d',r'^Right pulmonary artery$',r'^Right (superior|inferior) pulmonary vein$',-1),('i',r'^Left pulmonary artery$',r'^Left (superior|inferior) pulmonary vein$',1)):
    pa=tf(E.verts(rxa));pv=tf(E.verts(rxv))
    ra=pa[np.argmax(pa[:,0]*sg)];rv=pv[np.argmax(pv[:,0]*sg-pv[:,1]*.5)]
    lobs=[LOB[k] for k in (('lsd','lm','lid') if side=='d' else ('lsi','lii'))]
    lung=trimesh.util.concatenate(lobs);din=Dentro(lobs);print('dentro',side,int(din.g.sum()),flush=True)
    rng=np.random.default_rng(3 if side=='d' else 5)
    lo,hi=lung.bounds;pts=rng.uniform(lo,hi,(40000,3));pts=pts[din(pts)]
    print('atractores',side,len(pts),flush=True)
    segs=[]
    for nm,root,sub in (('art',ra,pts[::2]),('ven',rv,pts[1::2])):
        d0=np.array([sg,0.0,0.0]);nodes,par,rad=colonizar(root,sub,d0)
        inl=din(nodes);keep=inl|(np.arange(len(nodes))<4)
        for i,j in enumerate(par):
            if j>=0 and keep[i] and keep[j]: segs.append((nodes[j],nodes[i],rad[i]))
        hil[side+nm]=[round(float(x),4) for x in root]
        print('árbol',side,nm,len(nodes),'nodos','raíz',np.round(rad[0]/CM*10,1),'mm',flush=True)
    # unión de todos los tubos en vóxeles de 1 mm (así las bifurcaciones no se cuentan dos veces) → malla cerrada
    vp=0.001/0.51;A=np.array([s[0] for s in segs]);B=np.array([s[1] for s in segs]);R=np.array([s[2] for s in segs])
    vlo=np.minimum(A.min(0),B.min(0))-R.max()-3*vp;vhi=np.maximum(A.max(0),B.max(0))+R.max()+3*vp;vd=np.ceil((vhi-vlo)/vp).astype(int)+1
    G=np.zeros(vd,np.float32)
    for a_,b_,r_ in segs:
        r_=max(r_,.75*vp);i0=np.maximum(np.floor((np.minimum(a_,b_)-r_-vlo)/vp).astype(int)-1,0);i1=np.minimum(np.ceil((np.maximum(a_,b_)+r_-vlo)/vp).astype(int)+2,vd)
        X,Y,Z=np.meshgrid(*[vlo[k]+(np.arange(i0[k],i1[k])+.5)*vp for k in range(3)],indexing='ij');P=np.stack([X,Y,Z],-1)
        ab=b_-a_;t=np.clip(((P-a_)@ab)/max(ab@ab,1e-12),0,1);dd=np.linalg.norm(P-(a_+t[...,None]*ab),axis=-1)
        sub=G[i0[0]:i1[0],i0[1]:i1[1],i0[2]:i1[2]];np.maximum(sub,np.clip(.5+(r_-dd)/vp,0,1),out=sub)
    G=ndi.gaussian_filter(G,.5)
    v,fc,_,_=measure.marching_cubes(G,.5,spacing=(vp,)*3)
    m=trimesh.Trimesh(v+vlo,fc[:,::-1],process=True);print('vasos',side,len(m.faces),'caras antes',flush=True)
    print('estanca antes',m.is_watertight,flush=True)
    for t2 in (60000,70000,50000,80000,90000):
        if t2>=len(m.faces): mm=orient(m);break
        v2,f2=fs.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.int32),target_reduction=1-t2/len(m.faces),agg=3)
        mm=trimesh.Trimesh(v2,f2,process=True);trimesh.repair.fill_holes(mm);mm=orient(mm)
        _,cnt=np.unique(mm.edges_sorted,axis=0,return_counts=True);nb=int((cnt%2==1).sum())
        print(' prueba',t2,mm.is_watertight,'bordes',nb,flush=True)
        if mm.is_watertight or nb==0: break
    add(f'vasos_{side}','vaso',mm,{'side':side})
    print('vasos',side,len(mm.faces),mm.is_watertight,round(mm.volume*132651,1),'cm3',flush=True)

# ---------- puntos de referencia para los rótulos ----------
def cen(name): return [round(float(x),4) for x in [o for o in OUT if o['name']==name][0]['min']]
ref={'hilio':hil}
json.dump({'source':'BodyParts3D 4.0 (© DBCLS, CC BY 4.0) en el marco del maniquí; árbol vascular pulmonar = esquema','meshes':OUT,'ref':ref},
          open(os.path.join(ROOT,'rx.json'),'w'),separators=(',',':'))
print('rx.json',round(os.path.getsize(os.path.join(ROOT,'rx.json'))/1e6,2),'MB',len(OUT),'mallas')
