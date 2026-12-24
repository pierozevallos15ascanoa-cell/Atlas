"""Aparato reproductor femenino (ESQUEMA) sobre la pelvis real de BodyParts3D 4.0.

BodyParts3D es un modelo masculino: no trae útero, trompas, ovarios ni vagina. Estos órganos se
modelan con código (superficies suaves por barrido de secciones elípticas, tamaños de adulta:
útero 7,5 × 5 × 2,5 cm, ovarios 3 × 2 × 1 cm, trompas de ~10 cm) y se colocan con medidas tomadas de
la pelvis real (sínfisis, promontorio, vejiga, recto). Pelvis, sacro, vejiga, recto y arterias
ilíacas son los reales. Uso:
  python scripts/construir_reproductor_f.py /tmp/human-atlas /tmp/bp3d   # -> reproductor_f.json
"""
import sys,os,json,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import extraer_sistemas as E

def bez(P,n):
    P=np.array(P,float);t=np.linspace(0,1,n)[:,None];out=np.zeros((n,3))
    # Catmull-Rom por los puntos de control
    pts=np.vstack([P[0]*2-P[1],P,P[-1]*2-P[-2]]);seg=len(P)-1;res=[]
    for i in range(seg):
        p0,p1,p2,p3=pts[i:i+4];m=n//seg+2
        for u in np.linspace(0,1,m,endpoint=False):
            res.append(.5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3))
    res.append(P[-1]);res=np.array(res)
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(res,axis=0),axis=1))];s=np.linspace(0,L[-1],n)
    return np.stack([np.interp(s,L,res[:,k]) for k in range(3)],1)

def frames(C,side=None):
    T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)
    if side is not None:  # órganos de la línea media: eje lateral fijo
        X=np.tile(np.array(side,float),(len(C),1));B=np.cross(T,X);B/=np.linalg.norm(B,axis=1,keepdims=True);X=np.cross(B,T)
        return T,X,B
    ref=np.array([0,0,1.]) if abs(T[0,2])<.9 else np.array([1.,0,0])
    X=[np.cross(T[0],ref)];X[0]/=np.linalg.norm(X[0])
    for i in range(1,len(C)):  # transporte paralelo
        x=X[-1]-np.dot(X[-1],T[i])*T[i];X.append(x/np.linalg.norm(x))
    X=np.array(X);B=np.cross(T,X);return T,X,B

