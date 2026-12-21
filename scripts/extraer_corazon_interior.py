# Genera corazon_interior.json: lo que el visor usa para ver el corazón por dentro.
#  - Cavidades reales de las 4 cámaras (BodyParts3D 4.0, © DBCLS, CC BY 4.0).
#  - Ejes reales (punta, válvulas) para los planos de corte "4 cámaras" y "eje corto".
#  - Rótulos internos (válvulas, papilares, tabique, seno coronario).
#  - Sistema de conducción: ESQUEMA. No existe en BodyParts3D; su trayecto se calcula sobre la
#    geometría real (pared de la aurícula derecha, tabique interventricular, endocardio de los
#    ventrículos y músculos papilares) y el visor lo marca como esquema.
# Usa el mismo centro y escala que extraer_corazon.py, así encaja con corazon.json.
# Uso: python scripts/extraer_corazon_interior.py /tmp/human-atlas
import sys,os,re,json,base64,numpy as np
from scipy.spatial import cKDTree
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(sys.argv[1] if len(sys.argv)>1 else '/tmp/human-atlas','public','models')
P=json.load(open(os.path.join(SRC,'atlas.json')))['parts'];bufs={}
rng=np.random.default_rng(7)
def load(p):
    if p['chunk'] not in bufs: bufs[p['chunk']]=open(os.path.join(SRC,f"body-{p['chunk']}.bin"),'rb').read()
    b=bufs[p['chunk']];n=p['vertexCount']
    return (np.frombuffer(b,np.float32,n*3,p['positions']).reshape(-1,3).astype(float),
            np.frombuffer(b,np.int16,n*3,p['normals']).reshape(-1,3).astype(np.float32)/32767,
            np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3))
CORE=r'^Wall of (ventricle|left atrium|right atrium)$'
core=[p for p in P if re.match(CORE,p['name'])]
mn=np.array([min(p['bounds'][0][i] for p in core) for i in range(3)]);mx=np.array([max(p['bounds'][1][i] for p in core) for i in range(3)])
C=(mn+mx)/2;S=3.4/(mx-mn).max()
def get(rx):
    ps=[p for p in P if re.search(rx,p['name'])]
    if not ps: raise SystemExit('sin partes: '+rx)
    return (np.vstack([load(p)[0] for p in ps])-C)*S
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
r3=lambda v:[round(float(x),3) for x in v]
unit=lambda v:v/np.linalg.norm(v)

out={'source':'BodyParts3D 4.0, © DBCLS, CC BY 4.0 (sistema de conducción: esquema)','meshes':[]}
# ---------- cavidades reales ----------
for name,rx in [('cav_vi','^Cavity of left ventricle$'),('cav_vd','^Cavity of right ventricle$'),('cav_ai','^Cavity of left atrium$'),('cav_ad','^Cavity of right atrium$')]:
    V=[];N=[];F=[];off=0
    for p in P:
        if re.search(rx,p['name']):
            pos,nor,idx=load(p);V.append(pos);N.append(nor);F.append(idx+off);off+=len(pos)
    v=((np.vstack(V)-C)*S).astype(np.float32);n=np.vstack(N);f=np.vstack(F)
    lo=v.min(0);hi=v.max(0);q=np.round((v-lo)/(hi-lo)*65535).astype(np.uint16)
    nn=np.clip(np.round(n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-6)*127),-127,127).astype(np.int8)
    out['meshes'].append(dict(name=name,min=r3(lo),max=r3(hi),pos=b64(q),nor=b64(nn),idx=b64(f.astype(np.uint16))))

# ---------- puntos de referencia reales ----------
wall=get('^Wall of ventricle$');ra=get('^Wall of right atrium$')
lv=get('^Cavity of left ventricle$');rv=get('^Cavity of right ventricle$')
mv=get('leaflet of mitral valve').mean(0);tv=get('leaflet of tricuspid valve').mean(0)
avv=get('cusp of aortic valve').mean(0);pvv=get('cusp of pulmonary valve').mean(0)
# punta: punto de la cavidad del VI más lejano a la mitral, llevado a la pared
lvfar=lv[np.argmax(((lv-mv)**2).sum(1))];ax=unit(lvfar-mv)
apex=wall[np.argmax((wall-mv)@ax)]
L=float((apex-mv)@ax)
# plano de 4 cámaras: contiene el eje largo y las dos válvulas AV; se quita la mitad anterior
n4=unit(np.cross(ax,tv-mv))
if n4[2]>0:n4=-n4  # la normal mira hacia atrás: se conserva la mitad posterior
out['axes']={'apex':r3(apex),'mv':r3(mv),'tv':r3(tv),'av':r3(avv),'pv':r3(pvv),'long':r3(ax),'len':round(L,3)}
out['planes']={'cuatro':{'n':r3(n4),'p':r3((mv+tv)/2)},'corto':{'n':r3(ax),'p':r3(mv)}}

