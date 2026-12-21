# Cuerpo para Semiología: malla base de MakeHuman (CC0) ajustada a la anatomía real de BodyParts3D.
#  1. Hombre adulto joven con las deformaciones de MakeHuman (mezcla de las 3 etnias, proporciones ideales).
#  2. Pose: con el esqueleto y los pesos de MakeHuman se colocan brazo, antebrazo, mano, muslo y pierna
#     en la dirección de los huesos reales (posición anatómica: palmas al frente).
#  3. Escala y posición por los centros articulares reales (hombro, codo, muñeca, cadera, rodilla, tobillo).
#  4. Ajuste no rígido suave hacia la piel real, para que órganos, huesos y arterias queden bajo la piel.
# Uso: python scripts/ajustar_cuerpo.py /tmp/human-atlas /tmp/mh   -> /tmp/cuerpo_mh.npz
import sys,os,json,numpy as np,trimesh
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
MH=os.environ.get('MH','/tmp/mh')+'/makehuman/data/'
import construir_neuro as N
real=N.real

def load_obj():
    V=[];F=[];G=[];g=None
    for l in open(MH+'3dobjs/base.obj'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):F.append([int(x.split('/')[0])-1 for x in l.split()[1:]]);G.append(g)
    return np.array(V),F,G
def target(V,name,w):
    for l in open(MH+'targets/macrodetails/'+name):
        if l[0]=='#' or not l.strip():continue
        p=l.split();V[int(p[0])]+=w*np.array([float(x) for x in p[1:4]])
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=np.dot(a,b)
    if np.linalg.norm(v)<1e-9:return np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K*(1/(1+c))
def axis_rot(ax,t):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K

def bone_ends(rx,frac=.06):
    v=real(rx).vertices;y=v[:,1];lo,hi=np.quantile(y,[frac,1-frac])
    return v[y>=hi].mean(0),v[y<=lo].mean(0)

