"""Útero: capas de la pared y medios de fijación (ESQUEMA) sobre la pelvis real de BodyParts3D 4.0.

BodyParts3D es masculino: no trae útero ni ligamentos. Todo el útero y sus ligamentos se modelan con código,
con las mismas medidas que scripts/construir_reproductor_f.py (útero en anteversoflexión entre vejiga y recto).
El útero se muestra ABIERTO: se quita la mitad anterior (corte coronal que sigue la curva del órgano) y en la cara
de corte se ven las capas como anillos de color, de afuera hacia adentro: perimetrio (serosa), miometrio,
endometrio basal, endometrio funcional y la cavidad uterina (triangular). El cuello tiene su conducto cervical.
Ligamentos: ancho (mesometrio, mesosalpinx y mesovario), redondo, propio del ovario, suspensorio del ovario,
cardinal (Mackenrodt), uterosacros y pubocervicales; y los fondos de saco vesicouterino y rectouterino (Douglas).
Contexto real: coxales, sacro, vejiga y recto.
Uso:  python scripts/construir_utero_capas.py /tmp/human-atlas /tmp/bp3d   # -> utero_capas.json
"""
import sys,os,json,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import extraer_sistemas as E
import construir_reproductor_f as F
U,frames,bez,smooth,loft=F.U,F.frames,F.bez,F.smooth,F.loft
n=len(U);T,X,B=frames(U,side=(1,0,0))     # X = lateral, B = hacia atrás (posterior)
ts=np.linspace(0,1,n)
def dome(t,t0,t1,k=.12):
    d=np.minimum(t-t0,t1-t)/((t1-t0)*k);return np.sqrt(np.sin(np.clip(d,0,1)*np.pi/2))
# radios (lateral, anteroposterior) de cada límite, de afuera hacia adentro, sobre la línea central U
OUT=(F.utw,F.utt)
LAY=[  # nombre, material, t0, t1, rx(t), ry(t)
 ('perimetrio','serosa',0,1,lambda t:F.utw(t),lambda t:F.utt(t)),
 ('miometrio','miometrio',.005,.992,lambda t:F.utw(t)-.0017,lambda t:F.utt(t)-.0017),
 ('endometrio_basal','endo_basal',.06,.86,lambda t:np.interp(t,[0,.3,.45,.9,1],[.004,.0045,.0068,.0162,.0118]),lambda t:np.interp(t,[0,.45,1],[.0042,.0048,.0056])),
 ('endometrio_funcional','endo_func',.065,.85,lambda t:np.interp(t,[0,.3,.45,.9,1],[.0026,.003,.0048,.0134,.0098]),lambda t:np.interp(t,[0,.45,1],[.003,.0036,.0042])),
 ('cavidad','cavidad',.07,.84,lambda t:np.interp(t,[0,.3,.45,.9,1],[.0007,.0009,.0016,.0082,.0058]),lambda t:np.interp(t,[0,1],[.0007,.0009])),
]
def R(i,t):
    nm,_,t0,t1,fx,fy=LAY[i];f=dome(t,t0,t1) if i else dome(t,0,1,.09);inside=(t>=t0)&(t<=t1)
    return np.where(inside,fx(t)*f,0),np.where(inside,fy(t)*f,0)
def half_shell(i,seg=28):
    """Mitad posterior de la superficie del límite i (ángulos 0..pi, B>0 = atrás)."""
    _,_,t0,t1,_,_=LAY[i];idx=np.where((ts>=t0)&(ts<=t1))[0];a=np.linspace(0,np.pi,seg)
    rx,ry=R(i,ts[idx]);Vs=[]
    for k,j in enumerate(idx):Vs.append(U[j]+np.outer(np.cos(a)*rx[k],X[j])+np.outer(np.sin(a)*ry[k],B[j]))
    V=np.vstack(Vs);Fc=[]
    for r in range(len(idx)-1):
        for c in range(seg-1):a0=r*seg+c;a1=a0+1;b0=a0+seg;b1=b0+1;Fc+=[[a0,a1,b0],[a1,b1,b0]]
    return trimesh.Trimesh(V,np.array(Fc),process=True)
