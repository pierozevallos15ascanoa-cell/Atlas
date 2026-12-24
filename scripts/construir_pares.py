"""Los 12 pares craneales (ESQUEMA) sobre la anatomía real de BodyParts3D 4.0.

BodyParts3D 4.0 solo trae algunos nervios de la órbita (óptico con quiasma y cintillas, ramas del
oculomotor, troclear, oftálmico y sus ramas): esos se usan tal cual (reales). Los demás tramos se
trazan con código desde su salida real del tronco encefálico (mesencéfalo, protuberancia y bulbo
reales) hasta su agujero de la base del cráneo y su destino (músculos, lengua, cara), y se copian en
espejo al lado izquierdo. Contexto real: base del cráneo cortada a la altura de las órbitas,
maxilares, cigomáticos, mandíbula, ojos y músculos extraoculares, lengua, esternocleidomastoideo,
cerebelo y carótidas.
Uso:  python scripts/construir_pares.py /tmp/human-atlas /tmp/bp3d   # -> pares_craneales.json
"""
import sys,os,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import construir_neuro as N
real=N.real;spline=N.spline;tube=N.tube;cat=N.cat;pack=N.pack
SK=('skeletal',);MID=-.001
def V(rx,s=None):return real(rx,s).vertices
def ner(pts,r0,r1=None,rad=10):
    pts=np.vstack([np.asarray(p,float) for p in pts]);L=np.linalg.norm(np.diff(pts,axis=0),axis=1).sum()
    P=spline(pts,max(24,int(L*1400)));r1=r0 if r1 is None else r1
    return tube(P,lambda u:r0+(r1-r0)*u,rad)
def blob(c,r,s=(1,1,1)):
    m=trimesh.creation.icosphere(3,r);m.vertices=m.vertices*np.array(s)+np.asarray(c);return m
def mirror(m):
    m=m.copy();m.vertices[:,0]=2*MID-m.vertices[:,0];m.invert();return m
BS=np.vstack([V(r'^Midbrain$'),V(r'^Pons$'),V(r'^Medulla oblongata$')])
def bs(y,d,tol=.0016):  # punto de la superficie real del tronco a la altura y, hacia la dirección d (x,z)
    s=BS[np.abs(BS[:,1]-y)<tol];d=np.array([d[0],0,d[1]],float);return s[np.argmax(s@d)]
def endp(rx,toward):  # extremo de un nervio real más cercano a un punto
    v=V(rx);return v[np.argmin(((v-np.asarray(toward))**2).sum(1))]
LR=V(r'^Right lateral rectus$');LRp=LR[LR[:,2].argmin()]
MAN=V(r'^Mandible$',SK)
def mand(y,z,side=-1):  # punto de la cara interna de la rama/cuerpo mandibular derecho
    s=MAN[(np.abs(MAN[:,1]-y)<.004)&(np.abs(MAN[:,2]-z)<.006)&(MAN[:,0]<MID)];return s[s[:,0].argmax()] if len(s) else np.array([-.04,y,z])
