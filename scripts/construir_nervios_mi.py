"""Plexo lumbosacro y nervios del miembro inferior derecho (ESQUEMA) sobre la anatomía real de BodyParts3D 4.0.

BodyParts3D no trae nervios periféricos. Los nervios se trazan por puntos tomados de estructuras reales:
forámenes por los discos lumbares, cara anterior del sacro (forámenes S1–S3), psoas, ilíaco, piriforme,
espina ilíaca anterosuperior, arterias femoral, poplítea, tibiales, pedia y plantares, fémur, trocánter
mayor, tuberosidad isquiática, cuello del peroné, maléolo medial y obturador externo.
Uso:  python scripts/construir_nervios_mi.py /tmp/human-atlas /tmp/bp3d   # -> plexo_lumbosacro.json, nervios_mi.json
"""
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import construir_neuro as N
real=N.real;spline=N.spline;tube=N.tube;cat=N.cat;pack=N.pack
nrm=lambda v:np.asarray(v,float)/np.linalg.norm(v)
V=lambda rx,s=None:N.real(rx,s).vertices
SK=('skeletal',);ANT=np.array([0,0,1.]);UP=np.array([0,1.,0])
def cline(rx,a,b,n=24,sysf=None):
    v=V(rx,sysf);c=v.mean(0);d=nrm(np.asarray(b)-np.asarray(a));t=(v-c)@d;e=np.linspace(t.min(),t.max(),n+1);P=[]
    for i in range(n):
        m=(t>=e[i])&(t<=e[i+1])
        if m.sum()>3:P.append(v[m].mean(0))
    P=np.array(P)
    if np.linalg.norm(P[0]-a)>np.linalg.norm(P[-1]-a):P=P[::-1]
    return P
def at(P,u):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];s=u*L[-1];i=max(1,min(np.searchsorted(L,s),len(P)-1))
    w=(s-L[i-1])/max(L[i]-L[i-1],1e-9);return P[i-1]*(1-w)+P[i]*w
def along(P,u0,u1,off,n=10):return [at(P,u)+np.asarray(off) for u in np.linspace(u0,u1,n)]
def ner(pts,r0,r1=None,rad=12):
    pts=np.vstack(pts);n=max(30,int(np.linalg.norm(np.diff(pts,axis=0),axis=1).sum()*700))
    P=spline(pts,n);r1=r0 if r1 is None else r1;return tube(P,lambda u:r0+(r1-r0)*u,rad)
def band(v,y,h=.006):return v[np.abs(v[:,1]-y)<h]

# ---------- referencias reales ----------
DN={'L1':'first lumbar vertebra','L2':'second lumbar vertebra','L3':'third lumbar vertebra','L4':'fourth lumbar vertebra','L5':'fifth lumbar vertebra'}
FOR={k:V(r'^Intervertebral disk of '+d+'$').mean(0)+np.array([-.028,-.002,-.008]) for k,d in DN.items()}
SAC=V(r'^Sacrum$',SK)
def sfor(y):
    s=SAC[(np.abs(SAC[:,0]+.026)<.007)&(np.abs(SAC[:,1]-y)<.006)];return s[s[:,2].argmax()]+[0,0,.003]
SF={'S1':sfor(.962),'S2':sfor(.936),'S3':sfor(.912)}
PS=V(r'^Right psoas major$');PIR=V(r'^Right piriformis$')
def psoas(y,side=0):  # side -1 borde lateral, +1 medial, 0 centro
    b=band(PS,y,.008);c=b.mean(0)
    if side<0:p=b[b[:,0].argmin()];return p+[-.003,0,0]
    if side>0:p=b[b[:,0].argmax()];return p+[.003,0,0]
    return c