def cut_face(i,off):
    """Cara de corte de la capa i: franja entre su límite externo y el de la capa siguiente (a ambos lados)."""
    _,_,t0,t1,_,_=LAY[i];idx=np.where((ts>=t0)&(ts<=t1))[0];ro,_=R(i,ts[idx])
    ri,_=R(i+1,ts[idx]) if i+1<len(LAY) else (np.zeros(len(idx)),None)
    ms=[]
    for s in (-1,1):
        V=[];Fc=[]
        for k,j in enumerate(idx):
            p=U[j]-B[j]*off;V+=[p+X[j]*s*ri[k],p+X[j]*s*ro[k]]
        for k in range(len(idx)-1):a0=2*k;Fc+=[[a0,a0+1,a0+2],[a0+1,a0+3,a0+2]]
        m=trimesh.Trimesh(np.array(V),np.array(Fc),process=True);ms.append(m)
    return two(trimesh.util.concatenate(ms))
def capa(i):
    def f():
        parts=[cut_face(i,.00025*i)]
        parts.append(two(half_shell(i)))  # dos caras: se ve bien por fuera y por dentro
        return parts
    return f
def two(m):
    """Copia con las caras al revés, separada 0,02 mm para que sus vértices no se fusionen (las normales se anularían)."""
    b=trimesh.Trimesh(m.vertices-m.vertex_normals*2e-5,m.faces[:,::-1],process=False)
    return trimesh.util.concatenate([m,b])
def coons(Lc,Rc,Bc,Tc,nu=18,nv=16):
    """Superficie de Coons entre 4 curvas (izq., der., abajo, arriba), con u de izq. a der. y v de abajo arriba."""
    rs=lambda C,m:np.stack([np.interp(np.linspace(0,1,m),np.linspace(0,1,len(C)),C[:,k]) for k in range(3)],1)
    L=rs(Lc,nv);Rr=rs(Rc,nv);Bo=rs(Bc,nu);To=rs(Tc,nu);V=[]
    for j,v in enumerate(np.linspace(0,1,nv)):
        for i,u in enumerate(np.linspace(0,1,nu)):
            V.append((1-u)*L[j]+u*Rr[j]+(1-v)*Bo[i]+v*To[i]-((1-u)*(1-v)*Bo[0]+u*(1-v)*Bo[-1]+(1-u)*v*To[0]+u*v*To[-1]))
    Fc=[]
    for j in range(nv-1):
        for i in range(nu-1):a=j*nu+i;Fc+=[[a,a+1,a+nu],[a+1,a+nu+1,a+nu]]
    return two(trimesh.Trimesh(np.array(V),np.array(Fc),process=True))
def edge(s,t):j=int(t*(n-1));return U[j]+X[j]*s*F.utw(t)
def tube(P,r0,r1=None):return loft(bez(P,max(12,len(P)*8)),smooth([0,1],[r0,r1 or r0]),smooth([0,1],[r0,r1 or r0]),seg=12)
def lig_ancho():
    out=[]
    for s in (-1,1):
        Tb=F.tuba(s)[:46]
        Lc=np.array([edge(s,t) for t in np.linspace(.3,.86,12)])
        Rc=np.array([[s*.06,.888,-.04],[s*.064,.91,-.04],[s*.064,.93,-.045],Tb[-1]])
        Bc=np.array([Lc[0],[s*.035,.888,-.036],Rc[0]])
        out.append(coons(Lc,bez(Rc,12),bez(Bc,12),Tb))
    return out
def lig_suspensorio():return [tube([F.ov(s)+[s*.004,.012,-.004],[s*.062,.96,-.062],[s*.06,.99,-.07],[s*.05,1.02,-.07]],.0024,.002) for s in (-1,1)]
cx=lambda s:U[int(.06*(n-1))]+X[int(.06*(n-1))]*s*.011     # borde lateral del cuello
def lig_cardinal():
    out=[]
    for s in (-1,1):
        p=cx(s);Lc=np.array([p+[0,-.004,0],p+[0,.004,0]]);Rc=np.array([[s*.052,.876,-.05],[s*.056,.888,-.054]])
        out.append(coons(bez(Lc,6),bez(Rc,6),bez([Lc[0],(Lc[0]+Rc[0])/2+[0,-.002,-.004],Rc[0]],10),bez([Lc[1],(Lc[1]+Rc[1])/2+[0,0,-.004],Rc[1]],10),10,6))
    return out
def lig_uterosacro():
    return [tube([cx(s)+[-s*.002,0,-.006],[s*.022,.888,-.068],[s*.026,.9,-.086],[s*.018,.915,-.094]],.0022,.0026) for s in (-1,1)]
def lig_pubocervical():
    return [tube([cx(s)+[-s*.001,-.002,.006],[s*.022,.874,-.01],[s*.02,.868,.012],[s*.012,.866,.022]],.0018) for s in (-1,1)]