# tabique: endocardio septal de cada cavidad (puntos de una cavidad cercanos a la otra)
dLR,iLR=cKDTree(rv).query(lv);dRL,_=cKDTree(lv).query(rv)
sepL=lv[dLR<.45];sepR=rv[dRL<.45]
sep=(lv[dLR<.45]+rv[iLR[dLR<.45]])/2   # plano medio del tabique
def smooth(pts,it=3):
    p=np.array(pts,float)
    for _ in range(it):p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4
    return p
def septal_line(cav,sp,n=9,end=.8):
    """Recorre el tabique desde la base hacia la punta, sobre el endocardio de una cavidad."""
    t=(sp-mv)@ax;T=cKDTree(cav);pts=[]
    for a in np.linspace(.1,end,n):
        sel=sp[np.abs(t-a*L)<L*.07]
        if len(sel)<3:continue
        _,i=T.query(sel.mean(0));pts.append(cav[i])
    return smooth(np.array(pts))
def on_surface(a,b,cav,steps=14,jit=.05):
    """Curva de a hacia b proyectada sobre la superficie real de la cavidad, con leve irregularidad."""
    T=cKDTree(cav);pts=[]
    for u in np.linspace(0,1,steps):
        q=a+(b-a)*u+rng.normal(0,jit,3)*np.sin(np.pi*u)
        _,i=T.query(q);pts.append(cav[i]*.85+q*.15)
    return smooth(np.array(pts),2)
def purkinje(starts,cav,n,region):
    """Red de Purkinje: ramas que se abren por el endocardio hacia la punta y las paredes libres."""
    out=[];cand=cav[((cav-mv)@ax)>L*region]
    for k in range(n):
        s=starts[k%len(starts)];tgt=cand[rng.integers(len(cand))]
        main=on_surface(s,tgt,cav);out.append(main)
        for j in range(3):  # sub-ramas y ramas terciarias
            m=main[rng.integers(4,len(main)-2)];t2=cand[rng.integers(len(cand))]
            t2=m+(t2-m)*rng.uniform(.25,.45);sub=on_surface(m,t2,cav,8,.03);out.append(sub)
            for _ in range(2):
                m2=sub[rng.integers(2,len(sub)-1)];t3=cand[rng.integers(len(cand))];t3=m2+(t3-m2)*rng.uniform(.12,.22)
                out.append(on_surface(m2,t3,cav,5,.015))
    return out

# nodo SA: en la unión de la vena cava superior con la aurícula derecha (cara anterolateral)
svc=get('^Superior vena cava$');svb=svc[svc[:,1]<np.percentile(svc[:,1],12)].mean(0)
sa=ra[np.argmin(((ra-(svb+[-.15,-.1,.18]))**2).sum(1))]
# nodo AV: en el suelo del tabique interauricular, entre el seno coronario y la valva septal tricuspídea
cs=get('^Coronary sinus$');stl=get('^Septal leaflet of tricuspid valve$')
csn=cs[np.argmin(((cs-tv)**2).sum(1))];stt=stl[np.argmax(stl[:,1])]
avn=ra[np.argmin(((ra-(csn*.45+stt*.55))**2).sum(1))]
# haz de His: del nodo AV a la cresta del tabique muscular (bajo la válvula aórtica)
crest=sep[np.argmin(((sep-(avv*.5+tv*.5))**2).sum(1))]
his=smooth(np.array([avn,avn*.65+crest*.35+[0,-.04,0],avn*.3+crest*.7,crest]),2)
# ramas: derecha por el lado del VD hasta la banda moderadora y el papilar anterior; izquierda por el VI
rb=septal_line(rv,sepR);lb=septal_line(lv,sepL)
papd=get('^Anterior papillary muscle of right ventricle$');pbase=papd[np.argmin(((papd-apex)**2).sum(1))]
mod=on_surface(rb[-1],pbase,rv,10,.02)
papi=get('papillary muscle of left ventricle');pi=papi[np.argmin(((papi-apex)**2).sum(1))]
# la rama izquierda se divide en fascículo anterior y posterior
la=on_surface(lb[3],pi,lv,10,.02)
lpo=on_surface(lb[3],lv[np.argmax((lv-mv)@unit(np.cross(ax,n4)))]*.4+apex*.6,lv,10,.02)
T_ra=cKDTree(ra)
def along_wall(p0,d,n=6,step=.07):
    pts=[p0]
    for k in range(1,n):
        _,i=T_ra.query(pts[-1]+d*step);pts.append(ra[i]*.8+(pts[-1]+d*step)*.2)
    return smooth(np.array(pts),2)
