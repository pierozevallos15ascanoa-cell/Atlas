"""Modelos de capas (ESQUEMA hecho con código): pared de arteria y vena, piel y pared del estómago.

No existen en fuentes libres como mallas 3D: se modelan con superficies suaves (tubos con cortes en cuña y capas
escalonadas, superficies onduladas), con proporciones de los libros de histología, y se marcan como «esquema».
Ejes: y arriba, la cara abierta mira a +z (hacia la cámara).
Uso:  python scripts/construir_capas.py /tmp/human-atlas /tmp/bp3d [vaso] [piel] [estomago]
"""
import sys,os,json,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import extraer_sistemas as E
import construir_reproductor_f as F
bez,smooth,loft=F.bez,F.smooth,F.loft

def two(m):
    b=trimesh.Trimesh(m.vertices-m.vertex_normals*1e-4,m.faces[:,::-1],process=False)
    return trimesh.util.concatenate([m,b])
def grid(fn,nu,nv,wrap=False):
    """Superficie paramétrica fn(u,v)->xyz con u,v en [0,1]."""
    U=np.linspace(0,1,nu,endpoint=not wrap);V=np.linspace(0,1,nv);P=np.array([[fn(u,v) for u in U] for v in V]).reshape(-1,3);F_=[]
    cu=nu if wrap else nu-1
    for j in range(nv-1):
        for i in range(cu):
            a=j*nu+i;b=j*nu+(i+1)%nu;F_+=[[a,b,a+nu],[b,b+nu,a+nu]]
    return trimesh.Trimesh(P,np.array(F_),process=True)
def sph(p,r=.05):m=trimesh.creation.icosphere(2,r);m.vertices+=np.asarray(p,float);return [m]

# ---------------- pared vascular ----------------
CUT=(np.radians(-62),np.radians(62))   # cuña quitada, mirando a la cámara (+z)
def anillo(c,ri,ro,y0,y1,el=1.0,wav=0,seg=72,n=26):
    """Capa tubular (radios ri..ro, alto y0..y1) con la cuña CUT abierta: superficie externa, interna, bordes y caras del corte.
    el: achatamiento (vena); wav: ondulación del borde interno (pliegues de la íntima)."""
    a0,a1=CUT[1],CUT[0]+2*np.pi
    def P(r,a,y,inner=False):
        rr=r*(1+(wav*np.sin(a*14) if inner else 0));return np.array([c[0]+np.sin(a)*rr*el,y,c[2]+np.cos(a)*rr])
    parts=[]
    for r,inn in ((ro,False),(ri,True)):
        parts.append(grid(lambda u,v,r=r,inn=inn:P(r,a0+(a1-a0)*u,y0+(y1-y0)*v,inn),seg,n))
    parts.append(grid(lambda u,v:P(ri+(ro-ri)*v,a0+(a1-a0)*u,y1,v<.02),seg,4))
    parts.append(grid(lambda u,v:P(ri+(ro-ri)*v,a0+(a1-a0)*u,y0,v<.02),seg,4))
    for a in (a0,a1):parts.append(grid(lambda u,v,a=a:P(ri+(ro-ri)*u,a,y0+(y1-y0)*v,u<.02),4,n))
    return [two(trimesh.util.concatenate(parts))]
def hematies(c,R,y0,y1,k,seed):
    rng=np.random.default_rng(seed);out=[]
    for i in range(k):
        m=trimesh.creation.icosphere(3,1.);v=m.vertices;rr=np.hypot(v[:,0],v[:,2])
        v=np.c_[v[:,0]*.36,v[:,1]*(.09+.11*rr**2),v[:,2]*.36]   # disco bicóncavo
        ang=rng.uniform(0,np.pi*2,3);Rm=trimesh.transformations.euler_matrix(*ang)[:3,:3]
        a=rng.uniform(CUT[1]+.3,CUT[0]+2*np.pi-.3);rad=rng.uniform(.15,.75)*R
        p=np.array([c[0]+np.sin(a)*rad,rng.uniform(y0,y1),c[2]+np.cos(a)*rad]);m.vertices=v@Rm.T+p;out.append(m)
    return out
def espiral(c,r,y0,y1,vueltas,fase,rad):
    a0,a1=CUT[1]+.15,CUT[0]+2*np.pi-.15;pts=[]
    for t in np.linspace(0,1,60):
        a=a0+(a1-a0)*(.5+.5*np.sin(t*np.pi*vueltas+fase));pts.append([c[0]+np.sin(a)*r,y0+(y1-y0)*t,c[2]+np.cos(a)*r])
    return loft(np.array(pts),smooth([0,1],[rad,rad]),smooth([0,1],[rad,rad]),seg=10)