def lig_redondo():return F.lig_redondo()
def lig_ovarico():return F.lig_ovarico()
def sph(p,r=.0015):m=trimesh.creation.icosphere(2,r);m.vertices+=np.asarray(p);return [m]
def cutpt(i,t,s=1):  # punto en la cara de corte, a mitad de la franja de la capa i
    j=int(t*(n-1));ro,_=R(i,np.array([t]));ri,_=R(i+1,np.array([t])) if i+1<len(LAY) else (np.zeros(1),0)
    return U[j]-B[j]*.004+X[j]*s*(ro[0]+ri[0])/2
SK=('skeletal',)
CFG=dict(out='utero_capas.json',core=lambda:[half_shell(0)]+F.ovarios()+F.vagina(),amargin=.2,
 groups=[(LAY[i][0],LAY[i][1],capa(i),None,None,0) for i in range(len(LAY))]+[
  ('vagina','vagina',F.vagina,None,None,0),('trompas','trompa',F.trompas,None,None,0),('ovarios','ovario',F.ovarios,None,None,0),
  ('ligamento_ancho','lig_ancho',lig_ancho,None,None,0),('ligamento_redondo','ligamento',lig_redondo,None,None,0),
  ('ligamento_ovarico','ligamento',lig_ovarico,None,None,0),('ligamento_suspensorio','lig_susp',lig_suspensorio,None,None,0),
  ('ligamento_cardinal','lig_cardinal',lig_cardinal,None,None,0),('ligamentos_uterosacros','lig_us',lig_uterosacro,None,None,0),
  ('ligamentos_pubocervicales','lig_pc',lig_pubocervical,None,None,0),('arterias_uterinas','arteria',F.arterias_utero,None,None,0),
  ('vejiga','vejiga',r'^Urinary bladder$',None,None,0),('recto','colon',r'^Rectum$',None,(.05,.02,.05),0),
  ('ctx_pelvis','contexto',r'^((Left|Right) hip bone|Sacrum)$',SK,(.07,.06,.07),7000)],
 anchors=[('Perimetrio (serosa)',lambda:sph(edge(1,.97)+[0,.002,-.001]),(0,1,0)),
  ('Miometrio',lambda:sph(cutpt(1,.62,1)),(0,0,1)),('Endometrio basal',lambda:sph(cutpt(2,.8,-1)),(0,0,1)),
  ('Endometrio funcional',lambda:sph(cutpt(3,.55,1)),(0,0,1)),('Cavidad uterina',lambda:sph(U[int(.7*(n-1))]-B[int(.7*(n-1))]*.003),(0,0,1)),
  ('Conducto cervical',lambda:sph(U[int(.16*(n-1))]-B[int(.16*(n-1))]*.003),(0,0,1)),('Fondo',lambda:sph(U[-1]+T[-1]*.003),(0,1,0)),
  ('Istmo',lambda:sph(edge(-1,.3)),(-1,0,0)),
  ('Ligamento ancho (mesometrio)',lambda:sph([.045,.905,-.035]),(0,0,1)),('Mesosalpinx',lambda:sph([-.045,.945,-.022]),(0,0,1)),
  ('Mesovario',lambda:sph(F.ov(1)+[-.006,.004,.006]),(0,0,1)),('Ligamento redondo',lambda:[F.lig_redondo()[0]],(-1,0,1)),
  ('Ligamento propio del ovario',lambda:[F.lig_ovarico()[1]],(0,-1,0)),('Ligamento suspensorio del ovario',lambda:[lig_suspensorio()[1]],(1,1,0)),
  ('Ligamento cardinal (Mackenrodt)',lambda:[lig_cardinal()[0]],(-1,-1,0)),('Ligamento uterosacro',lambda:[lig_uterosacro()[1]],(1,0,-1)),
  ('Ligamento pubocervical',lambda:[lig_pubocervical()[0]],(-1,-1,1)),
  ('Fondo de saco vesicouterino',lambda:sph([0,.912,-.004]),(0,1,1)),('Fondo de saco rectouterino (Douglas)',lambda:sph([0,.9,-.062]),(0,1,-1)),
  ('Vejiga',r'^Urinary bladder$',(0,0,1)),('Recto',r'^Rectum$',(0,0,-1))])
if __name__=='__main__':
    CFG['source']='Útero (capas) y ligamentos: esquema. Pelvis, vejiga y recto: BodyParts3D, © DBCLS, CC BY 4.0'
    out=E.build(CFG);path=os.path.join(E.ROOT,CFG['out'])
    json.dump(out,open(path,'w'),separators=(',',':'),ensure_ascii=False);print(f'  {os.path.getsize(path)/1e6:.2f} MB')
