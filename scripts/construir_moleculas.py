# Genera mol/*.json (estructuras 3D reales del PDB, dominio público CC0) para farmacologia.html.
# Uso, desde la raíz del repo:  python scripts/construir_moleculas.py [ID ...]
# Fuente: archivos datos/<ID>.pdb descargados del archivo oficial del PDB (copia de RCSB en AWS, pdbsnapshots).
# Formato de salida: por cadena, segmentos de una línea suave (spline por los carbonos alfa) con ancho y color;
# la página arma la cinta (hélices anchas, láminas con flecha, asas finas). Fármaco, cofactores y residuos
# del bolsillo van como átomos y enlaces (bolas y palitos).
import numpy as np, json, base64, math, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# chains: {cadena: (nombre, color)}; lig: (resname, cadena preferida, nombre); cof: [(resname, nombre)]
MOLS={
 '2V0M':dict(name='Citocromo P450 3A4 con ketoconazol',chains={'A':('CYP3A4','#ffb36b')},lig=('KLN','A','Ketoconazol'),cof=[('HEM','Grupo hemo (Fe)')]),
 '2BXD':dict(name='Albúmina sérica humana con warfarina',chains={'A':('Albúmina','#7fc8ff')},lig=('RWF','A','Warfarina'),cof=[]),
 '4EY7':dict(name='Acetilcolinesterasa humana con donepezilo',chains={'A':('Acetilcolinesterasa','#6ff0c0')},lig=('E20','A','Donepezilo'),cof=[]),
 '6HUP':dict(name='Receptor GABA-A (α1β3γ2) con diazepam y GABA',chains={'A':('Subunidad α1','#ff8fc7'),'B':('Subunidad β3','#7fc8ff'),'C':('Subunidad γ2','#e9b949'),'D':('Subunidad α1','#ff8fc7'),'E':('Subunidad β3','#7fc8ff')},lig=('DZP',None,'Diazepam (membrana)'),names={('D',2001):'Diazepam · sitio de las benzodiacepinas'},primary=('D',2001),cof=[('ABU','GABA')],membrane=True,memch='ABCDE',up=('A',1,210)),
 '1O86':dict(name='Enzima convertidora de angiotensina (ECA) con lisinopril',chains={'A':('ECA','#c8a8ff')},lig=('LPR','A','Lisinopril'),cof=[('ZN','Zinc')]),
 '3LN1':dict(name='Ciclooxigenasa 2 (COX-2) con celecoxib',chains={'A':('COX-2 (monómero A)','#ff9f80'),'B':('COX-2 (monómero B)','#ffcf80')},lig=('CEL','A','Celecoxib'),cof=[('HEM','Grupo hemo')]),
 '3OCN':dict(name='PBP3 de Pseudomonas aeruginosa con ceftazidima',chains={'A':('Proteína fijadora de penicilina 3 (PBP3)','#9fd8ff')},lig=('CTJ','A','Ceftazidima'),cof=[]),
 '6XG5':dict(name='Dihidrofolato reductasa de E. coli con trimetoprima',chains={'A':('Dihidrofolato reductasa bacteriana','#b8f0a0')},lig=('TOP','A','Trimetoprima'),cof=[('NDP','NADPH')]),
 '1BT5':dict(name='β-lactamasa TEM-1 con imipenem',chains={'A':('β-lactamasa TEM-1','#ffb48a')},lig=('IM2','A','Imipenem'),cof=[]),
 '2XCT':dict(name='ADN girasa de S. aureus con ciprofloxacino y ADN',chains={'B':('ADN girasa (GyrB-GyrA)','#c8a8ff'),'D':('ADN girasa (GyrB-GyrA)','#a8c8ff'),'E':('ADN','#ffd36b'),'F':('ADN','#ffd36b'),'G':('ADN','#ffe9a8'),'H':('ADN','#ffe9a8')},na=('E','F','G','H'),na_axis=2,lig=('CPF','','Ciprofloxacino'),cof=[]),
 '1T05':dict(name='Transcriptasa inversa del VIH-1 con tenofovir difosfato y ADN',chains={'A':('Transcriptasa inversa p66','#ff9fbf'),'B':('Transcriptasa inversa p51','#9fd8ff'),'T':('ADN molde','#ffd36b'),'P':('ADN cebador','#ffe9a8')},na=('T','P'),na_axis=2,lig=('TNV','A','Tenofovir (difosfato)'),cof=[]),
 '1M2Z':dict(name='Receptor de glucocorticoides con dexametasona',chains={'A':('Receptor de glucocorticoides','#9fe0b0'),'B':('Coactivador TIF2','#e9b949')},lig=('DEX','A','Dexametasona'),cof=[]),
 '3GWS':dict(name='Receptor de hormona tiroidea β con T3',chains={'X':('Receptor de hormona tiroidea β','#9fe0b0')},lig=('T3','X','T3 (triyodotironina)'),cof=[]),
 '1ZW5':dict(name='Farnesil-difosfato sintasa humana con ácido zoledrónico',chains={'A':('Farnesil-difosfato sintasa','#d9c7a3')},lig=('ZOL','A','Ácido zoledrónico'),cof=[('MG','Magnesio'),('IPE','Isopentenil difosfato (sustrato)')]),
 '2HU4':dict(name='Neuraminidasa N1 del virus de la influenza con oseltamivir',chains={'A':('Neuraminidasa N1','#9fd8ff'),'B':('Neuraminidasa N1','#b8c8ff'),'C':('Neuraminidasa N1','#9fe0d0'),'D':('Neuraminidasa N1','#c8b8ff')},lig=('G39','A','Oseltamivir (carboxilato)'),cof=[],copies=True),
 '2KI5':dict(name='Timidina cinasa del virus herpes simple 1 con aciclovir',chains={'A':('Timidina cinasa viral (HSV-1)','#ffb8d0')},lig=('AC2','A','Aciclovir'),cof=[]),
 '4RET':dict(name='Bomba Na⁺/K⁺-ATPasa con digoxina',chains={'A':('Subunidad α (bomba)','#ffcf80'),'B':('Subunidad β','#9fd8ff'),'G':('Subunidad γ (FXYD2)','#c8b8ff')},lig=('DGX','A','Digoxina'),cof=[('MG','Magnesio')],membrane=True,memch='A',up=('B',100,250)),
 '8S9B':dict(name='Canal de sodio Nav1.7 con lacosamida',chains={'A':('Canal de sodio Nav (subunidad α)','#6ff0c0'),'B':('Subunidad β1','#ffd29f'),'C':('Subunidad β2','#ffb8d0')},lig=('LQO','A','Lacosamida'),cof=[],membrane=True,memch='A',up=('B',30,140)),
 '1N5X':dict(name='Xantina oxidorreductasa con febuxostat',chains={'A':('Xantina oxidorreductasa','#ffcf80')},lig=('TEI','A','Febuxostat'),cof=[('MOS','Molibdeno (sitio activo)'),('FAD','FAD')]),
 '2W26':dict(name='Factor Xa con rivaroxabán',chains={'A':('Factor Xa (cadena pesada)','#ff9fb0'),'B':('Factor Xa (cadena ligera)','#ffd29f')},lig=('RIV','A','Rivaroxabán'),cof=[('CA','Calcio')]),
 '1HWK':dict(name='HMG-CoA reductasa con atorvastatina',chains={'A':('HMG-CoA reductasa','#9fd8ff'),'B':('HMG-CoA reductasa','#c8b8ff')},lig=('117','A','Atorvastatina'),cof=[]),
 '6CM4':dict(name='Receptor D2 de dopamina con risperidona',chains={'A':('Receptor D2','#c8a8ff',(35,443))},lig=('8NU','A','Risperidona'),cof=[],membrane=True,memch='A',up=('A',35,45)),
 '5I6X':dict(name='Transportador de serotonina (SERT) con paroxetina',chains={'A':('Transportador de serotonina','#6ff0c0')},lig=('8PR','A','Paroxetina'),cof=[],membrane=True,memch='A',up=('A',205,235)),
 '4DAJ':dict(name='Receptor muscarínico M3 con tiotropio',chains={'A':('Receptor M3','#ffb0c8',(60,600))},lig=('0HK','A','Tiotropio'),cof=[],membrane=True,memch='A',up=('A',64,70)),
 '5YLU':dict(name='Bomba de protones gástrica (H⁺/K⁺-ATPasa) con vonoprazán',chains={'A':('Subunidad α (bomba)','#7fd3ff'),'B':('Subunidad β','#ffc98a')},lig=('HKT','A','Vonoprazán'),cof=[],membrane=True,memch='A',up=('B',100,290)),
 '2PRG':dict(name='Receptor nuclear PPAR-γ con rosiglitazona',chains={'A':('PPAR-γ','#9fd8ff'),'C':('Coactivador SRC-1','#e9b949')},lig=('BRL','A','Rosiglitazona'),cof=[]),
 '4XP4':dict(name='Transportador de dopamina (DAT) con cocaína',chains={'A':('Transportador de dopamina','#7fc8ff')},lig=('COC','A','Cocaína'),cof=[('NA','Sodio')],membrane=True,memch='A'),
 '3SN6':dict(name='Receptor β2-adrenérgico con agonista y proteína Gs',chains={'R':('Receptor β2','#7fd3ff',(1,365)),'A':('Gαs','#f2c14e'),'B':('Gβ','#2fc4a8'),'G':('Gγ','#b48cff')},lig=('P0G','R','Agonista β2'),cof=[],membrane=True,memch='R',up=('R',1,365)),
 '6WV3':dict(name='VKOR (vitamina K epóxido reductasa) con warfarina',chains={'A':('VKOR','#ff9fb0',(145,297))},lig=('SWF','A','Warfarina'),cof=[],membrane=True,memch='A'),
 '8EF6':dict(name='Receptor opioide μ con morfina y proteína Gi',chains={'R':('Receptor μ','#7fd3ff'),'A':('Gαi','#f2c14e'),'B':('Gβ','#2fc4a8'),'C':('Gγ','#b48cff')},lig=('MOI','R','Morfina'),cof=[],membrane=True,memch='R',up=('R',1,999)),
 '4ZUD':dict(name='Receptor AT1 de angiotensina II con olmesartán',chains={'A':('Receptor AT1','#ff9fb0',(1,400))},lig=('OLM','A','Olmesartán'),cof=[],membrane=True,memch='A',up=('A',1,25)),
 '8WE8':dict(name='Canal de calcio tipo L (Cav1.2) con amlodipino',chains={'A':('Cav1.2 (subunidad α1)','#7fd3ff')},lig=('6UB','A','Amlodipino'),cof=[('CA','Calcio')],membrane=True,memch='A',down=('A',118,160)),
 '4AMJ':dict(name='Receptor β1-adrenérgico con carvedilol',chains={'A':('Receptor β1','#c8a8ff')},lig=('CVD','A','Carvedilol'),cof=[],membrane=True,memch='A',up=('A',30,45)),
 '8FHO':dict(name='Cotransportador Na⁺-Cl⁻ (NCC) con una tiazida',chains={'A':('NCC (monómero A)','#6ff0c0'),'B':('NCC (monómero B)','#9fe8ff')},lig=('XZF','A','Politiazida'),cof=[],membrane=True,memch='A',down=('A',650,1100)),
 '5MWY':dict(name='Receptor mineralocorticoide con eplerenona',chains={'A':('Receptor mineralocorticoide','#ffcf80')},lig=('YNU','A','Eplerenona'),cof=[]),
 '7VSI':dict(name='SGLT2 con empagliflozina',chains={'A':('SGLT2','#6ff0c0'),'B':('MAP17','#e9b949')},lig=('7R3','A','Empagliflozina'),cof=[],membrane=True,memch='A',up=('A',21,40)),
 '1X70':dict(name='DPP-4 con sitagliptina',chains={'A':('DPP-4 (monómero A)','#ff9f80'),'B':('DPP-4 (monómero B)','#ffcf80')},lig=('715','A','Sitagliptina'),cof=[]),
 '6BAA':dict(name='Canal KATP de la célula β con glibenclamida',chains={'A':('Kir6.2','#7fd3ff'),'B':('Kir6.2','#7fd3ff'),'C':('Kir6.2','#7fd3ff'),'D':('Kir6.2','#7fd3ff'),'E':('SUR1','#ff8fc7')},lig=('GBM','E','Glibenclamida'),cof=[('ATP','ATP')],membrane=True,memch='ABCD',down=('A',180,352)),
 '7KI0':dict(name='Receptor de GLP-1 con semaglutida y proteína Gs',chains={'R':('Receptor GLP-1','#7fd3ff'),'P':('Semaglutida (péptido)','#ffd36b'),'A':('Gαs','#f2c14e'),'B':('Gβ','#2fc4a8'),'G':('Gγ','#b48cff')},lig=('WF1','P','Semaglutida'),cof=[],membrane=True,memch='R',up=('R',1,999)),
 '6PXV':dict(name='Receptor de insulina con insulina',chains={'A':('Receptor de insulina (A)','#9fd8ff'),'C':('Receptor de insulina (C)','#c8a8ff')},lig=('*','D','Insulina'),pep=True,cof=[]),
}
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
hexrgb=lambda h:[int(h[i:i+2],16) for i in(1,3,5)]