CA=np.array([-3.9,0,0]);CV=np.array([4.1,0,0])
# arteria muscular: luz 1,6; íntima 0,1; lámina elástica interna 0,06; media 0,9; lámina elástica externa 0,05; adventicia 0,55
AR=[1.6,1.7,1.76,2.66,2.71,3.26];AY=[(-3,3.6),(-3,3.25),(-3,2.9),(-3,2.6),(-3,2.3)]
def art(i,wav=0):return lambda:anillo(CA,AR[i],AR[i+1],*AY[i],wav=wav)
# vena: luz amplia y algo aplastada; media delgada; adventicia gruesa
VR=[2.1,2.17,2.5,3.15];VY=[(-3,3.4),(-3,2.95),(-3,2.55)];EL=1.12
def ven(i):return lambda:anillo(CV,VR[i],VR[i+1],*VY[i],el=EL)
def valvula():
    out=[]
    for s in (-1,1):   # dos valvas semilunares; el flujo va hacia arriba (al corazón)
        def fn(u,v,s=s):
            a=(np.pi+s*np.radians(80))+np.radians(-75+150*u)
            r=VR[0]*(1-.92*v*(1-abs(2*u-1)**2*.6));y=-.4+1.5*v*(1-.35*abs(2*u-1))
            return np.array([CV[0]+np.sin(a)*r*EL,y,CV[2]+np.cos(a)*r])
        out.append(two(grid(fn,24,14)))
    return out
def vasa():return [espiral(CA,AR[5]+.04,-2.9,2.2,3.2,0,.055),espiral(CA,AR[5]+.04,-2.9,2.1,2.6,2,.05),espiral(CV,VR[3]*1.06+.03,-2.9,2.45,3,1,.055)]
def nervi():return [espiral(CA,AR[5]+.05,-2.9,2.25,2.2,3.5,.04)]
def cutp(c,r,y,el=1.0):a=CUT[1];return np.array([c[0]+np.sin(a)*r*el,y,c[2]+np.cos(a)*r])
VASO=dict(out='vaso_capas.json',core=lambda:art(4)()+ven(2)(),amargin=1,
 groups=[('a_intima','intima',art(0,.035),None,None,0),('a_lei','elastica',art(1),None,None,0),('a_media','media',art(2),None,None,0),
  ('a_lee','elastica',art(3),None,None,0),('a_adventicia','adventicia',art(4),None,None,0),
  ('v_intima','intima',ven(0),None,None,0),('v_media','media_v',ven(1),None,None,0),('v_adventicia','adventicia',ven(2),None,None,0),
  ('valvula','intima',valvula,None,None,0),('vasa_vasorum','arteria',vasa,None,None,0),('nervi_vasorum','nervio',nervi,None,None,0),
  ('hematies','hematie',lambda:hematies(CA,AR[0],-2.6,3.2,9,1)+hematies(CV,VR[0],-2.6,3.0,7,2),None,None,0)],
 anchors=[('Arteria muscular',lambda:sph(CA+[0,3.75,0]),(0,1,0)),('Vena',lambda:sph(CV+[0,3.55,0]),(0,1,0)),
  ('Túnica íntima (endotelio)',lambda:sph(CA+[0,3.6,-AR[0]-.05]),(0,1,0)),('Lámina elástica interna',lambda:sph(cutp(CA,1.73,1.0)),(0,0,1)),
  ('Túnica media (músculo liso)',lambda:sph(cutp(CA,2.2,.4)),(0,0,1)),('Lámina elástica externa',lambda:sph(cutp(CA,2.69,-.8)),(0,0,1)),
  ('Túnica adventicia',lambda:sph(cutp(CA,3.0,-1.6)),(0,0,1)),('Luz arterial',lambda:sph(CA+[0,-.5,.4]),(0,0,1)),
  ('Vasa vasorum',lambda:[vasa()[0]],(0,-1,0)),('Nervi vasorum',lambda:nervi(),(-1,0,0)),
  ('Media delgada de la vena',lambda:sph(cutp(CV,2.33,.2,EL)),(0,0,1)),('Adventicia gruesa de la vena',lambda:sph(cutp(CV,2.85,-1.2,EL)),(0,0,1)),
  ('Válvula venosa',lambda:sph(CV+[0,.6,0]),(0,0,1)),('Hematíes',lambda:sph(CA+[.5,1.6,.2]),(0,0,1))])

