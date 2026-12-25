"""Vías nerviosas largas (ESQUEMA) sobre el encéfalo, el tronco y la médula.

Contexto real de BodyParts3D 4.0 (© DBCLS, CC BY 4.0): giros precentral y poscentral, resto de la
corteza, cápsula interna, tálamo, núcleos basales, mesencéfalo, protuberancia, bulbo y cerebelo.
La médula es el mismo esquema de construir_neuro.py (trazado por el conducto de las vértebras reales).
Las vías se trazan con código por su posición de libro dentro de cada corte (cordones de la médula,
pirámide, lemnisco medial, pedúnculos…) para el lado DERECHO y el IZQUIERDO del cuerpo:
  corticoespinal lateral (pierna), columna dorsal–lemnisco medial, espinotalámica lateral,
  espinocerebelosa posterior y anterior.
Cada vía va en el sentido del impulso (motora: de la corteza a la raíz anterior; sensitivas: del
ganglio a la corteza o al cerebelo). Para cada lesión de LES se guarda el índice del punto donde se
corta cada vía (o -1). La página dibuja los tubos, anima el impulso y apaga lo que queda después.
Uso:  python scripts/construir_vias.py /tmp/human-atlas /tmp/bp3d   # -> vias.json
"""
import sys,os,json,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import construir_neuro as N
real,spline,tube,cat,frames,dec=N.real,N.spline,N.tube,N.cat,N.frames,N.dec
NS=('nervous',)
def V(rx):return real(rx,NS).vertices
# ---------------- médula (igual que construir_neuro.medula) ----------------
vs,info=N.columna()
med=real(r'^Medulla oblongata$',NS);mv=med.vertices
top=np.array([np.median(mv[:,0]),mv[:,1].min()+.002,mv[mv[:,1]<mv[:,1].min()+.006][:,2].mean()])
cen=[top]+[c for c,_,_,_ in info]
sac=[np.array([-.001,.990,-.060]),np.array([-.001,.962,-.073]),np.array([-.001,.935,-.087]),np.array([-.001,.905,-.096])]
path=spline(cen+sac,400);ys=path[:,1]
L1=info[N.VN.index('First lumbar vertebra')];L2=info[N.VN.index('Second lumbar vertebra')]
i_cono=int(np.argmin(np.abs(ys-(L1[3][0]+L2[3][1])/2)))
cord=path[:i_cono+1];X=np.array([1.,0,0]);ref=X
T,NN,B=frames(cord,ref)
if B[len(B)//2][2]<0:ref=-X;T,NN,B=frames(cord,ref)
cordm=tube(cord,N.cord_ab,40,ref=ref,prof=N.groove)
MID=float(np.median(cord[:,0]))
names=[f'C{i}' for i in range(1,9)]+[f'T{i}' for i in range(1,13)]+[f'L{i}' for i in range(1,6)]+[f'S{i}' for i in range(1,6)]+['Co1']
segf=np.concatenate([np.linspace(.01,.24,8),np.linspace(.27,.80,12),np.linspace(.83,.93,5),np.linspace(.945,.99,6)])
F={n:float(f) for n,f in zip(names,segf)}
K=.82   # las vías quedan dentro del contorno
def lat_sign():  # NN apunta a +x (izquierda del cuerpo) o a -x
    return 1 if NN[len(NN)//2][0]>0 else -1
SG=lat_sign()
def C(f,l,a):
    """Punto de la médula al nivel f (0 = agujero magno, 1 = cono): l = lateral (+ = izquierda del
    cuerpo, +x), a = anterior (+ adelante); 1 = borde de la médula."""
    x=f*(len(cord)-1);i=int(min(max(np.floor(x),0),len(cord)-2));t=x-i
    c=cord[i]*(1-t)+cord[i+1]*t;n=NN[i]*(1-t)+NN[i+1]*t;b=B[i]*(1-t)+B[i+1]*t
    ar,br=N.cord_ab(min(f,.999))
    return c+SG*n*l*ar*K+b*a*br*K
def cord_run(f0,f1,l,a,step=.012):
    n=max(2,int(abs(f1-f0)/step)+1);return [C(f,l,a) for f in np.linspace(f0,f1,n)]
def cord_local(p):
    j=int(np.argmin(((cord-p)**2).sum(1)));f=j/(len(cord)-1);ar,br=N.cord_ab(min(f,.999));d=p-cord[j]
    return f,SG*float(d@NN[j])/(ar*K),float(d@B[j])/(br*K),float(abs(d@T[j]))
# ---------------- tronco encefálico ----------------
MB=V(r'^Midbrain$');PO=V(r'^Pons$');ME=mv;PED=V(r'^Peduncle of midbrain$')
BS=np.vstack([MB,PO,ME])
yr=lambda v:(float(v[:,1].min()),float(v[:,1].max()))
YME,YPO,YMB=yr(ME),yr(PO),yr(MB)
print('bulbo',YME,'protuberancia',YPO,'mesencéfalo',YMB)
def sec(y,tol=.0012):
    s=BS[np.abs(BS[:,1]-y)<tol]
    if len(s)<20:s=BS[np.abs(BS[:,1]-y)<tol*3]
    lo=s.min(0);hi=s.max(0);c=(lo+hi)/2;return c,(hi[0]-lo[0])/2,(hi[2]-lo[2])/2
def S(y,l,a):
    c,hx,hz=sec(y);return np.array([c[0]+l*hx,y,c[2]+a*hz])
def S_local(p):
    c,hx,hz=sec(p[1]);return (p[0]-c[0])/hx,(p[2]-c[2])/hz
ym=lambda r,u:r[0]+(r[1]-r[0])*u
# ---------------- encéfalo (por hemisferio) ----------------
def hemi(side):  # side 'Left' (+x) o 'Right' (-x)
    sg=1 if side=='Left' else -1
    pre=V(rf'^{side} precentral gyrus$');post=V(rf'^{side} postcentral gyrus$')
    def leg(v):  # área de la pierna: lo más alto y medial del giro
        d=np.abs(v[:,0]-MID);c=v[(d<np.percentile(d,25))];return c[np.argmax(c[:,1])]
    ic=V(rf'^{side} internal capsule$');icc=ic.mean(0)
    pl=ic[(ic[:,2]<np.percentile(ic[:,2],45))&(ic[:,2]>np.percentile(ic[:,2],15))&(np.abs(ic[:,1]-icc[1])<.006)]
    cap=pl.mean(0) if len(pl) else icc
    th=V(rf'^{side} thalamus$');tc=th.mean(0);te=np.ptp(th,0)
    vpl=tc+np.array([sg*.22*te[0],-.18*te[1],-.12*te[2]])
    ped=PED[(PED[:,0]-MID)*sg>.003];ped=ped[ped[:,2]>np.percentile(ped[:,2],60)]
    crus=ped.mean(0) if len(ped) else S(ym(YMB,.4),sg*.55,.6)
    lp,ls=leg(pre),leg(post)
    inw=lambda p,k:p+np.array([-sg*.006,-.010,0])*k
    return dict(sg=sg,pre=lp,post=ls,cap=cap,vpl=vpl,crus=crus,inw=inw,pre_all=pre,post_all=post)
H={'Left':hemi('Left'),'Right':hemi('Right')}
CB=V(r'^Cerebellum$')
def cb_pt(sg,k=0):  # lóbulo anterior del hemisferio cerebeloso (sg = +1 izquierdo)
    c=CB[((CB[:,0]-MID)*sg>.008)&((CB[:,0]-MID)*sg<.03)];c=c[c[:,1]>np.percentile(c[:,1],80)]
    p=c[np.argmax(c[:,2])] if k==0 else c[np.argsort(c[:,2])[-max(1,len(c)//5)]]
    return p+np.array([-sg*.002,-.004,-.004])
# ---------------- vías ----------------
def drg(level,sg_body,df=.01):  # ganglio y entrada de la raíz posterior (sg_body: +1 derecho)
    l=-sg_body;f=F[level]
    return [C(f+df,l*3.0,-.9),C(f+df*.6,l*2.0,-.8),C(f+df*.2,l*1.15,-.78)]
def smooth(pts,step=.0018):
    P=np.vstack(pts);keep=[0]
    for i in range(1,len(P)):
        if np.linalg.norm(P[i]-P[keep[-1]])>.0006:keep.append(i)
    P=P[keep];L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum()
    return spline(P,max(20,int(L/step)))
def vias(sb):
    """sb = +1 lado derecho del cuerpo (hemisferio izquierdo), -1 lado izquierdo."""
    ip=-sb;co=sb   # signo de l: ipsilateral (mismo lado del cuerpo) / contralateral
    h=H['Left' if sb>0 else 'Right'];hs=h['sg']   # hemisferio contralateral al cuerpo (hs = co)
    fL4=F['L4'];out={}
    yb=YME[0]+.004
    # 1) corticoespinal lateral: corteza (pierna) -> corona radiada -> cápsula -> pedúnculo -> protuberancia -> pirámide -> decusación -> cordón lateral -> asta anterior L4 -> raíz anterior
    p=[h['pre']+np.array([0,.001,0]),h['inw'](h['pre'],1),h['inw'](h['pre'],2.2)+np.array([0,0,-.004]),(h['inw'](h['pre'],2.2)+h['cap'])/2+np.array([hs*.004,0,0]),
       h['cap'],(h['cap']+h['crus'])/2,h['crus'],S(ym(YMB,.2),hs*.5,.55),S(ym(YPO,.75),hs*.36,.55),S(ym(YPO,.4),hs*.34,.6),S(ym(YPO,.1),hs*.3,.65),
       S(ym(YME,.75),hs*.28,.75),S(ym(YME,.4),hs*.25,.75),S(yb+.006,hs*.12,.55),S(yb+.002,-hs*.15,.2)]
    p+=cord_run(.0,fL4-.008,ip*.66,-.22)+[C(fL4,ip*.5,.38),C(fL4+.002,ip*.95,.6),C(fL4+.006,ip*1.8,.75),C(fL4+.012,ip*3.0,.95)]
    out['cs']=p
    # 2) columna dorsal – lemnisco medial
    yg=YME[0]+.007
    p=drg('L4',sb)+[C(F['L4'],ip*.5,-.82),C(F['L4']-.006,ip*.2,-.78)]+cord_run(F['L4']-.012,.0,ip*.16,-.78)
    p+=[S(YME[0]+.002,ip*.14,-.72),S(yg,ip*.12,-.68),S(yg+.003,ip*.05,-.2),S(yg+.006,co*.06,.15),S(ym(YME,.55),co*.12,.28),S(ym(YME,.9),co*.14,.22),
        S(ym(YPO,.3),co*.25,.02),S(ym(YPO,.8),co*.4,-.1),S(ym(YMB,.35),co*.5,-.12),S(ym(YMB,.8),co*.45,-.1),h['vpl'],
        h['cap']+np.array([0,.002,-.003]),h['inw'](h['post'],2.2)+np.array([0,0,.002]),h['inw'](h['post'],1),h['post']+np.array([0,.001,0])]
    out['dc']=p
    # 3) espinotalámica lateral: ganglio -> asta posterior -> comisura blanca anterior (1–2 segmentos arriba) -> cordón anterolateral contralateral -> tronco lateral -> VPL -> corteza
    f=F['L4']
    p=drg('L4',sb,.006)+[C(f,ip*.62,-.62),C(f-.003,ip*.36,-.42),C(f-.008,ip*.12,.05),C(f-.012,co*.05,.12),C(f-.016,co*.35,.3),C(f-.022,co*.62,.36)]
    p+=cord_run(f-.03,.0,co*.62,.36)+[S(YME[0]+.002,co*.66,.2),S(ym(YME,.5),co*.72,.02),S(ym(YME,.9),co*.7,-.05),S(ym(YPO,.4),co*.62,-.18),S(ym(YPO,.85),co*.6,-.25),
        S(ym(YMB,.4),co*.6,-.25),S(ym(YMB,.85),co*.5,-.18),h['vpl']+np.array([0,-.001,.001]),h['cap']+np.array([0,.0035,-.004]),h['inw'](h['post'],2.0),h['inw'](h['post'],.9),h['post']+np.array([0,.0015,.002])]
    out['st']=p
    # 4) espinocerebelosa posterior (directa): raíz L2 -> núcleo dorsal de Clarke -> cordón lateral dorsal -> pedúnculo cerebeloso inferior -> cerebelo del mismo lado
    f=F['L2'];cbi=cb_pt(ip)
    p=drg('L2',sb)+[C(f,ip*.5,-.8),C(f-.004,ip*.22,-.32),C(f-.012,ip*.6,-.3),C(f-.02,ip*.88,-.22)]+cord_run(f-.03,.0,ip*.88,-.22)
    p+=[S(YME[0]+.002,ip*.86,-.3),S(ym(YME,.45),ip*.82,-.45),S(ym(YME,.85),ip*.78,-.65),S(ym(YME,.95)+.002,ip*.85,-.95),(S(ym(YME,.95),ip*.9,-1.1)+cbi)/2+np.array([0,-.002,0]),cbi]
    out['scp']=p
    # 5) espinocerebelosa anterior (cruzada dos veces): raíz L3 -> base del asta posterior -> cruza -> cordón anterolateral periférico -> protuberancia -> pedúnculo superior -> vuelve a cruzar -> cerebelo del mismo lado
    f=F['L3'];cba=cb_pt(ip,1)
    p=drg('L3',sb)+[C(f,ip*.5,-.8),C(f-.003,ip*.3,-.15),C(f-.008,0,.1),C(f-.013,co*.5,.2),C(f-.02,co*.9,.18)]+cord_run(f-.03,.0,co*.9,.18)
    p+=[S(YME[0]+.002,co*.88,.05),S(ym(YME,.6),co*.85,-.1),S(ym(YPO,.3),co*.75,-.3),S(ym(YPO,.8),co*.6,-.6),S(ym(YPO,.95),co*.35,-.9),S(ym(YPO,.98),ip*.25,-1.0),
        (S(ym(YPO,.95),ip*.5,-1.05)+cba)/2,cba]
    out['sca']=p
    return out
TR={'cs':'Corticoespinal lateral','dc':'Columna dorsal – lemnisco medial','st':'Espinotalámica lateral','scp':'Espinocerebelosa posterior','sca':'Espinocerebelosa anterior'}
paths={}
for sb,lado in ((1,'d'),(-1,'i')):
    for k,p in vias(sb).items():paths[k+'_'+lado]=smooth(p)
# ---------------- lesiones ----------------
fT10=F['T10'];fC5=F['C5'];hL=H['Left']
def in_cord(p,fc,fw=.006,pred=lambda l,a:True):
    f,l,a,_=cord_local(p);return abs(f-fc)<fw and abs(l)<1.25 and abs(a)<1.25 and pred(l,a)
def in_bs(p,yr_,pred):
    if not(yr_[0]<=p[1]<=yr_[1]):return False
    l,a=S_local(p);return pred(l,a)
def ball(c,r):return lambda p:np.linalg.norm(p-c)<r
LES={
 'corteza':dict(f=ball((hL['pre']+hL['post'])/2+np.array([0,-.004,0]),.016),c=(hL['pre']+hL['post'])/2),
 'capsula':dict(f=ball(hL['cap']+np.array([0,.001,-.001]),.0065),c=hL['cap']),
 'weber':dict(f=lambda p:in_bs(p,(YMB[0],YMB[1]),lambda l,a:l>.2 and a>.25),c=S(ym(YMB,.35),.5,.55)),
 'dejerine':dict(f=lambda p:in_bs(p,(ym(YME,.3),YME[1]),lambda l,a:0<=l<.45 and a>-.15),c=S(ym(YME,.6),.2,.45)),
 'wallenberg':dict(f=lambda p:in_bs(p,(ym(YME,.4),YME[1]),lambda l,a:l>.5),c=S(ym(YME,.7),.72,-.2)),
 'hemi':dict(f=lambda p:in_cord(p,fT10,pred=lambda l,a:l<0),c=C(fT10,-.5,0)),
 'completa':dict(f=lambda p:in_cord(p,fT10),c=C(fT10,0,0)),
 'anterior':dict(f=lambda p:in_cord(p,fT10,pred=lambda l,a:a>-.3),c=C(fT10,0,.4)),
 'posterior':dict(f=lambda p:in_cord(p,fT10,pred=lambda l,a:a<-.45 and abs(l)<.5),c=C(fT10,0,-.7)),
}
# ---------------- contexto real ----------------
cortex_m=real(r'^((Left|Right) (superior frontal|middle frontal|inferior frontal|cingulate|angular|supramarginal|fusiform|parahippocampal|inferior temporal|middle temporal) gyrus|(Left|Right) superior parietal lobule|(Anterior|Posterior) part of (left|right) superior temporal gyrus|(Left|Right) insula|Orbital gyrus)$',NS)
items=[('corteza','contexto',dec(cortex_m,26000)),
 ('giro_precentral','g_motor',real(r'^(Left|Right) precentral gyrus$',NS)),('giro_poscentral','g_sens',real(r'^(Left|Right) postcentral gyrus$',NS)),
 ('capsula_interna','capsula',real(r'^(Left|Right) internal capsule$',NS)),('talamo','talamo',real(r'^(Left|Right) thalamus$',NS)),
 ('nucleos_basales','contexto',dec(real(r'^(Left|Right) (caudate nucleus|putamen|globus pallidus)$',NS),8000)),
 ('tronco','tronco',real(r'^(Midbrain|Pons|Medulla oblongata|Peduncle of midbrain)$',NS)),('cerebelo','cerebelo',dec(real(r'^Cerebellum$',NS),24000)),
 ('medula','medula',cordm)]
A={'Corteza motora (giro precentral)':hL['pre']+np.array([.004,.004,.006]),'Corteza sensitiva (giro poscentral)':hL['post']+np.array([.004,.004,-.004]),
 'Cápsula interna (brazo posterior)':hL['cap'],'Tálamo (núcleo VPL)':hL['vpl'],'Pedúnculo cerebral':hL['crus']+np.array([0,0,.003]),
 'Protuberancia':S(ym(YPO,.5),0,1.0),'Pirámide bulbar':S(ym(YME,.55),.3,1.0),'Decusación piramidal':S(YME[0]+.005,0,.9),
 'Núcleo grácil':S(YME[0]+.007,-.15,-.95),'Pedúnculo cerebeloso inferior':S(ym(YME,.95),-.9,-.9),'Cerebelo':cb_pt(-1)+np.array([-.01,.004,-.01]),
 'Médula (T10)':C(fT10,1.05,.2),'Asta anterior (L4)':C(F['L4'],-.55,.5),'Ganglio de la raíz posterior (L4)':C(F['L4']+.01,-3.0,-.9),
 'Comisura blanca anterior':C(F['L4']-.012,0,.25),'Intumescencia cervical':C(F['C6'],1.05,0)}
if __name__=='__main__':
    core=[cortex_m,cordm]
    allv=np.vstack([m.vertices for m in core]);mn=allv.min(0);mx=allv.max(0);C0=(mn+mx)/2;S0=3.4/(mx-mn).max()
    N.pack(items,A,'vias.json',core)
    tf=lambda p:[round(float(x),4) for x in (np.asarray(p)-C0)*S0]
    tr=[];cuts={}
    for k,P in paths.items():
        tr.append(dict(id=k,pts=[tf(p) for p in P]))
    for lk,L in LES.items():
        cuts[lk]={'c':tf(L['c']),'x':{}}
        for t in tr:
            P=paths[t['id']];hit=next((i for i,p in enumerate(P) if L['f'](p)),-1);cuts[lk]['x'][t['id']]=hit
    out=os.path.join(N.ROOT,'vias.json');d=json.load(open(out));d['vias']={'tr':tr,'les':cuts,'esc':round(float(S0),4)}
    json.dump(d,open(out,'w'),separators=(',',':'),ensure_ascii=False)
    for lk in cuts:print(lk,{k:v for k,v in cuts[lk]['x'].items() if v>=0})
    print('MB',os.path.getsize(out)/1e6)
