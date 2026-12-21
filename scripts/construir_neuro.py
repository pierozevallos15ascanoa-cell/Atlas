# Vistas extra del sistema nervioso: cerebelo, médula espinal y corte transversal de la médula.
#
# Qué es real y qué es esquema:
#  - Real (BodyParts3D, © DBCLS): cerebelo de alta resolución (BodyParts3D 3.0, CC BY-SA 2.1 JP,
#    alineado al de la 4.0 por ICP), tronco encefálico, 4.º ventrículo, tienda del cerebelo,
#    arterias cerebelosas y vertebrales, vértebras C1–L5, discos y sacro (BodyParts3D 4.0, CC BY 4.0).
#  - Esquema (modelado con código, autorizado por el usuario): la división del cerebelo en lóbulos
#    (aproximada, sobre la malla real), pedúnculos y núcleos profundos del cerebelo; la médula
#    espinal, meninges, raíces y nervios espinales (BodyParts3D no trae médula: se traza por el
#    centro del conducto vertebral calculado en cada vértebra real); y el corte transversal.
#
# Uso, desde la raíz del repo (necesita lo mismo que extraer_sistemas.py más el STL FMA67944):
#   curl -sfo /tmp/bp3d/FMA67944.stl https://raw.githubusercontent.com/Kevin-Mattheus-Moerman/BodyParts3D/HEAD/assets/BodyParts3D_data/stl/FMA67944.stl
#   python scripts/construir_neuro.py /tmp/human-atlas /tmp/bp3d   # -> cerebelo.json, medula.json, medula_corte.json
import sys,os,json,numpy as np,trimesh
from scipy.spatial import cKDTree
from scipy.interpolate import splprep,splev
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import extraer_sistemas as E
ROOT=E.ROOT;rng=np.random.default_rng(11)
nrm=lambda v:v/np.linalg.norm(v)

# ---------------- utilidades ----------------
def real(rx,sysf=None,crop=None):
    ms=E.src_mesh(rx,sysf)
    if not ms: raise SystemExit('sin partes: '+rx)
    m=trimesh.util.concatenate(ms)
    if crop is not None:
        lo,hi=crop;keep=np.all((m.triangles_center>=lo)&(m.triangles_center<=hi),1);m=m.submesh([np.where(keep)[0]],append=True)
    return m
def dec(m,maxv):
    if len(m.vertices)>maxv and len(m.faces)>maxv*2: m=m.simplify_quadric_decimation(face_count=int(maxv*2))
    return m
def spline(pts,n):
    pts=np.asarray(pts,float);k=min(3,len(pts)-1)
    tck,_=splprep(pts.T,s=0,k=k);return np.array(splev(np.linspace(0,1,n),tck)).T
def frames(P,ref=None):
    T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)
    N=np.zeros_like(P)
    if ref is not None:
        for i,t in enumerate(T):N[i]=nrm(ref-np.dot(ref,t)*t)
    else:
        a=np.array([0,1,0.]) if abs(T[0][1])<.9 else np.array([1,0,0.]);N[0]=nrm(np.cross(T[0],a))
        for i in range(1,len(P)):
            n=N[i-1]-np.dot(N[i-1],T[i])*T[i];N[i]=nrm(n)
    B=np.cross(T,N);return T,N,B
def tube(P,rf,rad=12,ref=None,cap=True,prof=None):
    """Tubo por los puntos P. rf(u) da el radio (o (a,b) para sección elíptica);
    prof(u,th) multiplica el radio (surcos). ref fija la orientación de la sección."""
    P=np.asarray(P,float);n=len(P);T,N,B=frames(P,ref);V=[]
    th=np.linspace(0,2*np.pi,rad,endpoint=False)
    for i in range(n):
        u=i/(n-1);r=rf(u);a,b=(r,r) if np.isscalar(r) else r
        k=np.ones(rad) if prof is None else prof(u,th)
        V.append(P[i]+(np.outer(np.cos(th)*a*k,N[i])+np.outer(np.sin(th)*b*k,B[i])))
    V=np.vstack(V);F=[]
    for i in range(n-1):
        for j in range(rad):
            a=i*rad+j;b=i*rad+(j+1)%rad;c=a+rad;d=b+rad;F+= [[a,c,b],[b,c,d]]
    if cap:
        V=np.vstack([V,P[0],P[-1]]);s0=len(V)-2;s1=len(V)-1
        for j in range(rad):F+=[[s0,(j+1)%rad,j],[s1,(n-1)*rad+j,(n-1)*rad+(j+1)%rad]]
    return trimesh.Trimesh(V,np.array(F),process=False)
def ellipsoid(c,r,sub=3,wobble=None,axes=None):
    s=trimesh.creation.icosphere(subdivisions=sub);v=s.vertices.copy()
    if wobble is not None: v*=wobble(v)[:,None]
    v=v*np.asarray(r)
    if axes is not None: v=v@np.asarray(axes)
    return trimesh.Trimesh(v+np.asarray(c),s.faces,process=False)
def cat(ms): return trimesh.util.concatenate([m for m in ms if m is not None])
def surf_point(m,c,d):
    v=m.vertices;d=nrm(np.asarray(d,float));ext=np.ptp(v,0).max();tgt=np.asarray(c)+d*ext
    return v[np.argmin(((v-tgt)**2).sum(1))]