def build():
    V,F,G=load_obj()
    for e in ['african','asian','caucasian']:target(V,f'{e}-male-young.target',1/3)
    target(V,'universal-male-young-averagemuscle-averageweight.target',1)
    target(V,'proportions/male-young-averagemuscle-averageweight-idealproportions.target',.5)
    V=V*.1  # dm -> m
    sk=json.load(open(MH+'rigs/default.mhskel'));B=sk['bones'];J={k:V[v].mean(0) for k,v in sk['joints'].items()}
    head={b:J[B[b]['head']] for b in B};tail={b:J[B[b]['tail']] for b in B}
    W=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
    names=list(B);bi={b:i for i,b in enumerate(names)}
    rows=[];cols=[];vals=[]
    for b,l in W.items():
        for v,w in l:rows.append(v);cols.append(bi[b]);vals.append(w)
    Wm=coo_matrix((vals,(rows,cols)),shape=(len(V),len(names))).tocsr()
    s=np.asarray(Wm.sum(1)).ravel();s[s==0]=1;Wm=diags(1/s)@Wm
    R={b:np.eye(3) for b in names}
    def glob(b):  # rotación y traslación globales del hueso (pose actual)
        if B[b]['parent'] is None:Rp=np.eye(3);tp=np.zeros(3)
        else:Rp,tp=glob(B[b]['parent'])
        Rg=Rp@R[b];h=head[b];return Rg,Rp@h+tp-Rg@h
    def P(b,p):Rg,t=glob(b);return Rg@p+t
    def aim(b,a_rest,b_rest,tgt):
        par=B[b]['parent'];Rp=glob(par)[0] if par else np.eye(3)
        Rg,t=glob(b);cur=Rg@(b_rest-a_rest);Rw=rot(cur,tgt);R[b]=Rp.T@Rw@Rp@R[b]
    # ---- huesos reales ----
    T={}
    for side,S in (('L','Left'),('R','Right')):
        sh,el=bone_ends(rf'^{S} humerus$');_,wr=bone_ends(rf'^{S} (radius|ulna)$')
        mc3=real(rf'^{S} third metacarpal bone$').vertices;mc3d=mc3[np.argmin(mc3[:,1])]
        mc1=real(rf'^{S} first metacarpal bone$').vertices.mean(0)
        fe_top,kn=bone_ends(rf'^{S} femur$',.03);_,an=bone_ends(rf'^{S} tibia$')
        T[side]=dict(sh=sh,el=el,wr=wr,mc3=mc3d,mc1=mc1,hip=fe_top,kn=kn,an=an)
    for side in 'LR':
        t=T[side]
        aim(f'upperarm01.{side}',head[f'upperarm01.{side}'],head[f'lowerarm01.{side}'],t['el']-t['sh'])
        aim(f'lowerarm01.{side}',head[f'lowerarm01.{side}'],head[f'wrist.{side}'],t['wr']-t['el'])
        aim(f'wrist.{side}',head[f'wrist.{side}'],tail[f'metacarpal3.{side}'],t['mc3']-t['wr'])
        # giro del antebrazo: el pulgar hacia donde está el primer metacarpiano real (palma al frente)
        ax=P(f'wrist.{side}',head[f'wrist.{side}'])-P(f'lowerarm01.{side}',head[f'lowerarm01.{side}'])
        th_cur=P(f'metacarpal1.{side}',(head[f'metacarpal1.{side}']+tail[f'metacarpal1.{side}'])/2)-P(f'wrist.{side}',head[f'wrist.{side}'])
        th_tgt=t['mc1']-t['wr'];a=ax/np.linalg.norm(ax)
        pc=th_cur-a*np.dot(th_cur,a);pt=th_tgt-a*np.dot(th_tgt,a)
        ang=np.arctan2(np.dot(np.cross(pc,pt),a),np.dot(pc,pt))
        for b,fr in ((f'lowerarm01.{side}',.35),(f'lowerarm02.{side}',.65)):
            par=B[b]['parent'];Rp=glob(par)[0];R[b]=Rp.T@axis_rot(a,ang*fr)@Rp@R[b]
        aim(f'upperleg01.{side}',head[f'upperleg01.{side}'],head[f'lowerleg01.{side}'],t['kn']-t['hip'])
        aim(f'lowerleg01.{side}',head[f'lowerleg01.{side}'],head[f'foot.{side}'],t['an']-t['kn'])
    # ---- skinning ----
    Rs=[];ts=[]
    for b in names:Rg,t=glob(b);Rs.append(Rg);ts.append(t)
    Rs=np.array(Rs);ts=np.array(ts)
    Vp=np.zeros_like(V);Wd=Wm.toarray() if len(V)*len(names)<6e6 else None
    for j in range(len(names)):
        w=np.asarray(Wm[:,j].todense()).ravel();m=w>0
        if m.any():Vp[m]+=w[m,None]*(V[m]@Rs[j].T+ts[j])
    none=np.asarray(Wm.sum(1)).ravel()<.5;Vp[none]=V[none]
    # ---- escala y posición por centros articulares (Umeyama con escala) ----
    src=[];dst=[]
    for side in 'LR':
        t=T[side]
        for mb,key in ((f'upperarm01.{side}','sh'),(f'lowerarm01.{side}','el'),(f'wrist.{side}','wr'),(f'upperleg01.{side}','hip'),(f'lowerleg01.{side}','kn'),(f'foot.{side}','an')):
            src.append(P(mb,head[mb]));dst.append(t[key])
    src=np.array(src);dst=np.array(dst);ms,md=src.mean(0),dst.mean(0);A=(dst-md).T@(src-ms)
    U,Sg,Vt=np.linalg.svd(A);D=np.eye(3);D[2,2]=np.sign(np.linalg.det(U@Vt));Rr=U@D@Vt
    sc=(Sg*np.diag(D)).sum()/((src-ms)**2).sum()
    Vp=(Vp-ms)@Rr.T*sc+md
    print('  escala',round(sc,3),'error articular (cm)',np.round(np.linalg.norm(((src-ms)@Rr.T*sc+md)-dst,axis=1)*100,1))
    # ---- malla del cuerpo ----
    body=[f for f,g in zip(F,G) if g=='body'];eyes=[f for f,g in zip(F,G) if g in('helper-l-eye','helper-r-eye')]
    used=np.unique(np.concatenate(body+eyes));remap=-np.ones(len(V),int);remap[used]=np.arange(len(used))
    Q=np.array([remap[f] for f in body]);E=np.array([remap[f] for f in eyes]);X=Vp[used].copy()
    bodyv=np.unique(Q)
    # ---- ajuste no rígido hacia la piel real ----
    skin=real(r'^Skin$');skin=max(skin.split(only_watertight=False),key=lambda m:len(m.faces))
    sv=skin.vertices;sn=skin.vertex_normals;r=sv.copy();r[:,1]=0
    if (np.einsum('ij,ij->i',sn,sv-sv.mean(0))>0).mean()<.5:sn=-sn
    pq=trimesh.proximity.ProximityQuery(skin)
    # vecinos (grafo de la malla) para suavizar el campo de desplazamiento
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);e=np.concatenate([e,e[:,::-1]])
    n=len(X);Lm=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)).tocsr();Lm.data[:]=1
    deg=np.asarray(Lm.sum(1)).ravel();deg[deg==0]=1;Lm=diags(1/deg)@Lm
    tri=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
    # zonas que se dejan con la forma de MakeHuman (cara, manos, pies, genitales del modelo real)
    X0=X.copy()
    # cabeza, manos y pies conservan la forma de MakeHuman: solo se trasladan con el resto del miembro
    def desc(r):
        out={r};ch=True
        while ch:
            ch=False
            for b in names:
                if B[b]['parent'] in out and b not in out:out.add(b);ch=True
        return out
    keep=set().union(*[desc(r) for r in ['head','wrist.L','wrist.R','foot.L','foot.R']])
    kcol=[bi[b] for b in keep];mk=np.asarray(Wm[:,kcol].sum(1)).ravel()[used]
    mk=np.clip(mk,0,1)
    for it,(sm,k) in enumerate([(60,.7),(40,.7),(25,.6),(15,.6),(8,.5),(4,.5)]):
        mesh=trimesh.Trimesh(X,tri,process=False);nX=mesh.vertex_normals
        c,dist,fid=pq.on_surface(X[bodyv]);fn=skin.face_normals[fid]
        if (np.einsum('ij,ij->i',fn,skin.triangles_center[fid]-sv.mean(0))>0).mean()<.5:fn=-fn
        ok=(np.einsum('ij,ij->i',fn,nX[bodyv])>.3)&(dist<.06)&(mk[bodyv]<.5)
        D=np.zeros_like(X);wv=np.zeros(n);D[bodyv[ok]]=c[ok]-X[bodyv[ok]];wv[bodyv[ok]]=1
        for _ in range(sm):D=Lm@D;wv=Lm@wv
        D=D/np.maximum(wv,1e-3)[:,None]*np.clip(wv,0,1)[:,None]**.5
        Dh=D.copy()
        for _ in range(150):Dh=Lm@Dh
        X=X+k*(D*(1-mk)[:,None]+Dh*mk[:,None]);print(f'  ajuste {it}: dist media {dist[ok].mean()*1000:.1f} mm, ok {ok.mean():.2f}')
    # los ojos siguen a los párpados: desplazamiento medio de los vértices del cuerpo más cercanos
    ev=np.unique(E);kd=cKDTree(X0[bodyv]);_,nb=kd.query(X0[ev],k=24);X[ev]+=(X-X0)[bodyv][nb].mean(1)
    np.savez_compressed('/tmp/cuerpo_mh.npz',V=X,Q=Q,E=E)
    print('  cuerpo',len(X),'vértices ->/tmp/cuerpo_mh.npz')
if __name__=='__main__':build()