def parse(pid):
    atoms=[];helix=[];sheet=[];hdr={'auth':'','ref':''}
    for L in open(os.path.join(ROOT,'datos',pid+'.pdb')):
        r=L[:6]
        if r=='HELIX ':helix.append((L[19],int(L[21:25]),int(L[33:37])))
        elif r=='SHEET ':sheet.append((L[21],int(L[22:26]),int(L[33:37])))
        elif L.startswith('JRNL        AUTH') and not hdr['auth']:hdr['auth']=L[19:80].strip()
        elif L.startswith('JRNL        REF') and not hdr['ref']:hdr['ref']=' '.join(L[19:80].split())
        elif r=='ENDMDL':break
        elif r in('ATOM  ','HETATM'):
            if L[16] not in ' A':continue
            nm=L[12:16].strip();el=(L[76:78].strip() or nm[0]).capitalize()
            atoms.append(dict(ch=L[21],rn=int(L[22:26]),ic=L[26],res=L[17:20].strip(),nm=nm,el=el,het=r=='HETATM',xyz=np.array([float(L[30:38]),float(L[38:46]),float(L[46:54])])))
    return atoms,helix,sheet,hdr

def ss_fn(helix,sheet):
    H={};
    for c,a,b in helix:
        for r in range(a,b+1):H[(c,r)]='H'
    for c,a,b in sheet:
        for r in range(a,b+1):H.setdefault((c,r),'E')
    return lambda c,r:H.get((c,r),'C')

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
SUB=5

