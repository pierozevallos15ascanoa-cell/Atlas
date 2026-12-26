# Avatar de la tienda con estilo anime: cuerpo, cara y cabello de los modelos de muestra de VRoid Studio
# con licencia CC0 (copia pública en github.com/madjin/vrm-samples, carpeta vroid/beta; la licencia CC0
# también viene escrita dentro de cada .vrm), en pose relajada, con la ropa médica hecha con código
# (las mismas "envolventes" de scripts/construir_avatar.py, ahora sobre este cuerpo).
# Uso: python3 scripts/construir_avatar_anime.py [prueba]   (VRM=/tmp/vrms/s/vroid/beta)
#   -> avatar_anime_m.json, avatar_anime_f.json e img/avatar/*.webp
import os,sys,json,struct,base64,io,numpy as np
sys.path.insert(0,os.path.dirname(__file__))
import construir_avatar as CA
from PIL import Image
VRM=os.environ.get('VRM','/tmp/vrms/s/vroid/beta')
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}

class GLB:
    def __init__(s,path):
        b=open(path,'rb').read();L=struct.unpack('<I',b[12:16])[0]
        s.j=json.loads(b[20:20+L]);o=20+L;L2=struct.unpack('<I',b[o:o+4])[0];s.bin=b[o+8:o+8+L2]
    def acc(s,i):
        a=s.j['accessors'][i];bv=s.j['bufferViews'][a['bufferView']];n=NC[a['type']];t=CT[a['componentType']]
        off=bv.get('byteOffset',0)+a.get('byteOffset',0);st=bv.get('byteStride',0);isz=np.dtype(t).itemsize*n
        if st and st!=isz:
            raw=np.frombuffer(s.bin,np.uint8,count=st*(a['count']-1)+isz,offset=off)
            out=np.stack([np.frombuffer(raw[k*st:k*st+isz].tobytes(),t) for k in range(a['count'])])
        else:out=np.frombuffer(s.bin,t,count=a['count']*n,offset=off).reshape(a['count'],n)
        return out.copy()
    def image(s,i):
        im=s.j['images'][i];bv=s.j['bufferViews'][im['bufferView']];o=bv.get('byteOffset',0)
        return Image.open(io.BytesIO(s.bin[o:o+bv['byteLength']]))
    def tex_of(s,mat):
        m=s.j['materials'][mat];pb=m.get('pbrMetallicRoughness',{})
        if 'baseColorTexture' in pb:return s.j['textures'][pb['baseColorTexture']['index']]['source']
        return None

def flip(P):return P*np.array([-1,1,-1.])   # VRM 0.x mira a -z: se gira 180° para que mire a +z

def cargar(path):
    g=GLB(path);j=g.j;nodes=j['nodes']
    par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]):par[c]=i
    # posición de reposo (mundo) de cada nodo: los nodos de VRoid solo tienen traslación
    W={}
    def wpos(i):
        if i in W:return W[i]
        t=np.array(nodes[i].get('translation',[0,0,0]),float)
        p=wpos(par[i])+t if i in par else t;W[i]=p;return p
    for i in range(len(nodes)):wpos(i)
    name={i:n.get('name','') for i,n in enumerate(nodes)}
    meshes={}
    for ni,n in enumerate(nodes):
        if 'mesh' not in n:continue
        m=j['meshes'][n['mesh']];sk=j['skins'][n['skin']];jn=sk['joints']
        pr0=m['primitives'][0];a=pr0['attributes']
        P=flip(g.acc(a['POSITION']));N=flip(g.acc(a['NORMAL']));UV=g.acc(a['TEXCOORD_0']);JI=np.array(jn)[g.acc(a['JOINTS_0']).astype(int)];WW=g.acc(a['WEIGHTS_0']).astype(float)
        prims=[]
        for pr in m['primitives']:
            I=g.acc(pr['indices']).ravel().astype(np.int64).reshape(-1,3)  # el giro de 180° no cambia el sentido de las caras
            prims.append(dict(mat=j['materials'][pr['material']]['name'],tex=g.tex_of(pr['material']),I=I,alpha=j['materials'][pr['material']].get('alphaMode','OPAQUE')))
        tg=[flip(g.acc(t['POSITION'])) for t in pr0.get('targets',[])]
        meshes[m['name'].split('.')[0]]=dict(P=P,N=N,UV=UV,J=JI,W=WW,prims=prims,targets=tg,mi=n['mesh'])
    vrm=j['extensions']['VRM'];hb={h['bone']:h['node'] for h in vrm['humanoid']['humanBones']}
    bs={}
    for gr in vrm['blendShapeMaster']['blendShapeGroups']:
        bs[gr['name'].lower()]=[(b['mesh'],b['index'],b['weight']/100) for b in gr['binds']]
    return dict(g=g,nodes=nodes,par=par,rest={i:flip(p) for i,p in W.items()},name=name,meshes=meshes,hb=hb,bs=bs,meta=vrm['meta'])