# ---------------- bloques en capas (piel y estómago) ----------------
def bloque(lims,i,W,D,nu=56,nv=40):
    """Bloque de la capa i entre el límite lims[i] (arriba) y lims[i+1] (abajo): tapa, fondo y 4 paredes de corte."""
    top=lambda x,z:lims[i](x,z);bot=lambda x,z:lims[i+1](x,z)
    parts=[grid(lambda u,v:np.array([-W+2*W*u,top(-W+2*W*u,-D+2*D*v),-D+2*D*v]),nu,nv),
           grid(lambda u,v:np.array([-W+2*W*u,bot(-W+2*W*u,-D+2*D*v),-D+2*D*v]),nu,nv)]
    for side in range(4):
        def fn(u,v,side=side):
            x,z=((-W+2*W*u,D),(W,-D+2*D*u),(-W,-D+2*D*u),(-W+2*W*u,-D))[side]
            y0,y1=bot(x,z),top(x,z);return np.array([x,y0+(y1-y0)*v,z])
        parts.append(grid(fn,nu,6))
    return [two(trimesh.util.concatenate(parts))]
def tubo(pts,r0,r1=None,seg=10):
    r1=r0 if r1 is None else r1;return loft(np.asarray(pts,float),smooth([0,1],[r0,r1]),smooth([0,1],[r0,r1]),seg=seg)

# piel
W,D=3.2,2.4
def ond(x,z):return .06*np.sin(x*3.1)*np.cos(z*2.3)+.03*np.sin(x*7+z*5)
def papilas(x,z):return .16*np.clip(np.sin(x*6.5)*np.sin(z*6.5),0,1)**.7   # crestas dérmicas
PL=[lambda x,z:2.0+ond(x,z),lambda x,z:1.88+ond(x,z),lambda x,z:1.45+ond(x,z)-papilas(x,z),lambda x,z:1.05+ond(x,z)*.5,
    lambda x,z:-.6+.05*np.sin(x*2),lambda x,z:-2.0,lambda x,z:-2.18+0*x]
PN=[('estrato_corneo','corneo'),('epidermis','epidermis'),('dermis_papilar','dermis_p'),('dermis_reticular','dermis_r'),('hipodermis','hipodermis'),('fascia','fascia')]
FOL=[(-1.6,-.6),(.3,.4),(1.9,-1.2),(-.4,-1.6),(2.4,.9)]
def pelos():return [loft(bez([[x,-.25,z],[x+.15,.6,z+.05],[x+.35,1.9,z+.1],[x+.8,2.9,z+.3]],40),smooth([0,.12,.3,1],[.07,.045,.04,.03]),smooth([0,.12,.3,1],[.07,.045,.04,.03]),seg=12) for x,z in FOL]
def foliculos():return [loft(bez([[x,-.45,z],[x+.12,.6,z+.04],[x+.3,1.85,z+.09]],30),smooth([0,.08,.2,1],[.22,.2,.13,.12]),smooth([0,.08,.2,1],[.22,.2,.13,.12]),seg=20,cap=(True,False)) for x,z in FOL]
def sebaceas():return [F.ellipsoid([x+.15+s*.24,1.05,z+.06],(.16,.2,.14),sub=3,rough=.12,seed=abs(int(x*10))+s+5) for x,z in FOL for s in (-1,1)]
def erector():return [tubo(bez([[x+.2,.7,z+.05],[x+.6,1.1,z+.05],[x+1.05,1.42,z+.1]],20),.05,.03) for x,z in FOL[:3]]
def sudoriparas():
    out=[]
    for x,z in [(-.9,.9),(1.1,-.3),(-2.5,-1.4),(.9,1.6)]:
        t=np.linspace(0,1,160);ov=np.array([x,-.35,z])
        ovillo=np.c_[ov[0]+.22*np.cos(t*30)*(1+.3*np.sin(t*7)),ov[1]+.18*np.sin(t*21),ov[2]+.22*np.sin(t*30)]
        out.append(tubo(np.vstack([ovillo,bez([ovillo[-1],[x+.1,.5,z],[x-.06,1.3,z],[x+.08,1.75,z],[x,2.02,z]],60)]),.05,.04,seg=8))
    return out
def vasos_piel(dz,yy):
    out=[tubo(bez([[-W,yy,dz-1],[0,yy+.05,dz-.6],[W,yy,dz-1.1]],60),.09,seg=12)]
    for x in (-2.2,-.6,1.0,2.5):out.append(tubo(bez([[x,yy,dz-.85],[x+.1,.2,dz-.6],[x+.15,1.05,dz-.4]],24),.05,.035,seg=8))
    out.append(tubo(bez([[-W,1.05,dz-.3],[0,1.1,dz-.2],[W,1.05,dz-.35]],60),.04))
    return out
