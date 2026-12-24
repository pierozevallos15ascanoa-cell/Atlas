"""Plexo braquial y nervios del miembro superior derecho (ESQUEMA) sobre la anatomía real de BodyParts3D 4.0.

BodyParts3D no trae nervios periféricos (ni la 3.0 ni la 4.0). Los nervios se trazan con código por
puntos tomados de estructuras reales: forámenes intervertebrales C4–T2 (discos reales), hiato entre
escalenos anterior y medio, primera costilla, clavícula, arterias subclavia, axilar, braquial,
circunfleja humeral posterior, radial y cubital, húmero (canal de torsión, epicóndilos), coracobraquial,
supinador, escápula, serrato anterior, retináculo flexor (túnel carpiano), pisiforme y huesos de la mano.
Uso:  python scripts/construir_plexo.py /tmp/human-atlas /tmp/bp3d   # -> plexo_braquial.json, nervios_msup.json
"""
import sys,os,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import construir_neuro as N
E=N.E;real=N.real;spline=N.spline;tube=N.tube;cat=N.cat;pack=N.pack
nrm=lambda v:np.asarray(v,float)/np.linalg.norm(v)
V=lambda rx,s=None:N.real(rx,s).vertices
SK=('skeletal',)
LAT=np.array([-1.,0,0]);MED=-LAT;ANT=np.array([0,0,1.]);POS=-ANT;UP=np.array([0,1.,0])

def cline(rx,a=None,b=None,n=24,sysf=None):
    """Línea central de una malla alargada, ordenada de a hacia b (o por su eje principal)."""
    v=V(rx,sysf);c=v.mean(0)
    d=nrm(np.asarray(b)-np.asarray(a)) if a is not None else nrm(np.linalg.svd(v-c)[2][0])
    t=(v-c)@d;e=np.linspace(t.min(),t.max(),n+1);P=[]
    for i in range(n):
        m=(t>=e[i])&(t<=e[i+1])
        if m.sum()>3:P.append(v[m].mean(0))
    P=np.array(P)
    if a is not None and np.linalg.norm(P[0]-a)>np.linalg.norm(P[-1]-a):P=P[::-1]
    return P
def at(P,u):  # punto a la fracción u del largo de una polilínea
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];s=u*L[-1];i=min(np.searchsorted(L,s),len(P)-1);i=max(i,1)
    w=(s-L[i-1])/max(L[i]-L[i-1],1e-9);return P[i-1]*(1-w)+P[i]*w
def sub(P,u0,u1,n=12):return np.array([at(P,u) for u in np.linspace(u0,u1,n)])
def ner(pts,r0,r1=None,n=None,rad=12):
    pts=np.vstack(pts);n=n or max(30,int(np.linalg.norm(np.diff(pts,axis=0),axis=1).sum()*900))
    P=spline(pts,n);r1=r0 if r1 is None else r1
    return tube(P,lambda u:r0+(r1-r0)*u,rad)
def disc(nm):return V(r'^Intervertebral disk of '+nm+'$').mean(0)

# ---------- referencias reales ----------
DN={'C5':'fourth cervical vertebra','C6':'fifth cervical vertebra','C7':'sixth cervical vertebra','C8':'seventh cervical vertebra','T1':'first thoracic vertebra'}
SA=V(r'^Right scalenus anterior$');SM=V(r'^Right scalenus medius$')
def gap(y):
    a=SA[np.abs(SA[:,1]-y)<.007];m=SM[np.abs(SM[:,1]-y)<.007]
    za=a[:,2].min() if len(a) else -.016;zm=m[:,2].max() if len(m) else -.02
    return np.array([-.041,y,(za+zm)/2])
FOR={};GAP={}
for k,d in DN.items():
    c=disc(d);FOR[k]=c+np.array([-.021,-.001,-.005]);GAP[k]=gap(c[1]-.01)
GAP['T1']=np.array([-.043,FOR['T1'][1]+.001,-.014])   # T1 sube sobre el cuello de la 1.ª costilla
AX=cline(r'^Right axillary artery$',a=np.array([-.077,1.418,0]),b=np.array([-.151,1.336,-.01]))
BR=cline(r'^Right brachial artery$',a=np.array([-.143,1.352,-.011]),b=np.array([-.217,1.099,-.02]),n=30)
RA=cline(r'^Right radial artery$',a=np.array([-.214,1.103,0]),b=np.array([-.27,.87,.02]),n=26)
UA=cline(r'^Right ulnar artery$',a=np.array([-.211,1.103,0]),b=np.array([-.24,.875,.02]),n=26)
PCH=cline(r'^Right posterior circumflex humeral artery$',a=np.array([-.14,1.37,-.01]),b=np.array([-.193,1.366,-.03]),n=10)
HU=V(r'^Right humerus$',SK);hy=HU[:,1]
def hshaft(y):
    s=HU[np.abs(hy-y)<.006];c=s.mean(0);return c,np.percentile(np.linalg.norm((s-c)[:,[0,2]],axis=1),80)
