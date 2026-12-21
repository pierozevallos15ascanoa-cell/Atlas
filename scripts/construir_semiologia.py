# Datos 3D de la pestaña Semiología: piel real de cuerpo entero, órganos y huesos guía, y los puntos
# de exploración calculados sobre la anatomía real (BodyParts3D 4.0, © DBCLS, CC BY 4.0; pulmones de
# BodyParts3D 3.0, CC BY-SA 2.1 JP).
#
#  - Piel: cuerpo de MakeHuman (CC0) ajustado a la piel real (scripts/ajustar_cuerpo.py), subdividido (Loop).
#  - Zona por vértice: qué órgano queda debajo de cada punto de la piel (rayo hacia dentro por la normal).
#    La página la usa para pintar la proyección de un órgano sobre la piel (matidez, focos, campos).
#  - Puntos: espacios intercostales medidos en las costillas y cartílagos reales, línea medioclavicular
#    en la clavícula real, ombligo a la altura L3-L4, EIAS en el hueso coxal, pulsos sobre las arterias
#    reales llevadas a la piel más cercana, reflejos sobre tendones y huesos reales.
#
# Uso, desde la raíz del repo:  python scripts/construir_semiologia.py /tmp/human-atlas /tmp/bp3d
import sys,os,json,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import construir_neuro as N
import extraer_sistemas as E
real,nrm=N.real,N.nrm

