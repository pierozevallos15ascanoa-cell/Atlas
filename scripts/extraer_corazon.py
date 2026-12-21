# Genera corazon.json desde BodyParts3D (© DBCLS, CC BY 4.0), usando la copia
# procesada del repositorio github.com/ashemag/human-atlas (código MIT).
# Uso, desde la raíz del repo:
#   git clone --depth 1 https://github.com/ashemag/human-atlas /tmp/human-atlas
#   python scripts/extraer_corazon.py /tmp/human-atlas
# Imprime ANCHORS (posiciones de los rótulos) para pegar en index.html.
# El mismo método sirve para otros órganos: cambia el núcleo (CORE) y los grupos (G).
import sys,os,re,json,base64,numpy as np,trimesh
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(sys.argv[1] if len(sys.argv)>1 else '/tmp/human-atlas','public','models')
d=json.load(open(os.path.join(SRC,'atlas.json')));P=d['parts'];bufs={}
def load(p):
    if p['chunk'] not in bufs: bufs[p['chunk']]=open(os.path.join(SRC,f"body-{p['chunk']}.bin"),'rb').read()
    b=bufs[p['chunk']];n=p['vertexCount']
    return (np.frombuffer(b,np.float32,n*3,p['positions']).reshape(-1,3),
            np.frombuffer(b,np.int16,n*3,p['normals']).reshape(-1,3).astype(np.float32)/32767,
            np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3))
def get(n): return np.vstack([load(p)[0] for p in P if p['name']==n])
CORE=r'^Wall of (ventricle|left atrium|right atrium)$'
# (nombre, regex de partes, sistemas permitidos, es_vaso -> recorte inferior)
G=[('miocardio',CORE,None,0),('valvulas',r'(cusp of|leaflet of)',None,0),('papilares',r'papillary',None,0),
 ('aorta',r'^(Ascending aorta|Arch of aorta|Brachiocephalic artery|Left common carotid artery|Left subclavian artery|Descending thoracic aorta)$',('arterial',),1),
 ('pulmonar',r'^(Pulmonary trunk|Left pulmonary artery|Right pulmonary artery)$',None,1),
 ('cavas',r'^(Superior vena cava|Inferior vena cava)$',None,1),
 ('venas_pulmonares',r'^(Left|Right) (superior|inferior) pulmonary vein$',None,1),
 ('coronarias',r'(coronary|interventricular branch|interventricular artery|Diagonal branch|Conus branch|Circumflex|Marginal branch|ventricular branch of right|Right conus artery)',('arterial',),0),
 ('venas_cardiacas',r'(cardiac vein|Coronary sinus|interventricular vein|Posterior vein of left ventricle|marginal vein)',('venous',),0)]
core=[p for p in P if re.match(CORE,p['name'])]
mn=np.array([min(p['bounds'][0][i] for p in core) for i in range(3)]);mx=np.array([max(p['bounds'][1][i] for p in core) for i in range(3)])
C=(mn+mx)/2;S=3.4/(mx-mn).max()
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
out={'source':'BodyParts3D 4.0, © DBCLS, CC BY 4.0','meshes':[]}
for name,rx,sysf,vessel in G:
    lo=mn-.03;hi=mx+[.03,.06,.03];lo[1]=mn[1]+(0.028 if vessel else -0.012)
    if vessel: hi[0]=mx[0]-0.005
    V=[];N=[];F=[];off=0
    for p in P:
        if not re.search(rx,p['name']) or (sysf and p['system'] not in sysf): continue
        pos,nor,idx=load(p);cen=pos[idx].mean(1);keep=np.all((cen>=lo)&(cen<=hi),1)
        if not keep.any(): continue
        V.append(pos);N.append(nor);F.append(idx[keep]+off);off+=len(pos)
    V=np.vstack(V);N=np.vstack(N);F=np.vstack(F);used=np.unique(F);r=np.full(len(V),-1);r[used]=np.arange(len(used))
    m=trimesh.Trimesh((V[used]-C)*S,r[F],vertex_normals=N[used],process=False)
    if vessel:  # quita fragmentos sueltos de los cortes
        comps=m.split(only_watertight=False);m=trimesh.util.concatenate([c for c in comps if len(c.faces)>0.04*len(m.faces)])
    v=np.asarray(m.vertices,np.float32);n=np.asarray(m.vertex_normals,np.float32);f=np.asarray(m.faces)
    lo2=v.min(0);hi2=v.max(0);q=np.round((v-lo2)/(hi2-lo2)*65535).astype(np.uint16)
    nn=np.clip(np.round(n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-6)*127),-127,127).astype(np.int8)
    out['meshes'].append(dict(name=name,min=lo2.round(5).tolist(),max=hi2.round(5).tolist(),pos=b64(q),nor=b64(nn),idx=b64(f.astype(np.uint16))))
    print(name,len(v),'vértices')
json.dump(out,open(os.path.join(ROOT,'corazon.json'),'w'),separators=(',',':'))
near=lambda pt,arr:arr[np.argmin(((arr-pt)**2).sum(1))]
wall=get('Wall of ventricle');ra=get('Wall of right atrium');la=get('Wall of left atrium')
cl=get('Cavity of left ventricle').mean(0);cr=get('Cavity of right ventricle').mean(0)
band=wall[np.abs(wall[:,1]-cl[1])<.008]
A={'Ventrículo izquierdo':band[np.argmax(band[:,0]+0.3*band[:,2])],
   'Ventrículo derecho':near(cr+[-0.02,-0.02,0.07],wall),
   'Aurícula derecha':near(get('Cavity of right atrium').mean(0)+[-.05,0,.02],ra),
   'Aurícula izquierda':near(get('Cavity of left atrium').mean(0)+[.03,0,-.05],la)}
ar=get('Arch of aorta');A['Arco aórtico']=ar[np.argmax(ar[:,1])]
pt=get('Pulmonary trunk');A['Tronco pulmonar']=near(pt.mean(0)+[0,0,.03],pt)
sv=get('Superior vena cava');A['Vena cava superior']=near(sv.mean(0)+[-.02,.01,0],sv)
da=get('Trunk of anterior interventricular branch of left coronary artery');A['Descendente anterior']=da[len(da)//2]
rc=get('Trunk of right coronary artery');A['Coronaria derecha']=rc[len(rc)//2]
print('const ANCHORS='+json.dumps({k:[round(float(x),3) for x in (v-C)*S] for k,v in A.items()},ensure_ascii=False)+';')