def pack(items,anchors,out,core):
    """items: (nombre, material, trimesh) en coordenadas 4.0 (metros). Mismo formato que extraer_sistemas."""
    allv=np.vstack([m.vertices for m in core]);mn=allv.min(0);mx=allv.max(0);C=(mn+mx)/2;S=3.4/(mx-mn).max()
    res={'source':'BodyParts3D © DBCLS + esquema','meshes':[],'anchors':{}};tot=0
    for name,mat,m in items:
        v=((np.asarray(m.vertices)-C)*S).astype(np.float32);n=np.asarray(m.vertex_normals,np.float32);f=np.asarray(m.faces)
        lo=v.min(0);hi=v.max(0);q=np.round((v-lo)/np.maximum(hi-lo,1e-9)*65535).astype(np.uint16)
        nn=np.clip(np.round(n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-6)*127),-127,127).astype(np.int8)
        big=len(v)>65535
        e=dict(name=name,mat=mat,min=lo.round(5).tolist(),max=hi.round(5).tolist(),pos=E.b64(q),nor=E.b64(nn),idx=E.b64(f.astype(np.uint32 if big else np.uint16)))
        if big:e['i32']=True
        res['meshes'].append(e);tot+=len(v);print(f'  {name}: {len(v)}')
    for k,p in anchors.items(): res['anchors'][k]=[round(float(x),3) for x in (np.asarray(p)-C)*S]
    path=os.path.join(ROOT,out);json.dump(res,open(path,'w'),separators=(',',':'),ensure_ascii=False)
    print(f'  total {tot} vértices, {os.path.getsize(path)/1e6:.2f} MB -> {out}')

# ---------------- cerebelo ----------------
def cerebelo():
    print('cerebelo')
    tgt=real(r'^Cerebellum$',('nervous',))
    src=E.v3mesh(67944)
    # alinear el cerebelo de alta resolución (3.0) al de la 4.0
    T0=np.eye(4);T0[:3,3]=tgt.bounds.mean(0)-src.bounds.mean(0)
    smp=src.sample(4000,return_index=False) if hasattr(src,'sample') else src.vertices[::50]
    M,_,cost=trimesh.registration.icp(smp,tgt,initial=T0,max_iterations=60,scale=True)
    src.apply_transform(M);print('  icp coste',round(float(cost)*1000,2),'mm')
    cb=dec(src,48000)
    v=cb.vertices;mn,mx=v.min(0),v.max(0);h=mx-mn;x0=(mn[0]+mx[0])/2
    fc=cb.triangles_center;rx=(fc[:,0]-x0);ry=(fc[:,1]-mn[1])/h[1];rz=(fc[:,2]-mn[2])/h[2]
    ax=np.abs(rx)
    reg=np.full(len(fc),'post',object)
    reg[(ry>.5)&(rz>.42+.25*(1-ry))]='ant'                 # lóbulo anterior: delante de la fisura primaria (aprox.)
    reg[(ax>.024)&(ax<.05)&(rz>.62)&(ry<.5)&(ry>.12)]='floc'   # flóculo: anteroinferior lateral, junto al pedúnculo medio
    reg[(ax>.006)&(ax<.019)&(ry<.3)&(rz>.35)&(rz<.75)]='amig'  # amígdalas
    reg[ax<.0075]='vermis'
    parts={}
    for k in ['vermis','ant','post','floc','amig']:
        idx=np.where(reg==k)[0];parts[k]=cb.submesh([idx],append=True)
    stem=real(r'^(Midbrain|Peduncle of midbrain|Pons|Medulla oblongata)$',('nervous',))
    mid=real(r'^(Midbrain|Peduncle of midbrain)$',('nervous',));pons=real(r'^Pons$',('nervous',));med=real(r'^Medulla oblongata$',('nervous',))
    v4=real(r'^Fourth ventricle$');tent=real(r'^Tentorium cerebelli$')
    lo=mn-[.012,.02,.012];hi=mx+[.012,.02,.03]
    art=real(r'(cerebellar artery|^Basilar artery$|^(Left|Right) vertebral artery$|pontine artery|vermian branch)',('arterial',),(lo,hi))
    # pedúnculos y núcleos (esquema)
    F=v4.vertices;Fc=F.mean(0);Fpost=F[:,2].min();Ftop=F[:,1].max()
    pv=pons.vertices;mv=med.vertices;miv=mid.vertices
    ped,nuc,anc=[],[],{}
    for s in(1,-1):
        D=np.array([x0+s*.017,Fc[1]+.003,Fpost-.012])          # núcleo dentado
        # superior: del dentado al mesencéfalo (techo, a la altura de los colículos inferiores)
        mtg=miv[(miv[:,1]<miv[:,1].min()+.008)];mtg=mtg[np.argmin(mtg[:,2])]
        scp=spline([D+[s*-.002,.003,.002],[x0+s*.011,Ftop+.001,Fpost-.002],[x0+s*.007,mtg[1]+.002,mtg[2]+.004],[x0+s*.005,mtg[1]+.008,mtg[2]+.008]],40)
        ped.append(('sup',tube(scp,lambda u:.0028*(1-.25*u),14)))
        # medio: de la cara lateral del puente al hemisferio
        pl=pv[np.argmax(s*(pv[:,0]-x0)-np.abs(pv[:,1]-pv[:,1].mean())*.5)]
        mcp=spline([pl+[-s*.004,0,.003],pl+[s*.004,-.001,-.006],[x0+s*.03,pl[1]-.002,Fpost-.006],[x0+s*.036,pl[1]-.004,Fpost-.014]],40)
        ped.append(('med',tube(mcp,lambda u:.0062*(1-.2*u),18)))
        # inferior: de la cara posterolateral del bulbo al cerebelo
        mu=mv[mv[:,1]>mv[:,1].max()-.012];ml=mu[np.argmax(s*(mu[:,0]-x0)-mu[:,2]*.6)]
        icp=spline([ml+[-s*.002,-.006,.002],ml+[0,0,-.002],[x0+s*.014,Fc[1]-.004,Fpost-.004],[x0+s*.02,Fc[1]+.002,Fpost-.012]],40)
        ped.append(('inf',tube(icp,lambda u:.0034*(1-.2*u),14)))
        # núcleos profundos
        w=lambda p:1+.16*np.sin(9*np.arctan2(p[:,1],p[:,0]))*np.sin(5*np.arccos(np.clip(p[:,2],-1,1)))
        dn=ellipsoid(D,[.0085,.0055,.0068],sub=4,wobble=w)
        keep=np.where(s*(dn.triangles_center[:,0]-D[0])>-.005)[0]   # abierto hacia medial (hilio)
        nuc.append(('dentado',dn.submesh([keep],append=True)))
        nuc.append(('emboliforme',ellipsoid([x0+s*.0105,Fc[1]+.004,Fpost-.008],[.0016,.0022,.0034],sub=3)))
        nuc.append(('globoso',ellipsoid([x0+s*.0078,Fc[1]+.002,Fpost-.0085],[.0016,.0018,.0022],sub=3)))
        nuc.append(('fastigio',ellipsoid([x0+s*.0035,Ftop-.003,Fpost-.004],[.0018,.0016,.0022],sub=3)))
        if s==1:
            anc['Pedúnculo cerebeloso superior']=scp[22];anc['Pedúnculo cerebeloso medio']=mcp[14];anc['Pedúnculo cerebeloso inferior']=icp[16]
            anc['Núcleo dentado (esquema)']=D+[.004,.004,0];anc['Núcleos interpuestos (esquema)']=[x0+.0095,Fc[1]+.003,Fpost-.008];anc['Núcleo fastigio (esquema)']=[x0+.0035,Ftop-.003,Fpost-.004]
    items=[('vermis','vermis',parts['vermis']),('lobulo_anterior','lob_ant',parts['ant']),('lobulo_posterior','lob_post',parts['post']),
           ('amigdalas','amigdala',parts['amig']),('floculos','floculo',parts['floc']),
           ('tronco','tronco',dec(stem,9000)),('cuarto_ventriculo','ventriculo',v4),('tienda','contexto',dec(tent,3000)),('arterias','arteria',art),
           ('pedunculos','pedunculo',cat([m for _,m in ped])),('nucleos','nucleo_cb',cat([m for _,m in nuc]))]
    def on(m,d): return surf_point(m,m.vertices.mean(0),d)
    anc.update({'Vermis':on(parts['vermis'],(0,.4,-1)),'Hemisferio: lóbulo anterior (aprox.)':on(parts['ant'],(1,1,.4)),
        'Hemisferio: lóbulo posterior':on(parts['post'],(1,-.2,-1)),'Amígdala cerebelosa (aprox.)':on(parts['amig'],(-.3,-1,.3)),
        'Flóculo (aprox.)':on(parts['floc'],(1,-.4,1)),'Mesencéfalo':on(mid,(0,.3,1)),'Puente':on(pons,(0,0,1)),'Bulbo raquídeo':on(med,(0,-.3,1)),
        'Cuarto ventrículo':Fc,'Tienda del cerebelo':on(tent,(-1,1,-.5)),
        'Arteria cerebelosa posteroinferior (PICA)':on(real(r'^Left posterior inferior cerebellar artery$'),(1,-1,0)),
        'Arteria cerebelosa superior':on(real(r'^Left superior cerebellar artery$'),(1,.5,0)),'Arteria basilar':on(real(r'^Basilar artery$'),(0,0,1))})
    pack(items,anc,'cerebelo.json',[cb,stem])

