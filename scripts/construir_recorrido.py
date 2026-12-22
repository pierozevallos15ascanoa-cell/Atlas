# Genera recorrido.json: cuerpo liviano para el "Recorrido del fármaco" de farmacologia.html.
# Usa la piel y los órganos de semiologia.json (BodyParts3D © DBCLS, CC BY 4.0; piel de MakeHuman, CC0) y el
# encéfalo de encefalo.json (BodyParts3D), escalado y colocado dentro de la cabeza. Las mallas se simplifican
# (fast_simplification). Los puntos de paso de las rutas siguen las arterias reales cuando existen
# (aorta, carótida, femoral, poplítea); el resto sale de los centros de los órganos (las rutas son esquema).
# Uso, desde la raíz del repo:  python scripts/construir_recorrido.py
import json,base64,os,numpy as np,fast_simplification as fs
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def dec(m):
    q=np.frombuffer(base64.b64decode(m['pos']),np.uint16).reshape(-1,3).astype(float)
    lo=np.array(m['min']);hi=np.array(m['max']);V=lo+q/65535*(hi-lo)
    F=np.frombuffer(base64.b64decode(m['idx']),np.uint32 if m.get('i32') or len(V)>65535 else np.uint16).reshape(-1,3).astype(np.int64)
    return V,F
S={m['name']:dec(m) for m in json.load(open(os.path.join(ROOT,'semiologia.json')))['meshes']}
E={m['name']:dec(m) for m in json.load(open(os.path.join(ROOT,'encefalo.json')))['meshes']}
def merge(parts):
    V=[];F=[];n=0
    for v,f in parts:V.append(v);F.append(f+n);n+=len(v)
    return np.vstack(V),np.vstack(F)
def simp(V,F,faces):
    r=1-min(1,faces/len(F))
    if r<=0:return V,F
    v,f=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_reduction=r);return v.astype(float),f.astype(np.int64)
def normals(V,F):
    N=np.zeros_like(V);fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3):np.add.at(N,F[:,k],fn)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def enc(name,V,F):
    lo=V.min(0);hi=V.max(0);N=normals(V,F)
    return dict(name=name,min=lo.round(5).tolist(),max=hi.round(5).tolist(),pos=b64(np.round((V-lo)/(hi-lo)*65535).astype(np.uint16)),
        nor=b64(np.clip(np.round(N*127),-127,127).astype(np.int8)),idx=b64(F.astype(np.uint16 if len(V)<65536 else np.uint32)),i32=len(V)>=65536)
# ---------- encéfalo dentro de la cabeza ----------
skV=S['piel'][0]
hd=skV[(skV[:,1]>1.5)&(skV[:,1]<1.6)&(np.abs(skV[:,0])<.03)]
zf,zb=hd[:,2].max(),hd[:,2].min();ytop=skV[:,1].max()
bV,bF=merge([E[k] for k in('frontal','parietal','temporal','occipital','insula_cingulo')])
cV,cF=merge([E[k] for k in('cerebelo','tronco')])
allb=np.vstack([bV,cV]);L=allb[:,2].max()-allb[:,2].min()
sc=(zf-zb)*.80/L
def place(V):
    W=V*sc;zc=(allb[:,2].max()+allb[:,2].min())/2*sc;W[:,2]+= (zf+zb)/2-zc+.006
    W[:,1]+= ytop-.035-allb[:,1].max()*sc;return W
bV=place(bV);cV=place(cV)
print('cabeza z',round(zb,3),round(zf,3),'escala encéfalo',round(sc,4))
# ---------- mallas ----------
OUT=[]
def add(name,V,F,faces):V,F=simp(V,F,faces);OUT.append(enc(name,V,F));print(name,len(V),'vért.',len(F),'caras')
add('piel',*S['piel'],16000)
add('cerebro',bV,bF,9000);add('cerebelo',cV,cF,4000)
add('corazon',*S['corazon'],3000)
add('pulmones',*merge([S[k] for k in S if k.startswith('pulmon_')]),7000)
add('higado',*S['higado'],3000)
add('estomago',*S['estomago'],1200);add('intestino',*S['intestino'],4000);add('colon',*S['colon'],3000)
add('rinones',*S['rinones'],1600);add('vejiga',*S['vejiga'],250);add('vesicula',*S['vesicula'],400);add('bazo',*S['bazo'],600)
add('laringe',*S['laringe'],1500)
aV,aF=S['arterias'];add('arterias',aV,aF,12000)
# ---------- puntos de paso ----------
c=lambda k:S[k][0].mean(0)
def slab(V,y0,y1,cond):
    s=(V[:,1]>y0)&(V[:,1]<y1)&cond(V);return V[s].mean(0)