def loft(C,rx,ry,seg=40,cap=(True,True),side=None,bump=None):
    """Superficie por barrido: en cada punto de C una elipse (rx,ry). Los extremos con cap se cierran en domo."""
    n=len(C);T,X,B=frames(C,side);a=np.linspace(0,2*np.pi,seg,endpoint=False)
    t=np.linspace(0,1,n);f=np.ones(n)
    k=max(3,n//7)
    if cap[0]: f[:k]=np.sqrt(np.sin(np.linspace(0,np.pi/2,k)))
    if cap[1]: f[-k:]=np.minimum(f[-k:],np.sqrt(np.sin(np.linspace(np.pi/2,0,k))))
    V=[]
    for i in range(n):
        r1=rx(t[i])*f[i];r2=ry(t[i])*f[i]
        ring=C[i]+np.outer(np.cos(a)*r1,X[i])+np.outer(np.sin(a)*r2,B[i])
        if bump is not None: ring+=bump(ring)
        V.append(ring)
    V=np.vstack(V);F=[]
    for i in range(n-1):
        for j in range(seg):
            a0=i*seg+j;a1=i*seg+(j+1)%seg;b0=a0+seg;b1=a1+seg;F+=[[a0,b0,a1],[a1,b0,b1]]
    F=np.array(F)
    if cap[0]: V=np.vstack([V,C[0]]);c=len(V)-1;F=np.vstack([F,[[c,(j+1)%seg,j] for j in range(seg)]])
    if cap[1]: V=np.vstack([V,C[-1]]);c=len(V)-1;o=(n-1)*seg;F=np.vstack([F,[[c,o+j,o+(j+1)%seg] for j in range(seg)]])
    m=trimesh.Trimesh(V,F,process=True);trimesh.repair.fix_normals(m);return m

def ellipsoid(c,r,R=np.eye(3),sub=4,rough=0,seed=0):
    m=trimesh.creation.icosphere(subdivisions=sub);v=m.vertices*np.array(r)
    if rough:
        rng=np.random.default_rng(seed);d=rng.normal(size=(6,3));d/=np.linalg.norm(d,axis=1,keepdims=True)
        u=m.vertices;v=v*(1+rough*sum(np.exp(-((u@di)-1)**2*8)*rng.uniform(-1,1) for di in d))[:,None]
    m.vertices=v@R.T+c;return m

def smooth(x,y):return lambda t:np.interp(t,x,y)

# ---- medidas de la pelvis real ----
cerv=np.array([0,.883,-.046])        # orificio cervical externo (entre vejiga y recto)
U=bez([cerv,[0,.905,-.040],[0,.928,-.026],[0,.947,-.008],[0,.957,.010]],70)   # útero en anteversoflexión
utw=smooth([0,.30,.40,.70,.88,1],[.0115,.0125,.0145,.024,.026,.024]);utt=smooth([0,.35,.6,1],[.011,.0115,.017,.017])
def utero():return [loft(U,utw,utt,seg=56,side=(1,0,0))]
def endometrio():
    Ui=U[int(.06*len(U)):int(.93*len(U))]
    return [loft(Ui,smooth([0,.35,.45,1],[.0022,.0024,.004,.015]),smooth([0,1],[.0022,.0026]),seg=36,side=(1,0,0))]
V=bez([[0,.808,.004],[0,.835,-.018],[0,.862,-.036],[0,.884,-.052]],50)
def vagina():return [loft(V,smooth([0,.2,.8,1],[.0105,.012,.014,.0155]),smooth([0,.5,1],[.0055,.0065,.012]),seg=44,side=(1,0,0))]
cornu=lambda s:U[int(.86*len(U))]+np.array([s*.021,.0,-.004])
ov=lambda s:np.array([s*.054,.928,-.042])
def Rz(a):c,sn=np.cos(a),np.sin(a);return np.array([[c,-sn,0],[sn,c,0],[0,0,1]])
def Rx(a):c,sn=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-sn],[0,sn,c]])
def ovarios():return [ellipsoid(ov(s),(.0085,.015,.0065),Rz(s*.5)@Rx(.35),sub=4,rough=.05,seed=3+s) for s in (-1,1)]
def tuba(s):return bez([cornu(s),cornu(s)+[s*.012,.003,-.002],[s*.044,.958,-.014],[s*.063,.952,-.03],[s*.068,.936,-.048],[s*.058,.92,-.06]],60)
def trompas():
    out=[]
    for s in (-1,1):
        C=tuba(s);out.append(loft(C,smooth([0,.3,.55,.85,1],[.0024,.0026,.0042,.0055,.0085]),smooth([0,.3,.55,.85,1],[.0024,.0026,.0042,.0055,.0085]),seg=28,cap=(True,False)))
        T=C[-1]-C[-2];T/=np.linalg.norm(T);_,X,B=frames(C);X,B=X[-1],B[-1]
        for k,a in enumerate(np.linspace(0,2*np.pi,11,endpoint=False)):  # fimbrias
            d=np.cos(a)*X+np.sin(a)*B;L=.008+.003*np.sin(k*2.1)
            p0=C[-1]+d*.0075;F=bez([p0,p0+T*.004+d*.003,p0+T*L*.9+d*.006],10)
            out.append(loft(F,smooth([0,1],[.0012,.0007]),smooth([0,1],[.0012,.0007]),seg=10))
        F=bez([C[-1]+np.array([-s*.004,-.006,.004]),(C[-1]+ov(s))/2+[-s*.004,0,.004],ov(s)+[0,.012,.002]],14)  # fimbria ovárica
        out.append(loft(F,smooth([0,1],[.0013,.0011]),smooth([0,1],[.0013,.0011]),seg=10))
    return out