HB=V(r'^Right hip bone$',SK);up=HB[HB[:,1]>.96];ASIS=up[up[:,2].argmax()]
low=HB[HB[:,2]<-.02];ISQ=low[low[:,1].argmin()]
FE=V(r'^Right femur$',SK);TRO=band(FE,.885,.02);TRO=TRO[TRO[:,0].argmin()]
def fshaft(y):return band(FE,y,.008).mean(0)
FI=V(r'^Right fibula$',SK);FN=band(FI,.405,.008);FNECK=FN[FN[:,0].argmin()]+[-.004,0,-.004]
TI=V(r'^Right tibia$',SK);tl=TI[TI[:,1]<.11];MMAL=tl[tl[:,0].argmax()]
OBE=V(r'^Right obturator externus$').mean(0);OBI=V(r'^Right obturator internus$').mean(0)
ADB=V(r'^Right adductor brevis$').mean(0)
FA=cline(r'^Right (external iliac|femoral) artery$',np.array([-.04,.99,0]),np.array([-.06,.55,-.01]),30)
PA=cline(r'^Right popliteal artery$',np.array([-.06,.56,-.01]),np.array([-.09,.36,-.04]),14)
PT=cline(r'^Right posterior tibial artery$',np.array([-.08,.37,-.04]),np.array([-.06,.04,-.04]),20)
AT=cline(r'^Right anterior tibial artery$',np.array([-.08,.40,-.02]),np.array([-.09,.08,0]),20)
DP=cline(r'^Right dorsalis pedis artery$',np.array([-.08,.08,0]),np.array([-.07,.02,.08]),10)
MP=cline(r'^Right medial plantar artery$',np.array([-.06,.03,-.04]),np.array([-.05,.0,.08]),10)
LP=cline(r'^Right lateral plantar artery$',np.array([-.06,.03,-.04]),np.array([-.09,.0,.05]),10)

