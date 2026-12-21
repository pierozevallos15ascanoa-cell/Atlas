# Genera receptor.json desde datos/3SN6.pdb (PDB, dominio público CC0).
# Uso, desde la raíz del repo:  python scripts/construir_receptor.py
import numpy as np, json, base64, math, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from collections import OrderedDict
from rdkit import Chem
from rdkit.Chem import AllChem

# ---------- parse PDB ----------
atoms=[]; helix=[]; sheet=[]
for L in open(os.path.join(ROOT,'datos','3SN6.pdb')):
    rec=L[:6]
    if rec=='HELIX ': helix.append((L[19],int(L[21:25]),int(L[33:37])))
    elif rec=='SHEET ': sheet.append((L[21],int(L[22:26]),int(L[33:37])))
    elif rec in('ATOM  ','HETATM'):
        if L[16] not in ' A': continue
        ch=L[21]; rn=int(L[22:26]); res=L[17:20].strip(); nm=L[12:16].strip()
        el=(L[76:78].strip() or nm[0]).upper()
        if ch=='N': continue                      # nanobody (lab tool)
        if ch=='R' and rec=='ATOM  ' and rn>=1000: continue  # T4 lysozyme fusion
        if rec=='HETATM' and res!='P0G': continue
        atoms.append(dict(ch=ch,rn=rn,res=res,nm=nm,el=el,het=rec=='HETATM',xyz=np.array([float(L[30:38]),float(L[38:46]),float(L[46:54])])))
print(len(atoms),'atoms')
def ss_of(ch,rn):
    for c,a,b in helix:
        if c==ch and a<=rn<=b: return 'H'
    for c,a,b in sheet:
        if c==ch and a<=rn<=b: return 'E'
    return 'C'

# ---------- orientation: membrane normal from TM helices ----------
TM=[(29,60),(67,96),(103,136),(147,171),(197,229),(267,298),(305,328)]
CA={(a['ch'],a['rn']):a['xyz'] for a in atoms if a['nm']=='CA' and not a['het']}
vecs=[];tmca=[]
for k,(s,e) in enumerate(TM):
    pts=np.array([CA[('R',r)] for r in range(s,e+1) if ('R',r) in CA]); tmca.append(pts)
    # fit axis
    c=pts.mean(0); u=np.linalg.svd(pts-c)[2][0]
    if np.dot(u,pts[-1]-pts[0])<0: u=-u
    vecs.append(u*(1 if k%2==0 else -1))   # odd TMs go ext->int
n=np.mean(vecs,0); n/=np.linalg.norm(n)       # points intracellular
tm=np.vstack(tmca); c0=tm.mean(0)
# build rotation: n -> -y
y=-n; x=np.cross([0,0,1],y); x/=np.linalg.norm(x); z=np.cross(x,y)
Rm=np.array([x,y,z])
def tf(p): return (Rm@(p-c0))*0.1          # 1 unit = 10 A
for a in atoms: a['p']=tf(a['xyz'])
# membrane center: mean projection of TM CA
ycen=np.mean([tf(p)[1] for p in tm]);
for a in atoms: a['p'][1]-=ycen
print('helix tilts ok; y range',min(a['p'][1] for a in atoms),max(a['p'][1] for a in atoms))

# ---------- cartoon ----------
def chain_res(ch):
    R=OrderedDict()
    for a in atoms:
        if a['ch']!=ch or a['het']: continue
        R.setdefault(a['rn'],{})[a['nm']]=a['p']
    out=[(rn,d) for rn,d in R.items() if 'CA' in d]
    return out
def catmull(P,sub):
    P=np.vstack([P[0],P,P[-1]]);out=[];idx=[]
    for i in range(1,len(P)-2):
        p0,p1,p2,p3=P[i-1],P[i],P[i+1],P[i+2]
        for k in range(sub):
            t=k/sub;t2=t*t;t3=t2*t
            out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3));idx.append(i-1+t)
    out.append(P[-2]);idx.append(len(P)-3)
    return np.array(out),np.array(idx)
def lerp_arr(A,u):
    i=np.clip(np.floor(u).astype(int),0,len(A)-1);j=np.clip(i+1,0,len(A)-1);f=(u-np.floor(u))[:,None]
    return A[i]*(1-f)+A[j]*f
