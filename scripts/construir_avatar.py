# Avatar de la tienda (vista previa): cuerpo de MakeHuman (CC0) con proporciones de animación
# (cabeza y ojos algo más grandes, rasgos suaves, leve sonrisa), en pose relajada, y ropa médica
# construida como "envolventes" del propio cuerpo (secciones convexas infladas a lo largo del tronco y de los huesos).
# Uso: python scripts/construir_avatar.py   (MH=/tmp/mh, MPFB=/tmp/mpfb)  -> avatar.json
import os,sys,json,gzip,numpy as np
from scipy.sparse import coo_matrix,diags
from scipy.spatial import cKDTree
MH=os.environ.get('MH','/tmp/mh')+'/makehuman/data/'
TG=os.environ.get('MPFB','/tmp/mpfb')+'/src/mpfb/data/targets/'

def load_obj():
    V=[];F=[];G=[];g=None
    for l in open(MH+'3dobjs/base.obj'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):F.append([int(x.split('/')[0])-1 for x in l.split()[1:]]);G.append(g)
    return np.array(V),F,G
def target(V,name,w):
    if w==0:return
    p=TG+name+('' if name.endswith('.gz') else '.target.gz')
    for l in gzip.open(p,'rt'):
        if l[0]=='#' or not l.strip():continue
        q=l.split();V[int(q[0])]+=w*np.array([float(x) for x in q[1:4]])
def both(V,name,w):
    for s in 'lr':target(V,name.replace('*',s),w)
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=np.dot(a,b)
    if np.linalg.norm(v)<1e-9:return np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K*(1/(1+c))
def axis_rot(ax,t):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K

def cuerpo(sexo,extra=()):
    V,F,G=load_obj()
    s='male' if sexo=='m' else 'female'
    # joven (un poco menor que 25 años: mezcla con la forma de niño), mezcla de las tres etnias
    for e in ['african','asian','caucasian']:
        target(V,f'macrodetails/{e}-{s}-young',.86/3);target(V,f'macrodetails/{e}-{s}-child',.14/3)
    target(V,f'macrodetails/universal-{s}-young-averagemuscle-averageweight',.86)
    target(V,f'macrodetails/universal-{s}-child-averagemuscle-averageweight',.14)
    target(V,f'macrodetails/proportions/{s}-young-averagemuscle-averageweight-idealproportions',.6)
    target(V,f'macrodetails/height/{s}-young-averagemuscle-averageweight-maxheight',.25)
    if sexo=='f':target(V,'breast/female-young-averagemuscle-averageweight-averagecup-averagefirmness',.0)
    # estilo de animación
    for k,w in [('head/head-scale-vert-incr',.55),('head/head-scale-horiz-incr',.5),('head/head-scale-depth-incr',.35),('head/head-round',.25),
                ('nose/nose-scale-horiz-decr',.35),('nose/nose-scale-vert-decr',.25),('nose/nose-point-up',.3),('nose/nose-volume-decr',.3),
                ('mouth/mouth-scale-horiz-decr',.15),('chin/chin-width-decr',.15 if sexo=='m' else .35),('chin/chin-prominent-decr',.2),
                ('neck/neck-scale-horiz-decr',.15 if sexo=='m' else .35)]:target(V,k,w)
    for k,w in [('eyes/*-eye-scale-incr',1.0),('eyes/*-eye-height1-incr',.45),('eyes/*-eye-height2-incr',.75),('eyes/*-eye-height3-incr',.45),('cheek/*-cheek-volume-incr',.25),('cheek/*-cheek-bones-decr',.2)]:both(V,k,w)
    for k,w in extra:target(V,k,w)
    for k,w in [('expression/units/caucasian/eye-left-opened-up',.5),('expression/units/caucasian/eye-right-opened-up',.5),('expression/units/caucasian/mouth-corner-puller',.42),('expression/units/caucasian/eyebrows-left-inner-up',.12),('expression/units/caucasian/eyebrows-right-inner-up',.12)]:target(V,k,w)
    V=V*.1
    # ---- pose relajada con el esqueleto de MakeHuman ----
    sk=json.load(open(MH+'rigs/default.mhskel'));B=sk['bones'];J={k:V[v].mean(0) for k,v in sk['joints'].items()}
    head={b:J[B[b]['head']] for b in B};tail={b:J[B[b]['tail']] for b in B}
    W=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
    names=list(B);bi={b:i for i,b in enumerate(names)}
    rows=[];cols=[];vals=[]
    for b,l in W.items():
        for v,w in l:rows.append(v);cols.append(bi[b]);vals.append(w)
    Wm=coo_matrix((vals,(rows,cols)),shape=(len(V),len(names))).tocsr()
    sm=np.asarray(Wm.sum(1)).ravel();sm[sm==0]=1;Wm=diags(1/sm)@Wm
    R={b:np.eye(3) for b in names}
    def glob(b):
        if B[b]['parent'] is None:Rp=np.eye(3);tp=np.zeros(3)
        else:Rp,tp=glob(B[b]['parent'])
        Rg=Rp@R[b];h=head[b];return Rg,Rp@h+tp-Rg@h
    def P(b,p):Rg,t=glob(b);return Rg@p+t
    def aim(b,a_rest,b_rest,tgt):
        par=B[b]['parent'];Rp=glob(par)[0] if par else np.eye(3)
        Rg,t=glob(b);cur=Rg@(b_rest-a_rest);Rw=rot(cur,tgt);R[b]=Rp.T@Rw@Rp@R[b]
    def spin(b,ax,ang):
        par=B[b]['parent'];Rp=glob(par)[0];R[b]=Rp.T@axis_rot(ax,ang)@Rp@R[b]
    for side,sx in (('L',1),('R',-1)):
        aim(f'upperarm01.{side}',head[f'upperarm01.{side}'],head[f'lowerarm01.{side}'],np.array([sx*.2,-1,.02]))
        aim(f'lowerarm01.{side}',head[f'lowerarm01.{side}'],head[f'wrist.{side}'],np.array([sx*.12,-1,.22]))
        aim(f'wrist.{side}',head[f'wrist.{side}'],tail[f'metacarpal3.{side}'],np.array([sx*.08,-1,.1]))
        # palma hacia el muslo: el pulgar adelante
        el=P(f'lowerarm01.{side}',head[f'lowerarm01.{side}']);wr=P(f'wrist.{side}',head[f'wrist.{side}']);a=wr-el;a/=np.linalg.norm(a)
        th=P(f'metacarpal1.{side}',tail[f'metacarpal1.{side}'])-wr;th-=a*np.dot(th,a)
        tg=np.array([0,0,1.]);tg-=a*np.dot(tg,a)
        ang=np.arctan2(np.dot(np.cross(th,tg),a),np.dot(th,tg))
        for b,fr in ((f'lowerarm01.{side}',.35),(f'lowerarm02.{side}',.65)):spin(b,a,ang*fr)
        # dedos algo flexionados (mano relajada)
        for f in range(2,6):
            for k,ang2 in ((1,.25),(2,.35),(3,.3)):
                b=f'finger{f}-{k}.{side}';Rg,_=glob(b);d=Rg@(tail[b]-head[b]);
                pal=P(f'metacarpal1.{side}',tail[f'metacarpal1.{side}'])-P(f'wrist.{side}',head[f'wrist.{side}'])
                ax=np.cross(d,pal);ax/=np.linalg.norm(ax)+1e-9;spin(b,-ax*sx*0+ax,ang2)
    Rs=[];ts=[]
    for b in names:Rg,t=glob(b);Rs.append(Rg);ts.append(t)
    Vp=np.zeros_like(V)
    for j in range(len(names)):
        w=np.asarray(Wm[:,j].todense()).ravel();m=w>0
        if m.any():Vp[m]+=w[m,None]*(V[m]@np.array(Rs[j]).T+ts[j])
    none=np.asarray(Wm.sum(1)).ravel()<.5;Vp[none]=V[none]
    Jp={b:P(b,head[b]) for b in names};Jt={b:P(b,tail[b]) for b in names}
    # cabeza un poco más grande (proporción de animación), con transición suave por el cuello
    def desc(r):
        out={r};ch=True
        while ch:
            ch=False
            for b in names:
                if B[b]['parent'] in out and b not in out:out.add(b);ch=True
        return out
    hb=desc('head');wH=np.asarray(Wm[:,[bi[b] for b in hb]].sum(1)).ravel()
    H0=Jp['head'];k=1.09 if sexo=='m' else 1.11
    Vp=H0+(Vp-H0)*(1+(k-1)*wH)[:,None]
    for b in hb:Jp[b]=H0+(Jp[b]-H0)*k;Jt[b]=H0+(Jt[b]-H0)*k
    y0=Vp[np.array([i for f,g in zip(F,G) if g=='body' for i in f]),1].min()
    Vp[:,1]-=y0
    for d in (Jp,Jt):
        for b in d:d[b]=d[b]-np.array([0,y0,0])
    dom=np.asarray(Wm.argmax(1)).ravel()
    return dict(V=Vp,F=F,G=G,J=Jp,Jt=Jt,names=names,dom=dom,W=Wm)