def posar(M,sexo):
    par=M['par'];rest=M['rest'];hb=M['hb'];nn=len(M['nodes'])
    R={i:np.eye(3) for i in range(nn)}
    def glob(i):
        if i not in par:return R[i],np.zeros(3)
        Rp,tp=glob(par[i]);Rg=Rp@R[i];h=rest[i];return Rg,Rp@h+tp-Rg@h
    def P(i,p):Rg,t=glob(i);return Rg@p+t
    def aim(b,c,tgt):
        Rp=glob(par[b])[0];Rg,_=glob(b);cur=Rg@(rest[c]-rest[b]);Rw=CA.rot(cur,np.array(tgt,float));R[b]=Rp.T@Rw@Rp@R[b]
    def spin(b,ax,ang):Rp=glob(par[b])[0];R[b]=Rp.T@CA.axis_rot(ax,ang)@Rp@R[b]
    for side,sx in (('left',1),('right',-1)):
        ua,la,ha=hb[side+'UpperArm'],hb[side+'LowerArm'],hb[side+'Hand']
        aim(ua,la,[sx*.24,-1,.0]);aim(la,ha,[sx*.13,-1,.2])
        mid=hb[side+'MiddleProximal'];aim(ha,mid,[sx*.06,-1,.12])
        # palma hacia el muslo
        el=P(la,rest[la]);wr=P(ha,rest[ha]);a=(wr-el)/np.linalg.norm(wr-el)
        th=P(hb[side+'ThumbProximal'],rest[hb[side+'ThumbProximal']])-wr;th-=a*np.dot(th,a)
        tg=np.array([0,0,1.]);tg-=a*np.dot(tg,a)
        ang=np.arctan2(np.dot(np.cross(th,tg),a),np.dot(th,tg));spin(la,a,ang*.9)
        for f in ('Index','Middle','Ring','Little'):
            for k,an in (('Proximal',.22),('Intermediate',.32),('Distal',.25)):
                b=hb[side+f+k];ch=[c for c in M['nodes'][b].get('children',[])]
                if not ch:continue
                Rg,_=glob(b);d=Rg@(rest[ch[0]]-rest[b]);pal=P(hb[side+'ThumbProximal'],rest[hb[side+'ThumbProximal']])-P(ha,rest[ha])
                ax=np.cross(d,pal);ax/=np.linalg.norm(ax)+1e-9;spin(b,ax,an)
    G=[glob(i) for i in range(nn)]
    out={}
    for k,m in M['meshes'].items():
        Pp=np.zeros_like(m['P']);Np=np.zeros_like(m['N'])
        for c in range(4):
            Rs=np.array([G[i][0] for i in m['J'][:,c]]);ts=np.array([G[i][1] for i in m['J'][:,c]]);w=m['W'][:,c:c+1]
            Pp+=w*(np.einsum('nij,nj->ni',Rs,m['P'])+ts);Np+=w*np.einsum('nij,nj->ni',Rs,m['N'])
        out[k]=(Pp,CA._norm(Np))
    jp={i:P(i,rest[i]) for i in range(nn)}
    return out,jp