# ---------------- médula espinal ----------------
VN=['Atlas','Axis']+[f'{n} cervical vertebra' for n in ['Third','Fourth','Fifth','Sixth','Seventh']]+\
   [f'{n} thoracic vertebra' for n in ['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth']]+\
   [f'{n} lumbar vertebra' for n in ['First','Second','Third','Fourth','Fifth']]
def canal(m):
    """Centro y semiejes del conducto vertebral de una vértebra real: punto de la línea media cuyo
    rayo vertical no toca hueso y que más se aleja de la pared."""
    V=m.vertices;y0,y1=V[:,1].min(),V[:,1].max();ym=(y0+y1)/2;xm=np.median(V[:,0])
    sl=V[(V[:,1]>y0+(y1-y0)*.15)&(V[:,1]<y1-(y1-y0)*.15)];tr=cKDTree(sl[:,[0,2]]);best=None
    zs=np.arange(V[:,2].min(),V[:,2].max(),.0005)
    hit=m.ray.intersects_any(np.c_[np.full(len(zs),xm),np.full(len(zs),y1+.01),zs],np.tile([0,-1,0.],(len(zs),1)))
    for z,h in zip(zs,hit):
        if h: continue
        d=tr.query([xm,z])[0]
        if best is None or d>best[0]: best=(d,z)
    c=np.array([xm,ym,best[1]])
    def reach(dx,dz):
        t=0
        while t<.03:
            t+=.0003
            if tr.query([c[0]+dx*t,c[2]+dz*t])[0]<.0008: break
        return t
    return c,(reach(1,0)+reach(-1,0))/2,(reach(0,1)+reach(0,-1))/2,(y0,y1)
def columna():
    vs=[real('^'+n+'$',('skeletal',)) for n in VN];info=[canal(m) for m in vs]
    return vs,info
# radios de la médula (semiancho, semiprofundidad, en m) según el nivel, de C1 al cono
def cord_ab(u):
    # u: 0 = agujero magno, 1 = punta del cono
    pts=[(0,.0052,.0042),(.08,.0055,.0043),(.18,.0068,.0045),(.26,.0068,.0046),(.33,.0055,.0042),(.55,.0047,.0040),(.78,.0048,.0040),
         (.86,.0060,.0045),(.92,.0058,.0044),(.965,.0035,.0032),(1,.0004,.0004)]
    us=[p[0] for p in pts];return np.interp(u,us,[p[1] for p in pts]),np.interp(u,us,[p[2] for p in pts])
def groove(u,th):
    # th=pi/2 es anterior (B = adelante): fisura media anterior profunda, surco medio posterior suave
    d=lambda a:np.angle(np.exp(1j*(th-a)))
    return 1-.30*np.exp(-(d(np.pi/2)/.10)**2)-.12*np.exp(-(d(-np.pi/2)/.07)**2)