racen=get('^Cavity of right atrium$').mean(0)
sac=along_wall(sa,unit(np.array([0,-1,0])+.3*unit(racen-sa)),7,.06)
avc=smooth(np.array([avn+(avn-crest)*.12,avn,avn*.8+crest*.2]),1)
cond={'sa':r3(sa),'av':r3(avn),'nodes':[{'k':'sa','r':.095,'pts':[r3(p) for p in sac]},{'k':'av','r':.08,'pts':[r3(p) for p in avc]}],
 'paths':[{'k':'his','r':.034,'t':.22,'pts':[r3(p) for p in his]},
          {'k':'rama_der','r':.024,'t':.32,'pts':[r3(p) for p in np.vstack([his[-1:],rb])]},
          {'k':'rama_der','r':.02,'t':.45,'pts':[r3(p) for p in mod]},
          {'k':'rama_izq','r':.026,'t':.32,'pts':[r3(p) for p in np.vstack([his[-1:],lb[:4]])]},
          {'k':'rama_izq','r':.02,'t':.42,'pts':[r3(p) for p in la]},
          {'k':'rama_izq','r':.02,'t':.42,'pts':[r3(p) for p in lpo]}]}
for p in purkinje([la[-1],lpo[-1],lb[-1],lb[-3]],lv,16,.3):cond['paths'].append({'k':'purkinje','r':.008 if len(p)>6 else .005,'t':.55,'pts':[r3(x) for x in p]})
for p in purkinje([mod[-1],rb[-1],rb[-3]],rv,10,.25):cond['paths'].append({'k':'purkinje','r':.007 if len(p)>6 else .0045,'t':.55,'pts':[r3(x) for x in p]})
out['conduccion']=cond

near=lambda pt,arr:arr[np.argmin(((arr-pt)**2).sum(1))]
pl=get('papillary muscle of left ventricle')
out['anchors_in']={
 'Válvula mitral':r3(near(mv+[0,.1,0],get('leaflet of mitral valve'))),
 'Válvula tricúspide':r3(near(tv+[0,.1,0],get('leaflet of tricuspid valve'))),
 'Válvula aórtica':r3(near(avv+[0,.15,0],get('cusp of aortic valve'))),
 'Válvula pulmonar':r3(near(pvv+[0,.15,0],get('cusp of pulmonary valve'))),
 'Músculos papilares (VI)':r3(pl.mean(0)),
 'Músculo papilar anterior (VD)':r3(papd.mean(0)),
 'Tabique interventricular':r3(sep[np.argmin(np.abs((sep-mv)@ax-L*.45))]),
 'Seno coronario':r3(near(cs.mean(0)+[0,0,-.1],cs)),
 'Cavidad del VI':r3(lv.mean(0)),'Cavidad del VD':r3(rv.mean(0)),
 'Aurícula izquierda (cavidad)':r3(get('^Cavity of left atrium$').mean(0)),'Aurícula derecha (cavidad)':r3(get('^Cavity of right atrium$').mean(0))}
out['anchors_cond']={'Nodo sinoauricular':r3(sa),'Nodo auriculoventricular':r3(avn),'Haz de His':r3(his[-1]),
 'Rama derecha':r3(rb[len(rb)//2]),'Rama izquierda':r3(lb[len(lb)//2]),'Fibras de Purkinje':r3(cond['paths'][7]['pts'][-4])}
path=os.path.join(ROOT,'corazon_interior.json')
json.dump(out,open(path,'w'),separators=(',',':'),ensure_ascii=False)
print('apex',r3(apex),'L',round(L,2),'sep',len(sep),'rb',len(rb),'lb',len(lb),'caminos',len(cond['paths']),f'{os.path.getsize(path)/1e6:.2f} MB')