def suavizar_cadera(M,posed,jp):
    """Cuerpo femenino menos exagerado (pedido de Piero): caderas algo más angostas, cintura algo más ancha y glúteos
    menos salientes y menos levantados. Solo vértices del tronco y los muslos (no brazos ni manos); la ropa se hace después."""
    body=M['meshes']['Body'];Bv,Bn=posed['Body'];hb=M['hb']
    inv={v:k for k,v in hb.items()};dom=body['J'][np.arange(len(Bv)),body['W'].argmax(1)]
    ok=np.array([inv.get(i,'') in ('hips','spine','chest','leftUpperLeg','rightUpperLeg') for i in dom])
    yh=jp[hb['leftUpperLeg']][1];y=Bv[:,1]
    def bump(a,b,c):return np.clip(np.where(y<b,(y-a)/(b-a),(c-y)/(c-b)),0,1)**1.5*(3-2*np.clip(np.where(y<b,(y-a)/(b-a),(c-y)/(c-b)),0,1))/1
    def sb(a,b,c):t=np.clip(np.where(y<b,(y-a)/(b-a),(c-y)/(c-b)),0,1);return t*t*(3-2*t)
    w_c=sb(yh-.16,yh-.02,yh+.12)*ok          # caderas
    w_w=sb(yh+.08,yh+.18,yh+.28)*ok          # cintura
    w_g=sb(yh-.13,yh+.03,yh+.16)*ok          # glúteos (pico alto: lo más levantado se baja más)
    w_g2=sb(yh-.15,yh-.07,yh+.02)*ok         # parte baja del glúteo: se baja un poco menos
    Bv[:,0]*=(1-.10*w_c)*(1+.07*w_w)
    zc=.0;b=Bv[:,2]<zc
    k=1-.30*w_g+.10*w_g2
    Bv[b,2]=zc+(Bv[b,2]-zc)*k[b]
    posed['Body']=(Bv,Bn)

def cuerpo_vrm(path,sexo):
    M=cargar(path);posed,jp=posar(M,sexo)
    Bv,_=posed['Body'];body=M['meshes']['Body']
    skin=[p for p in body['prims'] if p['mat'].endswith('_SKIN')]
    y0=Bv[np.unique(np.concatenate([p['I'].ravel() for p in skin])),1].min()
    for k in posed:posed[k][0][:,1]-=y0
    for i in jp:jp[i]=jp[i]-np.array([0,y0,0])
    if sexo=='f':suavizar_cadera(M,posed,jp)
    # vértices del cuerpo (solo la piel) para la ropa, con nombres de hueso al estilo de construir_avatar
    used=np.unique(np.concatenate([p['I'].ravel() for p in skin]));rem=-np.ones(len(Bv),int);rem[used]=np.arange(len(used))
    T=rem[np.concatenate([p['I'] for p in skin])]
    hb=M['hb'];inv={v:k for k,v in hb.items()};nm=M['name']
    def mh(i):
        h=inv.get(i,'');n=nm[i]
        if 'Bust' in n:return 'breast.'+('L' if '_L_' in n else 'R')
        side='.L' if h.startswith('left') else '.R' if h.startswith('right') else ''
        for a,b in (('Shoulder','clavicle'),('UpperArm','upperarm01'),('LowerArm','lowerarm01'),('Hand','wrist'),('UpperLeg','upperleg01'),('LowerLeg','lowerleg01'),('Foot','foot'),('Toes','toe1-1')):
            if h.endswith(a):return b+side
        if any(h.endswith(f) for f in ('Thumb','Index','Middle','Ring','Little')) or any(x in h for x in ('Thumb','Index','Middle','Ring','Little')):return 'finger'+side
        if h in('hips',):return 'pelvis'
        if h in('spine','chest','upperChest'):return 'spine01'
        if h=='neck':return 'neck01'
        return 'head'
    bones=sorted(set(body['J'].ravel()));names=[mh(i) for i in range(len(M['nodes']))]
    dom=body['J'][np.arange(len(Bv)),body['W'].argmax(1)]
    J={};Jt={}
    for h,b in (('leftUpperArm','upperarm01.L'),('rightUpperArm','upperarm01.R'),('neck','neck01'),('leftUpperLeg','upperleg01.L'),('rightUpperLeg','upperleg01.R'),('leftHand','wrist.L'),('rightHand','wrist.R'),('leftLowerArm','lowerarm01.L'),('rightLowerArm','lowerarm01.R'),('leftLowerLeg','lowerleg01.L'),('rightLowerLeg','lowerleg01.R'),('leftFoot','foot.L'),('rightFoot','foot.R'),('head','head'),('chest','spine01')):
        J[b]=jp[hb[h]];Jt[b]=jp[hb[h]]
    bust=[i for i in range(len(M['nodes'])) if 'Bust' in nm[i] and '_L_' in nm[i]]
    if bust:Jt['breast.L']=jp[max(bust,key=lambda i:jp[i][2])]
    else:
        up=jp[hb['upperChest']] if 'upperChest' in hb else jp[hb['chest']];Jt['breast.L']=up+np.array([0,-.03,0])
    J['breast.L']=Jt['breast.L']
    c=dict(V=Bv[used],T=T,names=names,dom=dom[used],J=J,Jt=Jt)
    return M,posed,c,used