def chain_segments(atoms,ch,ss,col,tf,na=False):
    # na=True: ADN o ARN, la línea pasa por los fósforos (P) en vez de los Cα
    R={}
    for a in atoms:
        if a['ch']!=ch or a['het'] or a['ic']!=' ':continue
        R.setdefault(a['rn'],{})[a['nm']]=tf(a['xyz'])
    if na:
        for d in R.values():
            if 'P' in d:d['CA']=d['P']
    res=[(rn,d) for rn,d in sorted(R.items()) if 'CA' in d]
    if not res:return []
    segs=[[res[0]]]
    for r in res[1:]:
        if np.linalg.norm(r[1]['CA']-segs[-1][-1][1]['CA'])>(0.85 if na else 0.42):segs.append([r])
        else:segs[-1].append(r)
    base=np.array(hexrgb(col),float);out=[]
    for seg in segs:
        if len(seg)<4:continue
        m=len(seg);ca=np.array([d['CA'] for _,d in seg]);s=[ss(ch,rn) for rn,_ in seg]
        ca2=ca.copy()
        for i in range(1,m-1):
            if s[i]=='E':ca2[i]=(ca[i-1]+2*ca[i]+ca[i+1])/4
        W=np.zeros((m,3))
        for i in range(m):
            a=ca[i]-ca[max(i-1,0)];b=ca[min(i+1,m-1)]-ca[i];T=ca[min(i+1,m-1)]-ca[max(i-1,0)];T/=np.linalg.norm(T)+1e-9
            if s[i]=='H':w=np.cross(T,a-b)
            else:w=seg[i][1].get('O',ca[i]+np.cross(T,[0,1,0]))-ca[i]
            w=w-np.dot(w,T)*T;nw=np.linalg.norm(w);w=w/nw if nw>1e-6 else np.cross(T,[0,0,1])
            if i>0 and np.dot(w,W[i-1])<0:w=-w
            W[i]=w
        hw=np.array([.24 if na else .14 if x=='H' else .12 if x=='E' else .04 for x in s])
        P,u=catmull(ca2,SUB);Wu=lerp_arr(W,u);hwu=lerp_arr(hw[:,None],u)[:,0]
        for i in range(m):
            if s[i]=='E' and (i==m-1 or s[i+1]!='E'):
                sel=(u>=i-1)&(u<=i+1e-4)
                if sel.any():t=u[sel]-(i-1);hwu[sel]=np.where(t<.15,.2,.2*(1-t))+.04*t
        # color: tono de la cadena, más claro en hélices, más oscuro en asas
        shade=np.array([1.12 if x=='H' else 1.0 if x=='E' else .78 for x in s])
        cu=lerp_arr(shade[:,None],u)[:,0]
        C=np.clip(base[None,:]*cu[:,None],0,255)
        Wn=np.zeros_like(Wu)
        for k in range(len(P)):
            T=P[min(k+1,len(P)-1)]-P[max(k-1,0)];T/=np.linalg.norm(T)+1e-9
            w=Wu[k]-np.dot(Wu[k],T)*T;Wn[k]=w/(np.linalg.norm(w)+1e-9)
        out.append((P,Wn,hwu,C))
    return out