low=HU[hy<1.16];EPM=low[low[:,0].argmax()];EPL=low[low[:,0].argmin()]
RET=V(r'^Flexor retinaculum of right wrist$').mean(0);PIS=V(r'^Right pisiform$').mean(0)
RAD=cline(r'^Right radius$',a=np.array([-.22,1.11,0]),b=np.array([-.27,.88,.02]),n=20,sysf=SK);ULN=cline(r'^Right ulna$',a=np.array([-.21,1.13,0]),b=np.array([-.24,.88,.02]),n=20,sysf=SK)
SUP=V(r'^Right supinator$').mean(0);CB=V(r'^Right coracobrachialis$').mean(0)
SC=V(r'^Right scapula$',SK);_b=SC[(SC[:,0]>-.12)&(SC[:,0]<-.09)];notch=_b[_b[:,1]>_b[:,1].max()-.006].mean(0)
SS=V(r'^Right supraspinatus$').mean(0)
SER=V(r'^Right serratus anterior$')
def finger(names):return np.array([V('^'+n+'$',SK).mean(0) for n in names])
DED={'pulgar':['Right first metacarpal bone','Proximal phalanx of right thumb','Distal phalanx of right thumb'],
 'indice':['Right second metacarpal bone','Proximal phalanx of right index finger','Middle phalanx of right index finger','Distal phalanx of right index finger'],
 'medio':['Right third metacarpal bone','Proximal phalanx of right middle finger','Middle phalanx of right middle finger','Distal phalanx of right middle finger'],
 'anular':['Right fourth metacarpal bone','Proximal phalanx of right ring finger','Middle phalanx of right ring finger','Distal phalanx of right ring finger'],
 'menique':['Right fifth metacarpal bone','Proximal phalanx of right little finger','Middle phalanx of right little finger','Distal phalanx of right little finger']}
FG={k:finger(v) for k,v in DED.items()}
def qn(P,u):  # dirección "lateral" de la arteria en el plano coronal (lejos del tórax)
    t=nrm(at(P,min(u+.03,1))-at(P,max(u-.03,0)));q=np.cross(t,ANT);return nrm(q if q[0]<0 else -q)

# ---------- raíces, troncos, divisiones ----------
G=GAP
TS=[(G['C5']+G['C6'])/2+[-.012,-.01,.002],G['C7']+[-.013,-.012,0],(G['C8']+G['T1'])/2+[-.012,-.004,.001]]
TE=[np.array([-.079,1.424,-.012]),np.array([-.081,1.414,-.015]),np.array([-.08,1.404,-.012])]
roots=[ner([FOR[k],FOR[k]+[-.008,-.003,.001],G[k]]+([TS[0]] if k in('C5','C6') else [TS[1]] if k=='C7' else [TS[2]]),.0021,.0024) for k in DN]
trunks=[ner([TS[i],(TS[i]+TE[i])/2+[0,-.002,0],TE[i]],.0027) for i in range(3)]
u0,u1=.22,.82                                   # cordones a lo largo de la arteria axilar
CL=lambda u,o:at(AX,u)+qn(AX,u)*o[0]+ANT*o[1]
LC0=CL(u0,(.008,.003));PC0=CL(u0,(0,-.009));MC0=CL(u0,(-.009,.001))
LC1=CL(u1,(.007,.003));PC1=CL(u1,(0,-.008));MC1=CL(u1,(-.008,.001))
div=[]
for i,(a_to,p_to) in enumerate([(LC0,PC0),(LC0,PC0),(MC0,PC0)]):
    div.append(ner([TE[i],TE[i]+[-.008,-.003,.004],a_to],.0021))
    div.append(ner([TE[i],TE[i]+[-.008,-.004,-.005],p_to],.0021))
cords={k:ner([CL(u,o) for u in np.linspace(u0,u1,7)],.0027) for k,o in (('lat',(.008,.003)),('post',(0,-.009)),('med',(-.0085,.001)))}

# ---------- ramas terminales ----------
def along(P,u0,u1,off,n=10):  # sigue una arteria con un desplazamiento (lateral, anterior) que puede variar
    out=[]
    for i,u in enumerate(np.linspace(u0,u1,n)):
        o=off(i/(n-1)) if callable(off) else off;out.append(at(P,u)+qn(P,u)*o[0]+ANT*o[1])
    return out