ICA=V(r'^Right internal carotid artery$',('arterial',));CCA=V(r'^Right common carotid artery$',('arterial',))
def ica(y):s=ICA[np.abs(ICA[:,1]-y)<.003];return s.mean(0) if len(s) else None
# ---------- nervios (lado derecho) ----------
R={}
# I olfatorio: bulbo sobre la lámina cribosa del etmoides y cintilla hacia la sustancia perforada anterior
ET=V(r'^Ethmoid$');cr=ET[(np.abs(ET[:,0]-MID)<.006)];top=cr[cr[:,1]>np.percentile(cr[:,1],92)].mean(0)
b0=top+[-.0045,.0025,.006];b1=top+[-.0045,.0025,-.008]
R['I']=[cat([ner([b0,b1],.0022,.0018),ner([b1,[-.009,1.617,.002],[-.008,1.619,-.003]],.0011,.0009)])]
# III oculomotor: fosa interpeduncular -> seno cavernoso -> fisura orbitaria superior -> ramas reales
o3=bs(1.618,(-.35,1))
III_end=endp(r'^(Superior|Inferior) branch of right oculomotor nerve$',[-.02,1.606,.0])
R['III']=[ner([o3,o3+[-.004,-.001,.006],[-.016,1.609,.006],[-.019,1.607,.014],III_end],.0013,.0012)]
# IV troclear: el real ya rodea el mesencéfalo; se une al dorso del mesencéfalo
TR=V(r'^Right trochlear nerve$');t0=TR[TR[:,2].argmin()];d4=bs(1.609,(-.2,-1))
R['IV']=[ner([d4+[0,0,-.0005],(d4+t0)/2+[-.003,0,-.002],t0],.0007,.0007)]
# V trigémino: cara lateral de la protuberancia -> ganglio (Meckel) -> V1 real, V2 por el agujero redondo, V3 por el oval
p5=bs(1.596,(-1,.15));OPH=V(r'^Right ophthalmic nerve$');g=OPH[OPH[:,2].argmin()]+[-.002,-.002,-.004]
gang=blob(g,.0045,(1.25,.6,1));raiz=ner([p5,(p5+g)/2+[0,.001,0],g],.0026,.0024)
V2=[g+[-.002,-.002,.003],[-.024,1.594,.012],[-.026,1.59,.022],[-.027,1.586,.042],[-.027,1.582,.062],[-.026,1.576,.074]]
V3=[g+[-.002,-.004,.0],[-.027,1.586,.001],[-.032,1.572,.004],mand(1.556,.014)+[.003,0,0],mand(1.54,.03)+[-.002,0,0],[-.03,1.522,.05],[-.024,1.52,.064]]
lin=[[-.032,1.572,.004],[-.026,1.56,.012],[-.018,1.535,.03],[-.012,1.527,.045]]
R['V']=[cat([gang,raiz,ner(V2,.0016,.0011),ner(V3,.0018,.0011),ner(lin,.0012,.0008)])]
# VI abducens: unión bulboprotuberancial -> sube por el clivus (canal de Dorello) -> seno cavernoso -> recto lateral
p6=bs(1.5815,(-.3,1))
R['VI']=[ner([p6,p6+[-.002,.006,.002],[-.012,1.603,-.004],[-.017,1.605,.006],[-.02,1.604,.014],LRp+[.002,0,0]],.0009,.0009)]
# VII y VIII: ángulo pontocerebeloso -> conducto auditivo interno
cpa=bs(1.583,(-1,-.2));iam=np.array([-.031,1.586,-.019])
inner=blob([-.04,1.585,-.02],.0035,(1.4,1,.9))   # oído interno (cóclea y vestíbulo), esquema
R['VIII']=[cat([ner([cpa+[0,-.0012,-.001],iam+[0,-.0012,-.001],[-.038,1.585,-.02]],.0016,.0014),inner])]
smf=np.array([-.047,1.563,-.022]);par=np.array([-.05,1.55,-.004])
fac=ner([cpa+[0,.0012,.001],iam+[0,.0012,.001],[-.037,1.588,-.014],[-.041,1.588,-.018],[-.045,1.578,-.024],smf,par],.0012,.0012)
ram=[ner([par,[-.058,1.57,.008],[-.062,1.6,.022],[-.058,1.625,.032]],.0008,.0005),      # temporal
     ner([par,[-.058,1.568,.02],[-.056,1.585,.045],[-.048,1.6,.062]],.0008,.0005),      # cigomático
     ner([par,[-.055,1.555,.025],[-.05,1.56,.05],[-.038,1.56,.072]],.0008,.0005),       # bucal
     ner([par,[-.052,1.54,.02],[-.048,1.525,.045],[-.032,1.512,.065]],.0008,.0005),     # marginal mandibular
     ner([par,[-.05,1.525,.0],[-.046,1.505,.01],[-.042,1.49,.02]],.0008,.0005)]           # cervical
R['VII']=[cat([fac]+ram)]
# IX, X, XI: surco retroolivar -> agujero yugular
jf=np.array([-.034,1.565,-.028])
p9=bs(1.576,(-1,-.1));p10=bs(1.569,(-1,-.15));p11=bs(1.561,(-1,-.2))
c1=ica(1.54);c2=ica(1.52)
R['IX']=[ner([p9,(p9+jf)/2+[0,.001,0],jf+[0,.002,.002],jf+[.002,-.015,.012],c1+[.006,0,.006] if c1 is not None else [-.02,1.54,.0],[-.014,1.525,.018],[-.01,1.52,.03]],.0011,.0008)]
cc=CCA.mean(0);vag=[p10,(p10+jf)/2,jf,jf+[0,-.015,.006]]
for y in (1.53,1.51,1.49,1.475):
    a=ica(y) if y>1.513 else None
    if a is None:s=CCA[np.abs(CCA[:,1]-y)<.004];a=s.mean(0) if len(s) else cc+[0,y-cc[1],0]
    vag.append(a+[-.004,0,-.006])