def bonds_of(L):
    X=np.array([a['p'] for a in L]);B=[]
    for i in range(len(L)):
        for j in range(i+1,len(L)):
            if L[i]['rid']!=L[j]['rid'] and not (L[i]['el'] in('Fe','Zn') or L[j]['el'] in('Fe','Zn')):continue
            lim=.23 if ('Fe' in(L[i]['el'],L[j]['el'])) else .2 if ('Cl' in(L[i]['el'],L[j]['el']) or 'S' in(L[i]['el'],L[j]['el'])) else .19
            if L[i]['el'] in('Zn','Na') or L[j]['el'] in('Zn','Na'):continue
            if np.linalg.norm(X[i]-X[j])<lim:B.append([i,j])
    return B

def build(pid):
    cfg=MOLS[pid];atoms,helix,sheet,hdr=parse(pid);ss=ss_fn(helix,sheet)
    keep=set(cfg['chains'])
    rng={c:(v[2] if len(v)>2 else (-9999,99999)) for c,v in cfg['chains'].items()}
    atoms=[a for a in atoms if a['het'] or a['ch'] not in keep or rng[a['ch']][0]<=a['rn']<=rng[a['ch']][1]]
    prot=[a for a in atoms if a['ch'] in keep and not a['het']]
    # fármaco: la copia en la cadena preferida o la más cercana al centro de la proteína
    lres,lch,lname=cfg['lig'];cands={}
    for a in atoms:
        if lres=='*':
            if a['ch']==lch and not a['het']:cands.setdefault((lch,0),[]).append(a)
        elif a['het'] and a['res']==lres and (a['ch']==lch if lch else a['ch'] in keep):cands.setdefault((a['ch'],a['rn']),[]).append(a)
    keys=sorted(cands,key=lambda k:(0 if k==cfg.get('primary') else 1,k))
    lig=[a for k in keys for a in cands[k]];prim=cands[keys[0]];lc=np.mean([a['xyz'] for a in prim],0)
    # orientación: ejes principales (el más largo en vertical), centro en la proteína
    X=np.array([a['xyz'] for a in prot]);c0=X.mean(0);U=np.linalg.svd(X-c0,full_matrices=False)[2]
    y=U[0];x=U[1]
    if cfg.get('memch'):
        CA={(a['ch'],a['rn']):a['xyz'] for a in prot if a['nm']=='CA'};V=[]
        for c,a0,b0 in helix:
            if c in cfg['memch'] and b0-a0>=17 and (c,a0) in CA and (c,b0) in CA:V.append(CA[(c,b0)]-CA[(c,a0)])
        ref=V[0];n=np.sum([v if np.dot(v,ref)>0 else -v for v in V],0);y=n/np.linalg.norm(n)
        x=np.cross(y,U[2]);x/=np.linalg.norm(x)
    if cfg.get('na_axis'):   # el ADN queda horizontal, de frente a la cámara
        Pn=np.array([a['xyz'] for a in prot if a['ch'] in cfg['na'] and a['nm']=='P']);x=np.linalg.svd(Pn-Pn.mean(0),full_matrices=False)[2][0]
        y=U[cfg['na_axis']]-np.dot(U[cfg['na_axis']],x)*x;y/=np.linalg.norm(y)
    z=np.cross(x,y)
    if cfg.get('up'):
        uc,u0,u1=cfg['up'];upc=np.mean([a['xyz'] for a in prot if a['ch']==uc and u0<=a['rn']<=u1],0)
        if np.dot(upc-c0,y)<0:y=-y;x=-x
    if cfg.get('down'):     # residuos que deben quedar abajo (lado del citoplasma)
        dc,d0,d1=cfg['down'];dnc=np.mean([a['xyz'] for a in prot if a['ch']==dc and d0<=a['rn']<=d1],0)
        if np.dot(dnc-c0,y)>0:y=-y;x=-x
    if np.dot(lc-c0,z)<0:z=-z;x=-x      # el fármaco mira hacia la cámara
    Rm=np.array([x,y,z]);tf=lambda p:(Rm@(p-c0))*.1
    memY=None
    if cfg.get('memch'):
        HY={'LEU','ILE','VAL','PHE','ALA','MET','TRP','CYS'};cas=[(tf(a['xyz'])[1],a['res'] in HY) for a in prot if a['nm']=='CA' and a['ch'] in cfg['memch']]
        ys=np.array([c[0] for c in cas]);hy=np.array([c[1] for c in cas]);best=None
        for y0 in np.arange(ys.min(),ys.max(),.05):
            sel=(ys>y0-1.5)&(ys<y0+1.5)
            if sel.sum()<10:continue
            sc=hy[sel].mean()*np.sqrt(sel.sum())
            if best is None or sc>best[0]:best=(sc,y0)
        memY=round(float(best[1]),3)
    out=dict(id=pid,name=cfg['name'],ref=f"PDB {pid} · {hdr['auth'].split(',')[0].split('.')[-1].title()} et al., {hdr['ref']}".replace('  ',' '),chains=[],mem=bool(cfg.get('membrane')),memY=memY)
    for ch,(nm,col,*_) in cfg['chains'].items():
        na=ch in cfg.get('na',());segs=chain_segments(atoms,ch,ss,col,tf,na)
        if not segs:continue
        P=np.vstack([s[0] for s in segs]);lo=P.min(0);hi=P.max(0)
        enc=[]
        for P_,W_,H_,C_ in segs:
            enc.append(dict(n=len(P_),pos=b64(np.round((P_-lo)/(hi-lo)*65535).astype(np.uint16)),w=b64(np.clip(np.round(W_*127),-127,127).astype(np.int8)),
                h=b64(np.clip(np.round(H_/.25*255),0,255).astype(np.uint8)),c=b64(np.clip(C_,0,255).astype(np.uint8))))
        cx=np.array([a['xyz'] for a in prot if a['ch']==ch and a['nm']==('P' if na else 'CA')]);cm=cx.mean(0);d=cm-lc
        if np.linalg.norm(d)<8:d=c0+Rm[1]*30-lc          # cadena centrada en el fármaco: rótulo hacia arriba
        d/=np.linalg.norm(d);far=cx[np.argmax((cx-cm)@d)];cen=tf(cm+(far-cm)*.6)
        out['chains'].append(dict(ch=ch,name=nm,col=col,min=lo.round(4).tolist(),max=hi.round(4).tolist(),segs=enc,anchor=cen.round(3).tolist()))
    def small(L,name):
        for a in L:a['p']=tf(a['xyz']);a['rid']=(a['ch'],a['rn'])
        if name==lname.split(' (')[0] and cfg.get('pep'):
            for a in L:a['rid']=0
        return dict(name=name,pos=[a['p'].round(3).tolist() for a in L],el=[a['el'] for a in L],bonds=bonds_of(L))
    out['lig']=small([a for a in lig if a['el']!='H'],lname.split(' (')[0])
    out['lig']['copies']=[[cfg.get('names',{}).get(k,lname if len(keys)>1 and cfg.get('names') else lname.split(' (')[0]),tf(np.mean([a['xyz'] for a in cands[k]],0)).round(3).tolist()] for k in keys]
    # cofactores: las copias cercanas al fármaco (o la más cercana)
    out['cof']=[]
    for res,nm in cfg['cof']:
        groups={}
        for a in atoms:
            if a['het'] and a['res']==res and a['ch'] in keep|{' '}|set('ABCDEFGHIJKLMNOPQRSTUVWXYZ'):groups.setdefault((a['ch'],a['rn']),[]).append(a)
        if not groups:continue
        d={k:min(np.linalg.norm(a['xyz']-lc) for a in g) for k,g in groups.items()}
        sel=[k for k in groups if d[k]<14] or [min(d,key=d.get)]
        sel=sorted(sel,key=d.get)[:3]
        L=[a for k in sel for a in groups[k] if a['el']!='H']
        out['cof'].append(small(L,nm))
    # bolsillo: residuos con algún átomo a < 4.2 Å del fármaco (cadena lateral + CA)
    LX=np.array([a['xyz'] for a in lig]);near={}
    for a in prot:
        if np.min(np.linalg.norm(LX-a['xyz'],axis=1))<4.2:near[(a['ch'],a['rn'])]=a['res']
    pk=[a for a in prot if (a['ch'],a['rn']) in near and a['nm'] not in('N','C','O') and a['el']!='H']
    po=small(pk,'Bolsillo de unión');dist={k:np.min(np.linalg.norm(LX[:,None]-np.array([a['xyz'] for a in prot if (a['ch'],a['rn'])==k])[None],axis=2)) for k in near}
    AA={'DA':'A','DC':'C','DG':'G','DT':'T','ALA':'Ala','ARG':'Arg','ASN':'Asn','ASP':'Asp','CYS':'Cys','GLN':'Gln','GLU':'Glu','GLY':'Gly','HIS':'His','ILE':'Ile','LEU':'Leu','LYS':'Lys','MET':'Met','PHE':'Phe','PRO':'Pro','SER':'Ser','THR':'Thr','TRP':'Trp','TYR':'Tyr','VAL':'Val'}
    po['res']=[[AA.get(near[k],near[k])+str(k[1]),tf(np.mean([a['xyz'] for a in pk if (a['ch'],a['rn'])==k],0)).round(3).tolist()] for k in sorted(near,key=dist.get)[:4]]
    out['pocket']=po
    s=json.dumps(out,separators=(',',':'),ensure_ascii=False)
    open(os.path.join(ROOT,'mol',pid+'.json'),'w').write(s)
    print(pid,len(out['chains']),'cadenas',len(out['lig']['pos']),'át. fármaco',len(near),'residuos bolsillo',round(len(s)/1e3),'kB')

if __name__=='__main__':
    for pid in (sys.argv[1:] or MOLS):build(pid.upper())