def nervios_piel():return [tubo(bez([[-W,-.9,.5],[0,-.85,.7],[W,-.95,.4]],50),.07)]+[tubo(bez([[x,-.9,.6],[x+.1,.4,.7],[x+.2,1.5,.8]],24),.04,.03,seg=8) for x in (-1.2,.8,2.0)]
def corpusculos():return [F.ellipsoid([x,1.62,1.2],(.07,.13,.07),sub=3) for x in (-2.0,-.3,1.4,2.6)]+[F.ellipsoid([x,-1.1,z],(.25,.18,.25),sub=4) for x,z in ((-1.2,.6),(.8,-.8))]
def adipocitos():
    rng=np.random.default_rng(11);return [F.ellipsoid([rng.uniform(-W+.2,W-.2),rng.uniform(-1.85,-.75),D-.05],(.2,.17,.06),sub=2,rough=.1,seed=i) for i in range(70)]
PIEL=dict(out='piel_capas.json',core=lambda:bloque(PL,0,W,D)+bloque(PL,5,W,D),amargin=1,
 groups=[(n,m,(lambda i=i:bloque(PL,i,W,D)),None,None,0) for i,(n,m) in enumerate(PN)]+[
  ('pelos','pelo',pelos,None,None,0),('foliculos','foliculo',foliculos,None,None,0),('glandulas_sebaceas','sebacea',sebaceas,None,None,0),
  ('musculo_erector','m_erector',erector,None,None,0),('glandulas_sudoriparas','sudoripara',sudoriparas,None,None,0),
  ('arterias_piel','arteria',lambda:vasos_piel(-.12,-.75),None,None,0),('venas_piel','vena',lambda:vasos_piel(.12,-.7),None,None,0),
  ('nervios_piel','nervio',nervios_piel,None,None,0),('corpusculos','corpusculo',corpusculos,None,None,0),('adipocitos','adiposo',adipocitos,None,None,0)],
 anchors=[('Estrato córneo',lambda:sph([-2.6,2.06,D],.04),(0,1,0)),('Epidermis',lambda:sph([-2.9,1.93,D],.04),(0,0,1)),
  ('Dermis papilar',lambda:sph([-2.7,1.3,D],.04),(0,0,1)),('Dermis reticular',lambda:sph([-2.5,.2,D],.04),(0,0,1)),
  ('Hipodermis (tejido adiposo)',lambda:sph([-2.3,-1.3,D],.04),(0,0,1)),('Fascia',lambda:sph([-2.9,-2.08,D],.04),(0,0,1)),
  ('Pelo',lambda:sph([1.1,2.9,.7],.04),(0,1,0)),('Folículo piloso',lambda:sph([1.9,-.45,-1.2],.04),(0,-1,0)),
  ('Glándula sebácea',lambda:sph([.84,1.05,.46],.04),(1,0,0)),('Músculo erector del pelo',lambda:sph([.9,1.1,.45],.04),(1,0,0)),
  ('Glándula sudorípara ecrina',lambda:sph([-.9,-.35,1.12],.04),(0,0,1)),('Corpúsculo de Meissner',lambda:sph([-.3,1.62,1.27],.04),(0,1,1)),
  ('Corpúsculo de Pacini',lambda:sph([-1.2,-1.1,.85],.04),(0,0,1)),('Plexo vascular profundo',lambda:sph([0,-.7,-.48],.04),(0,0,1)),
  ('Nervio cutáneo',lambda:sph([0,-.85,.77],.04),(0,0,1))])

# estómago (pared del cuerpo gástrico): mucosa con fosetas y glándulas, muscular de la mucosa, submucosa, muscular propia en 3 capas, serosa
SW,SD=3.2,2.2
def rug(x,z):return .35*np.clip(np.sin(x*1.6+.4),0,1)**1.5   # pliegue gástrico (arruga)
SL=[lambda x,z:2.0+rug(x,z)+.03*np.sin(x*9)*np.cos(z*8),lambda x,z:1.05+rug(x,z),lambda x,z:.95+rug(x,z),
    lambda x,z:.1+rug(x,z)*.6,lambda x,z:-.35,lambda x,z:-1.25,lambda x,z:-1.85,lambda x,z:-2.0+0*x]