P={}
P['corazon']=c('corazon');P['higado']=c('higado');P['estomago']=c('estomago');P['intestino']=c('intestino');P['colon']=c('colon')
P['vesicula']=c('vesicula');P['vejiga']=c('vejiga');P['bazo']=c('bazo')
lv=np.vstack([S[k][0] for k in('pulmon_lsd','pulmon_lm','pulmon_lid')]);P['pulmonD']=lv.mean(0)
lv=np.vstack([S[k][0] for k in('pulmon_lsi','pulmon_lii')]);P['pulmonI']=lv.mean(0)
rk=S['rinones'][0];P['rinonD']=rk[rk[:,0]<0].mean(0);P['rinonI']=rk[rk[:,0]>0].mean(0)
P['cerebro']=bV.mean(0)+np.array([0,.02,.01])
lx=S['laringe'][0];P['laringe']=lx.mean(0);P['traquea']=np.array([0,lx[:,1].min()-.03,lx[:,2].mean()-.01])
P['carina']=np.array([0,P['traquea'][1]-.12,P['traquea'][2]-.01])
P['bronquioD']=(P['carina']+P['pulmonD'])/2;P['bronquioI']=(P['carina']+P['pulmonI'])/2
ey=S['ojos'][0][:,1].mean()
def face(y):
    s=skV[(np.abs(skV[:,1]-y)<.012)&(np.abs(skV[:,0])<.012)];return np.array([0,y,s[:,2].max()])
P['boca']=face(ey-.14)-np.array([0,0,.03]);P['nariz']=face(ey-.06)-np.array([0,0,.025])
P['faringe']=np.array([0,ey-.15,(zf+zb)/2+.01]);P['senos']=np.array([0,ey-.06,(zf+zb)/2+.05])
P['esofago']=np.array([0,P['carina'][1],P['carina'][2]-.05])
sv=S['estomago'][0];P['cardias']=sv[sv[:,1]>sv[:,1].max()-.03].mean(0)
P['duodeno']=np.array([-.04,P['estomago'][1]-.05,P['estomago'][2]])
P['porta']=np.array([-.03,S['higado'][0][:,1].min()+.04,P['higado'][2]])
P['cava']=np.array([-.02,(P['higado'][1]+P['corazon'][1])/2+.02,P['corazon'][2]-.03])
P['aortaArco']=P['corazon']+np.array([.01,.12,-.03])
ax=lambda y0,y1:slab(aV,y0,y1,lambda V:(np.abs(V[:,0])<.045)&(V[:,2]<.02))
for k,y in(('aortaTor',.7),('aortaAbd',.42)):P[k]=ax(y-.03,y+.03)
P['aortaBif']=slab(aV,.22,.3,lambda V:(np.abs(V[:,0])<.06)&(V[:,2]<.03))
P['carotida']=slab(aV,1.16,1.24,lambda V:(V[:,0]<0)&(V[:,0]>-.07))
P['yugular']=P['carotida']+np.array([-.015,0,.01])
P['iliaca']=slab(aV,.0,.08,lambda V:(V[:,0]<-.02)&(V[:,0]>-.15))
P['femoral']=slab(aV,-.3,-.22,lambda V:V[:,0]<0)
P['poplitea']=slab(aV,-.82,-.74,lambda V:V[:,0]<0)
ks=skV[(np.abs(skV[:,1]-P['poplitea'][1])<.02)&(skV[:,0]<0)&(skV[:,0]>-.3)];P['rodilla']=ks.mean(0)+np.array([0,0,.02])
P['muslo']=P['femoral']+np.array([-.03,-.15,.02])
P['ureterD']=(P['rinonD']+P['vejiga'])/2+np.array([.02,0,0]);P['ureterI']=(P['rinonI']+P['vejiga'])/2-np.array([.02,0,0])
P['renalD']=(P['aortaAbd']+P['rinonD'])/2;P['celiaca']=(P['aortaTor']+P['higado'])/2
out=dict(source='BodyParts3D © DBCLS (CC BY 4.0), pulmones BodyParts3D 3.0 (CC BY-SA 2.1 JP), piel MakeHuman (CC0)',meshes=OUT,pts={k:np.round(v,4).tolist() for k,v in P.items()})
s=json.dumps(out,separators=(',',':'));open(os.path.join(ROOT,'recorrido.json'),'w').write(s);print(round(len(s)/1e6,2),'MB',len(P),'puntos')