fore=lambda y,dz=-.004:(np.array([np.interp(-y,-RAD[:,1],RAD[:,k]) for k in range(3)])+np.array([np.interp(-y,-ULN[:,1],ULN[:,k]) for k in range(3)]))/2+[0,0,dz]
mc=ner([LC1,LC1+[-.006,-.006,.006],CB+[-.004,0,.012],np.array([-.188,1.25,.012]),np.array([-.205,1.16,.016]),np.array([-.214,1.11,.02]),np.array([-.24,1.0,.024]),np.array([-.262,.91,.03])],.0021,.0011)
MJ=at(AX,.97)+ANT*.009
med_root=[ner([LC1,MJ],.002),ner([MC1,MJ],.002)]
mpath=[MJ]+along(BR,.04,.96,lambda s:(.006-.013*s,.006),12)+[at(BR,1)+[.006,-.012,.004],SUP*0+np.array([-.226,1.05,.006]),fore(1.0),fore(.95),RET+[0,.006,-.004],RET+[0,-.008,-.004]]
mediano=ner(mpath,.0024,.0016)
PALM=RET+[0,-.01,-.004]
def dig(f,side,r0=.0011):
    P=FG[f];pts=[PALM]+[p+ANT*.006+LAT*side*.004 for p in P[:-1]]+[P[-1]+ANT*.004+LAT*side*.003]
    return ner(pts,r0,.0006,rad=8)
med_dig=[dig('pulgar',-1),dig('pulgar',1),dig('indice',1),dig('indice',-1),dig('medio',1),dig('medio',-1),dig('anular',1)]
thenar=ner([PALM,PALM+[-.008,.004,.004],FG['pulgar'][0]+[.004,.006,.006]],.0009,.0006,rad=8)
# cubital
ce,_=hshaft(1.24)
upath=[MC1]+along(BR,.04,.42,(-.012,.0),6)+[np.array([ce[0]+.02,1.2,ce[2]-.006]),EPM+[-.004,.012,-.012],EPM+[-.006,0,-.011],EPM+[-.008,-.02,-.006]]+along(UA,.25,.95,(-.006,-.002),8)+[PIS+[-.006,0,.004]]
cubital=ner(upath,.0024,.0016)
GUY=PIS+[-.006,-.006,.004]
def digU(f,side):P=FG[f];return ner([GUY]+[p+ANT*.006+LAT*side*.004 for p in P[:-1]]+[P[-1]+ANT*.004],.0011,.0006,rad=8)
cub_dig=[digU('anular',-1),digU('menique',1),digU('menique',-1)]
# radial: canal de torsión (hélice por detrás del húmero)
hel=[]
for i,y in enumerate(np.linspace(1.30,1.15,11)):
    c,r=hshaft(y);s=i/10;ang=np.radians(-30-160*s)      # de posteromedial a lateral
    d=np.array([-np.cos(ang+np.pi/2)*-1,0,0]);v=np.array([np.sin(ang)*-1*0+0,0,0])
    dirv=nrm(np.array([np.cos(np.radians(-60-150*s)),0,np.sin(np.radians(-60-150*s))]))  # ángulo en el plano x-z
    hel.append(c+dirv*(r+.004))
rpath=[PC1]+along(BR,.02,.15,(.0,-.012),3)+hel+[EPL+[.002,.02,.016],EPL+[.006,-.004,.016]]
radial=ner(rpath,.0026,.0021)
RB=EPL+[.006,-.004,.016]
rad_sup=ner([RB]+along(RA,.12,.8,(.007,.0),8)+[FG['pulgar'][0]+[-.004,.01,-.008],FG['pulgar'][1]+[-.002,0,-.008]],.0016,.0007)
rad_prof=ner([RB,RB+[.004,-.012,-.006],SUP+[0,0,-.006],fore(1.02,-.016),fore(.95,-.016),fore(.9,-.014)],.0016,.0008)
# axilar: espacio cuadrangular con la circunfleja humeral posterior
axilar=ner([CL(.55,(0,-.009))]+[p+UP*.003 for p in PCH[1:]]+[np.array([-.204,1.367,-.01]),np.array([-.206,1.36,.006])],.0022,.0013)
# supraescapular: tronco superior -> escotadura -> fosas
supra=ner([(TS[0]+TE[0])/2,notch+[.0,.006,.004],SS+[0,-.004,.0],np.array([-.15,1.36,-.068])],.0018,.0011)
# torácico largo (C5–C7), por la cara lateral del serrato
lt=[(G['C5']+G['C6']+G['C7'])/3+[-.004,-.01,-.012]]
for y in (1.39,1.34,1.29,1.24,1.19):
    s=SER[np.abs(SER[:,1]-y)<.008];p=s[s[:,0].argmin()];lt.append(p+[-.003,0,0])