R['X']=[ner(vag,.0018,.0016)]
SCM=V(r'^Right sternocleidomastoid$');s=SCM[(SCM[:,0]<MID)&(np.abs(SCM[:,1]-1.53)<.006)];scm=s[s[:,0].argmax()]
espinal=[[-.007,1.522,-.036],[-.009,1.54,-.04],[-.011,1.553,-.038],p11]
R['XI']=[cat([ner([p11,(p11+jf)/2+[0,-.001,-.002],jf+[-.001,-.002,-.002],jf+[-.006,-.016,-.004],scm+[.003,0,0],[-.05,1.5,-.04],[-.054,1.478,-.05]],.0012,.0009),ner(espinal,.0009,.0011)])]
# XII hipogloso: surco preolivar -> conducto del hipogloso -> asa por debajo de la mandíbula -> lengua
p12=bs(1.565,(-.45,1));hc=np.array([-.02,1.556,-.032])
R['XII']=[ner([p12,(p12+hc)/2,hc,hc+[-.008,-.012,.006],[-.03,1.525,.002],[-.027,1.51,.016],[-.018,1.508,.03],[-.01,1.515,.042]],.0013,.0009)]
# ---------- nervios reales de la órbita (ambos lados) ----------
reales={'II':r'^((Left|Right) optic nerve|Optic chiasm|(Left|Right) optic tract)$',
 'III':r'^((Superior|Inferior) branch of (left|right) oculomotor nerve|(Left|Right) ciliary ganglion)$','IV':r'^(Left|Right) trochlear nerve$',
 'V':r'^(Left|Right) (ophthalmic|frontal|nasociliary|lacrimal|supra-orbital|supratrochlear|infratrochlear|long ciliary) nerve$'}
MAT={'I':'nv_i','II':'nv_optico','III':'nv_iii','IV':'nv_iv','V':'nv_v1','VI':'nv_vi','VII':'nv_vii','VIII':'nv_viii','IX':'nv_ix','X':'nv_x','XI':'nv_xi','XII':'nv_xii'}
NOM={'I':'olfatorio','II':'optico','III':'oculomotor','IV':'troclear','V':'trigemino','VI':'abducens','VII':'facial','VIII':'vestibulococlear','IX':'glosofaringeo','X':'vago','XI':'accesorio','XII':'hipogloso'}
items=[]
for k in NOM:
    ms=[]
    for m in R.get(k,[]):ms+=[m,mirror(m)]
    if k in reales:ms.append(real(reales[k],('nervous',)))
    items.append((NOM[k],MAT[k],cat(ms)))
# ---------- contexto real ----------
def crop(m,lo,hi):return m.submesh([np.where(np.all((m.triangles_center>=lo)&(m.triangles_center<=hi),1))[0]],append=True)
BIG=np.array([9.,9,9])
base=crop(real(r'^(Occipital bone|Sphenoid bone|Ethmoid|(Left|Right) temporal bone|Frontal bone)$',SK),-BIG,np.array([9,1.611,9]))
cara=real(r'^((Left|Right) (maxilla|zygomatic bone)|Mandible)$',SK)
items+=[('tronco','tronco',real(r'^(Midbrain|Pons|Medulla oblongata)$')),('cerebelo','cerebelo',real(r'^Cerebellum$')),
 ('base_craneo','contexto',N.dec(base,14000)),('cara','contexto',N.dec(cara,9000)),
 ('ojos','esclera',real(r'^(Left|Right) sclera$')),('musculos_ojo','m_recto',real(r'^(Left|Right) (superior|inferior|lateral|medial) rectus$|^(Left|Right) (superior|inferior) oblique$')),
 ('lengua','lengua',real(r'^Tongue$')),('ecm','m_cuello',crop(real(r'^(Left|Right) sternocleidomastoid$'),np.array([-9,1.475,-9]),BIG)),
 ('carotidas','arteria',crop(real(r'^(Left|Right) (internal|common|external) carotid artery$',('arterial',)),np.array([-9,1.47,-9]),BIG))]
A={'I · Olfatorio':(b0+b1)/2+[0,.002,0],'II · Óptico':endp(r'^Right optic nerve$',[-.01,1.615,.012]),'Quiasma óptico':V(r'^Optic chiasm$').mean(0)+[0,.003,0],
 'III · Oculomotor':o3+[-.006,0,.007],'IV · Troclear':(d4+t0)/2,'V · Trigémino (ganglio)':g+[-.003,.002,0],'V2 · Maxilar':np.array(V2[3]),'V3 · Mandibular':np.array(V3[3]),
 'VI · Abducens':np.array([-.012,1.603,-.004]),'VII · Facial':smf,'VIII · Vestibulococlear':iam+[-.004,-.001,0],'IX · Glosofaríngeo':jf+[.002,-.015,.012],
 'X · Vago':np.array(vag[5]),'XI · Accesorio':scm+[.003,0,0],'XII · Hipogloso':np.array([-.027,1.51,.016]),'Agujero yugular':jf,'Tronco encefálico':bs(1.59,(0,1))+[0,0,.002],
 'Ramas del facial (cara)':np.array([-.056,1.585,.045])}
if __name__=='__main__':
    pack(items,A,'pares_craneales.json',[base,cara])
