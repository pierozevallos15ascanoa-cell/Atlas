# Vistas esquemáticas apoyadas sobre geometría real (autorizado por el usuario, nivel ~8/10):
#  - Corte coronal del riñón: contorno = corte del riñón izquierdo real (BodyParts3D 4.0) por su plano
#    coronal; las puntas de los cálices salen del sistema colector real (uréter/pelvis de BodyParts3D).
#    Corteza, pirámides, columnas, papilas, cálices menores, seno y vasos interlobares/arcuatos: esquema.
#  - Tiroides y paratiroides: BodyParts3D no trae la glándula. Se modela pegada a la laringe y la
#    tráquea reales (la cara interna sigue su superficie, calculada con rayos desde el eje traqueal).
#    Arterias tiroideas inferiores, carótidas, yugulares, esófago y laringe: reales.
#
# Uso, desde la raíz del repo:
#   python scripts/construir_esquemas.py /tmp/human-atlas /tmp/bp3d [rinon tiroides]
import sys,os,numpy as np,trimesh
from shapely.geometry import Polygon,Point,LineString,MultiPoint
from shapely.ops import unary_union
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import construir_neuro as N
real,tube,ellipsoid,cat,pack,spline,surf_point,nrm=N.real,N.tube,N.ellipsoid,N.cat,N.pack,N.spline,N.surf_point,N.nrm

def box(m,lo,hi):
    for ax in range(3):
        for sg,o in ((1,lo),(-1,hi)):
            nn=np.zeros(3);nn[ax]=sg;m=trimesh.intersections.slice_mesh_plane(m,nn,o)
    return m
def parts(g): return [x for x in (g.geoms if hasattr(g,'geoms') else [g]) if x.area>1e-6]