def ropa_vrm(c,sexo):
    CA.malla_cuerpo=lambda cc:(cc['V'],cc['T'],np.arange(len(cc['V'])))
    return CA.ropa(c,sexo)

def prueba():
    sexo=sys.argv[1] if len(sys.argv)>1 else 'f'
    f=VRM+('/HairSample_Female.vrm' if sexo=='f' else '/HairSample_Male.vrm')
    M,posed,c,used=cuerpo_vrm(f,sexo)
    print({k:np.round(v,3).tolist() for k,v in c['J'].items()})
    G,K,V=ropa_vrm(c,sexo);print(K)
    parts={'piel':(c['V'],c['T'])}
    for k in ('Face','Hair001'):
        Pp,_=posed[k];I=np.concatenate([p['I'] for p in M['meshes'][k]['prims']]);parts[k.lower()]=(Pp,I)
    for k,(Vg,Tg,_) in G.items():parts[k]=(Vg,Tg)
    CA.obj_out(sys.argv[2] if len(sys.argv)>2 else '/tmp/anime_%s.obj'%sexo,parts)

# ------------------------------------------------------------------ exportación
QUITAR={'HairSample_Female':[0,1,2,3,4,5],'Vita':[52,64]}   # orejas de gato: no van con el uniforme
PELOS=[('corto','HairSample_Male',{'subir':(.17,.38,.05,.3)}),('peinado','Sakurada_Fumiriya',{}),('coletas','HairSample_Female',{}),('largo','Sendagaya_Shino',{}),('coleta','Victoria_Rubin',{}),('melena','Vita',{}),('bob','Vivi',{}),
       # estilos nuevos armados con partes de los mismos modelos CC0
       ('mono','HairSample_Female',{'sin_colas':1,'mono':1}),('cola','HairSample_Female',{'cola':1}),('media','Sendagaya_Shino',{'acortar':(-.5,.32)})]
OUT='img/avatar/'
def b64(a):return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def q16(a):
    a=np.asarray(a,float);o=a.min(0);s=max((a.max(0)-o).max()/65535,1e-9);return dict(o=np.round(o,6).tolist(),s=s,d=b64(np.round((a-o)/s).astype('<u2')))
def n8(N):return b64(np.round(CA._norm(N)*127).astype('<i1'))
def idx(I):I=np.asarray(I).ravel();return b64(I.astype('<u2' if I.max()<65536 else '<u4'))
def lin(c):c=c/255.;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
_tex={}
def guardar_tex(g,src,nombre,maxw=1024,q=88):
    if (nombre) in _tex:return _tex[nombre]
    im=g.image(src).convert('RGBA')
    if im.width>maxw:im=im.resize((maxw,int(im.height*maxw/im.width)),Image.LANCZOS)
    a=np.asarray(im).astype(float);m=a[...,3]>128
    lum=float((lin(a[...,:3])@np.array([.2126,.7152,.0722]))[m].mean()) if m.any() else .5
    rgb=a[...,:3][m].mean(0) if m.any() else np.array([200,200,200])
    os.makedirs(OUT,exist_ok=True);fn=nombre+'.webp';im.save(OUT+fn,'WEBP',quality=q,method=6)
    _tex[nombre]=dict(f=fn,lum=round(lum,4),rgb=[int(x) for x in rgb]);return _tex[nombre]
ORDEN=['Face_00_SKIN','FaceMouth','EyeWhite','EyeIris','EyeHighlight','EyeExtra','FaceEyeline','FaceEyelash','FaceBrow']
def kind(mat):
    for k in ORDEN:
        if k in mat:return k
    return mat