RING=10;SUB=6
def build_chain(ch,colfn):
    res=chain_res(ch)
    # split on breaks
    segs=[[res[0]]]
    for r in res[1:]:
        if np.linalg.norm(r[1]['CA']-segs[-1][-1][1]['CA'])>0.42: segs.append([r])
        else: segs[-1].append(r)
    V=[];N=[];C=[];F=[]
    for seg in segs:
        if len(seg)<3: continue
        ca=np.array([d['CA'] for _,d in seg]); ss=[ss_of(ch,rn) for rn,_ in seg]
        m=len(seg)
        # smooth strands
        ca2=ca.copy()
        for i in range(1,m-1):
            if ss[i]=='E': ca2[i]=(ca[i-1]+2*ca[i]+ca[i+1])/4
        # width vectors
        W=np.zeros((m,3))
        for i in range(m):
            a=ca[i]-ca[max(i-1,0)]; b=ca[min(i+1,m-1)]-ca[i]; T=ca[min(i+1,m-1)]-ca[max(i-1,0)]; T/=np.linalg.norm(T)+1e-9
            if ss[i]=='H':
                Rr=a-b; w=np.cross(T,Rr)
            else:
                o=seg[i][1].get('O',ca[i]+np.cross(T,[0,1,0])); w=o-ca[i]
            w=w-np.dot(w,T)*T; nw=np.linalg.norm(w); w=w/nw if nw>1e-6 else np.cross(T,[0,0,1])
            if i>0 and np.dot(w,W[i-1])<0: w=-w
            W[i]=w
        # half widths
        hw=np.array([.13 if s=='H' else .11 if s=='E' else .035 for s in ss]); ht=np.array([.035 if s in'HE' else .035 for s in ss])
        P,u=catmull(ca2,SUB); Wu=lerp_arr(W,u)
        # smooth width transitions
        hwu=lerp_arr(hw[:,None],u)[:,0]; htu=lerp_arr(ht[:,None],u)[:,0]
        # arrowheads at strand ends
        for i in range(m):
            if ss[i]=='E' and (i==m-1 or ss[i+1]!='E'):
                sel=(u>=i-1)&(u<=i+0.0001);
                if sel.any():
                    t=(u[sel]-(i-1)); hwu[sel]=np.where(t<0.15,0.19,0.19*(1-t))+0.035*t
        cols=lerp_arr(np.array([colfn(rn) for rn,_ in seg],float),u)
        base=sum(len(v) for v in V)
        vv=[];nn=[];cc=[]
        prevB=None
        for k in range(len(P)):
            T=P[min(k+1,len(P)-1)]-P[max(k-1,0)];T/=np.linalg.norm(T)+1e-9
            w=Wu[k]-np.dot(Wu[k],T)*T;w/=np.linalg.norm(w)+1e-9; B=np.cross(T,w)
            for j in range(RING):
                th=2*math.pi*j/RING; cs,sn=math.cos(th),math.sin(th)
                a_=hwu[k];b_=htu[k]
                vv.append(P[k]+w*a_*cs+B*b_*sn)
                nrm=w*cs/a_+B*sn/b_; nn.append(nrm/np.linalg.norm(nrm)); cc.append(cols[k])
        nP=len(P)
        for k in range(nP-1):
            for j in range(RING):
                a0=base+k*RING+j;a1=base+k*RING+(j+1)%RING;b0=a0+RING;b1=a1+RING
                F+= [[a0,b0,a1],[a1,b0,b1]]
        # caps
        for k,sgn in((0,-1),(nP-1,1)):
            cidx=base+len(vv);ctr=P[k];vv.append(ctr);T=P[min(k+1,nP-1)]-P[max(k-1,0)];T/=np.linalg.norm(T)+1e-9;nn.append(T*sgn);cc.append(cols[k])
            for j in range(RING):
                a0=base+k*RING+j;a1=base+k*RING+(j+1)%RING
                F.append([cidx,a1,a0] if sgn<0 else [cidx,a0,a1])
        V+=vv;N+=nn;C+=cc
    return np.array(V,np.float32),np.array(N,np.float32),np.array(C,np.float32),np.array(F,np.int64)

def hexrgb(h): return [int(h[i:i+2],16)/255 for i in(1,3,5)]
tmcols=[hexrgb(c) for c in['#5ec8ff','#4fe0d0','#7cf0a0','#e8f27a','#ffc46b','#ff8f8f','#d995ff']]
def rcol(rn):
    for k,(s,e) in enumerate(TM):
        if s-3<=rn<=e+3: return tmcols[k]
    return hexrgb('#cfe9ff') if rn<330 else hexrgb('#b9a6ff')