# ---------------- riñón: corte coronal ----------------
def rinon():
    print('corte coronal del riñón')
    K=real(r'^Left kidney$');U=real(r'^Left ureter$')
    O=K.vertices.mean(0);w,ev=np.linalg.eigh(np.cov((K.vertices-O).T))
    n=ev[:,0]*np.sign(ev[2,0]);ey=ev[:,2]*np.sign(ev[1,2]);ex=np.cross(ey,n)   # n adelante, ey arriba, ex lateral
    to2=lambda p:np.c_[(p-O)@ex,(p-O)@ey]*1000
    def to3(xy,h=0.):
        xy=np.atleast_2d(xy);return O+np.outer(xy[:,0]/1000,ex)+np.outer(xy[:,1]/1000,ey)+np.outer(np.full(len(xy),h/1000),n)
    # contorno real del corte
    sec=K.section(plane_origin=O,plane_normal=n)
    rings=[Polygon(to2(d)).buffer(0) for d in sec.discrete if len(d)>10]
    om=max(rings,key=lambda g:g.area)
    om=om.buffer(1.5,join_style=1).buffer(-1.5,join_style=1).simplify(.15)
    print('  contorno',round(om.area),'mm2',np.round(om.bounds,1))
    ctx,med=5.2,8.3   # grosor de corteza y de médula (mm)
    hull=om.convex_hull;notch=max(parts(hull.difference(om)),key=lambda g:g.area)   # seno renal = escotadura del hilio
    inner=om.union(notch.buffer(.5)).buffer(-ctx,join_style=1)   # límite corteza/médula (solo del lado de la cápsula)
    sinus=notch.buffer(-.3).buffer(.3)
    s0=np.array((notch.centroid if notch.contains(notch.centroid) else notch.representative_point()).coords[0])
    mouth=notch.boundary.intersection(hull.exterior.buffer(.2));mo=np.array(mouth.centroid.coords[0])
    dop=nrm(mo-s0);th0=np.arctan2(-dop[1],-dop[0])   # dirección lateral (opuesta a la abertura)
    def hits(geom,q):
        ray=LineString([tuple(s0),tuple(s0+120*np.array([np.cos(q),np.sin(q)]))]);x=ray.intersection(geom.boundary)
        xs=[x] if x.geom_type=='Point' else [z for z in getattr(x,'geoms',[]) if z.geom_type=='Point']
        return sorted([np.array(z.coords[0]) for z in xs],key=lambda p:np.linalg.norm(p-s0))
    pyr=[];angs=th0+np.radians(np.linspace(-132,132,9));tang=angs
    for th in angs:
        d=np.array([np.cos(th),np.sin(th)]);pp=np.array([-d[1],d[0]])
        h0=hits(om,th)
        if len(h0)<2: continue
        t=h0[0];hw=np.radians(10.5);base=[]
        for q in np.linspace(th-hw,th+hw,12):
            hh=hits(inner,q)
            if hh: base.append(hh[-1])
        if len(base)<5 or np.linalg.norm(base[len(base)//2]-t)<5: continue
        apex=t-d*1.4
        poly=Polygon([tuple(apex-pp*1.5),tuple(apex-d*.4-pp*.4),tuple(apex-d*.4+pp*.4),tuple(apex+pp*1.5)]+[tuple(b) for b in base[::-1]]).buffer(0)
        poly=poly.buffer(1.1,join_style=1).buffer(-1.1,join_style=1).intersection(inner.buffer(.3))
        pyr.append((poly,apex,d,np.array(base)))
    print('  pirámides',len(pyr))
    tips=np.array([p[1] for p in pyr])
    P_all=unary_union([p[0] for p in pyr])
    cortex=om.buffer(-.55).difference(sinus).difference(P_all)
    capsule=om.difference(om.buffer(-.55))
    def slab(poly,h0,h1):
        ms=[]
        for g in parts(poly):
            m=trimesh.creation.extrude_polygon(g,h1-h0,engine='earcut');v=m.vertices.copy()
            ms.append(trimesh.Trimesh(to3(v[:,:2],0)+np.outer(v[:,2]+h0,n)/1000,m.faces,process=True))
        if not ms: return None
        m=cat(ms);m.unmerge_vertices();return m
    items=[('capsula','capsula',slab(capsule,-1.5,.66)),('corteza','corteza',slab(cortex,-1.5,.6)),('seno','grasa',slab(sinus,-1.5,.2))]
    pm=[];stri=[]
    for poly,t,d,base in pyr:
        pm.append(slab(poly,-1.5,.7))
        for k in np.linspace(.1,.9,7):   # estrías: túbulos colectores que convergen en la papila
            b=base[int(round(k*(len(base)-1)))]-d*.6;P=spline([b,b*.55+t*.45,t+d*.5],12)
            stri.append(tube(to3(P,.88),lambda u:.0001*(1-.5*u),rad=6))
    items+= [('piramides','piramide',cat(pm)),('estrias','estria',cat(stri))]
    # cálices menores (copa en cada papila) -> cálices mayores superior e inferior -> pelvis -> uréter
    pel=s0+dop*2.5;cups=[];bands=[];up=np.array([-dop[1],dop[0]]);up=up if up[1]>0 else -up
    sup=s0+up*7-dop*1.5;inf=s0-up*8-dop*1.5
    for poly,t,d,base in pyr:
        ring=Point(tuple(t)).buffer(3.1).difference(Point(tuple(t)).buffer(1.9))
        pp=np.array([-d[1],d[0]]);hp=Polygon([tuple(t+d*.6+pp*9),tuple(t+d*.6-pp*9),tuple(t-d*9-pp*9),tuple(t-d*9+pp*9)])
        cups.append(ring.intersection(hp))
        J=sup if d@up>0 else inf;q=t-d*2.4
        bands.append(LineString([tuple(x) for x in spline([q,(q+J)/2+(q-J)*0.0,J],16)]).buffer(1.8,cap_style=1))
    for J in (sup,inf):
        bands.append(LineString([tuple(x) for x in spline([J,(J+pel)/2+[1.5,0],pel],16)]).buffer(3.3,cap_style=1))
    exitp=mo+dop*1.5;out=exitp+dop*4+np.array([0,-4])
    pelvis=unary_union([LineString([tuple(x) for x in spline([pel+[3,0],(pel+exitp)/2+[0,-1],exitp,out],24)]).buffer(1.0,cap_style=1),
       Polygon([tuple(pel+[3.5,5.5]),tuple(pel+[3.5,-5.5]),tuple((pel+exitp)/2+[0,-4]),tuple(exitp+[0,-2.4]),tuple(exitp+[0,2.4]),tuple((pel+exitp)/2+[0,3])])]).buffer(1.4,join_style=1)
    coll=unary_union(cups+bands+[pelvis])
    lumen=unary_union([b.buffer(-.7) for b in bands]+[pelvis.buffer(-1.2)])
    items.append(('calices','caliz',slab(coll.difference(lumen),-1.5,1.15)))
    items.append(('orina','orina',slab(lumen.intersection(coll),-1.5,.95)))
    # vasos: interlobares (entre pirámides), arcuatas (en la base) e interlobulillares (radiales a la cápsula)
    art=[];ven=[]
    for i in range(len(pyr)-1):
        q=(tang[i]+tang[i+1])/2;dq=np.array([np.cos(q),np.sin(q)])
        ho=hits(om,q);hi_=hits(inner,q)
        if len(ho)<2 or not hi_: continue
        ps=ho[0]-dq*1.5;pb=hi_[-1]
        art_lab=ps*.5+pb*.5
        art.append(tube(to3(spline([ps,(ps+pb)/2+np.array([-dq[1],dq[0]])*.5,pb-dq*.3],16),1.35),lambda u:.00034,rad=8))
        ven.append(tube(to3(spline([ps+np.array([-dq[1],dq[0]])*1.,(ps+pb)/2+np.array([-dq[1],dq[0]])*1.4,pb-dq*.3+np.array([-dq[1],dq[0]])*1.2],16),1.25),lambda u:.0004,rad=8))
    arcs=[];inl=[]
    for poly,t,d,base in pyr:
        B=base-np.array([d*.4])
        arcs.append(tube(to3(spline(B[::2],24),1.35),lambda u:.00027,rad=8))
        ven.append(tube(to3(spline((base-d*1.3)[::2],24),1.25),lambda u:.0003,rad=8))
        for b in base[1::2]:
            o=nrm(b-s0);e=b+o*(ctx-.9)
            inl.append(tube(to3(spline([b,b+o*(ctx*.5)+np.array([-o[1],o[0]])*.25,e],8),1.3),lambda u:.00015*(1-.5*u),rad=6))
    items+= [('interlobares','arteria',cat(art+arcs)),('interlobulillares','arteria',cat(inl)),('venas_intrarrenales','vena',cat(ven))]
    # mitad posterior del riñón real (se ve al girar) y vasos/uréter reales recortados detrás del plano
    def back(m,off=-.6):
        return trimesh.intersections.slice_mesh_plane(m,-n,O+n*off/1000)
    items.insert(0,('rinon_posterior','rinon',back(K,-.2)))
    lo=K.bounds[0]-[.035,.02,.02];hi=K.bounds[1]+[.0,.0,.02]
    ar=real(r'^(Trunk of left renal artery|Left renal artery|Anterior division of left renal artery|Posterior division of left renal artery)$',('arterial',),(lo,hi))
    vr=real(r'^Left renal vein$',None,(lo,hi))
    keep_out=lambda m:m.submesh([np.where([(c-O)@n<-.0015 or not hull.buffer(3).contains(Point(*to2(c[None])[0])) for c in m.triangles_center])[0]],append=True)
    # uréter: tubo por la línea media del uréter real, desde la salida de la pelvis
    uv=U.vertices[U.vertices[:,1]<K.bounds[0][1]+.004];ys=np.linspace(uv[:,1].max(),max(uv[:,1].min(),K.bounds[0][1]-.05),8)
    cl=[uv[np.abs(uv[:,1]-y)<.006].mean(0) for y in ys if (np.abs(uv[:,1]-y)<.006).sum()>3]
    ex0=to3(out,0)[0];path=spline([ex0,ex0*.5+cl[0]*.5+[0,.002,0]]+cl[1:],40)
    items+= [('arteria_renal','arteria',keep_out(ar)),('vena_renal','vena',keep_out(vr)),('ureter','ureter',tube(path,lambda u:.0024-.0008*u,rad=14))]
    # rótulos
    P=lambda xy,h=1.2:to3(np.asarray(xy,float),h)[0]
    big=max(pyr,key=lambda z:z[0].area);t,d=big[1],big[2];bc=big[3][len(big[3])//2]
    q=(tang[4]+tang[5])/2;dq=np.array([np.cos(q),np.sin(q)]);ho=hits(om,q);col=ho[0]+dq*6 if ho else s0+dop*-10
    edge=np.array(om.exterior.coords);top=edge[np.argmax(edge[:,1]-abs(edge[:,0]-s0[0])*.3)];lat=edge[np.argmax(edge[:,0])]
    anc={'Cápsula renal':P(top,.8),'Corteza renal':P(lat-[ctx*.45,0],.7),'Pirámide renal (médula)':P(t*.45+bc*.55,.9),'Papila renal':P(t+d*.8,.9),
         'Columna renal (de Bertin)':P(col if col is not None else s0+[10,10],.7),'Cáliz menor':P(t-d*2.6+np.array([-d[1],d[0]])*2.4,1.2),'Cáliz mayor':P(sup,1.2),
         'Pelvis renal':P((pel+exitp)/2,1.2),'Seno renal (grasa)':P(s0+up*3-dop*1,.3),'Arteria arcuata':P(bc-d*.4,1.4),'Arteria interlobar':P(art_lab,1.4),
         'Uréter':surf_point(items[-1][2],items[-1][2].vertices.mean(0),(0,-1,0)),'Arteria renal':surf_point(items[-3][2],items[-3][2].vertices.mean(0),(-1,.4,0)),
         'Vena renal':surf_point(items[-2][2],items[-2][2].vertices.mean(0),(-1,-.3,.5))}
    pack(items,anc,'rinon_corte.json',[K])

# ---------------- tiroides y paratiroides ----------------
def tiroides():
    print('tiroides y paratiroides')
    from scipy.ndimage import gaussian_filter
    from scipy.interpolate import RegularGridInterpolator as RGI
    from skimage.measure import marching_cubes
    tr=real(r'^Trachea$');cr=real(r'^Cricoid cartilage$');tc=real(r'^Thyroid cartilage$')
    ct=real(r'^(Oblique|Straight) part of (left|right) cricothyroid$')
    soporte=cat([tr,cr,tc,ct])
    # eje traqueal: centro de tráquea+cricoides por altura, suavizado
    V=np.vstack([tr.vertices,cr.vertices]);ys=np.arange(1.405,1.4985,.001);cen=[]
    for y in ys:
        sel=np.abs(V[:,1]-y)<.002
        cen.append(V[sel][:,[0,2]].mean(0) if sel.sum()>20 else [np.nan,np.nan])
    cen=np.array(cen);ok=~np.isnan(cen[:,0])
    cx=np.poly1d(np.polyfit(ys[ok],cen[ok,0],2));cz=np.poly1d(np.polyfit(ys[ok],cen[ok,1],2))
    axis=lambda y:np.array([cx(y),y,cz(y)])
    # radio de la superficie real (tráquea, cricoides, tiroides, cricotiroideo) en cada ángulo y altura
    TH=np.radians(np.arange(-165,166,3));YS=np.arange(1.415,1.498,.001)
    org_=[];dirs=[]
    for y in YS:
        for t in TH: org_.append(axis(y));dirs.append([np.sin(t),0,np.cos(t)])
    org_=np.array(org_);dirs=np.array(dirs)
    loc,ri,_=soporte.ray.intersects_location(org_,dirs,multiple_hits=True)
    R=np.full(len(org_),np.nan)
    if len(loc):
        dist=np.linalg.norm(loc-org_[ri],axis=1);good=dist<.03
        for i,dd in zip(ri[good],dist[good]): R[i]=dd if np.isnan(R[i]) else max(R[i],dd)
    R=R.reshape(len(YS),len(TH))*1000
    # huecos (sin estructura detrás): rellenar con el valor vecino y suavizar
    from scipy.ndimage import distance_transform_edt
    msk=np.isnan(R);idx=distance_transform_edt(msk,return_distances=False,return_indices=True);R=R[tuple(idx)]
    R=gaussian_filter(R,(4,2.5))+.9
    print('  radio interno',np.round(np.percentile(R,[5,50,95]),1))
    th_d=np.degrees(TH);yy=(YS-1.415)*1000   # mm sobre la base
    Y,TD=np.meshgrid(yy,th_d,indexing='ij')
    def lobe(sg):
        y0,y1=6.,70.;s=np.clip((Y-y0)/(y1-y0),0,1)
        v=np.where((Y>y0)&(Y<y1),(s**.8)*((1-s)**1.15),0);v/=.41**.8*.59**1.15;v=np.minimum(v,1.)
        w=50*(.4+.6*(1-s)**.7);a=np.clip(1-((TD-sg*76)/w)**2,0,1)**.55
        return 11.5*v*a
    yi=36.5;ist=np.clip(1-((Y-yi)/6.5)**2,0,1)**.6*np.clip(1-(TD/48)**2,0,1)**.3*5.2
    T=gaussian_filter(np.maximum(np.maximum(lobe(1),lobe(-1)),ist),(1.2,1.2))
    fR=RGI((yy,th_d),R,bounds_error=False,fill_value=None);fT=RGI((yy,th_d),T,bounds_error=False,fill_value=0)
    # volumen implícito en una rejilla de 0,5 mm
    h=.5;X=np.arange(-45,45,h);Yg=np.arange(0,84,h);Z=np.arange(-40,35,h)
    GX,GY,GZ=np.meshgrid(X,Yg,Z,indexing='ij')
    yw=1.415+GY/1000;ax_x=cx(yw)*1000;ax_z=cz(yw)*1000
    dx=GX-ax_x;dz=GZ-ax_z;r=np.hypot(dx,dz);ang=np.degrees(np.arctan2(dx,dz))
    pts=np.c_[GY.ravel(),np.clip(ang.ravel(),-165,165)]
    ri_=fR(pts).reshape(r.shape);t_=fT(pts).reshape(r.shape)
    F=np.minimum(r-ri_,ri_+t_-r);F[t_<.25]=-1;F=gaussian_filter(np.clip(F,-3,3),1.6)
    vs,fs,_,_=marching_cubes(F,0,spacing=(h,h,h))
    vs=vs+[X[0],0,Z[0]];vs=vs/1000+[0,1.415,0]
    th=trimesh.Trimesh(vs,fs,process=True)
    th=max(th.split(only_watertight=False),key=lambda m:len(m.faces)) if len(th.split(only_watertight=False))>1 else th
    trimesh.smoothing.filter_taubin(th,iterations=45)
    th=N.dec(th,14000);print('  tiroides',len(th.vertices))
    def at(tdeg,ymm,extra):
        y=1.415+ymm/1000;rr=float(fR([[ymm,tdeg]])[0])+extra;t=np.radians(tdeg)
        return axis(y)+np.array([np.sin(t),0,np.cos(t)])*rr/1000
    # paratiroides: cara posterior de cada lóbulo, polos superior e inferior
    par=[];pp={}
    for sg in (1,-1):
        for nm,td,ym in (('sup',128,58),('inf',120,24)):
            c=at(sg*td,ym,2.4);out=nrm(c-axis(c[1]))
            par.append(ellipsoid(c,(.0022,.0032,.0016),sub=3,axes=np.array([np.cross([0,1,0],out),[0,1,0],out])));pp[(sg,nm)]=c
    # nervio laríngeo recurrente: surco traqueoesofágico, sube hasta la articulación cricotiroidea
    nerv=[]
    for sg in (1,-1):
        P=[at(sg*150,ym,1.4) for ym in np.linspace(-8,56,14)]
        nerv.append(tube(spline(P,40),lambda u:.0009,rad=10))
    lo=np.array([-.05,1.40,-.04]);hi=np.array([.05,1.52,.035])
    ita=[]
    for sg,nm in ((1,'Left'),(-1,'Right')):
        a=real(rf'^{nm} inferior thyroid artery$',('arterial',));v=a.vertices;e=v[np.argmin(np.abs(v[:,0]))]
        tgt=at(sg*112,28,4.5);mid=(e+tgt)/2+np.array([0,-.004,-.006])
        ita.append(tube(spline([e,mid,tgt,at(sg*95,30,6)],30),lambda u:.0011-.0004*u,rad=10))
    items=[('tiroides','tiroides',th),('paratiroides','paratiroides',cat(par)),('recurrente','nervio',cat(nerv)),('ramas_tiroideas','arteria',cat(ita)),
      ('cartilagos','cartilago',cat([cr,tc])),('cricotiroideo','musculo',ct),
      ('traquea','via_aerea',box(real(r'^Trachea$'),lo,hi)),('hioides','hueso',real(r'^Hyoid bone$')),
      ('esofago','esofago',box(real(r'^Esophagus$'),lo,hi)),
      ('arterias','arteria',box(real(r'^((Left|Right) (inferior thyroid|common carotid) artery|(Left|Right) thyrocervical trunk)$',('arterial',)),lo,hi)),
      ('yugulares','vena',box(real(r'^(Left|Right) internal jugular vein$'),lo,hi))]
    ia=items[9][2]
    anc={'Lóbulo derecho':at(-76,30,11),'Lóbulo izquierdo':at(76,30,11),'Istmo':at(0,36.5,5),'Polo superior':at(70,70,4),
         'Paratiroides superior':pp[(1,'sup')],'Paratiroides inferior':pp[(-1,'inf')],'Nervio laríngeo recurrente':at(-150,8,1.4),
         'Cartílago tiroides':surf_point(tc,tc.vertices.mean(0),(0,.3,1)),'Cartílago cricoides':surf_point(cr,cr.vertices.mean(0),(0,0,1)),
         'Tráquea':at(0,5,0),'Arteria tiroidea inferior':surf_point(ia,ia.vertices.mean(0),(1,0,.2)),
         'Carótida común':surf_point(real(r'^Right common carotid artery$'),real(r'^Right common carotid artery$').vertices.mean(0),(-1,0,.5)),
         'Yugular interna':surf_point(items[10][2],items[10][2].vertices.mean(0),(1,0,.6)),'Esófago':at(180,10,3)}
    pack(items,anc,'tiroides.json',[th,cr,tc])

if __name__=='__main__':
    only=sys.argv[3:]
    if not only or 'rinon' in only: rinon()
    if not only or 'tiroides' in only: tiroides()