def exportar(sexo):
    base='HairSample_Female' if sexo=='f' else 'HairSample_Male';pre='f' if sexo=='f' else 'm'
    M,posed,c,used=cuerpo_vrm(f'{VRM}/{base}.vrm',sexo);g=M['g']
    G,K,V=ropa_vrm(c,sexo)
    body=M['meshes']['Body'];Bv,Bn=posed['Body']
    skin=[p for p in body['prims'] if p['mat'].endswith('_SKIN')]
    rem=-np.ones(len(Bv),int);rem[used]=np.arange(len(used))
    bt=guardar_tex(g,skin[0]['tex'],f'{pre}_cuerpo',1024,85)
    # máscara de piernas (para las medias) y de manos
    nm=M['name'];inv={v:k for k,v in M['hb'].items()}
    dom=body['J'][used,body['W'][used].argmax(1)]
    leg=np.array([any(s in inv.get(i,'') for s in ('UpperLeg','LowerLeg','Foot','Toes')) for i in dom])
    out=dict(sexo=sexo,K={k:float(v) for k,v in K.items()})
    foot=np.array([any(s in inv.get(i,'') for s in ('Foot','Toes')) for i in dom])
    TI=rem[np.concatenate([p['I'] for p in skin])];TI=TI[~foot[TI].all(1)]   # los pies van dentro de los zapatos
    out['cuerpo']=dict(p=q16(Bv[used]),n=n8(Bn[used]),uv=q16(body['UV'][used]),i=idx(TI),tex=bt,pierna=b64((leg*255).astype('u1')))
    face=M['meshes']['Face'];Fv,Fn=posed['Face']
    grupos=[]
    for p in sorted(face['prims'],key=lambda p:ORDEN.index(kind(p['mat'])) if kind(p['mat']) in ORDEN else 99):
        k=kind(p['mat']);t=guardar_tex(g,p['tex'],f'{pre}_{k}',1024,90)
        mprops=[x for x in g.j['extensions']['VRM']['materialProperties'] if x['name']==p['mat']][0]
        grupos.append(dict(k=k,i=idx(p['I']),tex=t,blend=int(mprops['floatProperties'].get('_BlendMode',0)),col=[round(x,4) for x in g.j['materials'][[m['name'] for m in g.j['materials']].index(p['mat'])]['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1,1])]))
    mi,ti,w=M['bs']['blink'][0];D=face['targets'][ti]*w;mv=np.where(np.abs(D).max(1)>1e-5)[0]
    out['cara']=dict(p=q16(Fv),n=n8(Fn),uv=q16(face['UV']),g=grupos,parp=dict(i=idx(mv),d=b64(np.round(D[mv]*1e4).astype('<i2'))))
    sk=np.unique(np.concatenate([p['I'].ravel() for p in face['prims'] if 'SKIN' in p['mat']]))
    f0,f1=Fv[sk].min(0),Fv[sk].max(0)
    out['caja']=dict(min=np.round(f0,4).tolist(),max=np.round(f1,4).tolist())
    eyes=[M['hb']['leftEye'],M['hb']['rightEye']]
    _,jp=posar(M,sexo)
    y0=jp[M['hb']['head']][1]-c['J']['head'][1]
    E=[jp[e]-np.array([0,y0,0]) for e in eyes]
    zo=[float(Fv[sk][(np.abs(Fv[sk][:,0]-e[0])<.015)&(np.abs(Fv[sk][:,1]-e[1])<.015),2].max()) for e in E]
    out['ojos']=[dict(c=np.round(e,4).tolist(),r=.0125,zo=round(z,4)) for e,z in zip(E,zo)]
    ev=np.unique(np.concatenate([p['I'].ravel() for p in face['prims'] if kind(p['mat'])=='EyeWhite']))
    lv=np.unique(np.concatenate([p['I'].ravel() for p in face['prims'] if kind(p['mat']) in ('EyeWhite','FaceEyeline','FaceEyelash')]))
    cj=[]
    for e in E:
        V=Fv[ev][np.sign(Fv[ev][:,0])==np.sign(e[0])];Z=Fv[lv][np.sign(Fv[lv][:,0])==np.sign(e[0])][:,2].max()
        cj.append(dict(min=np.round(V.min(0),4).tolist(),max=np.round(V.max(0),4).tolist(),z=round(float(Z),4)))
    out['ojo_caja']=cj
    hc=Fv[sk].mean(0);out['H']=np.round([0,(E[0][1]+E[1][1])/2,hc[2]],4).tolist()
    allp=np.concatenate([Vg for (Vg,_,_) in G.values()]+[Bv[used],Fv]);qo=allp.min(0)-.01;qs=(allp.max(0)+.01-qo).max()/65535
    out['q']=dict(o=np.round(qo,6).tolist(),s=qs)
    out['ropa']={k:dict(p=b64(np.round((Vg-qo)/qs).astype('<u2')),nc=int(mg['nc']),ns=int(mg['ns']),w=int(bool(mg.get('wrap')))) for k,(Vg,Tg,mg) in G.items()}
    return out
def exportar_pelos():
    res={}
    cache={}
    for pid,src,op in PELOS:
        if src not in cache:cache[src]=cargar(f'{VRM}/{src}.vrm')
        M=cache[src];g=M['g'];H=M['meshes']['Hair001'];F=M['meshes']['Face']
        sk=np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'SKIN' in p['mat']]))
        f0,f1=F['P'][sk].min(0),F['P'][sk].max(0);c=(f0+f1)/2;s=f1-f0
        prims=[p for k,p in enumerate(H['prims']) if k not in QUITAR.get(src,[])]
        mx=lambda p:((H['P'][np.unique(p['I'])]-c)/s)[:,0].mean()
        cola=[p for p in prims if mx(p)>.5] if op.get('cola') else []
        if op.get('sin_colas') or op.get('cola'):prims=[p for p in prims if abs(mx(p))<=.5]
        todo=prims+cola
        vs=np.unique(np.concatenate([p['I'].ravel() for p in todo]));rem=-np.ones(len(H['P']),int);rem[vs]=np.arange(len(vs))
        U=(H['P'][vs]-c)/s;N=H['N'][vs].copy()
        base=np.unique(np.concatenate([rem[p['I']].ravel() for p in prims]))
        def nuca(y):   # punto más de atrás del cabello a la altura y, en la línea media
            B=U[base];m=(np.abs(B[:,0])<.15)&(np.abs(B[:,1]-y)<.1)
            return float(B[m,2].min()) if m.any() else -.6
        extra={}
        if cola:   # una coleta lateral pasa a ser cola alta: se gira 90° y se lleva a la nuca
            ci=np.unique(np.concatenate([rem[p['I']].ravel() for p in cola]))
            T=U[ci];r0=T[T[:,1]>T[:,1].max()-.08].mean(0);Q=T-r0
            dv=T[T[:,1]<T[:,1].min()+.15].mean(0)-r0;th=np.arctan2(dv[0],-dv[2])   # hacia dónde cae la coleta en el plano xz
            cs,sn=np.cos(th),np.sin(th);rot=lambda A:np.stack([A[:,0]*cs-A[:,2]*sn,A[:,1],A[:,0]*sn+A[:,2]*cs],1)
            T2=rot(Q);N2=rot(N[ci]);print('cola: giro',round(np.degrees(th)),'°, caída',np.round(rot(dv[None])[0],2))
            y0=.45;U[ci]=T2+np.array([0,y0,nuca(y0)+.04]);N[ci]=N2
            extra['liga']=dict(c=[0,y0-.02,round(nuca(y0)-.01,3)],r=.07)
        if op.get('acortar'):
            y0,k=op['acortar'];m=U[:,1]<y0;U[m,1]=y0+(U[m,1]-y0)*k
        if op.get('subir'):   # flequillo más corto: lo de adelante que baja de y0 se sube (los ojos quedan a la vista)
            y0,k,za,zb=op['subir'];w=CA.sstep(za,zb,U[:,2])*(U[:,1]<y0);U[:,1]=U[:,1]-w*(U[:,1]-y0)*(1-k)
        if op.get('mono'):
            y0=.28;extra['mono']=dict(c=[0,y0,round(nuca(y0)-.13,3)],r=.2)
        gr={}
        for p in todo:gr.setdefault(p['mat'],[]).append(rem[p['I']])
        res[pid]=dict(src=src,p=q16(U),n=n8(N),uv=q16(H['UV'][vs]),g=[dict(i=idx(np.concatenate(v)),tex=guardar_tex(g,[p for p in todo if p['mat']==m][0]['tex'],f'pelo_{src}_{m.split("_")[-1]}',512,88)) for m,v in gr.items()],**extra)
        print(pid,len(vs),'vértices')
    res.update(pelos_codigo(cache));res.update(pelos_mint(cache))
    return res
# nota: pelos_mint_f necesita avatar_anime_f.json ya escrito; main() lo llama al final

CODIGO=['rapado']   # los cortes de mechones de pelo_mechones.EST se reemplazaron por los modelos de Mint (pelo_mint.py); agregarlos aquí para volver a armarlos
def pelos_codigo(cache={}):
    """Cortes de varón hechos con código sobre la cabeza de HairSample_Male (esquema): una capa corta con degradado
    (fade, translúcida, sin contorno) y encima mechones uno por uno (pelo_mechones.py); el rapado es solo capas (pelo_varon.py)."""
    import pelo_varon as PV, pelo_mechones as PM
    M=cache.get('HairSample_Male') or cargar(f'{VRM}/HairSample_Male.vrm');F=M['meshes']['Face']
    sk=np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'SKIN' in p['mat']]));f0,f1=F['P'][sk].min(0),F['P'][sk].max(0);c=(f0+f1)/2;s=f1-f0
    res={};K=PM.Cabeza(M)
    for est in CODIGO:
        Vs,Ns,Us,gs,o=[],[],[],[],0
        for V,N,UV,I,tx,ol in (PM.construir(M,est,K) if est in PM.EST else PV.construir(M,est)):
            fn='pelo_codigo' if tx=='mechon' else 'pelo_codigo_'+tx
            if fn not in _tex:
                im=PM.textura() if tx=='mechon2' else PV.textura(tx);os.makedirs(OUT,exist_ok=True);im.save(OUT+fn+'.webp','WEBP',quality=90,method=6)
                a=np.asarray(im.convert('RGB')).astype(float);_tex[fn]=dict(f=fn+'.webp',lum=round(float((lin(a)@np.array([.2126,.7152,.0722])).mean()),4),rgb=[int(x) for x in a.reshape(-1,3).mean(0)])
            g=dict(i=idx(I+o),tex=_tex[fn])
            if tx=='fade':g['tex']=dict(_tex[fn],lum=round(_tex[fn]['lum']*1.35,4))   # la capa corta se ve más oscura (sombra bajo los mechones)
            if not ol:g['ol']=0
            if tx=='fade':g['tr']=1
            Vs.append(V);Ns.append(N);Us.append(UV);gs.append(g);o+=len(V)
        V=np.concatenate(Vs);res[est]=dict(src='codigo',p=q16((V-c)/s),n=n8(np.concatenate(Ns)),uv=q16(np.concatenate(Us)),g=gs)
        print(est,len(V),'vértices (código)')
    return res