from scipy.spatial import ConvexHull
from scipy.ndimage import gaussian_filter1d
def _ray_hull(c,poly,ang):
    # distancia del centro c al borde del polígono convexo poly (N,2) en las direcciones ang (dir = (sin a, cos a))
    d=np.stack([np.sin(ang),np.cos(ang)],1);A=poly;Bq=np.roll(poly,-1,0);r=np.full(len(ang),np.nan)
    for i in range(len(A)):
        e=Bq[i]-A[i];w=A[i]-c
        den=d[:,0]*(-e[1])-d[:,1]*(-e[0])
        with np.errstate(divide='ignore',invalid='ignore'):
            t=(w[0]*(-e[1])-w[1]*(-e[0]))/den;u=(d[:,0]*w[1]-d[:,1]*w[0])/den
        ok=(np.abs(den)>1e-12)&(t>0)&(u>=-1e-9)&(u<=1+1e-9);r=np.where(ok&(np.isnan(r)|(t<r)),t,r)
    return r
def loft(P,axis,u,v,s_lo,s_hi,ease=0.,na=72,band=.012,step=.005,cols=None,ns=60,sm_s=1.5,sm_t=1.2,mono=None,csig=6,flare=None,rmin=None,mono_f=.995):
    """Envolvente por secciones a lo largo de axis. P: puntos (N,3). Devuelve (V,T,meta).
    cols: lista de (theta, s_lo, s_hi) por columna (sin cerrar el anillo) o None = anillo completo.
    ease: número o función (s,theta)->m. mono: s debajo del cual el radio no puede achicarse (pantalón recto)."""
    axis=np.asarray(axis,float);u=np.asarray(u,float);v=np.asarray(v,float)
    sp=P@axis;pu=P@u;pv=P@v
    S=np.arange(min(s_lo,s_hi)-.02,max(s_lo,s_hi)+.02+1e-9,step);th=np.linspace(-np.pi,np.pi,na*2,endpoint=False)
    C=np.full((len(S),2),np.nan);Rr=np.full((len(S),len(th)),np.nan);polys=[None]*len(S)
    for i,s0 in enumerate(S):
        m=np.abs(sp-s0)<band
        if m.sum()<4:continue
        q=np.stack([pu[m],pv[m]],1)
        try:h=ConvexHull(q)
        except Exception:continue
        poly=q[h.vertices];polys[i]=poly
        x,y=poly[:,0],poly[:,1];cr=x*np.roll(y,-1)-np.roll(x,-1)*y;A=cr.sum()/2
        C[i]=[((x+np.roll(x,-1))*cr).sum()/(6*A),((y+np.roll(y,-1))*cr).sum()/(6*A)] if abs(A)>1e-9 else q.mean(0)
    ok=~np.isnan(C[:,0])
    if ok.sum()<2:raise ValueError('loft vacío')
    for k in range(2):C[:,k]=np.interp(S,S[ok],C[ok,k])
    C=np.stack([gaussian_filter1d(C[:,k],csig,mode='nearest') for k in range(2)],1)
    for i in range(len(S)):
        if polys[i] is not None:Rr[i]=_ray_hull(C[i],polys[i],th)
    for j in range(len(th)):
        g=~np.isnan(Rr[:,j])
        Rr[:,j]=np.interp(S,S[g],Rr[g,j]) if g.any() else 0
    Rr=np.nan_to_num(Rr)
    E=ease(S[:,None],th[None,:]) if callable(ease) else np.full(Rr.shape,float(ease))
    Rr=Rr+E
    if rmin is not None:Rr=np.maximum(Rr,rmin(S[:,None],th[None,:]))
    Rr=gaussian_filter1d(Rr,sm_t*2,axis=1,mode='wrap');Rr=gaussian_filter1d(Rr,sm_s/step*.005,axis=0,mode='nearest')
    if mono is not None:
        # hacia abajo (s decreciente) el radio no disminuye
        idx=np.argsort(-S)
        for a,b in zip(idx[:-1],idx[1:]):
            if S[b]<mono:Rr[b]=np.maximum(Rr[b],Rr[a]*mono_f)
    if cols is None:
        tc=np.linspace(-np.pi,np.pi,na,endpoint=False);cols=[(t,s_lo,s_hi) for t in tc];wrap=True
    else:wrap=False
    V=[];
    for (t,a,b) in cols:
        ss=np.linspace(a,b,ns)
        jt=(t+np.pi)/(2*np.pi)*len(th);j0=int(np.floor(jt))%len(th);j1=(j0+1)%len(th);f=jt-np.floor(jt)
        rc=np.interp(ss,S,Rr[:,j0])*(1-f)+np.interp(ss,S,Rr[:,j1])*f
        cu=np.interp(ss,S,C[:,0]);cv=np.interp(ss,S,C[:,1])
        V.append(ss[:,None]*axis+(cu+rc*np.sin(t))[:,None]*u+(cv+rc*np.cos(t))[:,None]*v)
    V=np.array(V)  # (ncols, ns, 3)
    nc=len(cols);T=[]
    for i in range(nc if wrap else nc-1):
        i2=(i+1)%nc
        for k in range(ns-1):
            a=i*ns+k;b=i2*ns+k;T+=[[a,b,a+1],[b,b+1,a+1]]
    T=np.array(T)
    meta=dict(nc=nc,ns=ns,wrap=wrap)
    return V.reshape(-1,3),T,meta