torlargo=ner(lt,.0015,.001)
# frénico (C3–C5) sobre la cara anterior del escaleno anterior
fr=[]
for y in (1.51,1.49,1.47,1.45,1.43,1.41):
    a=SA[np.abs(SA[:,1]-y)<.006]
    if len(a):p=a[a[:,2].argmax()];fr.append(p+[.002,0,.0025])
fr.append(fr[-1]+[.012,-.03,.006])
frenico=ner(fr,.0013,.0011)

# ---------- contexto real ----------
crop=lambda m,lo,hi:m.submesh([np.where(np.all((m.triangles_center>=lo)&(m.triangles_center<=hi),1))[0]],append=True)
VERT=r'^(Third|Fourth|Fifth|Sixth|Seventh) cervical vertebra$|^(First|Second) thoracic vertebra$'
huesos=N.dec(real(r'^(Right (first rib|second rib|clavicle|scapula|humerus|radius|ulna|scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate|[a-z]+ metacarpal bone)|.*phalanx of right (thumb|index finger|middle finger|ring finger|little finger))$',SK),16000)
vert=N.dec(real(VERT,SK),7000)
arts=real(r'^Right (subclavian|axillary|brachial|radial|ulnar|posterior circumflex humeral|anterior circumflex humeral|deep brachial) artery$',('arterial',))
esca=real(r'^Right (scalenus anterior|scalenus medius)$');ret=real(r'^Flexor retinaculum of right wrist$')
items=[('raices_troncos','nv_raiz',cat(roots+trunks)),('divisiones','nv_div',cat(div)),
 ('cordon_lateral','nv_lat',cords['lat']),('cordon_posterior','nv_post',cords['post']),('cordon_medial','nv_med',cords['med']),
 ('musculocutaneo','nv_lat',mc),('mediano','nv_mediano',cat([mediano]+med_root+med_dig+[thenar])),('cubital','nv_med',cat([cubital]+cub_dig)),
 ('radial','nv_post',cat([radial,rad_sup,rad_prof])),('axilar','nv_axilar',axilar),('supraescapular','nv_otro',supra),('toracico_largo','nv_otro',torlargo),('frenico','nv_frenico',frenico),
 ('arterias','arteria',arts),('huesos','hueso',huesos),('vertebras','hueso',vert),('escalenos','musculo',esca),('retinaculo','ligamento',ret)]
A={'Raíces C5–T1':G['C6']+[-.002,0,0],'Tronco superior':(TS[0]+TE[0])/2,'Tronco medio':(TS[1]+TE[1])/2,'Tronco inferior':(TS[2]+TE[2])/2,
 'Divisiones (detrás de la clavícula)':TE[1]+[-.008,-.004,0],'Cordón lateral':CL(.5,(.008,.003)),'Cordón posterior':CL(.5,(0,-.009)),'Cordón medial':CL(.5,(-.0085,.001)),
 'Nervio musculocutáneo':CB+[-.004,0,.012],'Nervio mediano':at(BR,.5)+[0,0,.006],'Nervio cubital':upath[8] if len(upath)>8 else EPM,
 'Nervio radial (canal de torsión)':hel[5],'Nervio axilar':PCH[-1]+UP*.003,'Nervio supraescapular':notch+[0,.006,.004],'Nervio torácico largo':lt[3],
 'Nervio frénico':fr[2],'Arteria axilar':at(AX,.5),'Escaleno anterior':SA.mean(0)+[0,0,.004],'Clavícula':V(r'^Right clavicle$',SK).mean(0)+[0,.004,.006]}
A2=dict(A);A2.update({'Mediano en el túnel carpiano':RET+[0,0,.004],'Cubital en el canal de Guyon':GUY,'Epicóndilo medial':EPM,'Radial superficial':at(RA,.5)+[-.006,0,0],
 'Interóseo posterior (radial profundo)':fore(.97,-.016),'Arteria braquial':at(BR,.6)})
if __name__=='__main__':
    lo=np.array([-.2,1.28,-.12]);hi=np.array([.03,1.56,.08])
    it1=[(n,m,crop(x,lo,hi)) for n,m,x in items];it1=[t for t in it1 if not isinstance(t[2],list) and len(t[2].faces)]
    core=[cat(roots+trunks+div+list(cords.values())),crop(huesos,lo,hi)]
    pack(it1,{k:v for k,v in A.items() if np.all((v>=lo)&(v<=hi))},'plexo_braquial.json',core)
    pack(items,A2,'nervios_msup.json',[huesos,cat(roots)])