def pelos_mint(cache={}):
    """Peinados de varón de modelos 3D CC0 de Mint (mint.gg) calzados en la cabeza de HairSample_Male (pelo_mint.py),
    con la capa corta de pelo_varon debajo solo donde el pelo la tapa."""
    import pelo_varon as PV, pelo_mechones as PM, pelo_mint as MT
    M=cache.get('HairSample_Male') or cargar(f'{VRM}/HairSample_Male.vrm');F=M['meshes']['Face']
    sk=np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'SKIN' in p['mat']]));f0,f1=F['P'][sk].min(0),F['P'][sk].max(0);c=(f0+f1)/2;s=f1-f0
    K=PM.Cabeza(M);K.H=PV.cabeza(M);res={};L=np.array([.2126,.7152,.0722])
    imf=PV.textura('fade');os.makedirs(OUT,exist_ok=True);imf.save(OUT+'pelo_codigo_fade.webp','WEBP',quality=90,method=6)
    a2=np.asarray(imf.convert('RGB')).astype(float);tf=dict(f='pelo_codigo_fade.webp',lum=round(float((lin(a2)@L).mean())*1.35,4),rgb=[int(x) for x in a2.reshape(-1,3).mean(0)])
    for est,(fn,nom,baj) in MT.MINT.items():
        V,N,UV,I,img=MT.construir(K,MT.bajar_glb(fn),baj)
        tn='pelo_'+est;img.save(OUT+tn+'.webp','WEBP',quality=88,method=6)
        a=np.asarray(img).astype(float)
        Vf,Nf,Uf,If=PV.capa(K.H,K.C,PV.fade(MT.TAPER.get(est,MT.TAPER_DEF)));If=MT.recortar_fade(K,Vf,If,V,I)
        gf=dict(i=idx(If),tex=tf,ol=0,tr=1)
        g=dict(i=idx(I+len(Vf)),tex=dict(f=tn+'.webp',lum=round(float((lin(a)@L).mean()),4),rgb=[int(x) for x in a.reshape(-1,3).mean(0)]))
        V=np.concatenate([Vf,V]);res[est]=dict(src='mint',modelo=nom,p=q16((V-c)/s),n=n8(np.concatenate([Nf,N])),uv=q16(np.concatenate([Uf,UV])),g=[gf,g])
        print(est,len(V),'vértices (Mint)')
    return res