def medula():
    print('medula')
    vs,info=columna()
    med=real(r'^Medulla oblongata$',('nervous',));mv=med.vertices
    top=np.array([np.median(mv[:,0]),mv[:,1].min()+.002,mv[mv[:,1]<mv[:,1].min()+.006][:,2].mean()])
    cen=[top]+[c for c,_,_,_ in info]
    sac=[np.array([-.001,.990,-.060]),np.array([-.001,.962,-.073]),np.array([-.001,.935,-.087]),np.array([-.001,.905,-.096])]
    path=spline(cen+sac,400)                       # eje del conducto, del agujero magno al hiato sacro
    ys=path[:,1]
    def at_y(y): i=np.argmin(np.abs(ys-y));return path[i],i
    L1=info[VN.index('First lumbar vertebra')];L2=info[VN.index('Second lumbar vertebra')]
    y_cono=(L1[3][0]+L2[3][1])/2                   # disco L1–L2
    _,i_cono=at_y(y_cono);_,i_s2=at_y(.958)
    cord=path[:i_cono+1];X=np.array([1.,0,0])
    def ref_for(P):
        T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);return X
    cordm=tube(cord,cord_ab,40,ref=X,prof=groove)
    # orientación de la sección: N = lateral (x), B = T×N; comprobar que B mira adelante
    T,N,B=frames(cord,X)
    if B[len(B)//2][2]<0: cordm=tube(cord,cord_ab,40,ref=-X,prof=groove);T,N,B=frames(cord,-X)
    def surf(i,ang,extra=0.):
        a,b=cord_ab(i/(len(cord)-1));k=groove(i/(len(cord)-1),np.array([ang]))[0]
        return cord[i]+N[i]*np.cos(ang)*(a*k+extra)+B[i]*np.sin(ang)*(b*k+extra)
    # saco dural y aracnoides (radio a partir del conducto medido)
    cy=[c[1] for c,_,_,_ in info];hx=[h for _,h,_,_ in info];hz=[h for _,_,h,_ in info]
    def canal_r(y):
        o=np.argsort(cy);rx=np.interp(y,np.array(cy)[o],np.array(hx)[o]);rz=np.interp(y,np.array(cy)[o],np.array(hz)[o])
        return max(.0068,min(rx*.82,.0105)),max(.0058,min(rz*.85,.0085))
    sacP=path[:i_s2+1];ny=len(sacP)
    def dura_r(u):
        a,b=canal_r(sacP[int(u*(ny-1))][1]);end=min(1,(1-u)/.03)**.5;return a*max(.15,end),b*max(.15,end)
    dura=tube(sacP[::2],dura_r,24,ref=X)
    # filum terminal: de la punta del cono al final (interno hasta S2, externo después)
    filum=tube(path[i_cono:],lambda u:.0006*(1-.4*u),8)
    # arterias espinales (esquema): anterior en la fisura, posteriores junto a las raíces posteriores
    asa=np.array([surf(i,np.pi/2,.0005) for i in range(0,len(cord)-3)])
    psa=[np.array([surf(i,s*np.pi*.68+(0 if s>0 else 0),.0004) for i in range(0,len(cord)-3)]) for s in(1,-1)]
    arts=cat([tube(asa,lambda u:.00045,8)]+[tube(p,lambda u:.0003,6) for p in psa])
    # segmentos: posición de cada raíz en la médula (fracción del largo) y agujero de salida
    names=[f'C{i}' for i in range(1,9)]+[f'T{i}' for i in range(1,13)]+[f'L{i}' for i in range(1,6)]+[f'S{i}' for i in range(1,6)]+['Co1']
    seg=np.concatenate([np.linspace(.01,.24,8),np.linspace(.27,.80,12),np.linspace(.83,.93,5),np.linspace(.945,.99,6)])
    vb=[(c,h,y) for c,h,_,y in info]
    def exit_pt(k,s):
        nm=names[k]
        if nm.startswith('S') or nm=='Co1':
            j=int(nm[1:]) if nm!='Co1' else 6
            yy=[.975,.955,.937,.920,.902,.890][j-1];zz=[-.045,-.056,-.070,-.082,-.090,-.095][j-1];xx=[.017,.016,.015,.013,.010,.008][j-1]
            return np.array([s*xx,yy,zz]),np.array([s*.3,-.3,1.])
        if nm=='C1': c,h,y=vb[0];return np.array([c[0]+s*(h+.004),y[1]+.002,c[2]+.002]),np.array([s,0,.3])
        if nm.startswith('C'):
            j=int(nm[1:]);up=vb[j-2];lo=vb[j-1] if j-1<len(vb) else vb[-1]
        else:
            j=VN.index(('First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth'.split()[int(nm[1:])-1])+(' thoracic vertebra' if nm[0]=='T' else ' lumbar vertebra'))
            up=vb[j];lo=vb[j+1] if j+1<len(vb) else (np.array([-.001,.995,-.058]),.012,(.98,1.0))
        y=(up[2][0]+lo[2][1])/2;c=(up[0]+lo[0])/2;h=(up[1]+lo[1])/2
        return np.array([c[0]+s*(h+.006),y,c[2]+.003]),np.array([s,-.15,.35])
    roots_a,roots_p,gang,nerv=[],[],[],[];anc={}
    for k,nm in enumerate(names):
        for s in(1,-1):
            ex,dirn=exit_pt(k,s);dirn=nrm(dirn)
            i=min(int(seg[k]*(len(cord)-1)),len(cord)-4)
            pa=surf(i,np.radians(35) if s>0 else np.pi-np.radians(35))      # surco anterolateral
            pp=surf(i,-np.radians(40) if s>0 else np.pi+np.radians(40))     # surco posterolateral
            g=ex-dirn*.002;cauda=i>len(cord)*.8 or ex[1]<cord[i][1]-.03
            def route(p0,off):
                mids=[]
                if cauda:
                    # la raíz baja dentro del saco dural (cola de caballo) y sale por su agujero
                    yb=ex[1]+.014;j2=int(np.argmin(np.abs(ys-yb)));q=path[j2].copy();q[0]+=s*(.0016+.00022*(31-k));q[2]+=off*.8
                    j1=min(i+4,len(path)-1);q1=path[j1].copy();q1[0]+=s*.0028;q1[2]+=off*.7
                    mids=[q1,q]
                return spline([p0]+mids+[g+np.array([0,0,off*.5])],max(10,int(16+40*cauda)))
            ra=route(pa,.0012);rp=route(pp,-.0012)
            roots_a.append(tube(ra,lambda u:.00055,6,cap=False));roots_p.append(tube(rp,lambda u:.0006,6,cap=False))
            gang.append(ellipsoid(g+[0,0,-.0004],[.0016,.0016,.0016],sub=1))
            nv=spline([g,ex+dirn*.004,ex+dirn*.012+np.array([0,-.004,.004])],14)
            nerv.append(tube(nv,lambda u:.0011*(1-.3*u),9))
            if s==1 and nm=='C6':anc['Raíz anterior (motora)']=ra[len(ra)//2];anc['Raíz posterior (sensitiva)']=rp[len(rp)//2];anc['Ganglio de la raíz posterior']=g;anc['Nervio espinal C6']=nv[-3]
            if s==-1 and nm=='T6':anc['Nervio espinal T6']=nv[-3]
            if s==1 and nm=='L4':anc['Raíces de la cola de caballo']=ra[int(len(ra)*.45)]
    vert=cat([dec(m,650) for m in vs]+[dec(real(r'^Sacrum$',('skeletal',)),2500)])
    disks=dec(real(r'^Intervertebral disk',('skeletal',)),5000)
    cb=dec(real(r'^Cerebellum$',('nervous',)),3000);stem=real(r'^(Medulla oblongata|Pons)$',('nervous',))
    va=real(r'^((Left|Right) vertebral artery|Basilar artery)$',('arterial',))
    items=[('medula','medula',cordm),('filum','medula',filum),('dura','dura',dura),
        ('raices_anteriores','raiz_ant',cat(roots_a)),('raices_posteriores','raiz_post',cat(roots_p)),('ganglios','ganglio',cat(gang)),('nervios','nervio',cat(nerv)),
        ('arterias_espinales','arteria',arts),('vertebrales','arteria',va),('tronco','tronco',stem),('vertebras','hueso',vert),('discos','contexto',disks),('cerebelo_ref','contexto',cb)]
    u=lambda f:cord[int(f*(len(cord)-1))]
    anc.update({'Bulbo raquídeo':surf_point(med,mv.mean(0),(0,0,1)),'Intumescencia cervical':surf(int(.2*(len(cord)-1)),np.pi*.15),
        'Médula torácica':surf(int(.55*(len(cord)-1)),0),'Intumescencia lumbar':surf(int(.87*(len(cord)-1)),np.pi*.1),'Cono medular':cord[-6]+[.002,0,.002],
        'Filum terminal':path[min(i_cono+30,len(path)-1)],'Saco dural (duramadre)':surf_point(dura,sacP[int(ny*.4)],(1,0,-.3)),
        'Espacio subaracnoideo (LCR)':surf(int(.45*(len(cord)-1)),-np.pi*.9,.0016),'Cisterna lumbar':path[(i_cono+i_s2)//2]+[0,0,-.002],
        'Fisura media anterior':surf(int(.4*(len(cord)-1)),np.pi/2,.0002),'Arteria espinal anterior':asa[int(len(asa)*.62)],
        'Atlas (C1)':surf_point(vs[0],vs[0].vertices.mean(0),(1,0,.4)),'Sacro':surf_point(real(r'^Sacrum$',('skeletal',)),np.array([0,.95,-.06]),(1,0,0))})
    pack(items,anc,'medula.json',[vs[0],vs[-1],cordm])
    return info

# ---------------- corte transversal (nivel C6) ----------------
def chaikin(P,it=3):
    P=np.asarray(P,float)
    for _ in range(it):
        Q=[];n=len(P)
        for i in range(n):
            a,b=P[i],P[(i+1)%n];Q+= [a*.75+b*.25,a*.25+b*.75]
        P=np.array(Q)
    return P
def extrude(poly,y0,y1,frame):
    """Extruye un polígono (mm, X lateral, Z anterior) entre y0 e y1 (mm sobre el eje) y lo lleva al marco real."""
    m=trimesh.creation.extrude_polygon(poly,y1-y0,engine='earcut')
    v=m.vertices.copy();X,Zc,O=frame
    w=O+np.outer(v[:,0]/1000,X)+np.outer(v[:,1]/1000,Zc)+np.outer((v[:,2]+y0)/1000,[0,1,0])
    return trimesh.Trimesh(w,m.faces,process=True)
# Niveles del corte. R: contorno de la mitad derecha de la sustancia gris (mm, X lateral, Z anterior),
# para una médula de semiejes a0 x b0; pa = punta del asta posterior, aa = punta lateral del asta anterior.
NIVELES={
 'cervical':dict(out='medula_corte.json',vert='Sixth cervical vertebra',sig='Seventh cervical vertebra',a0=6.4,b0=4.4,cune=True,simp=False,
   etiqueta='Vértebra C6 (cuerpo)',nervio='Nervio espinal (C7)',ramo='Ramo anterior',
   R=[(0,.55),(.75,.7),(1.25,1.35),(1.6,2.3),(2.1,3.05),(2.8,3.4),(3.5,3.2),(4.05,2.65),(4.2,1.85),(3.85,1.15),(3.2,.6),(2.6,.2),
      (2.25,-.45),(2.2,-1.2),(2.5,-2.0),(2.9,-2.65),(3.3,-3.15),(3.5,-3.4),(3.25,-3.55),(2.8,-3.15),(2.2,-2.5),(1.6,-1.6),(1.05,-.8),(.45,-.5),(0,-.48)],
   pa=(3.45,-3.2),aa=(4.1,2.6)),
 'toracico':dict(out='medula_corte_t.json',vert='Sixth thoracic vertebra',sig='Seventh thoracic vertebra',a0=4.4,b0=3.8,cune=True,simp=True,
   etiqueta='Vértebra T6 (cuerpo)',nervio='Nervio espinal (torácico)',ramo='Ramo anterior (nervio intercostal)',
   R=[(0,.4),(.5,.5),(.8,.9),(1.0,1.5),(1.25,2.1),(1.6,2.45),(2.0,2.4),(2.2,2.0),(2.1,1.45),(1.9,.95),(2.1,.55),(2.75,.38),(2.85,.08),(2.2,-.15),
      (1.7,-.45),(1.6,-1.0),(1.75,-1.6),(1.95,-2.2),(2.15,-2.7),(2.3,-2.95),(2.1,-3.05),(1.8,-2.75),(1.45,-2.15),(1.1,-1.45),(.8,-.7),(.35,-.45),(0,-.42)],
   pa=(2.3,-2.95),aa=(2.2,2.0),lat=(2.8,.22)),
 'lumbar':dict(out='medula_corte_l.json',vert='Twelfth thoracic vertebra',sig='First lumbar vertebra',a0=4.9,b0=4.1,cune=False,simp=False,
   etiqueta='Vértebra T12 (cuerpo)',nervio='Nervio espinal',ramo='Ramo anterior',
   R=[(0,.6),(.8,.75),(1.3,1.4),(1.7,2.3),(2.3,2.9),(3.0,2.95),(3.45,2.45),(3.75,1.8),(3.65,1.1),(3.2,.55),(2.7,.2),(2.4,-.4),(2.3,-1.1),
      (2.5,-1.8),(2.8,-2.45),(3.0,-2.9),(2.72,-3.15),(2.2,-2.9),(1.6,-2.3),(1.1,-1.4),(.7,-.75),(.3,-.55),(0,-.52)],
   pa=(3.0,-2.9),aa=(3.75,1.8))}
def corte(nivel='cervical'):
    L=NIVELES[nivel];print('corte',nivel)
    vt=real('^'+L['vert']+'$',('skeletal',));c,hx,hz,(vy0,vy1)=canal(vt)
    vt7=real('^'+L['sig']+'$',('skeletal',))
    X=np.array([1.,0,0]);Zc=np.array([0,0,1.]);ytop=(vy1-c[1])*1000+2.0;ybot=(vy0-c[1])*1000-14
    O=c.copy();fr=(X,Zc,O)
    # escala de la médula para que quepa con sus meninges en este conducto
    a0,b0=L['a0'],L['b0'];a,b=a0,b0;f=min(1.0,(hz*1000-1.0)/(b+3.4),(hx*1000-1.0)/(a+3.6));a*=f;b*=f
    def ell(ax,bz,n=240,notch=True):
        t=np.linspace(0,2*np.pi,n,endpoint=False);x=np.cos(t)*ax;z=np.sin(t)*bz
        if notch:
            k=1-.48*np.exp(-((np.angle(np.exp(1j*(t-np.pi/2))))/.05)**2)-.10*np.exp(-((np.angle(np.exp(1j*(t+np.pi/2))))/.045)**2)
            x*=k;z*=k
        return np.c_[x,z]
    outer=Polygon(ell(a,b)).buffer(0)
    # sustancia gris en "H" / mariposa (mitad derecha, de la línea media anterior a la posterior)
    k2=np.array([a/a0,b/b0]);R=np.array(L['R'])*k2;PA=np.array(L['pa'])*k2;AA=np.array(L['aa'])*k2
    H=np.vstack([R,(R[::-1]*[-1,1])[1:-1]]);gray=Polygon(chaikin(H,3)).buffer(0)
    canalp=Point(0,.05*f).buffer(.2*f,resolution=24)
    grayP=gray.difference(canalp);white=outer.difference(gray)
    # cordones (funículos): límites por las zonas de entrada y salida de las raíces
    big=12
    post=Polygon([(0,R[-1][1]),tuple(PA),(big*.6,-big),(-big*.6,-big),(-PA[0],PA[1])])
    ant=Polygon([(0,R[0][1]+.3)]+[tuple(AA),(big,big*.7),(-big,big*.7),(-AA[0],AA[1])])
    wp=white.intersection(post);wa=white.intersection(ant);wl=white.difference(post).difference(ant)
    gw=PA[0]*.3 if L['cune'] else big
    gracil=wp.intersection(Polygon([(-gw,0),(gw,0),(gw*1.6,-big),(-gw*1.6,-big)]));cune=wp.difference(gracil)
    pia=outer.buffer(.14).difference(outer)
    ara_o=Polygon(ell(a+2.3*f,b+2.0*f,notch=False));ara=ara_o.difference(ara_o.buffer(-.12))
    lcr=ara_o.buffer(-.12).difference(outer.buffer(.14))
    dur_o=Polygon(ell(a+3.4*f,b+3.0*f,notch=False));dura=dur_o.difference(dur_o.buffer(-.55))
    t0=ybot;E_=lambda p,y1,y0=t0:extrude(p,y0,y1,fr)
    def parts(g): return list(g.geoms) if hasattr(g,'geoms') else [g]
    items=[('sust_gris','sust_gris',cat([E_(p,ytop) for p in parts(grayP)])),
           ('fasciculo_gracil','blanca_post',cat([E_(p,ytop) for p in parts(gracil)])),
           ('cordon_lateral','blanca_lat',cat([E_(p,ytop) for p in parts(wl)])),('cordon_anterior','blanca_ant',cat([E_(p,ytop) for p in parts(wa)])),
           ('epéndimo','ependimo',E_(Point(0,.05*f).buffer(.2*f,24).difference(Point(0,.05*f).buffer(.12*f,24)),ytop+.05)),
           ('piamadre','pia',cat([E_(p,ytop+.02) for p in parts(pia)])),
           ('lcr','lcr',cat([E_(p,ytop-3.5) for p in parts(lcr)])),('aracnoides','aracnoides',E_(ara,ytop-3.5)),('duramadre','dura_corte',E_(dura,ytop-6.5))]
    if L['cune'] and not cune.is_empty: items.insert(2,('fasciculo_cuneiforme','blanca_post2',cat([E_(p,ytop) for p in parts(cune)])))
    W=lambda p:O+np.asarray(p[0])/1000*X+np.asarray(p[2])/1000*Zc+np.array([0,p[1]/1000,0])   # (x,y,z) mm -> mundo
    # raíces, ganglio y nervio (salen por el agujero intervertebral C6–C7)
    ylo=(vy0-c[1])*1000;roots,gang,nerv,lig,ves,fat=[],[],[],[],[],[]
    def ang_pt(th,y,extra=0):
        k=1;return (np.cos(th)*(a+extra),y,np.sin(th)*(b+extra))
    for s in(1,-1):
        drg=(s*(hx*1000+5.5),ylo-1.0,2.0);sp=(s*(hx*1000+15),ylo-5,7.5)
        for j,yy in enumerate([ylo+7.5,ylo+5,ylo+2.5]):
            th=np.radians(35)+(0 if s>0 else np.pi-2*np.radians(35));p0=ang_pt(th if s>0 else np.pi-np.radians(35),yy)
            q=(s*(a+3.6*f),ylo+2.6,1.6*f+1.2);P=spline([W(p0),W(((p0[0]+q[0])/2,(yy+q[1])/2+.4,(p0[2]+q[2])/2+.2)),W(q),W((drg[0]*0.92,drg[1]-.6,drg[2]+1.6)),W((sp[0]*.75,sp[1]+1,sp[2]-1))],40)
            roots.append(('ant',tube(P,lambda u:.00028+.00012*u,8,cap=False)))
            th2=-np.radians(42) if s>0 else np.pi+np.radians(42);p1=ang_pt(th2,yy+.6)
            q2=(s*(a+3.6*f),ylo+3.2,-1.6*f-.8);P2=spline([W(p1),W(((p1[0]+q2[0])/2,(yy+q2[1])/2+.5,(p1[2]+q2[2])/2-.2)),W(q2),W(drg)],40)
            roots.append(('post',tube(P2,lambda u:.00028+.00014*u,8,cap=False)))
        gang.append(ellipsoid(W(drg),[.0019,.0013,.0014],sub=3))
        nv=spline([W(drg),W(((drg[0]+sp[0])/2,(drg[1]+sp[1])/2,(drg[2]+sp[2])/2+.6)),W(sp)],20)
        nerv.append(tube(nv,lambda u:.0012,12))
        ram_v=spline([W(sp),W((sp[0]+s*7,sp[1]-3,sp[2]+6)),W((sp[0]+s*12,sp[1]-6,sp[2]+12))],20)
        ram_d=spline([W(sp),W((sp[0]+s*2,sp[1]-2,sp[2]-6)),W((sp[0]+s*1,sp[1]-3,sp[2]-14))],20)
        nerv.append(tube(ram_v,lambda u:.001*(1-.3*u),10));nerv.append(tube(ram_d,lambda u:.0006*(1-.3*u),8))
        # manga dural alrededor de las raíces hasta el ganglio
        sl=spline([W((s*(a+3.2*f),ylo+2.8,.3)),W((s*(hx*1000+2.5),ylo+.8,1.2)),W(drg)],20)
        lig.append(('manga',tube(sl,lambda u:.0021-.0005*u,14,cap=False)))
        # ligamento dentado: diente triangular entre raíces anteriores y posteriores
        for yb in(ytop-13.5,ylo-9):
            base0=W(ang_pt(0 if s>0 else np.pi,yb+3.5,.05));base1=W(ang_pt(0 if s>0 else np.pi,yb-1.5,.05));tip=W((s*(a+3.0*f),yb-3.5,0))
            th_=np.array([0,0,.00012])
            Vd=np.array([base0-th_,base1-th_,tip-th_,base0+th_,base1+th_,tip+th_])
            Fd=np.array([[0,1,2],[3,5,4],[0,3,1],[1,3,4],[1,4,2],[2,4,5],[2,5,0],[0,5,3]])
            lig.append(('dentado',trimesh.Trimesh(Vd,Fd,process=False)))
    simp=[]
    if L['simp']:
        # tronco simpático (esquema): ganglio a cada lado del cuerpo vertebral, unido al ramo anterior por los ramos comunicantes
        body=vt.vertices[vt.vertices[:,2]>c[2]+.008];bz=body[:,2].mean()*1000-c[2]*1000;bx=np.percentile(np.abs(body[:,0]-c[0]),80)*1000
        for s in(1,-1):
            gs=(s*(bx+3),ylo-6,bz+2);simp.append(ellipsoid(W(gs),[.0016,.0028,.0016],sub=3))
            simp.append(tube([W((s*(bx+3),y,bz+2+.4*np.sin(y*.3))) for y in np.linspace(ylo+22,ylo-30,30)],lambda u:.0006,8))
            for dy,dz in((-1.5,0),(1.5,1.0)):
                simp.append(tube(spline([W((s*(hx*1000+19),ylo-7+dy,9.5)),W((s*(bx+9),ylo-6+dy,bz+5+dz)),W((gs[0],gs[1]+dy,gs[2]))],12),lambda u:.00045,8))
    # vasos: arteria espinal anterior, posteriores, vena espinal posterior, plexo venoso epidural
    yr=np.linspace(t0,ytop-.2,30)
    ves.append(('art',tube([W((0,y,b+.35)) for y in yr],lambda u:.00042,10)))
    for s in(1,-1):ves.append(('art',tube([W((s*1.7*f,y,-(b*.95)-.25)) for y in yr],lambda u:.00028,8)))
    ves.append(('ven',tube([W((0,y,-b-.32)) for y in yr],lambda u:.00034,8)))
    ves.append(('art',tube([W((0,ytop-9,b+.3)),W((0,ytop-9,b-1.2)),W((0,ytop-8.5,1.5*f))],lambda u:.00018,6)))   # arteria del surco
    yr2=np.linspace(t0+1,ytop-7.2,24)
    for s in(1,-1):
        ves.append(('ven',tube([W((s*(a*.65),y,b+3.0*f+1.1+.25*np.sin(y*.7))) for y in yr2],lambda u:.0006,10)))
    for y in(ytop-10,ytop-17):ves.append(('ven',tube(spline([W((-a*.65,y,b+3*f+1.2)),W((0,y-.5,b+3*f+1.5)),W((a*.65,y,b+3*f+1.2))],16),lambda u:.00035,8)))
    for i,(x,y,z) in enumerate([(0,ytop-9,-(b+3*f+1.6)),(-2.5,ytop-12,-(b+3*f+1.2)),(2.3,ytop-15,-(b+3*f+1.3)),(0,ytop-18,-(b+3*f+1.5))]):
        fat.append(ellipsoid(W((x,y,z)),[.0026,.0018,.0011],sub=3,wobble=lambda p:1+.08*np.sin(7*p[:,0])*np.cos(5*p[:,1])))
    vert=vt;core=[vt,items[0][2]]
    items+= [('raices_anteriores','raiz_ant',cat([m for k,m in roots if k=='ant'])),('raices_posteriores','raiz_post',cat([m for k,m in roots if k=='post'])),
        ('ganglio','ganglio',cat(gang)),('nervio','nervio',cat(nerv)),('manga_dural','dura_corte',cat([m for k,m in lig if k=='manga'])),
        ('ligamento_dentado','pia',cat([m for k,m in lig if k=='dentado'])),('arterias','arteria',cat([m for k,m in ves if k=='art'])),
        ('venas','vena',cat([m for k,m in ves if k=='ven'])),('grasa_epidural','grasa',cat(fat)),('vertebra','hueso',vert),('vertebra_c7','contexto',dec(vt7,1500))]
    if simp: items.append(('tronco_simpatico','nervio',cat(simp)))
    P=lambda p:W(p)
    gc=lambda q:q.centroid.coords[0]
    ah=gc(grayP.intersection(Polygon([(0,R[0][1]+.4),(big,R[0][1]+.4),(big,big),(0,big)])));ph=gc(grayP.intersection(Polygon([(0,-1.2*b/b0*f/f),(big,-1.2),(big,-big),(0,-big)])))
    anc={'Asta anterior (motora)':P((ah[0],ytop,ah[1])),'Asta posterior (sensitiva)':P((ph[0],ytop,ph[1])),
         'Comisura gris':P((0.25,ytop,-.5*f)),'Conducto ependimario':P((0,ytop,.05*f)),
         'Fascículo grácil':P(((-gc(gracil)[0] if L['cune'] else -.15*a),ytop,gc(gracil)[1])),
         'Cordón lateral':P((gc(wl.intersection(Polygon([(0,-big),(-big,-big),(-big,big),(0,big)])))[0],ytop,gc(wl.intersection(Polygon([(0,-big),(-big,-big),(-big,big),(0,big)])))[1])),'Cordón anterior':P((-abs(gc(wa)[0])-.6*f,ytop,gc(wa)[1])),
         'Fisura media anterior':P((0,ytop,b-.4)),'Surco medio posterior':P((0,ytop,-b+.15)),
         'Piamadre':P((a*.93,ytop-1,-b*.45)),'Espacio subaracnoideo (LCR)':P((-(a+1.1*f),ytop-3.5,-1.5)),'Aracnoides':P((-(a+2.3*f)*.97,ytop-4.5,b*.6)),
         'Duramadre':P((-(a+3.4*f)*.9,ytop-6.5,-(b+3*f)*.45)),'Espacio epidural (grasa)':P((0,ytop-9,-(b+3*f+2.6))),'Plexo venoso vertebral interno':P((-a*.65,ytop-12,b+3*f+1.7)),
         'Ligamento dentado':P((-(a+1.6*f),ytop-11,0)),'Raíz anterior (motora)':P((-(a+2.0),ylo+4.2,1.3)),'Raíz posterior (sensitiva)':P((-(a+2.0),ylo+4.8,-1.6)),
         'Ganglio de la raíz posterior':P((-(hx*1000+5.5),ylo,1.0)),L['nervio']:P((-(hx*1000+15),ylo-5,8.5)),L['ramo']:P((-(hx*1000+24),ylo-10,17)),
         'Ramo posterior':P((-(hx*1000+16),ylo-8,-11)),'Arteria espinal anterior':P((0,ytop-.3,b+.8)),'Arterias espinales posteriores':P((1.7*f,ytop-.3,-b-.6)),
         L['etiqueta']:surf_point(vt,vt.vertices.mean(0)+[0,0,.01],(0,0,1))}
    if L['cune']:anc['Fascículo cuneiforme']=P((-(PA[0]*.62),ytop,PA[1]*.85))
    if 'lat' in L:
        LT=np.array(L['lat'])*k2;anc['Asta lateral (simpática)']=P((LT[0],ytop,LT[1]))
    if simp:anc['Tronco simpático (ganglio)']=surf_point(items[-1][2],items[-1][2].vertices.mean(0),(-1,0,1));anc['Ramos comunicantes']=P((-(bx+12),ylo-6,bz+6))
    pack(items,anc,L['out'],core)

if __name__=='__main__':
    only=sys.argv[3:]
    if not only or 'cerebelo' in only: cerebelo()
    if not only or 'medula' in only: medula()
    for nv in NIVELES:
        if not only or 'corte' in only or nv in only: corte(nv)
