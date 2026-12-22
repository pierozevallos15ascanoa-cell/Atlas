# Bacteria gramnegativa (bacilo tipo E. coli) en corte, para el sistema Infecciones de index.html.
# Esquema hecho con código (autorizado por el usuario para lo que no existe en datos anatómicos libres):
# superficies suaves y densas, sin primitivas sueltas. Proporciones aproximadas de E. coli
# (≈ 2 µm × 0,8 µm); el grosor de las capas está exagerado para que se vean.
# Capas: cápsula, membrana externa con porinas, peptidoglicano (pared), espacio periplásmico con PBP,
# membrana interna con motores flagelares, citoplasma con ribosomas 70S, nucleoide con ADN girasa,
# plásmido, flagelos y fimbrias. Cada estructura es el blanco de un grupo de antibióticos.
# Uso, desde la raíz del repo:  python scripts/construir_bacteria.py   -> bacteria.json
import os,sys,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import construir_neuro as N
rng=np.random.default_rng(7)
L,R=1.25,.42          # mitad del largo del cilindro y radio de la membrana interna
WEDGE=(np.radians(-25),np.radians(95))   # ventana de corte (vista desde arriba y adelante)

def prof(x,r):
    """radio de un esferocilindro de radio r en la posición axial x"""
    d=np.abs(x)-L;return np.where(d<=0,r,np.sqrt(np.clip(r*r-d*d,0,None)))

def shell(r,cut=0.0,nx=80,nt=96,bump=None):
    """superficie del esferocilindro sin la ventana de corte (cut agranda o achica la ventana)"""
    x=np.concatenate([-L-r*np.cos(np.linspace(0,np.pi/2,24)), np.linspace(-L,L,nx)[1:-1], L+r*np.sin(np.linspace(0,np.pi/2,24))])
    a0,a1=WEDGE[0]-cut,WEDGE[1]+cut
    th=np.linspace(a1,a0+2*np.pi,nt)               # todo el círculo menos la ventana
    X,T=np.meshgrid(x,th,indexing='ij');Rr=prof(X,r)
    if bump is not None:Rr=Rr+bump(X,T)*(Rr/r)
    V=np.stack([X,Rr*np.cos(T),Rr*np.sin(T)],-1).reshape(-1,3)
    F=[];nx_,nt_=X.shape
    for i in range(nx_-1):
        for j in range(nt_-1):
            a=i*nt_+j;b=a+nt_;F+=[[a,b,a+1],[a+1,b,b+1]]
    return trimesh.Trimesh(V,np.array(F),process=False)

def on_shell(r,x,t):
    rr=prof(np.array(x),r);return np.array([x,rr*np.cos(t),rr*np.sin(t)])
def in_window(t):
    t=(t+np.pi)%(2*np.pi)-np.pi;return WEDGE[0]-.05<t<WEDGE[1]+.05

items=[];anch={}
# --- envolturas, de fuera hacia dentro (las de fuera con la ventana más grande: se ven en escalera)
caps=shell(R+.16,cut=.22,bump=lambda X,T:.012*np.sin(9*X+3*T)*np.cos(7*T))
mext=shell(R+.10,cut=.12)
pg=shell(R+.07,cut=.06,bump=lambda X,T:.006*(np.sin(60*X)*np.sin(40*T)))
mint=shell(R,cut=0)
items+=[('capsula','capsula_b',caps),('membrana_externa','membrana_ext',mext),('peptidoglicano','peptidoglicano',pg),('membrana_interna','membrana_int',mint)]
# --- porinas en la membrana externa (barriles)
por=[]
for k in range(70):
    x=rng.uniform(-L-.2,L+.2);t=rng.uniform(0,2*np.pi)
    if in_window(t):continue
    c=on_shell(R+.10,x,t);n=c-np.array([np.clip(x,-L,L),0,0]);n/=np.linalg.norm(n)
    cy=trimesh.creation.cylinder(radius=.022,height=.05,sections=14);cy.apply_transform(trimesh.geometry.align_vectors([0,0,1],n));cy.apply_translation(c);por.append(cy)
items.append(('porinas','porina',N.cat(por)))
# --- PBP en el periplasma, pegadas a la membrana interna (lado externo)
pbp=[]
for k in range(46):
    x=rng.uniform(-L,L);t=rng.uniform(0,2*np.pi)
    if in_window(t):continue
    c=on_shell(R+.035,x,t);pbp.append(N.ellipsoid(c,(.026,.02,.02),sub=2))
# algunas en el borde del corte para que se vean
for x in np.linspace(-1.0,1.0,7):
    for t in (WEDGE[0]-.04,WEDGE[1]+.04):pbp.append(N.ellipsoid(on_shell(R+.035,x,t),(.026,.022,.022),sub=2))
items.append(('pbp','pbp',N.cat(pbp)))
anch['PBP (blanco de betalactámicos)']=on_shell(R+.035,0.0,WEDGE[1]+.04)
# --- nucleoide: un cromosoma circular muy plegado (curva cerrada suave dentro del citoplasma)
s=np.linspace(0,2*np.pi,90,endpoint=False);pts=[]
for u in s:
    pts.append([.85*np.cos(u)+.18*np.sin(5*u),.17*np.sin(u)+.14*np.sin(7*u+1)-.04,.2*np.sin(3*u)+.1*np.cos(9*u)])