def pelos_mint_f(cache={}):
    """Pelo largo de mujer (hasta antes de la cintura) de modelos CC0 de Mint: calzado en la cabeza de HairSample_Male como los de
    varón, llevado a la cabeza femenina, estirado bajo los hombros y apartado de la cara, el cuerpo y el cuello de la bata
    (pelo_mint.largo_mujer). Se guarda normalizado a la caja de la cara femenina; necesita avatar_anime_f.json."""
    import pelo_varon as PV, pelo_mechones as PM, pelo_mint as MT, trimesh
    M=cache.get('HairSample_Male') or cargar(f'{VRM}/HairSample_Male.vrm');F=M['meshes']['Face']
    sk=np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'SKIN' in p['mat']]));f0,f1=F['P'][sk].min(0),F['P'][sk].max(0);cm=(f0+f1)/2;sm=f1-f0
    fj=json.load(open('avatar_anime_f.json'));cf=(np.array(fj['caja']['min'])+np.array(fj['caja']['max']))/2;sf=np.array(fj['caja']['max'])-np.array(fj['caja']['min']);Kf=fj['K']
    Mf,posed,c,used=cuerpo_vrm(f'{VRM}/HairSample_Female.vrm','f');Bv=posed['Body'][0][used];Bn=trimesh.Trimesh(Bv,c['T'],process=False).vertex_normals.copy()
    Fv,Fn=posed['Face'];fs=np.unique(np.concatenate([p['I'].ravel() for p in Mf['meshes']['Face']['prims'] if 'SKIN' in p['mat']]))
    up=Bv[:,1]>Kf['y_nb'];Hv=np.concatenate([Fv[fs],Bv[up]]);Hn=np.concatenate([Fn[fs],Bn[up]])
    K=PM.Cabeza(M);K.H=PV.cabeza(M);L=np.array([.2126,.7152,.0722]);res={}
    imf=PV.textura('fade');a2=np.asarray(imf.convert('RGB')).astype(float);tf=dict(f='pelo_codigo_fade.webp',lum=round(float((lin(a2)@L).mean())*1.35,4),rgb=[int(x) for x in a2.reshape(-1,3).mean(0)])
    for est,(fn,nom,baj) in MT.MINT_F.items():
        V,N,UV,I,img=MT.construir(K,MT.bajar_glb(fn),baj)
        P=MT.largo_mujer(V,I,cm,sm,cf,sf,Bv,Bn,Hv,Hn,Kf,Kf['y_wa']+.07);N2=trimesh.Trimesh(P,I,process=False).vertex_normals.copy()
        tn='pelo_'+est;img.save(OUT+tn+'.webp','WEBP',quality=88,method=6);a=np.asarray(img).astype(float)
        Vf,Nf,Uf,If=PV.capa(K.H,K.C,PV.fade([(0,.09),(90,.0),(180,-.05)]))   # capa entera: tapa la raya y la frente alta
        Pf=MT.fade_mujer(Vf,If,cm,sm,cf,sf,Hv,Hn)
        g=dict(i=idx(I+len(Pf)),tex=dict(f=tn+'.webp',lum=round(float((lin(a)@L).mean()),4),rgb=[int(x) for x in a.reshape(-1,3).mean(0)]))
        P=np.concatenate([Pf,P]);res[est]=dict(src='mint',modelo=nom,p=q16((P-cf)/sf),n=n8(np.concatenate([Nf,N2])),uv=q16(np.concatenate([Uf,UV])),g=[dict(i=idx(If),tex=tf,ol=0,tr=1),g])
        print(est,len(P),'vértices (Mint, largo)')
    return res