# ---------- plexo lumbar (dentro del psoas) ----------
roots=[ner([FOR[k],FOR[k]+[-.006,-.006,.004],psoas(FOR[k][1]-.02)],.0019,.0022) for k in ('L1','L2','L3','L4')]
roots.append(ner([FOR['L5'],FOR['L5']+[-.002,-.012,.004],SF['S1']+[-.004,.02,.004]],.0024))   # L5 al tronco lumbosacro
FEM0=psoas(1.0);fem=ner([psoas(1.04),FEM0,psoas(.97,-1),psoas(.94,-1)+[0,0,.004],at(FA,.17)+[-.012,0,.004],at(FA,.21)+[-.013,-.005,.004]],.0032,.0028)
FT=at(FA,.21)+[-.013,-.005,.004]
fem_br=[ner([FT,FT+[-.01,-.03,.006],FT+[-.025,-.08,.01]],.0015,.0008),ner([FT,FT+[-.004,-.04,.01],FT+[-.006,-.11,.012]],.0015,.0008),ner([FT,FT+[.004,-.035,.006],FT+[.01,-.09,.0]],.0013,.0007)]
saf=ner([FT]+along(FA,.3,.95,[.006,0,.002],8)+[at(FA,1)+[.03,-.04,.0],np.array([MMAL[0]+.0,.26,MMAL[2]+.006]),MMAL+[-.004,.01,.014]],.0016,.0008)
obt=ner([psoas(1.04),psoas(.98,1),psoas(.95,1)+[.002,0,-.006],OBI+[.004,.012,.004],OBE+[.002,.004,.008],ADB+[.0,.0,.012],ADB+[-.004,-.05,.01]],.0024,.0013)
lfc=ner([psoas(1.06,-1),psoas(1.02,-1)+[-.02,-.004,.0],ASIS+[.008,-.006,.004],ASIS+[.004,-.03,.008],ASIS+[-.004,-.12,.01]],.0016,.0009)
# ---------- plexo sacro ----------
LS=SF['S1']+[-.004,.02,.004]
S_ENT=[ner([SF[k],SF[k]+[-.01,-.004,.002]],.0028) for k in ('S1','S2','S3')]
PIRB=band(PIR,.905,.008);PIRB=PIRB[np.argsort(PIRB[:,0])][len(PIRB)//3]   # borde inferior del piriforme
SCI0=PIRB+[0,-.01,-.004]
sci_up=ner([LS,SF['S1']+[-.016,-.008,.0],SF['S2']+[-.024,-.004,-.004],SCI0+[.01,.0,.008],SCI0],.0042)
plex=[ner([SF[k]+[-.01,-.004,.002],SCI0+[.01,.002,.006]],.0026) for k in ('S2','S3')]
mid=(TRO+ISQ)/2+[0,.0,-.012]
sci=ner([SCI0,SCI0+[-.006,-.02,-.012],mid]+[fshaft(y)+[.004,0,-.028] for y in (.78,.70,.62)]+[at(PA,.05)+[0,.0,-.012]],.0045,.004)
SPL=at(PA,.05)+[0,0,-.012]
tib=ner([SPL]+along(PA,.15,1,[.004,0,-.008],8)+along(PT,.05,.95,[.006,0,-.006],10)+[MMAL+[-.004,-.012,-.012],MMAL+[-.012,-.026,-.008]],.0034,.0022)
TT=MMAL+[-.012,-.026,-.008]
plant=[ner([TT]+along(MP,.1,1,[.004,.004,0],6),.0018,.0008),ner([TT]+along(LP,.1,1,[-.004,.004,0],6),.0018,.0008)]
fib=ner([SPL,SPL+[-.014,-.05,.0],FNECK+[-.002,.03,-.004],FNECK,FNECK+[.002,-.012,.014]],.0028,.0024)
FB=FNECK+[.002,-.012,.014]
fib_prof=ner([FB]+along(AT,.05,.95,[-.004,0,.004],9)+along(DP,.0,1,[-.004,.004,0],5),.0018,.0008)
fib_sup=ner([FB,FB+[-.006,-.06,.0],np.array([FB[0]-.006,.18,FB[2]+.006]),np.array([FB[0]+.004,.09,FB[2]+.03]),np.array([FB[0]+.01,.04,FB[2]+.08])],.0018,.0009)
glsup=ner([LS+[-.01,-.012,-.004],PIRB+[.004,.03,-.01],PIRB+[-.02,.045,-.03]],.0017,.0011)
glinf=ner([SCI0+[.004,0,-.004],SCI0+[-.01,-.02,-.03],SCI0+[-.03,-.04,-.04]],.0017,.0011)
pud=ner([SF['S2']+[-.008,-.02,.0],SCI0+[.012,-.01,.0],ISQ+[.012,.03,.012],ISQ+[.02,.005,.03],np.array([-.01,.83,.02])],.0017,.0011)

crop=lambda m,lo,hi:m.submesh([np.where(np.all((m.triangles_center>=lo)&(m.triangles_center<=hi),1))[0]],append=True)
huesos=N.dec(real(r'^(Right (hip bone|femur|patella|tibia|fibula|talus|calcaneus|cuboid bone|(medial|intermediate|lateral) cuneiform bone|[a-z]+ metatarsal bone)|Navicular bone of right foot|.*phalanx of right (big|second|third|fourth|little) toe)$',SK),18000)
vert=N.dec(real(r'^((First|Second|Third|Fourth|Fifth) lumbar vertebra|Sacrum)$',SK),9000)
arts=real(r'^Right (external iliac|internal iliac|femoral|popliteal|posterior tibial|anterior tibial|dorsalis pedis|medial plantar|lateral plantar) artery$',('arterial',))
musc=real(r'^Right (psoas major|piriformis)$')
items=[('raices','nv_raiz',cat(roots+S_ENT+plex)),('femoral','nv_lat',cat([fem]+fem_br)),('safeno','nv_lat',saf),('obturador','nv_med',obt),('cutaneo_femoral_lateral','nv_otro',lfc),
 ('ciatico','nv_mediano',cat([sci_up,sci])),('tibial','nv_med',cat([tib]+plant)),('peroneo_comun','nv_post',cat([fib,fib_prof,fib_sup])),('gluteos','nv_axilar',cat([glsup,glinf])),('pudendo','nv_frenico',pud),
 ('arterias','arteria',arts),('huesos','hueso',huesos),('vertebras','hueso',vert),('musculos','musculo',musc)]
A={'Raíces L1–L4 (en el psoas)':psoas(1.06),'Tronco lumbosacro (L4–L5)':LS,'Raíces sacras S1–S3':SF['S2']+[-.01,0,.004],'Nervio femoral':psoas(.94,-1)+[0,0,.004],
 'Nervio obturador':OBI+[.004,.012,.004],'Cutáneo femoral lateral':ASIS+[.004,-.03,.008],'Nervio ciático':mid,'Glúteo superior':PIRB+[.004,.03,-.01],'Nervio pudendo':ISQ+[.012,.03,.012],
 'Músculo psoas':psoas(1.1)+[0,0,.01],'Piriforme':PIR.mean(0)+[0,0,-.01],'Arteria femoral':at(FA,.3)}
A2=dict(A);A2.update({'Nervio safeno':at(FA,.9)+[.006,0,.002],'Nervio tibial':at(PA,.5)+[.004,0,-.008],'Peroneo común (cuello del peroné)':FNECK,
 'Peroneo profundo':at(AT,.5)+[-.004,0,.004],'Peroneo superficial':np.array([FB[0]-.006,.18,FB[2]+.006]),'Túnel del tarso':TT,'Nervios plantares':at(MP,.6)})
if __name__=='__main__':
    lo=np.array([-.17,.80,-.13]);hi=np.array([.05,1.14,.08])
    it1=[(n,m,crop(x,lo,hi)) for n,m,x in items];it1=[t for t in it1 if not isinstance(t[2],list) and len(t[2].faces)]
    pack(it1,{k:v for k,v in A.items() if np.all((v>=lo)&(v<=hi))},'plexo_lumbosacro.json',[cat(roots+S_ENT),crop(huesos,lo,hi),vert])
    pack(items,A2,'nervios_mi.json',[huesos,vert])