pts=np.array(pts);pts=np.vstack([pts,pts[:1]])
dna=N.tube(N.spline(pts,900),lambda u:.016,rad=8,cap=False)
items.append(('adn','adn',dna));anch['Nucleoide (ADN circular)']=pts[20]
# ADN girasa (topoisomerasa) sobre el cromosoma
gir=[N.ellipsoid(pts[i]+[0,.02,0],(.045,.035,.035),sub=3) for i in (20,52,75)]
items.append(('girasa','girasa',N.cat(gir)));anch['ADN girasa (blanco de quinolonas)']=pts[52]+[0,.03,0]
# --- plásmido
u=np.linspace(0,2*np.pi,60);pc=np.array([.75,.1,.12])
pl=np.stack([pc[0]+.11*np.cos(u),pc[1]+.11*np.sin(u)*np.cos(.6)+.02*np.sin(5*u),pc[2]+.11*np.sin(u)*np.sin(.6)],-1)
items.append(('plasmido','plasmido',N.tube(N.spline(np.vstack([pl,pl[:1]]),200),lambda u:.013,rad=8,cap=False)));anch['Plásmido (genes de resistencia)']=pc+[.11,0,0]
# --- ribosomas 70S: subunidad 50S + 30S
rib=[];n=0
while n<260:
    p=np.array([rng.uniform(-L-.3,L+.3),rng.uniform(-R,R),rng.uniform(-R,R)])
    if np.linalg.norm(p[1:])>prof(p[0],R)-.05:continue
    if np.min(np.linalg.norm(pts-p,axis=1))<.06:continue
    d=rng.normal(size=3);d/=np.linalg.norm(d)
    rib.append(N.ellipsoid(p,(.022,.019,.019),sub=1));rib.append(N.ellipsoid(p+d*.024,(.016,.013,.013),sub=1));n+=1
items.append(('ribosomas','ribosoma',N.cat(rib)));anch['Ribosoma 70S (aminoglucósidos, macrólidos, tetraciclinas)']=[.3,-.05,.28]
# --- flagelos (perítricos) con su motor en la envoltura
fl=[];mot=[]
for k,(x,t) in enumerate([(-L-.25,3.14),(-.7,1.95),(.1,3.9),(.8,2.3),(L+.2,4.9),(-.2,5.4),(.5,-.75)]):
    base=on_shell(R+.16,np.clip(x,-L-.3,L+.3),t);n0=base-np.array([np.clip(x,-L,L),0,0]);n0/=np.linalg.norm(n0)
    if abs(x)>L:n0=nn=(base-np.array([np.sign(x)*L,0,0]));n0/=np.linalg.norm(n0)
    a=np.cross(n0,[0,0,1]);a=a/np.linalg.norm(a) if np.linalg.norm(a)>1e-3 else np.array([1,0,0]);b=np.cross(n0,a)
    s=np.linspace(0,1,160);sweep=np.array([-.9 if x<0 else .9,0,0])
    P=[base+n0*(.05+1.1*v)+sweep*v*v*.8+(a*np.cos(18*v)+b*np.sin(18*v))*.09*min(1,v*6) for v in s]
    fl.append(N.tube(np.array(P),lambda u:.011,rad=6,cap=True))
    m0=on_shell(R,np.clip(x,-L-.25,L+.25),t);mot.append(N.ellipsoid(m0,(.04,.04,.04),sub=2))
    hook=N.tube(np.array([m0+n0*v for v in np.linspace(0,.2,6)]),lambda u:.014,rad=8);mot.append(hook)
items.append(('flagelos','flagelo',N.cat(fl)));items.append(('motor_flagelar','motor',N.cat(mot)))
anch['Flagelo (movilidad)']=fl[3].vertices[len(fl[3].vertices)//2]
# --- fimbrias (pili): adhesión al urotelio en la ITU
fi=[]
for k in range(70):
    x=rng.uniform(-L-.25,L+.25);t=rng.uniform(0,2*np.pi)
    if in_window(t):continue
    c=on_shell(R+.16,x,t);n0=c-np.array([np.clip(x,-L,L),0,0]);n0/=np.linalg.norm(n0)
    tip=c+n0*rng.uniform(.18,.3)+rng.normal(size=3)*.03
    fi.append(N.tube(np.array([c+(tip-c)*v for v in np.linspace(0,1,5)]),lambda u:.0055,rad=5))
items.append(('fimbrias','fimbria',N.cat(fi)));anch['Fimbrias (adhesión)']=fi[5].vertices[-1]
# --- rótulos de las capas (en el borde de la ventana)
anch['Cápsula']=on_shell(R+.16,-.4,WEDGE[0]-.24)
anch['Membrana externa (LPS, porinas)']=on_shell(R+.10,.45,WEDGE[1]+.13)
anch['Peptidoglicano (pared)']=on_shell(R+.07,-.9,WEDGE[1]+.07)
anch['Membrana interna']=on_shell(R,.95,WEDGE[0]-.01)
anch['Porina (entrada de antibióticos)']=on_shell(R+.12,1.0,WEDGE[1]+.4)
core=[caps]
N.pack(items,anch,'bacteria.json',core)
import json
p=os.path.join(N.ROOT,'bacteria.json');d=json.load(open(p));d['source']='Esquema original hecho con código (Atlas clínico)';json.dump(d,open(p,'w'),separators=(',',':'),ensure_ascii=False)