def main():
    if len(sys.argv)>1 and sys.argv[1]=='mint':
        for k,v in list(pelos_mint().items())+list(pelos_mint_f().items()):js=json.dumps(v,separators=(',',':'));open(f'avatar_anime_pelo_{k}.json','w').write(js);print('pelo',k,len(js)//1024,'KB')
        return
    if len(sys.argv)>1 and sys.argv[1]=='codigo':
        for f in os.listdir('.'):
            if f.startswith('avatar_anime_pelo_') and json.load(open(f)).get('src')=='codigo':os.remove(f)
        for k,v in pelos_codigo().items():js=json.dumps(v,separators=(',',':'));open(f'avatar_anime_pelo_{k}.json','w').write(js);print('pelo',k,len(js)//1024,'KB')
        return
    if len(sys.argv)>1 and sys.argv[1] in('f','m'):return
    for sx in 'mf':
        d=exportar(sx);js=json.dumps(d,separators=(',',':'));open(f'avatar_anime_{sx}.json','w').write(js);print(sx,len(js)//1024,'KB')
    for k,v in list(exportar_pelos().items())+list(pelos_mint_f().items()):js=json.dumps(v,separators=(',',':'));open(f'avatar_anime_pelo_{k}.json','w').write(js);print('pelo',k,len(js)//1024,'KB')
    print('texturas',sum(os.path.getsize(OUT+f) for f in os.listdir(OUT))//1024,'KB')
if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1] in('f','m'):prueba()
    else:main()