def lig_ovarico():return [loft(bez([cornu(s)+[-s*.002,-.008,-.008],[s*.034,.932,-.03],ov(s)+[-s*.007,.0,.0]],20),smooth([0,1],[.0025,.0028]),smooth([0,1],[.002,.0022]),seg=14) for s in (-1,1)]
def lig_redondo():return [loft(bez([cornu(s)+[0,-.004,.006],[s*.045,.94,.012],[s*.066,.925,.03],[s*.074,.91,.045]],30),smooth([0,1],[.0022,.0016]),smooth([0,1],[.0022,.0016]),seg=12) for s in (-1,1)]
def arterias_utero():
    out=[]
    for s in (-1,1):
        p0=np.array([s*.062,.944,-.064]);lat=np.array([s*.016,.889,-.045])
        A=bez([p0,[s*.045,.915,-.06],[s*.03,.896,-.052],lat],30)
        out.append(loft(A,smooth([0,1],[.0022,.0019]),smooth([0,1],[.0022,.0019]),seg=12))
        # rama ascendente tortuosa por el borde del útero
        idx=np.linspace(.08,.86,14);pts=[]
        for i,t in enumerate(idx):
            q=U[int(t*(len(U)-1))];w=utw(t)
            pts.append(q+[s*(w+.003+.0025*(i%2)),0,(-.003 if i%2 else .002)])
        A=bez([lat]+pts+[cornu(s)+[s*.006,-.004,-.006],ov(s)+[-s*.006,.012,.004]],80)
        out.append(loft(A,smooth([0,1],[.0016,.0012]),smooth([0,1],[.0016,.0012]),seg=10))
        A=bez([[s*.035,1.06,-.06],[s*.05,1.0,-.07],[s*.064,.96,-.062],ov(s)+[s*.004,.014,-.004]],40)  # arteria ovárica (lig. suspensorio)
        out.append(loft(A,smooth([0,1],[.0016,.0014]),smooth([0,1],[.0016,.0014]),seg=10))
    return out
SK=('skeletal',)
CFG=dict(out='reproductor_f.json',core=lambda:utero()+ovarios()+vagina()+trompas()[:2],amargin=.12,
  groups=[('utero','utero',utero,None,None,0),('endometrio','endometrio',endometrio,None,None,0),('vagina','vagina',vagina,None,None,0),
   ('trompas','trompa',trompas,None,None,0),('ovarios','ovario',ovarios,None,None,0),('ligamento_ovarico','ligamento',lig_ovarico,None,None,0),
   ('ligamento_redondo','ligamento',lig_redondo,None,None,0),('arterias_uterinas','arteria',arterias_utero,None,None,0),
   ('iliacas','arteria',r'^(Left|Right) (internal iliac|external iliac) artery$',('arterial',),(.03,.0,.03),0),
   ('vejiga','vejiga',r'^Urinary bladder$',None,None,0),('recto','colon',r'^Rectum$',None,(.05,.02,.05),0),
   ('ctx_pelvis','contexto',r'^((Left|Right) hip bone|Sacrum)$',SK,(.07,.06,.07),7000)],
  anchors=[('Fondo del útero',utero,(0,1,.6)),('Cuerpo del útero',utero,(.2,.3,1)),('Cuello uterino',vagina,(0,1,-1)),('Cavidad endometrial',endometrio,(0,1,.4)),
   ('Trompa uterina (ampolla)',lambda:[loft(tuba(1)[25:45],smooth([0,1],[.004,.004]),smooth([0,1],[.004,.004]))],(0,1,0)),
   ('Fimbrias',lambda:[loft(tuba(-1)[-8:],smooth([0,1],[.006,.008]),smooth([0,1],[.006,.008]))],(-1,0,-1)),
   ('Ovario',lambda:[ovarios()[1]],(1,0,0)),('Ligamento redondo',lambda:[lig_redondo()[0]],(-1,0,1)),('Ligamento ovárico',lambda:[lig_ovarico()[1]],(0,-1,0)),
   ('Arteria uterina',lambda:[arterias_utero()[0]],(-1,-1,0)),('Vagina',vagina,(0,-1,1)),('Vejiga',r'^Urinary bladder$',(0,0,1)),('Recto',r'^Rectum$',(0,0,-1))])
if __name__=='__main__':
    CFG['source']='Útero, trompas, ovarios, vagina, ligamentos y arterias uterinas: esquema. Pelvis, vejiga, recto e ilíacas: BodyParts3D, © DBCLS, CC BY 4.0'
    out=E.build(CFG);path=os.path.join(E.ROOT,CFG['out'])
    json.dump(out,open(path,'w'),separators=(',',':'),ensure_ascii=False);print(f'  {os.path.getsize(path)/1e6:.2f} MB')