gas=hexrgb('#f2c14e'); gb=hexrgb('#2fc4a8'); gg=hexrgb('#b48cff')
chains={'R':lambda rn:rcol(rn),'A':lambda rn:gas,'B':lambda rn:gb,'G':lambda rn:gg}
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
out={'source':'PDB 3SN6 (Rasmussen et al., Nature 2011), CC0','meshes':[]}
for ch,fn in chains.items():
    V,N,C,F=build_chain(ch,fn)
    lo=V.min(0);hi=V.max(0);q=np.round((V-lo)/(hi-lo)*65535).astype(np.uint16)
    nn=np.clip(np.round(N*127),-127,127).astype(np.int8);cc=np.clip(C*255,0,255).astype(np.uint8)
    it=np.uint16 if len(V)<65536 else np.uint32
    out['meshes'].append(dict(name=ch,min=lo.round(5).tolist(),max=hi.round(5).tolist(),pos=b64(q),nor=b64(nn),col=b64(cc),idx=b64(F.astype(it)),i32=it==np.uint32))
    print(ch,len(V),len(F))

# ---------- atoms (space-filling mode) ----------
prot=[a for a in atoms if not a['het']]
P=np.array([a['p'] for a in prot]);lo=P.min(0);hi=P.max(0)
out['atoms']=dict(min=lo.round(5).tolist(),max=hi.round(5).tolist(),pos=b64(np.round((P-lo)/(hi-lo)*65535).astype(np.uint16)),
   ch=''.join(a['ch'] for a in prot),el=''.join(a['el'][0] for a in prot))

# ---------- ligand from crystal ----------
lig=[a for a in atoms if a['het']]
LP=np.array([a['p'] for a in lig]);bonds=[]
for i in range(len(lig)):
    for j in range(i+1,len(lig)):
        if np.linalg.norm(LP[i]-LP[j])<0.19: bonds.append([i,j])
out['ligand']=dict(name='BI-167107',pos=LP.round(4).tolist(),el=[a['el'] for a in lig],bonds=bonds)
print('ligand',len(lig),'atoms',len(bonds),'bonds')

# ---------- small molecules via RDKit (GDP, GTP, cAMP) ----------
def mol3d(smi):
    m=Chem.AddHs(Chem.MolFromSmiles(smi));AllChem.EmbedMolecule(m,randomSeed=7);AllChem.MMFFOptimizeMolecule(m);m=Chem.RemoveHs(m)
    X=m.GetConformer().GetPositions()*0.1;X-=X.mean(0)
    return dict(pos=X.round(4).tolist(),el=[a.GetSymbol() for a in m.GetAtoms()],bonds=[[b.GetBeginAtomIdx(),b.GetEndAtomIdx()] for b in m.GetBonds()])
out['gtp']=mol3d('Nc1nc2n(cnc2c(=O)[nH]1)[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O')
out['gdp']=mol3d('Nc1nc2n(cnc2c(=O)[nH]1)[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O')
out['camp']=mol3d('Nc1ncnc2n(cnc12)[C@@H]1O[C@@H]2COP(=O)(O)O[C@H]2[C@H]1O')

# ---------- key positions ----------
def cen(ch,rs): return np.mean([CA[(ch,r)] for r in rs if (ch,r) in CA],0)
def tp(p): q=tf(p);q[1]-=ycen;return q.round(4).tolist()
out['sites']=dict(
  pocket=LP.mean(0).round(4).tolist(),
  nucleotide=tp(cen('A',list(range(47,55))+list(range(292,296))+list(range(365,369)))),
  gas=tp(np.mean([a['xyz'] for a in atoms if a['ch']=='A'],0)),
  gb=tp(np.mean([a['xyz'] for a in atoms if a['ch']=='B'],0)),
  gg=tp(np.mean([a['xyz'] for a in atoms if a['ch']=='G'],0)),
  rec_ext=tp(cen('R',[175,176,177,178,300,301])),
  footprint=[[round(float(a['p'][0]),3),round(float(a['p'][2]),3)] for a in atoms if a['ch']=='R' and a['nm']=='CA' and abs(a['p'][1])<2.2]
)
print(json.dumps(out['sites'])[:300])
s=json.dumps(out,separators=(',',':'));open(os.path.join(ROOT,'receptor.json'),'w').write(s);print(len(s)/1e6,'MB')