def build():
    # piel: cuerpo de MakeHuman (CC0) ajustado a la piel real por scripts/ajustar_cuerpo.py
    if not os.path.exists('/tmp/cuerpo_mh.npz'): raise SystemExit('falta /tmp/cuerpo_mh.npz: corre antes scripts/ajustar_cuerpo.py')
    B=np.load('/tmp/cuerpo_mh.npz');X,Q,EQ=B['V'],B['Q'],B['E']
    tri=lambda Q:np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
    sk=trimesh.Trimesh(X,tri(Q),process=True);sk.remove_unreferenced_vertices()
    if ((sk.triangles_center-sk.vertices.mean(0))*sk.face_normals).sum(1).mean()<0: sk.invert()
    v,f=trimesh.remesh.subdivide_loop(sk.vertices,sk.faces,iterations=1)
    sk=trimesh.Trimesh(v,f,process=True);trimesh.smoothing.filter_taubin(sk,iterations=4);print('piel',len(sk.vertices))
    ojos=trimesh.Trimesh(X,tri(EQ),process=True);ojos.remove_unreferenced_vertices()
    v,f=trimesh.remesh.subdivide_loop(ojos.vertices,ojos.faces,iterations=2);ojos=trimesh.Trimesh(v,f)
    if ((ojos.triangles_center-ojos.vertices.mean(0))*ojos.face_normals).sum(1).mean()<0: ojos.invert()
    skin_ray=sk.ray
    def hit(o,d):
        o=np.asarray(o,float);d=nrm(np.asarray(d,float))
        loc,ri,tri=sk.ray.intersects_location([o],[d],multiple_hits=False)
        if not len(loc): raise SystemExit(f'sin piel en {o} {d}')
        return loc[0],sk.face_normals[tri[0]]
    front=lambda x,y,z0=.5:hit([x,y,z0],[0,0,-1])
    back=lambda x,y:hit([x,y,-.5],[0,0,1])
    def toward(p,d,dist=.4):   # desde fuera, en la dirección d, hacia el punto p
        d=nrm(np.asarray(d,float));return hit(np.asarray(p)+d*dist,-d)
    def nearest(p):
        c,_,tri=trimesh.proximity.closest_point(sk,[p]);return c[0],sk.face_normals[tri[0]]
    # ---------- huesos guía ----------
    def ant_y(rx,x0,tol=.009,zmin=None):
        m=real(rx);v=m.vertices;s=np.abs(v[:,0]-x0)<tol
        if zmin is not None: s&=v[:,2]>zmin
        if s.sum()<3: return None
        vv=v[s];top=vv[vv[:,2]>vv[:,2].max()-.012];return top[:,1].mean()
    ORD=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth']
    def rib_rx(k,side):
        w=ORD[k-1];cc=f'|{side} {w} costal cartilage' if k<=7 else ''
        return rf'^({side} {w} rib{cc})$'
    def ics(k,side,x):   # espacio intercostal k (entre la costilla k y la k+1) en la cara anterior, a la x dada
        a=ant_y(rib_rx(k,side),x);b=ant_y(rib_rx(k+1,side),x);return (a+b)/2
    cl=real(r'^Left clavicle$').vertices;mcl=(np.abs(cl[:,0]).min()+np.abs(cl[:,0]).max())/2
    st=real(r'^(Manubrium|Body of sternum)$').vertices;ps=.034   # línea paraesternal
    print('  línea medioclavicular',round(mcl,3))
    l3=real(r'^Third lumbar vertebra$').vertices;umb_y=l3[:,1].min()-.004
    umb,umb_n=front(0,umb_y)
    hb=real(r'^Right hip bone$').vertices;up=hb[hb[:,1]>hb[:,1].max()-.09];asis=up[np.argmax(up[:,2])]
    xi=real(r'^Xiphoid process$').vertices;xiph=xi[np.argmin(xi[:,1])]
    def costal_margin_y(x0):
        side='Right' if x0<0 else 'Left'
        ys=[]
        for k in range(7,11):
            rx=rf'^({side} {ORD[k-1]} rib|{side} {ORD[k-1]} costal cartilage)$' if k==7 else rf'^{side} {ORD[k-1]} rib$'
            m=real(rx).vertices;s=(np.abs(m[:,0]-x0)<.01)&(m[:,2]>.02)
            if s.sum(): ys.append(m[s][:,1].min())
        return min(ys)
    cmR=costal_margin_y(-mcl);cmL=costal_margin_y(mcl)
    sub_y=min(costal_margin_y(-.09),costal_margin_y(.09))   # plano subcostal (aprox. borde de la 10.ª costilla)
    it_y=asis[1]-.012   # plano intertubercular (tubérculos ilíacos, algo por debajo de la cresta anterior)
    P={}
    def put(k,pn): P[k]=(np.asarray(pn[0]),np.asarray(pn[1]))
    # ---------- precordio ----------
    put('aortico',front(-ps,ics(2,'Right',-ps)));put('pulmonar',front(ps,ics(2,'Left',ps)))
    put('erb',front(ps,ics(3,'Left',ps)));put('tricuspideo',front(ps*.85,ics(4,'Left',ps*.85)))
    put('mitral',front(mcl,ics(5,'Left',mcl)))
    # ---------- tórax ----------
    clv=lambda side:real(rf'^{side} clavicle$').vertices
    for side,sg in (('Right',-1),('Left',1)):
        c=clv(side);mid=c[np.argmin(np.abs(np.abs(c[:,0])-mcl*.75))]
        put(f'vertice_{side[0]}',toward(mid+[0,.025,-.01],[sg*.2,.6,.75]))
        put(f'ant_sup_{side[0]}',front(sg*mcl,ics(2,side,sg*mcl)))
        put(f'ant_inf_{side[0]}',front(sg*mcl,ics(4,side,sg*mcl)))
    t4=real(r'^Fourth thoracic vertebra$').vertices[:,1].mean();t7=real(r'^Seventh thoracic vertebra$').vertices[:,1].mean()
    t10=real(r'^Tenth thoracic vertebra$').vertices[:,1].mean();t12=real(r'^Twelfth thoracic vertebra$').vertices[:,1].mean() if False else None
    for side,sg in (('R',-1),('L',1)):
        put(f'interesc_{side}',back(sg*.045,t4));put(f'base_{side}',back(sg*.075,t10))
        put(f'fremito_{side}',back(sg*.085,t7))
        put(f'axilar_{side}',toward([sg*.10,ics(5,'Right' if sg<0 else 'Left',sg*.11) if False else t7-.06,.02],[sg,0,.15]))
    # ---------- abdomen ----------
    put('ombligo',(umb,umb_n))
    mcb=asis+(np.array([0,umb_y,umb[2]])-asis)/3;put('mcburney',front(mcb[0],mcb[1]))
    put('rovsing',front(-mcb[0],mcb[1]))
    put('murphy',front(-mcl,cmR+.004))
    put('higado_sup',front(-mcl,ics(5,'Right',-mcl)))
    put('traube',front(mcl*1.05,cmL+.03))
    put('castell',toward([.115,cmL+.015,.03],[1,0,.75]))
    put('bazo',toward([.10,cmL-.004,.06],[.6,0,1]))
    put('epigastrio',front(.006,(xiph[1]+umb_y)/2+.01))
    put('rha',front(.03,umb_y-.012))
    put('renal_R',front(-.035,umb_y+.035));put('renal_L',front(.035,umb_y+.035))
    put('ureteral_sup',front(-.05,umb_y))
    put('ureteral_med',front(-(abs(asis[0])*2/3),asis[1]-.01))
    put('grey_turner',toward([-.13,umb_y+.01,-.02],[-1,0,-.1]))
    r12=real(r'^Right twelfth rib$').vertices;cv=r12[np.abs(r12[:,0]+.065)<.012];cvy=cv[:,1].min() if len(cv) else t10-.08
    put('giordano',back(-.065,cvy-.008))
    # ---------- cuello ----------
    tc=real(r'^Thyroid cartilage$').vertices;cr=real(r'^Cricoid cartilage$').vertices
    put('tiroides',front(.0,cr[:,1].min()-.012))
    put('traquea',front(0,st[:,1].max()+.008))
    ij=real(r'^Right internal jugular vein$').vertices;jp=ij[np.argmin(np.abs(ij[:,1]-(clv('Right')[:,1].max()+.03)))]
    put('yugular',toward(jp,[-.45,.2,1]))
    # ---------- pulsos (lado derecho del paciente) ----------
    def art(rx): return real(rx,('arterial',)).vertices
    a=art(r'^Right common carotid artery$');put('p_carotideo',toward(a[np.argmin(np.abs(a[:,1]-(cr[:,1].min()-.005)))],[-.6,.05,1]))
    a=art(r'^Right brachial artery$');put('p_braquial',nearest(a[np.argmin(a[:,1])]+[0,.015,0]))
    rd=real(r'^Right radius$').vertices;wy=rd[:,1].min()+.025
    a=art(r'^Right radial artery$');put('p_radial',nearest(a[np.argmin(np.abs(a[:,1]-wy))]))
    a=art(r'^Right ulnar artery$');put('p_cubital',nearest(a[np.argmin(np.abs(a[:,1]-wy))]))
    a=art(r'^Right femoral artery$');put('p_femoral',nearest(a[np.argmax(a[:,1])]-[0,.03,0]))
    a=art(r'^Right popliteal artery$');put('p_popliteo',toward(a.mean(0),[0,0,-1]))
    a=art(r'^Right posterior tibial artery$');put('p_tibial_post',nearest(a[np.argmin(a[:,1])]+[0,.02,0]))
    a=art(r'^Right dorsalis pedis artery$');put('p_pedio',nearest(a.mean(0)))
    # ---------- reflejos (lado derecho) ----------
    b=real(r'^Short head of right biceps brachii$').vertices;put('r_bicipital',nearest(b[np.argmin(b[:,1])]+[0,.01,.004]))
    u=real(r'^Right ulna$').vertices;ol=u[np.argmax(u[:,1])];put('r_tricipital',toward(ol+[0,.025,0],[0,0,-1]))
    put('r_estilorradial',nearest(rd[np.argmin(rd[:,1])]+[0,.045,0]))
    pt=real(r'^Right patella$').vertices;put('r_rotuliano',toward(pt[np.argmin(pt[:,1])]-[0,.018,0],[0,0,1]))
    at=real(r'^Right calcaneal tendon$').vertices;put('r_aquiliano',toward(at.mean(0),[0,0,-1]))
    ca=real(r'^Right calcaneus$').vertices;put('r_plantar',toward([ca[:,0].min()+.008,ca[:,1].min(),ca[:,2].mean()+.04],[0,-1,0],.2))
    print('  puntos',len(P),flush=True)
    # ---------- órganos y huesos ----------
    HEART=r'^Wall of (ventricle|left atrium|right atrium)$'
    LIV=r'^(Hepatovenous segment .*|Caudate lobe of liver)$'
    def v3(*ids): return N.dec(trimesh.util.concatenate([E.v3mesh(i) for i in ids]),5000)
    org=[('corazon','corazon',N.dec(real(HEART),7000)),
         ('pulmon_lsd','pulmon',v3(7333)),('pulmon_lm','pulmon',v3(7383)),('pulmon_lid','pulmon',v3(7337)),
         ('pulmon_lsi','pulmon',v3(7370)),('pulmon_lii','pulmon',v3(7371)),
         ('higado','higado',N.dec(real(LIV),7000)),('estomago','estomago',N.dec(real(r'^Stomach$'),3500)),('bazo','bazo',real(r'^Spleen$')),
         ('vesicula','vesicula',real(r'^Gallbladder$')),('rinones','rinon',real(r'^(Left|Right) kidney$')),
         ('colon','colon',N.dec(real(r'^(Ascending colon|Transverse colon|Descending colon|Rectum|Appendix)$'),6000)),
         ('intestino','intestino',N.dec(real(r'^((Proximal|Middle|Distal) part of (jejunum|ileum)|Ileocecal junction|Duodenum)$'),7000)),
         ('vejiga','vejiga',real(r'^Urinary bladder$')),
         ('laringe','cartilago',real(r'^(Thyroid cartilage|Cricoid cartilage|Trachea)$')),
         ('arterias','arteria',N.dec(real(r'^(Ascending aorta|Arch of aorta|Descending thoracic aorta|Abdominal aorta|Brachiocephalic artery|(Right|Left) (common carotid|subclavian|axillary|brachial|radial|ulnar|common iliac|external iliac|femoral|popliteal|posterior tibial|anterior tibial|dorsalis pedis) artery|Trunk of (left|right) renal artery|(Left|Right) renal artery)$',('arterial',)),16000)),
         ('yugular','vena',real(r'^(Left|Right) internal jugular vein$')),
         ('tendones','tendon',real(r'^(Left|Right) calcaneal tendon$')),
         ('huesos','hueso',N.dec(real(r'(rib$|costal cartilage$|^Manubrium$|^Body of sternum$|^Xiphoid process$|clavicle$|scapula$|hip bone$|^Sacrum$|vertebra$|humerus$|radius$|ulna$|femur$|tibia$|fibula$|patella$|calcaneus$|talus$|^Skull$|^Mandible$)',('skeletal',)),20000))]
    ZN=['','corazon','pulmon_lsd','pulmon_lm','pulmon_lid','pulmon_lsi','pulmon_lii','higado','estomago','bazo','vesicula','rinones','colon','intestino','vejiga']
    zm=[(ZN.index(n),m) for n,_,m in org if n in ZN]
    allm=trimesh.util.concatenate([m for _,m in zm]);lab=np.concatenate([np.full(len(m.faces),i) for i,m in zm])
    o=sk.vertices-sk.vertex_normals*.0015;dirs=-sk.vertex_normals
    zone=np.zeros(len(sk.vertices),np.uint8)
    cand=np.where(np.all((sk.vertices>allm.bounds[0]-.17)&(sk.vertices<allm.bounds[1]+.17),1))[0]
    for i0 in range(0,len(cand),2000):
        ids=cand[i0:i0+2000]
        loc,ri,tri=allm.ray.intersects_location(o[ids],dirs[ids],multiple_hits=False)
        if not len(loc): continue
        d=np.linalg.norm(loc-o[ids][ri],axis=1);ok=d<.16;zone[ids[ri[ok]]]=lab[tri[ok]]
    print('  zonas',np.bincount(zone,minlength=len(ZN)))
    # ---------- empaquetado (mismo formato que los demás modelos + atributo "zone" en la piel) ----------
    allv=sk.vertices;mn=allv.min(0);mx=allv.max(0);C=(mn+mx)/2;S=3.4/(mx-mn).max()
    res={'source':'BodyParts3D © DBCLS (CC BY 4.0; pulmones 3.0 CC BY-SA 2.1 JP)','meshes':[],'points':{},'zones':ZN}
    def enc(name,mat,m,extra=None):
        v=((np.asarray(m.vertices)-C)*S).astype(np.float32);n=np.asarray(m.vertex_normals,np.float32);f=np.asarray(m.faces)
        lo=v.min(0);hi=v.max(0);q=np.round((v-lo)/np.maximum(hi-lo,1e-9)*65535).astype(np.uint16)
        nn=np.clip(np.round(n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-6)*127),-127,127).astype(np.int8)
        big=len(v)>65535
        e=dict(name=name,mat=mat,min=lo.round(5).tolist(),max=hi.round(5).tolist(),pos=E.b64(q),nor=E.b64(nn),idx=E.b64(f.astype(np.uint32 if big else np.uint16)))
        if big:e['i32']=True
        if extra is not None:e['zone']=E.b64(extra)
        res['meshes'].append(e);print(f'  {name}: {len(v)}')
    enc('piel','piel',sk,zone)
    # iris y pupila: ángulo (0-255 = 0-180°) desde el centro de cada globo ocular hacia delante (+z)
    #  desde el centro de cada globo ocular hacia delante (+z)
    ez=np.zeros(len(ojos.vertices),np.uint8)
    for cm in ojos.split(only_watertight=False):
        c=cm.vertices.mean(0);r=np.linalg.norm(cm.vertices-c,axis=1).mean()
        dv=ojos.vertices-c;near=np.linalg.norm(dv,axis=1)<r*1.3
        ang=np.arccos(np.clip(dv[:,2]/np.maximum(np.linalg.norm(dv,axis=1),1e-9),-1,1))
        ez[near]=np.clip(ang[near]/np.pi*255,0,255).astype(np.uint8)
    enc('ojos','ojo',ojos,ez)
    for n,mat,m in org: enc(n,mat,m)
    for k,(p,n) in P.items(): res['points'][k]=[round(float(x),4) for x in np.r_[(p-C)*S,nrm(n)]]
    T=lambda y:round(float((y-C[1])*S),4);X=lambda x:round(float(x*S-C[0]*S),4)
    res['abdomen']=dict(mcl=round(float(mcl*S),4),x0=X(0),sub=T(sub_y),it=T(it_y),umb=T(umb_y),top=T(xiph[1]+.01),bot=T(real(r'^Pubic hair$').vertices[:,1].min()))
    path=os.path.join(E.ROOT,'semiologia.json');json.dump(res,open(path,'w'),separators=(',',':'),ensure_ascii=False)
    print(f'  {os.path.getsize(path)/1e6:.2f} MB -> semiologia.json')

if __name__=='__main__': build()