def orient_out(V,T,center_fn):
    # caras hacia afuera (respecto de un eje)
    tri=V[T];n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);c=tri.mean(1)
    if (np.einsum('ij,ij->i',n,c-center_fn(c))<0).mean()>.5:T=T[:,::-1]
    return T
def ring_lines(V,meta):
    nc,ns=meta['nc'],meta['ns'];G=V.reshape(nc,ns,3)
    out={'lo':G[:,0],'hi':G[:,-1]}
    if not meta['wrap']:out['izq']=G[0];out['der']=G[-1]
    return out

def malla_cuerpo(c):
    F,G,V=c['F'],c['G'],c['V']
    body=[f for f,g in zip(F,G) if g=='body']
    used=np.unique(np.concatenate(body));remap=-np.ones(len(V),int);remap[used]=np.arange(len(used))
    Q=np.array([remap[f] for f in body]);tri=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
    return V[used],tri,used

def obj_out(path,parts):
    with open(path,'w') as o:
        off=1
        for nm,(V,T) in parts.items():
            o.write(f'o {nm}\n')
            for v in V:o.write('v %.5f %.5f %.5f\n'%tuple(v))
            for t in T:o.write('f %d %d %d\n'%tuple(t+off))
            off+=len(V)

X3=np.array([1.,0,0]);Y3=np.array([0,1.,0]);Z3=np.array([0,0,1.])
def sstep(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ropa(c,sexo):
    V,_,used=malla_cuerpo(c);names=c['names'];dom=c['dom'][used];J=c['J'];Jt=c['Jt']
    bn=np.array(names)[dom]
    def has(*pre):return np.array([any(x.startswith(p) for p in pre) for x in bn])
    torso=has('spine','pelvis','clavicle','breast','neck01','special')
    arm=has('shoulder01','upperarm','lowerarm')
    hand=has('wrist','finger','metacarpal')
    leg=has('upperleg','lowerleg');foot=has('foot','toe')
    y_sh=(J['upperarm01.L'][1]+J['upperarm01.R'][1])/2;y_ap=y_sh-.065
    y_nb=J['neck01'][1]+.01
    y_hip=J['upperleg01.L'][1];y_wr=J['wrist.L'][1];y_el=J['lowerarm01.L'][1]
    y_kn=J['lowerleg01.L'][1];y_an=J['foot.L'][1]
    mid=np.abs(V[:,0])<.012;y_cr=V[mid&(V[:,1]<y_hip+.05)&(V[:,1]>y_hip-.25),1].min()
    y_ch=J['breast.L'][1]*0+ (Jt['breast.L'][1])
    y_wa=y_hip+.10
    G={};K=dict(y_sh=y_sh,y_nb=y_nb,y_hip=y_hip,y_cr=y_cr,y_kn=y_kn,y_an=y_an,y_wr=y_wr,y_el=y_el,y_ch=y_ch,y_wa=y_wa)
    up=torso|(arm&(V[:,1]>y_ap))
    def ax_y(cc):return np.stack([np.zeros(len(cc)),cc[:,1],np.zeros(len(cc))],1)*0+np.array([0,1,0])*cc[:,1:2]
    # ---- filipina: tronco con cuello en V, hasta la cadera ----
    def neck_hi(t,vd=.095,vw=.62,base=y_nb):
        a=np.abs(t);return base+.012*np.cos(t-np.pi)*0-.004*np.cos(t)-(vd*np.clip(1-a/vw,0,1)**1.1)
    tc=np.linspace(-np.pi,np.pi,96,endpoint=False)
    def easeF(S,T):return .010+.016*sstep(y_ch,y_hip,y_ch-(S-y_hip)*0-(S))*0+.018*sstep(y_ch,y_wa,S)*0+.022*np.clip((y_ch-S)/(y_ch-y_hip),0,1)**1.2
    Pt=V[up|(leg&(V[:,1]>y_cr-.03))];
    # varón: corte recto (sin cintura ni vuelo)
    hemF=y_cr-.01 if sexo=='f' else y_cr-.015   # más arriba asoma la piel de la entrepierna entre las perneras
    def easeM(S,T):return .012+.006*sstep(y_ch,y_hip,S)
    kwF=dict(ease=easeF) if sexo=='f' else dict(ease=easeM,mono=y_ch-.03,mono_f=.9993)
    Vf,Tf,mf=loft(Pt,Y3,X3,Z3,hemF,y_nb,cols=[(t,hemF,neck_hi(t)) for t in tc],ns=80,band=.022,sm_s=2.5,**kwF)
    G['filipina']=(Vf,Tf,mf)
    # mangas cortas
    for sd,sx in (('L',1),('R',-1)):
        Pa=V[arm&(np.sign(V[:,0])==sx)]
        G['manga_c_'+sd]=loft(Pa,Y3,X3,Z3,y_sh-.15,y_sh-.035,ease=lambda S,T:.007+.006*sstep(y_sh-.04,y_sh-.085,S),ns=24,band=.015,csig=3)
        G['manga_l_'+sd]=loft(Pa,Y3,X3,Z3,y_wr-.012,y_sh+.035,ease=lambda S,T:.02+.008*sstep(y_el,y_wr,S),ns=70,band=.015,csig=4,sm_s=4,sm_t=2)
    # ---- pantalón: cada pierna desde la cintura hasta el tobillo ----
    for sd,sx in (('L',1),('R',-1)):
        m=(V[:,0]*sx>-.004)&(torso|leg)&(V[:,1]<y_wa+.06)&(V[:,1]>y_an+.015)
        G['pantalon_'+sd]=loft(V[m],Y3,X3,Z3,y_an+.035,y_wa+.035,ease=lambda S,T:.010+.012*sstep(y_cr,y_kn,S)+.006*sstep(y_kn,y_an,S),ns=110,band=.024,mono=y_kn+.05,csig=8,sm_s=3,sm_t=2)
    # ---- bata: tronco + piernas hasta encima de la rodilla, abierta adelante ----
    yb=y_kn+.07
    Pc=V[up|((leg|torso)&(V[:,1]<y_hip+.02))]
    g=.16;vw=1.0;yV=y_ch-.03
    def coat_hi(t):
        a=np.abs(t);return np.where(a<vw,y_nb-.02-(y_nb-.02-yV)*np.clip(1-(a-g)/(vw-g),0,1),y_nb+.006)
    tcc=np.concatenate([np.linspace(g,np.pi,48),np.linspace(-np.pi,-g,48)[1:]])
    def easeC(S,T):return easeF(S,T)+.014+.012*sstep(y_hip,yb,S)
    def rminC(S,T):return 0*S
    Vc,Tc,mc=loft(Pc,Y3,X3,Z3,yb,y_nb+.006,ease=easeC,cols=[(t,yb,coat_hi(t)) for t in tcc],ns=110,band=.024,csig=10,sm_s=3)
    G['bata']=(Vc,Tc,mc)
    def edge_y(t):return y_nb-.02-(y_nb-.02-yV)*np.clip(1-(t-g)/(vw-g),0,1)
    # solapas: franja doblada hacia afuera a lo largo del borde abierto
    for sd,sgn in (('L',1),('R',-1)):
        cl=[]
        for t in np.linspace(g,vw+.34,26):
            hi=edge_y(min(t,vw)) if t<=vw else y_nb-.02
            lo=max(yV,edge_y(t-.34)) if t-.34>g else yV
            lo=min(lo,hi-.003);cl.append((sgn*t,lo,hi))
        if sgn<0:cl=cl[::-1]
        G['solapa_'+sd]=loft(Pc,Y3,X3,Z3,yV,y_nb,ease=lambda S,T:easeC(S,T)+.006,cols=cl,ns=16,band=.024,csig=10,sm_s=3)
    # cuello de la bata (alrededor de la nuca)
    Pn=V[torso|has('neck')]
    tcol=np.concatenate([np.linspace(vw-.15,np.pi,20),np.linspace(-np.pi,-(vw-.15),20)[1:]])
    G['cuello_bata']=loft(Pn,Y3,X3,Z3,y_nb-.012,y_nb+.026,ease=lambda S,T:.02+.045*sstep(y_nb-.005,y_nb+.026,S)**1.5,cols=[(t,y_nb-.012,y_nb+.026-.012*np.cos(t)**2) for t in tcol],ns=10,band=.015,csig=4)
    # camisa (cuello cerrado) y su cuello
    hemK=y_wa+.012   # la camisa va metida en el pantalón (con correa), no larga como túnica
    Vk,Tk,mk=loft(Pt,Y3,X3,Z3,hemK,y_nb,cols=[(t,hemK,y_nb+.004-.012*np.cos(t)**8*(np.abs(t)<1)) for t in tc],ns=60,band=.022,sm_s=2.5,**kwF)
    G['camisa']=(Vk,Tk,mk)
    G['cuello_camisa']=loft(Pn,Y3,X3,Z3,y_nb-.005,y_nb+.03,ease=lambda S,T:.012+.012*sstep(y_nb,y_nb+.03,S),cols=[(t,y_nb-.005,y_nb+.03-.01*np.cos(t)**2) for t in np.linspace(-np.pi+.08,np.pi-.08,60)[np.abs(np.linspace(-np.pi+.08,np.pi-.08,60))>.12]],ns=8,band=.015,csig=4)
    # falda (hasta encima de la rodilla)
    Pk=V[(leg|torso)&(V[:,1]<y_wa+.03)&(V[:,1]>y_kn)]
    G['falda']=loft(Pk,Y3,X3,Z3,y_kn+.08,y_wa,ease=lambda S,T:.014+.03*sstep(y_hip,y_kn,S),ns=50,band=.024,csig=8,sm_s=3)
    # mascarilla bajada al cuello
    G['mascarilla']=loft(Pn,Y3,X3,Z3,y_nb+.025,y_nb+.085,ease=.016,cols=[(t,y_nb+.025,y_nb+.085) for t in np.linspace(-1.35,1.35,40)],ns=8,band=.015,csig=3)
    # ---- zapatos ----
    for sd,sx in (('L',1),('R',-1)):
        m=(foot|(leg&(V[:,1]<y_an+.03)))&(np.sign(V[:,0])==sx)
        Pf=V[m];z0,z1=Pf[:,2].min(),Pf[:,2].max()
        Vs,Ts,ms=loft(Pf,Z3,X3,Y3,z0-.008,z1+.012,ease=.007,ns=50,band=.01,step=.004,csig=5)
        Vs[:,1]=np.maximum(Vs[:,1],-.004);
        G['zapato_'+sd]=(Vs,Ts,ms)
    return G,K,V

import trimesh
def _norm(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
class Piel:
    def __init__(s,V,T):
        s.V=V;s.T=T;s.m=trimesh.Trimesh(V,T,process=False);s.N=s.m.vertex_normals;s.kd=cKDTree(V)
    def push(s,p,marg,k=6):
        d,i=s.kd.query(p,k=k);w=1/(d+1e-4);w/=w.sum(-1,keepdims=True)
        q=(s.V[i]*w[...,None]).sum(-2);n=_norm((s.N[i]*w[...,None]).sum(-2))
        h=((p-q)*n).sum(-1);f=np.maximum(marg-h,0);return p+n*f[...,None],n
def cabeza_info(c,V):
    J=c['J'];eL,eR=J['eye.L'],J['eye.R'];ey=(eL[1]+eR[1])/2
    H=np.array([0,ey+.005,(eL[2]+eR[2])/2-.085])
    return dict(y_nb=J['neck01'][1]+.01,H=H,ey=ey,ez=eL[2],ex=eL[0],y_jaw=c['Jt']['jaw'][1],y_sh=(J['upperarm01.L'][1]+J['upperarm01.R'][1])/2)
def angs(P,H):
    d=P-H;r=np.linalg.norm(d,axis=-1);th=np.arctan2(d[...,0],d[...,2]);ph=np.arcsin(np.clip(d[...,1]/np.maximum(r,1e-9),-1,1));return th,ph,r
def hairline(th,style):
    a=np.abs(np.degrees(th))
    if style=='bob' or style=='largo':xp,fp=[0,40,70,100,135,180],[30,24,16,10,-14,-38]
    elif style=='mono':xp,fp=[0,40,70,100,135,180],[30,24,16,8,-12,-36]
    else:xp,fp=[0,35,60,95,130,180],[33,26,18,13,-6,-34]
    return np.radians(np.interp(a,xp,fp))
def poisson(P,sp,seed=0):
    rng=np.random.default_rng(seed);idx=rng.permutation(len(P));kd=None;keep=[]
    pts=[]
    for i in idx:
        if pts:
            d=np.linalg.norm(np.array(pts)-P[i],axis=1).min()
            if d<sp:continue
        pts.append(P[i]);keep.append(i)
    return np.array(keep)
def lock_mesh(C,W,Hh,Nrm,tip=True):
    # C: (n,3) eje; W,Hh: semiancho y semigrosor; Nrm: (n,3) normal "hacia afuera" (aplana el mechón contra la cabeza)
    n=len(C);Tg=np.gradient(C,axis=0);Tg=_norm(Tg);Bn=_norm(np.cross(Nrm,Tg));Nn=_norm(np.cross(Tg,Bn))
    K=8;a=np.linspace(0,2*np.pi,K,endpoint=False)
    ca,sa=np.cos(a),np.sin(a)
    # lente: más grueso al centro, borde fino
    P=C[:,None,:]+Bn[:,None,:]*(W[:,None]*ca)[...,None]+Nn[:,None,:]*(Hh[:,None]*sa*(.55+.45*np.abs(sa)))[...,None]
    V=P.reshape(-1,3);T=[]
    for i in range(n-1):
        for k in range(K):
            a0=i*K+k;a1=i*K+(k+1)%K;b0=a0+K;b1=a1+K;T+=[[a0,a1,b0],[a1,b1,b0]]
    tpar=np.repeat(np.linspace(0,1,n),K)
    # tapas
    V=np.vstack([V,C[0],C[-1]]);c0=len(V)-2;c1=len(V)-1
    for k in range(K):T+=[[c0,(k+1)%K,k],[c1,(n-1)*K+k,(n-1)*K+(k+1)%K]]
    tpar=np.concatenate([tpar,[0,1]])
    return V,np.array(T),tpar
def cabello(c,V,T,style,seed=1):
    info=cabeza_info(c,V);H=info['H'];sk=Piel(V,T);rng=np.random.default_rng(seed)
    names=c['names'];_,_,used=malla_cuerpo(c);bn=np.array(names)[c['dom'][used]]
    hb=np.array([b in('head',) or b.startswith(('temporalis','special0','levator','oculi','orbicularis')) for b in bn])
    th,ph,r=angs(V,H);scalp=hb&(ph>hairline(th,style))&(V[:,1]>info['ey']-.12)
    S=V[scalp];Ns=sk.N[scalp]
    if (np.einsum('ij,ij->i',Ns,S-H)<0).mean()>.5:sk.N=-sk.N;Ns=-Ns
    # casquete (capa base del cabello) = cuero cabelludo inflado
    capF=[];vi=np.where(scalp)[0];inv=-np.ones(len(V),int);inv[vi]=np.arange(len(vi))
    for t in T:
        if scalp[t].all():capF.append(inv[t])
    capF=np.array(capF);capV=S+Ns*.004
    out=[(capV,capF,np.zeros(len(capV)))]
    sp={'corto':.0135,'peinado':.0135,'bob':.0115,'largo':.0115,'mono':.014}[style]
    roots=poisson(S,sp,seed);
    yj=info['y_jaw'];ey=info['ey'];ysh=info['y_sh']
    W=H+np.array([0,1,0])*.0+np.array([0,np.sin(np.radians(55)),np.cos(np.radians(55))*-1])*.11  # remolino
    B=H+np.array([0,np.sin(np.radians(38)),-np.cos(np.radians(38))])*.125                          # moño
    for ri in roots:
        p0=S[ri];n0=Ns[ri];t0,f0,_=angs(p0,H);deg=np.degrees(t0);fdeg=np.degrees(f0)
        front=abs(deg)<60 and fdeg>12;top=fdeg>35;side=not front and abs(deg)<130
        if style in('corto','peinado'):
            L=(.095 if front else .085 if top else .05 if side else .055)*rng.uniform(.85,1.15)
            vol=(.02 if top or front else .011)*rng.uniform(.6,1.05);grav=.12 if top else .45;wid=.0155
        elif style in('bob','largo'):
            L=.45;vol=(.018 if top else .014)*rng.uniform(.55,1.05);grav=.85;wid=.021
        else:
            L=.3;vol=.006*rng.uniform(.7,1.1);grav=0;wid=.0145
        P=[p0+n0*.002];n=n0;step=.006;nseg=int(L/step)
        for i in range(nseg):
            p=P[-1];_,nn=sk.push(p[None],0);nn=nn[0]
            if style in('corto','peinado'):
                f=p-W;f=f-nn*np.dot(f,nn);f=_norm(f)
                if front or (top and abs(deg)<90):
                    sw=np.array([1.,0,0]) if style=='corto' else np.array([1,.25,0]);f=_norm(f+ (.7 if style=='corto' else .5)*(sw-nn*np.dot(sw,nn)))
                if style=='peinado' and front:f=_norm(f+np.array([0,.6,0]))
            elif style in('bob','largo'):
                part=np.radians(20)
                tt,_,_=angs(p,H);side_s=np.sign(np.sin(tt-part)) if abs(tt-part)>1e-3 else 1
                hor=np.array([np.cos(tt),0,-np.sin(tt)])*side_s
                f=hor-nn*np.dot(hor,nn);f=_norm(f)
                bang=abs(deg)<48 and fdeg>14
                if bang and style=='bob':f=_norm(np.array([0,-1,.5]))
                elif bang:f=_norm(np.array([.9 if deg<20 else -.2,-.6,.4]))
            else:
                f=B-p;f=f-nn*np.dot(f,nn);f=_norm(f)
                if np.linalg.norm(B-p)<.03:break
            g=np.array([0,-1.,0]);d=_norm(f*(1-grav*min(1,i*step/.06))+g*grav*min(1,i*step/.06))
            if style in('bob','largo') and p[1]<ey-.06:
                rad=np.array([p[0],0,p[2]-H[2]]);d=_norm(d+.35*_norm(rad)*(1 if style=='largo' else .5))
            d=_norm(d+rng.normal(0,.05 if style in('corto','peinado','mono') else .025,3))
            q=p+d*step;pr=min(1,(i+1)*step/.02)
            marg=.002+vol*pr*(1-.55*(i/nseg)**2)+(.03*sstep(info['y_nb']+.02,info['y_nb']-.03,p[1]) if style=='largo' else 0)
            q,_=sk.push(q[None],marg);q=q[0]
            P.append(q)
            if style in('bob','largo'):
                lim=(yj-.005) if style=='bob' else ysh-.13
                if abs(deg)<48 and fdeg>14:lim=ey+(.03 if style=='bob' else .015)
                if q[1]<lim:break
        P=np.array(P)
        if len(P)<4:continue
        # suavizar el eje
        for _ in range(3):P[1:-1]=.5*P[1:-1]+.25*(P[:-2]+P[2:])
        m=len(P);u=np.linspace(0,1,m)
        if style in('bob','largo'):
            Wd=wid*rng.uniform(.85,1.2)*(.75+.5*np.sin(np.pi*np.minimum(u,.8)/1.6))*(1-sstep(.8,1,u)*.85)+.0006
            if style=='bob' and len(P)>8:  # puntas hacia adentro
                k=max(3,len(P)//6);_,nb=sk.push(P[-k:],0);P[-k:]-=nb*(np.linspace(0,1,k)**2*.012)[:,None]
        else:Wd=wid*rng.uniform(.8,1.25)*(1-u**1.6)**.8+.0006
        Wd=Wd*(.35+.65*sstep(0,.07,u))
        Hd=Wd*.42
        _,Nn=sk.push(P,0);V3,T3,tp=lock_mesh(P,Wd,Hd,Nn)
        out.append((V3,T3,tp))
    if style=='mono':
        # moño: espiral de mechones alrededor de B
        ax=_norm(B-H);e1=_norm(np.cross(ax,[1,0,0]));e2=np.cross(ax,e1)
        for k in range(10):
            a0=k*2*np.pi/10;tt=np.linspace(0,2.2*np.pi,60);rr=.035*(1-.25*tt/(2.2*np.pi))*rng.uniform(.9,1.1);hgt=.012*np.sin(tt*.5+k)
            P=B[None]+ax*(.015+hgt)[:,None]+(np.cos(tt+a0)[:,None]*e1+np.sin(tt+a0)[:,None]*e2)*rr[:,None]
            Wd=np.full(len(P),.013)*(1-np.linspace(0,1,len(P))**3)+.001;Hd=Wd*.6
            V3,T3,tp=lock_mesh(P,Wd,Hd,np.tile(ax,(len(P),1)));out.append((V3,T3,tp))
    Vs=[];Ts=[];ts=[];off=0
    for v,t,tp in out:Vs.append(v);Ts.append(t+off);ts.append(tp);off+=len(v)
    return np.vstack(Vs),np.vstack(Ts),np.concatenate(ts)

def cara(c,V,T,used):
    F,G=c['F'],c['G'];Vall=c['V'];J=c['J'];sk=Piel(V,T);info=cabeza_info(c,V);H=info['H']
    out={}
    eyes=[]
    for side,g in (('L','helper-l-eye'),('R','helper-r-eye')):
        idx=np.unique([i for f,gg in zip(F,G) if gg==g for i in f]);P=Vall[idx];ce=P.mean(0);r=np.linalg.norm(P-ce,axis=1).mean()
        eyes.append(dict(c=ce,r=r))
    out['ojos']=eyes
    lids=[];brows=[];cheeks=[]
    ray=trimesh.ray.ray_triangle.RayMeshIntersector(sk.m)
    def proj(p,d=np.array([0,0,-1.])):
        o=p-d*.3;loc,ri,ti=ray.intersects_location([o],[d]);
        if len(loc)==0:return p
        return loc[np.argmin(np.linalg.norm(loc-o,axis=1))]
    for e,sx in zip(eyes,(1,-1)):
        ce=e['c'];r=e['r'];D=V-ce;dist=np.linalg.norm(D,axis=1)
        m=(dist>.95*r)&(dist<1.4*r)&(D[:,2]>.2*r);up=[];lo=[]
        for xr in np.linspace(-.92,.92,13):
            x=xr*r*sx;b=m&(np.abs(D[:,0]-x)<.003)
            if b.sum()<3:continue
            ys=np.sort(D[b,1]);g=np.diff(ys);j=np.argmax(g)
            a,bb=ys[j],ys[j+1]
            if g[j]<.08*r:a=bb=ys[np.argmin(np.abs(ys+.1*r))]
            def pt(y):
                k=np.argmin(np.abs(D[b,1]-y));return V[b][k]
            up.append(pt(bb));lo.append(pt(a))
        if sx<0:up=up[::-1];lo=lo[::-1]
        # de adentro (nariz) hacia afuera
        up=np.array(up);lo=np.array(lo)
        if abs(up[0,0])>abs(up[-1,0]):up=up[::-1];lo=lo[::-1]
        lids.append(dict(up=up,lo=lo))
        r=e['r'];tt=np.linspace(0,1,9)
        bp=[proj(np.array([sx*(e['c'][0]*.0+abs(e['c'][0])*.35+t*(abs(e['c'][0])*.75+r*1.25)),e['c'][1]+r*(1.6+.42*np.sin(np.pi*min(1,t*1.15)))-r*.35*t,e['c'][2]+.1])) for t in tt]
        brows.append(np.array(bp))
        cheeks.append(proj(np.array([e['c'][0]+sx*r*.5,e['c'][1]-r*2.1,e['c'][2]+.1])))
    out['parpado']=lids;out['ceja']=brows
    # máscaras: labios (pesos de los huesos de la boca) y rubor
    Wm=c['W'][used];names=c['names']
    ob=[i for i,b in enumerate(names) if b.startswith('oris')]
    wl=np.asarray(Wm[:,ob].sum(1)).ravel()
    mc=(J['oris01'] if 'oris01' in J else J['jaw']);lip=np.clip((wl-.45)/.35,0,1)
    d=np.min([np.linalg.norm(V-ch,axis=1) for ch in cheeks],axis=0);blush=np.exp(-(d/.02)**2)
    out['labio']=lip;out['rubor']=blush;out['H']=H;out['info']=info
    return out
def cabello2(c,V,T,style,seed=1):
    info=cabeza_info(c,V);H=info['H'];sk=Piel(V,T);rng=np.random.default_rng(seed)
    names=c['names'];_,_,used=malla_cuerpo(c);bn=np.array(names)[c['dom'][used]]
    hb=np.array([b in('head',) or b.startswith(('temporalis','special0','levator','oculi','orbicularis')) for b in bn])
    th,ph,r=angs(V,H);scalp=hb&(ph>hairline(th,style))&(V[:,1]>info['ey']-.12)
    S=V[scalp];Ns=sk.N[scalp]
    if (np.einsum('ij,ij->i',Ns,S-H)<0).mean()>.5:sk.N=-sk.N;Ns=-Ns
    # casquete (capa base del cabello) = cuero cabelludo inflado
    capF=[];vi=np.where(scalp)[0];inv=-np.ones(len(V),int);inv[vi]=np.arange(len(vi))
    for t in T:
        if scalp[t].all():capF.append(inv[t])
    capF=np.array(capF);capV=S+Ns*.004
    out=[(capV,capF,np.zeros(len(capV)))];locks=[]
    sp={'corto':.0135,'peinado':.0135,'bob':.0115,'largo':.0115,'mono':.014}[style]
    roots=poisson(S,sp,seed);
    yj=info['y_jaw'];ey=info['ey'];ysh=info['y_sh']
    W=H+np.array([0,1,0])*.0+np.array([0,np.sin(np.radians(55)),np.cos(np.radians(55))*-1])*.11  # remolino
    B=H+np.array([0,np.sin(np.radians(38)),-np.cos(np.radians(38))])*.125                          # moño
    for ri in roots:
        p0=S[ri];n0=Ns[ri];t0,f0,_=angs(p0,H);deg=np.degrees(t0);fdeg=np.degrees(f0)
        front=abs(deg)<60 and fdeg>12;top=fdeg>35;side=not front and abs(deg)<130
        if style in('corto','peinado'):
            L=(.095 if front else .085 if top else .05 if side else .055)*rng.uniform(.85,1.15)
            vol=(.02 if top or front else .011)*rng.uniform(.6,1.05);grav=.12 if top else .45;wid=.0155
        elif style in('bob','largo'):
            L=.45;vol=(.018 if top else .014)*rng.uniform(.55,1.05);grav=.85;wid=.021
        else:
            L=.3;vol=.006*rng.uniform(.7,1.1);grav=0;wid=.0145
        P=[p0+n0*.002];n=n0;step=.006;nseg=int(L/step)
        for i in range(nseg):
            p=P[-1];_,nn=sk.push(p[None],0);nn=nn[0]
            if style in('corto','peinado'):
                f=p-W;f=f-nn*np.dot(f,nn);f=_norm(f)
                if front or (top and abs(deg)<90):
                    sw=np.array([1.,0,0]) if style=='corto' else np.array([1,.25,0]);f=_norm(f+ (.7 if style=='corto' else .5)*(sw-nn*np.dot(sw,nn)))
                if style=='peinado' and front:f=_norm(f+np.array([0,.6,0]))
            elif style in('bob','largo'):
                part=np.radians(20)
                tt,_,_=angs(p,H);side_s=np.sign(np.sin(tt-part)) if abs(tt-part)>1e-3 else 1
                hor=np.array([np.cos(tt),0,-np.sin(tt)])*side_s
                f=hor-nn*np.dot(hor,nn);f=_norm(f)
                bang=abs(deg)<48 and fdeg>14
                if bang and style=='bob':f=_norm(np.array([0,-1,.5]))
                elif bang:f=_norm(np.array([.9 if deg<20 else -.2,-.6,.4]))
            else:
                f=B-p;f=f-nn*np.dot(f,nn);f=_norm(f)
                if np.linalg.norm(B-p)<.03:break
            g=np.array([0,-1.,0]);d=_norm(f*(1-grav*min(1,i*step/.06))+g*grav*min(1,i*step/.06))
            if style in('bob','largo') and p[1]<ey-.06:
                rad=np.array([p[0],0,p[2]-H[2]]);d=_norm(d+.35*_norm(rad)*(1 if style=='largo' else .5))
            d=_norm(d+rng.normal(0,.05 if style in('corto','peinado','mono') else .025,3))
            q=p+d*step;pr=min(1,(i+1)*step/.02)
            marg=.002+vol*pr*(1-.55*(i/nseg)**2)+(.03*sstep(info['y_nb']+.02,info['y_nb']-.03,p[1]) if style=='largo' else 0)
            q,_=sk.push(q[None],marg);q=q[0]
            P.append(q)
            if style in('bob','largo'):
                lim=(yj-.005) if style=='bob' else ysh-.13
                if abs(deg)<48 and fdeg>14:lim=ey+(.03 if style=='bob' else .015)
                if q[1]<lim:break
        P=np.array(P)
        if len(P)<4:continue
        # suavizar el eje
        for _ in range(3):P[1:-1]=.5*P[1:-1]+.25*(P[:-2]+P[2:])
        m=len(P);u=np.linspace(0,1,m)
        if style in('bob','largo'):
            Wd=wid*rng.uniform(.85,1.2)*(.75+.5*np.sin(np.pi*np.minimum(u,.8)/1.6))*(1-sstep(.8,1,u)*.85)+.0006
            if style=='bob' and len(P)>8:  # puntas hacia adentro
                k=max(3,len(P)//6);_,nb=sk.push(P[-k:],0);P[-k:]-=nb*(np.linspace(0,1,k)**2*.012)[:,None]
        else:Wd=wid*rng.uniform(.8,1.25)*(1-u**1.6)**.8+.0006
        Wd=Wd*(.35+.65*sstep(0,.07,u))
        Hd=Wd*.42
        _,Nn=sk.push(P,0);locks.append((P,Wd,Nn))
    if style=='mono':
        # moño: espiral de mechones alrededor de B
        ax=_norm(B-H);e1=_norm(np.cross(ax,[1,0,0]));e2=np.cross(ax,e1)
        for k in range(10):
            a0=k*2*np.pi/10;tt=np.linspace(0,2.2*np.pi,60);rr=.035*(1-.25*tt/(2.2*np.pi))*rng.uniform(.9,1.1);hgt=.012*np.sin(tt*.5+k)
            P=B[None]+ax*(.015+hgt)[:,None]+(np.cos(tt+a0)[:,None]*e1+np.sin(tt+a0)[:,None]*e2)*rr[:,None]
            Wd=np.full(len(P),.013)*(1-np.linspace(0,1,len(P))**3)+.001;Hd=Wd*.6
            locks.append((P,Wd,np.tile(ax,(len(P),1))))
    return capV,capF,locks

import base64
def b64(a):return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def exportar(sexo):
    c=cuerpo(sexo);V,T,used=malla_cuerpo(c)
    cb=cuerpo(sexo,extra=[('expression/units/caucasian/eye-left-closure',1),('expression/units/caucasian/eye-right-closure',1)]);Vb,_,_=malla_cuerpo(cb)
    G,K,_=ropa(c,sexo);fc=cara(c,V,T,used)
    lo=V.min(0)-.15;hi=V.max(0)+.15;sc=(hi-lo).max()/65535
    def Q(P):return b64(np.clip(np.round((np.asarray(P)-lo)/sc),0,65535).astype('<u2'))
    D=Vb-V;mv=np.where(np.linalg.norm(D,axis=1)>1e-5)[0]
    info=fc['info'];J=c['J']
    leg=(V[:,1]<K['y_kn']+.2)
    out=dict(sexo=sexo,q=dict(o=lo.round(5).tolist(),s=sc),
        piel=dict(p=Q(V),i=b64(T.astype('<u2')),labio=b64((fc['labio']*255).astype('u1')),rubor=b64((fc['rubor']*255).astype('u1')),pierna=b64((leg*255).astype('u1')),
                  parp=dict(i=b64(mv.astype('<u2')),d=b64(np.round(D[mv]*1e4).astype('<i2')))),
        ojos=[dict(c=e['c'].round(5).tolist(),r=round(float(e['r']),5)) for e in fc['ojos']],
        parpado=[dict(up=l['up'].round(5).tolist(),lo=l['lo'].round(5).tolist()) for l in fc['parpado']],
        ceja=[b.round(5).tolist() for b in fc['ceja']],
        K={k:round(float(v),4) for k,v in K.items()},
        H=fc['H'].round(4).tolist(),
        J={k:J[k].round(4).tolist() for k in ['head','neck01','upperarm01.L','upperarm01.R','lowerarm01.L','lowerarm01.R','wrist.L','wrist.R','breast.L','breast.R']},
        ropa={},pelo={})
    for k,(Vg,Tg,m) in G.items():
        out['ropa'][k]=dict(p=Q(Vg),nc=m['nc'],ns=m['ns'],w=int(m['wrap']))
    # cabeza: límites para el gorro
    hv=V[V[:,1]>info['ey']-.02];out['cab']=dict(min=hv.min(0).round(4).tolist(),max=hv.max(0).round(4).tolist())
    for st in ['corto','peinado','bob','mono','largo']:
        Vh,Th,locks=cabello2(c,V,T,st)
        pts=np.concatenate([l[0] for l in locks]);ws=np.concatenate([l[1] for l in locks]);ns=np.concatenate([l[2] for l in locks])
        out['pelo'][st]=dict(cap=dict(p=Q(Vh),i=b64(Th.astype('<u2'))),n=b64(np.array([len(l[0]) for l in locks],'<u2')),p=Q(pts),
            w=b64(np.clip(np.round(ws/.04*255),0,255).astype('u1')),nr=b64(np.clip(np.round(ns*127),-127,127).astype('i1')))
        print(' ',st,len(locks),'mechones',len(pts),'puntos')
    return out

if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]=='json':
    for sx in 'mf':
        d=exportar(sx);js=json.dumps(d,separators=(',',':'));open(f'avatar_{sx}.json','w').write(js);print(sx,len(js)//1024,'KB')
elif __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else '/tmp/avatar_prev'
    for sx in 'mf':
        c=cuerpo(sx);V,T,_=malla_cuerpo(c);G,K,_=ropa(c,sx);print({k:round(float(v),3) for k,v in K.items()})
        Hs={st:cabello(c,V,T,st)[:2] for st in (['corto','peinado'] if sx=='m' else ['bob','mono','largo'])}
        for st,h in Hs.items():print(st,len(h[0]))
        obj_out(f'{out}_{sx}.obj',dict({'cuerpo':(V,T)},**{k:(g[0],g[1]) for k,g in G.items()},**{'pelo_'+k:h for k,h in Hs.items()}))
        print(sx,len(V),'altura',V[:,1].max().round(3))