SN=[('mucosa','mucosa'),('muscular_mucosa','m_mucosa'),('submucosa','submucosa'),('m_oblicua','m_obl'),('m_circular','m_circ'),('m_longitudinal','m_long'),('serosa','serosa_g')]
def glandulas():
    out=[]
    for x in np.linspace(-SW+.25,SW-.25,16):
        y0=1.1+rug(x,SD);y1=1.95+rug(x,SD);z=SD-.08
        out.append(loft(np.array([[x,y0,z],[x+.02,(y0+y1)/2,z],[x,y1,z]]),smooth([0,.15,.8,1],[.09,.08,.07,.05]),smooth([0,.15,.8,1],[.04,.04,.035,.03]),seg=10,cap=(True,False)))
    return out
def parietales():
    rng=np.random.default_rng(3);out=[]
    for x in np.linspace(-SW+.25,SW-.25,16):
        for k in range(3):out.append(F.ellipsoid([x+rng.uniform(-.06,.06),1.35+rug(x,SD)+k*.18,SD-.04],(.05,.05,.025),sub=2))
    return out
def vasos_sm(mat,dz):
    return [tubo(bez([[-SW,.5,SD-.6+dz],[0,.55,SD-.4+dz],[SW,.5,SD-.7+dz]],60),.1,seg=12)]+[tubo(bez([[x,.5,SD-.5+dz],[x+.05,.8,SD-.3+dz],[x+.1,1.25,SD-.15+dz]],20),.05,.03,seg=8) for x in (-2.3,-.8,.7,2.2)]
def plexo(y,r):return [tubo(bez([[-SW,y,SD-.3],[0,y+.02,SD-.25],[SW,y,SD-.35]],50),r)]+[F.ellipsoid([x,y,SD-.27],(.14,.07,.1),sub=3) for x in (-2,-.2,1.6)]
ESTO=dict(out='estomago_capas.json',core=lambda:bloque(SL,0,SW,SD)+bloque(SL,6,SW,SD),amargin=1,
 groups=[(n,m,(lambda i=i:bloque(SL,i,SW,SD)),None,None,0) for i,(n,m) in enumerate(SN)]+[
  ('glandulas_gastricas','gland_g',glandulas,None,None,0),('celulas_parietales','parietal',parietales,None,None,0),
  ('arterias_submucosa','arteria',lambda:vasos_sm('a',-.1),None,None,0),('venas_submucosa','vena',lambda:vasos_sm('v',.12),None,None,0),
  ('plexo_meissner','nervio',lambda:plexo(.35,.035),None,None,0),('plexo_auerbach','nervio',lambda:plexo(-1.25,.045),None,None,0)],
 anchors=[('Mucosa (epitelio y lámina propia)',lambda:sph([-2.9,1.9,SD],.04),(0,1,0)),('Fosetas y glándulas gástricas',lambda:sph([-1.1,1.6+rug(-1.1,SD),SD],.04),(0,0,1)),
  ('Células parietales (HCl)',lambda:sph([.55,1.5+rug(.55,SD),SD],.04),(0,0,1)),('Muscular de la mucosa',lambda:sph([-2.8,1.0+rug(-2.8,SD),SD],.04),(0,0,1)),
  ('Submucosa',lambda:sph([-2.6,.5,SD],.04),(0,0,1)),('Plexo submucoso (Meissner)',lambda:sph([-2,.35,SD-.2],.04),(0,0,1)),
  ('Capa oblicua interna',lambda:sph([-2.6,-.12,SD],.04),(0,0,1)),('Capa circular media',lambda:sph([-2.6,-.8,SD],.04),(0,0,1)),
  ('Plexo mientérico (Auerbach)',lambda:sph([-.2,-1.25,SD-.2],.04),(0,0,1)),('Capa longitudinal externa',lambda:sph([-2.6,-1.55,SD],.04),(0,0,1)),
  ('Serosa',lambda:sph([-2.8,-1.93,SD],.04),(0,0,1)),('Pliegue gástrico',lambda:sph([1.2,2.4,0],.04),(0,1,0)),
  ('Arteria de la submucosa',lambda:sph([0,.55,SD-.5],.04),(0,0,1))])

if __name__=='__main__':
    sel=sys.argv[3:] or ['vaso','piel','estomago']
    for k,cfg in (('vaso',VASO),('piel',PIEL),('estomago',ESTO)):
        if k not in sel:continue
        print(k,'->',cfg['out']);cfg['source']='Esquema hecho con código (proporciones de los libros de histología)'
        out=E.build(cfg);path=os.path.join(E.ROOT,cfg['out'])
        json.dump(out,open(path,'w'),separators=(',',':'),ensure_ascii=False);print(f'  {os.path.getsize(path)/1e6:.2f} MB')
