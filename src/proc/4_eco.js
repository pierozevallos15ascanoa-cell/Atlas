/* ================= Ecógrafo simulado (pestaña POCUS) =================
   Pedido de Piero: «escanear todo el cuerpo del paciente, que sea real, lo más realista posible».
   eco.json (scripts/construir_eco.py) trae la anatomía real del maniquí (BodyParts3D) como un volumen de
   tejidos de 4,5 mm. Cada cuadro se corta con el plano de la sonda y se forma la imagen con física simplificada:
   retrodispersión con moteado (speckle) de Rayleigh fijo al tejido, ecos especulares en las interfaces,
   atenuación y TGC, sombra acústica (hueso, cálculo), refuerzo posterior (líquido), reverberación (líneas A),
   sombra sucia del gas, deslizamiento pleural, respiración, latido y Doppler color con aliasing.
   Todo es simulación docente (esquema): no es la imagen de un paciente. */
const ECO={st:0,L:null,P:null,FX:null,FY:null,meta:null,nx:0,ny:0,nz:0,lo:[0,0,0],pitch:.0045};
const CMU=.0196;           // unidades del maniquí por cm
function b64u8(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
async function inflateZ(s){const ds=new DecompressionStream('deflate');return new Uint8Array(await new Response(new Blob([b64u8(s)]).stream().pipeThrough(ds)).arrayBuffer())}
function ecoLoad(){if(ECO.st)return;ECO.st=1;
  fetch('eco.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(async m=>{
    ECO.meta=m;[ECO.nx,ECO.ny,ECO.nz]=m.dim;ECO.lo=m.lo;ECO.pitch=m.pitch;
    [ECO.L,ECO.P,ECO.FX,ECO.FY]=await Promise.all([inflateZ(m.vol),inflateZ(m.pat),inflateZ(m.fx),inflateZ(m.fy)]);
    ecoTables();ECO.st=2;ecoGeom();if(typeof renderPocusCard==='function')renderPocusCard()}).catch(e=>{console.error(e);ECO.st=-1})}

/* ---------- tejidos: retrodispersión media, atenuación (dB/cm/MHz), impedancia, tipo ---------- */
// tipo: 0 tejido, 1 líquido/sangre, 2 hueso, 3 aire (pulmón), 4 gas (tubo digestivo, tráquea), 5 cartílago
const ECH=new Float32Array(256),ATT=new Float32Array(256),ZI=new Float32Array(256),KIND=new Uint8Array(256),CAP=new Float32Array(256),NAME=[];
function ecoTables(){const T=ECO.meta.T,set=(k,e,a,z,kind,cap,n)=>{const i=typeof k==='number'?k:T[k];if(i===undefined)return;ECH[i]=e;ATT[i]=a;ZI[i]=z;KIND[i]=kind;CAP[i]=cap||0;NAME[i]=n||''};
  for(let i=0;i<256;i++){ECH[i]=.3;ATT[i]=.6;ZI[i]=1.62;KIND[i]=0}
  set('fuera',0,0,.0004,3,0,'');
  set('dermis',.62,.9,1.66,0,.2,'Piel');set('grasa',.13,.55,1.40,0,0,'Grasa subcutánea');set('fondo',.46,.6,1.48,0,0,'');
  set('musculo',.2,1.0,1.70,0,0,'Músculo');set('higado',.36,.5,1.65,0,.32,'Hígado');set('bazo',.38,.5,1.65,0,.3,'Bazo');
  set('corteza',.24,.6,1.62,0,.35,'Riñón');set('medula',.09,.6,1.62,0,0,'Pirámide renal');set('seno',.78,.7,1.45,0,0,'Seno renal');
  set('pancreas',.5,.6,1.62,0,.1,'Páncreas');set('suprarrenal',.3,.6,1.62,0,0,'Suprarrenal');
  set('estomago',.3,.7,1.64,0,.2,'Estómago');set('delgado',.32,.7,1.64,0,.15,'Intestino delgado');set('colon',.32,.7,1.64,0,.15,'Colon');
  set('estomago_luz',.05,.3,1.53,1,0,'Estómago');set('delgado_luz',.12,.4,1.55,1,0,'Intestino delgado');set('colon_luz',.3,.8,1.6,0,0,'Colon');
  set('vejiga',.006,.28,1.53,1,.4,'Vejiga');set('prostata',.28,.6,1.62,0,.1,'Próstata');
  set('pulmon',.3,10,.0004,3,0,'Pulmón');set('traquea',.3,10,.0004,4,0,'Tráquea');set('esofago',.3,.7,1.64,0,.1,'Esófago');
  set('miocardio',.3,.9,1.67,0,.15,'Miocardio');set('valva',.85,.9,1.70,0,0,'Válvula');
  set('vi',.012,.25,1.61,1,0,'VI');set('vd',.012,.25,1.61,1,0,'VD');set('ai',.012,.25,1.61,1,0,'AI');set('ad',.012,.25,1.61,1,0,'AD');
  set('vesicula',.004,.25,1.53,1,.35,'Vesícula');set('hueso',1,30,7.8,2,0,'Hueso');set('cartilago',.07,.9,1.75,5,0,'Cartílago');
  set('tiroides',.85,.6,1.64,0,.25,'Tiroides');set('diafragma',.3,.8,1.70,0,.25,'Diafragma');
  for(const k in ECO.meta.vasos){const v=ECO.meta.vasos[k];set(+k,.01,.25,1.61,1,.25,v.n)}
  // patologías (etiquetas virtuales 200+)
  set(200,.004,.25,1.52,1,0,'Líquido libre');set(201,.006,.25,1.52,1,0,'Derrame pericárdico');set(202,.008,.25,1.52,1,0,'Derrame pleural');
  set(203,.36,.8,1.64,0,0,'Pulmón colapsado');set(204,.9,.9,1.7,0,0,'Pericardio');set(205,1,30,7.8,2,0,'Cálculo');set(206,.4,.7,1.64,0,0,'Trombo mural');
  set(207,.01,.25,1.61,1,.3,'Aneurisma');set(208,.006,.28,1.53,1,.4,'Vejiga');set(209,.003,.25,1.52,1,0,'Seno renal dilatado');set(210,.02,.25,1.52,1,0,'Ascitis');
  set(211,2.2,4,2.4,0,.8,'Válvula aórtica');
  set(212,.6,.9,1.66,0,.2,'');set(213,.42,.55,1.63,0,.25,'Testículo');set(214,.95,.7,1.7,0,0,'Mediastino testicular');set(215,.5,.6,1.63,0,.1,'Epidídimo');
  set(216,.004,.25,1.52,1,0,'Líquido (túnica vaginal)');set(217,.09,.5,1.6,0,.2,'Masa testicular');set(218,.22,.6,1.5,0,0,'');
  set(219,.3,.6,1.62,0,.3,'Masa renal');set(220,.34,.6,1.62,0,.25,'Masa vesical');set(221,.07,.6,1.6,0,.15,'Nódulo tiroideo');set(222,1.6,1.2,1.9,0,0,'Microcalcificación');
  set(223,.55,.6,1.66,0,.1,'Metástasis');set(224,.05,.6,1.6,0,0,'')}

/* ---------- moteado: textura 3D periódica de amplitud Rayleigh (suma compleja filtrada) ---------- */
const SPN=64,SPK=new Float32Array(SPN*SPN*SPN);
(function(){let s=1234567;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296},g=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2832*rnd());
  const N=SPN,re=new Float32Array(N*N*N),im=new Float32Array(N*N*N);for(let i=0;i<re.length;i++){re[i]=g();im[i]=g()}
  const K=[.12,.24,.28,.24,.12],blur=(a,st)=>{const o=new Float32Array(a.length);for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(let k=-2;k<=2;k++){let X=x,Y=y,Z=z;if(st===0)X=(x+k+N)%N;else if(st===1)Y=(y+k+N)%N;else Z=(z+k+N)%N;v+=K[k+2]*a[X+N*(Y+N*Z)]}o[x+N*(y+N*z)]=v}return o};
  let a=re,b=im;for(const st of [0,1,2]){a=blur(a,st);b=blur(b,st)}let m=0;for(let i=0;i<SPK.length;i++){SPK[i]=Math.hypot(a[i],b[i]);m+=SPK[i]}m/=SPK.length;for(let i=0;i<SPK.length;i++)SPK[i]/=m})();
let SPC=1/0.0011;  // un grano ≈ 0,55 mm a 3,5 MHz (más fino a más frecuencia)
function spk(x,y,z){x*=SPC;y*=SPC;z*=SPC;const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),fx=x-xi,fy=y-yi,fz=z-zi,N=SPN,
  x0=((xi%N)+N)%N,y0=((yi%N)+N)%N,z0=((zi%N)+N)%N,x1=(x0+1)%N,y1=(y0+1)%N,z1=(z0+1)%N,a=N*N,
  c00=SPK[x0+N*y0+a*z0]*(1-fx)+SPK[x1+N*y0+a*z0]*fx,c10=SPK[x0+N*y1+a*z0]*(1-fx)+SPK[x1+N*y1+a*z0]*fx,
  c01=SPK[x0+N*y0+a*z1]*(1-fx)+SPK[x1+N*y0+a*z1]*fx,c11=SPK[x0+N*y1+a*z1]*(1-fx)+SPK[x1+N*y1+a*z1]*fx;
  return (c00*(1-fy)+c10*fy)*(1-fz)+(c01*(1-fy)+c11*fy)*fz}
function hsh(a,b,c){let h=Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296}

/* ---------- estado del ecógrafo ---------- */
const PROBES={c:{n:'Convexa',code:'C5-2',f:3.5,fov:62,rc:4.5,w:0,d:[6,8,10,12,14,16,18,20,24],d0:16,nl:150,pre:'Abd'},
  l:{n:'Lineal',code:'L12-4',f:8,fov:0,rc:0,w:3.8,d:[2,3,4,5,6,8],d0:5,nl:128,pre:'Vasc'},
  s:{n:'Sectorial',code:'P4-2',f:2.8,fov:80,rc:.5,w:0,d:[8,10,12,14,16,18,20,24],d0:16,nl:140,pre:'Card'}};
const US={pt:'c',depth:16,gain:0,rot:0,tilt:0,dop:false,mm:false,freeze:false,lab:true,
  p:null,n:null,u:null,b:null,w:null,ok:false,pat:{},t0:performance.now(),seen:null};
const NS=300;let BUF=new Float32Array(160*NS),IMG8=new Uint8ClampedArray(160*NS),COL=new Float32Array(160*NS),LBL=new Uint8Array(160*NS);
let LUT=null,LUTF=null,LUTG=null,LUTW=0,LUTH=0,IMX=0,IMY=0,IMW=0,IMH=0;
const MMW=320,MM=new Uint8ClampedArray(MMW*NS);let mmX=0;
/* patologías activas: ff=[Morison,pelvis,esplenorrenal] en pasos de 4,5 mm; pe=derrame pericárdico (vóxeles);
   pl=[derecho,izquierdo] altura del derrame pleural en cm; ptx=[der,izq]; bl= líneas B; litio, hidro, aaa, globo */
function patSet(o){US.pat=Object.assign({ff:[0,0,0],pe:0,pl:[0,0],ptx:[0,0],bl:0,lit:0,hidro:0,aaa:0,globo:0,asc:0,ea:0,litr:0,litu:0,crr:0,met:0,sem:0,vej:0,tir:0},o||{})}
patSet();

/* ---------- geometría de la sonda ---------- */
function ecoPose(p,n){US.p=p.clone();US.n=n.clone().normalize();ecoBasis()}
function ecoBasis(){if(!US.p)return;const n=US.n;
  // u0: indicador hacia la cabeza (proyección de +y en el plano de la piel); si la piel mira arriba/abajo, hacia adelante
  let u0=new THREE.Vector3(0,1,0).addScaledVector(n,-n.y);if(u0.lengthSq()<.02)u0=new THREE.Vector3(0,0,1).addScaledVector(n,-n.z);u0.normalize();
  const u=u0.clone().applyAxisAngle(n,RAD(US.rot)),w=new THREE.Vector3().crossVectors(u,n).normalize();
  const t=RAD(US.tilt),b=n.clone().multiplyScalar(-Math.cos(t)).addScaledVector(w,Math.sin(t)).normalize();
  US.u=u;US.b=b;US.w=w;US.ok=true;
  const y=b.clone().negate(),z=new THREE.Vector3().crossVectors(u,y).normalize(),M=new THREE.Matrix4().makeBasis(u,y,z);
  if(probe.userData.k!==US.pt)buildProbe(US.pt);
  probe.visible=true;probe.position.copy(US.p).addScaledVector(n,US.comp?-.6*CMU:.001);probe.quaternion.setFromRotationMatrix(M);fanUpd()}
// abanico translúcido del plano de corte en el 3D
const fan=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:'#5ad1ff',transparent:true,opacity:.2,side:THREE.DoubleSide,depthTest:false,depthWrite:false}));
fan.renderOrder=30;fan.visible=false;root.add(fan);
function lineGeo(j,nl){const P=PROBES[US.pt],s=nl>1?j/(nl-1):.5;
  if(P.w){return{o:US.p.clone().addScaledVector(US.u,(.5-s)*P.w*CMU),d:US.b.clone()}}
  const th=RAD((s-.5)*P.fov),d=US.b.clone().multiplyScalar(Math.cos(th)).addScaledVector(US.u,-Math.sin(th)*(US.pt==='s'?-1:1)).normalize();
  const apex=US.p.clone().addScaledVector(US.b,-P.rc*CMU);return{o:apex.addScaledVector(d,P.rc*CMU),d}}
function fanUpd(){if(!US.ok){fan.visible=false;return}const n=24,pos=[];const D=US.depth*CMU;
  for(let k=0;k<n;k++){const a=lineGeo(k,n),b=lineGeo(k+1,n);const A0=a.o,A1=a.o.clone().addScaledVector(a.d,D),B0=b.o,B1=b.o.clone().addScaledVector(b.d,D);
    pos.push(A0.x,A0.y,A0.z,A1.x,A1.y,A1.z,B1.x,B1.y,B1.z,A0.x,A0.y,A0.z,B1.x,B1.y,B1.z,B0.x,B0.y,B0.z)}
  fan.geometry.dispose();fan.geometry=new THREE.BufferGeometry();fan.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fan.visible=tab==='pocus'}

/* ---------- conversión de barrido (sector → píxeles) ---------- */
function ecoGeom(){const cvs=$('uscv');if(!cvs)return;const W2=cvs.width,H2=cvs.height,P=PROBES[US.pt],D=US.depth,nl=P.nl;
  if(BUF.length<nl*NS){BUF=new Float32Array(nl*NS);IMG8=new Uint8ClampedArray(nl*NS);COL=new Float32Array(nl*NS);LBL=new Uint8Array(nl*NS)}
  const mm=US.mm,top=26,bot=mm?H2*.5:H2-14,left=46,right=W2-46;IMX=left;IMY=top;IMW=right-left;IMH=bot-top;
  let sc,cx,cy,half=RAD(P.fov/2);
  if(P.w){sc=Math.min(IMW/P.w,IMH/D);cx=(left+right)/2;cy=top}
  else{const R=P.rc+D,wd=2*R*Math.sin(half),ht=R-P.rc*Math.cos(half);sc=Math.min(IMW/wd,IMH/ht);cx=(left+right)/2;cy=top-P.rc*Math.cos(half)*sc}
  ECO.sc=sc;ECO.cx=cx;ECO.cy=cy;
  LUTW=W2;LUTH=H2;LUT=new Int32Array(W2*H2).fill(-1);LUTF=new Float32Array(W2*H2);LUTG=new Float32Array(W2*H2);
  const y1=Math.ceil(bot);
  for(let py=top;py<y1;py++)for(let px=0;px<W2;px++){let j,i;
    if(P.w){const x=(px-cx)/sc,r=(py-cy)/sc;if(Math.abs(x)>P.w/2||r<0||r>D)continue;j=(x/P.w+.5)*(nl-1);i=r/D*(NS-1)}
    else{const x=(px-cx)/sc,y=(py-cy)/sc,R=Math.hypot(x,y),th=Math.atan2(x,y);if(Math.abs(th)>half)continue;const r=R-P.rc;if(r<0||r>D)continue;j=(th/half*.5+.5)*(nl-1);i=r/D*(NS-1)}
    const j0=Math.min(nl-2,Math.floor(j)),i0=Math.min(NS-2,Math.floor(i)),k=py*W2+px;LUT[k]=j0*NS+i0;LUTF[k]=j-j0;LUTG[k]=i-i0}
  fanUpd()}

/* ---------- tiempo fisiológico ---------- */
function breath(t){return .5-.5*Math.cos(6.2832*t/4.2)}            // 0 espiración → 1 inspiración
function cardio(t){const T=.8,ph=(t%T)/T;return{ph,sys:ph<.36?Math.pow(Math.sin(Math.PI*ph/.36),1.3):0,dia:ph>.42&&ph<.95?Math.sin(Math.PI*(ph-.42)/.53):0}}
function artWave(t,dia){const T=.8,ph=(t%T)/T;return ph<.3?Math.sin(Math.PI*ph/.3):dia*(1-(ph-.3)/.7)}

/* ---------- lectura del volumen (con patologías) ---------- */
const TQ={};function tq(k){return TQ[k]!==undefined?TQ[k]:(TQ[k]=ECO.meta.T[k])}
let AAA=null;
function corner(idx,l){const pv=ECO.P[idx];if(!pv)return US.pat.hidro&&l===TQS&&ECO._x>0?209:l;const S=US.pat;
  if(pv<64){const r=((pv-1)/21)|0,st=(pv-1)%21;if(st<S.ff[r]||S.asc&&st<S.asc)return S.asc?210:200}
  else if(pv<80){const d=pv-64;if(S.pe){if(d<=S.pe)return 201;if(d===S.pe+1)return 204}else if(d===1&&l!==TQP)return 204}
  else if(pv>=96&&pv<160){const v=pv-96,side=v>>5,h=(v&31)>>1,deep=v&1;if(S.pl[side]>h)return deep?203:202}
  return US.pat.hidro&&l===TQS&&ECO._x>0?209:l}
let TQS=-1,TQP=-1,LBONE=-1;const VL=new Int32Array(8),VW=new Float32Array(8);
// etiqueta con bordes suaves: votación trilineal de los 8 vóxeles vecinos (contornos lisos, no en escalones)
function labAt(x,y,z,dj){const E=ECO,p=E.pitch;ECO._x=x;
  if(y<.01&&y>-.16&&x>-.075&&x<.075&&z>-.02){const e=escLab(x,y,z);if(e)return e}
  const fx=(x-E.lo[0])/p-.5+dj*.35,fy=(y-E.lo[1])/p-.5+dj*.25,fz=(z-E.lo[2])/p-.5-dj*.3;
  const xi=Math.floor(fx),yi=Math.floor(fy),zi=Math.floor(fz);
  if(xi<0||yi<0||zi<0||xi>=E.nx-1||yi>=E.ny-1||zi>=E.nz-1)return 0;
  const ax=fx-xi,ay=fy-yi,az=fz-zi,nx=E.nx,nxy=nx*E.ny,b=xi+nx*yi+nxy*zi,L=E.L;let n=0,l=0;
  for(let c=0;c<8;c++){const ox=c&1,oy=(c>>1)&1,oz=c>>2,idx=b+ox+nx*oy+nxy*oz,w=(ox?ax:1-ax)*(oy?ay:1-ay)*(oz?az:1-az);
    l=L[idx];let ww=w;if(E.P[idx]||l===TQS){l=corner(idx,l);if(l>=200&&l!==204)ww=w*2.4}else if(l===LBONE)ww=w*.55;let k=0;while(k<n&&VL[k]!==l)k++;if(k===n){VL[n]=l;VW[n]=ww;n++}else VW[k]+=ww}
  let bi=0;for(let k=1;k<n;k++)if(VW[k]>VW[bi])bi=k;l=VL[bi];const S=US.pat;
  if(S.globo&&US.glob){const g=US.glob,dx=(x-g[0])/g[3],dy=(y-g[1])/g[4],dz=(z-g[2])/g[5],q=dx*dx+dy*dy+dz*dz;if(q<1)return q>.95?tq('vejiga'):208}
  if(S.lit&&US.stone){const s=US.stone,dx=x-s[0],dy=y-s[1],dz=z-s[2];if(dx*dx+dy*dy+dz*dz<s[3]*s[3])return 205}
  if(S.aaa&&AAA&&y>AAA.y0&&y<AAA.y1){const c=AAA.at(y),dx=x-c[0],dz=z-c[2],r=Math.hypot(dx,dz),R=AAA.R(y);if(r<R)return r<R*.62?207:206}
  if(S.ea&&AV){ // estenosis aórtica (esquema): válvula gruesa y calcificada que casi no abre + hipertrofia concéntrica del VI
    const dx=x-AV[0],dy=y-AV[1],dz=z-AV[2],r2=dx*dx+dy*dy+dz*dz;
    if(r2<AV[3]*AV[3]){if(l===tq('valva'))return 211;if((l===22||l===40||l===21)&&r2<AV[4]*AV[4]&&spk(x*.45,y*.45,z*.45)>.8)return 211}
    if(l===22){const L=E.L,id=Math.round((x-E.lo[0])/p-.5)+nx*(Math.round((y-E.lo[1])/p-.5)+E.ny*Math.round((z-E.lo[2])/p-.5)),m=tq('miocardio');
      for(const k of [1,2])if(L[id+k]===m||L[id-k]===m||L[id+k*nx]===m||L[id-k*nx]===m||L[id+k*nxy]===m||L[id-k*nxy]===m)return m}}
  if(MS){ // cálculos y masas (esquema)
    const q=(c,r)=>{const dx=x-c[0],dy=y-c[1],dz=z-c[2];return (dx*dx+dy*dy+dz*dz)/(r*r)};
    if(S.litr&&q(MS.kr,MS.kr[3])<1)return 205;
    if(S.litu&&q(MS.ul,MS.ul[3])<1)return 205;
    if(S.crr){const d=q(MS.rm,MS.rm[3]*(1+.1*Math.sin(x*400)*Math.sin(y*330)));if(d<1)return d>.82?224:219}
    if(S.met&&l===tq('higado'))for(const c of MS.mt){const d=q(c,c[3]);if(d<1)return d>.55?224:223}
    if(S.vej&&q(MS.bm,MS.bm[3]*(1+.18*Math.sin(x*520+z*300)*Math.sin(y*460)))<1&&(l===tq('vejiga')||l===208))return 220;
    if(S.tir&&MS.tn){const c=MS.tn,dx=(x-c[0])/c[3],dy=(y-c[1])/c[4],dz=(z-c[2])/c[5],d=dx*dx+dy*dy+dz*dz*(1+.25*Math.sin(x*700)*Math.sin(y*600));
      if(d<1&&l===tq("tiroides"))return spk(x*2.6,y*2.6,z*2.6)>2.25?222:221}}
  return l}
/* escroto y testículos (esquema: el maniquí no los tiene; se dibujan entre los muslos) */
const ESC={c:[0,-.07,.035],a:[.062,.05,.042],t:[[-.029,-.074,.036],[.029,-.074,.036]],ta:[.026,.043,.028]};
function escLab(x,y,z){const C=ESC.c,A=ESC.a,dx=(x-C[0])/A[0],dy=(y-C[1])/A[1],dz=(z-C[2])/A[2],q=dx*dx+dy*dy+dz*dz;if(q>=1)return 0;
  if(q>.8||Math.abs(x)<.0025)return 212;const S=US.pat;
  for(let k=0;k<2;k++){const t=ESC.t[k],a=ESC.ta,ux=(x-t[0])/a[0],uy=(y-t[1])/a[1],uz=(z-t[2])/a[2],r=ux*ux+uy*uy+uz*uz;
    if(r<1){if(S.sem&&k===0){const m=[-.026,-.068,.042],R=.9*CMU*(1+.12*Math.sin(x*600)*Math.sin(y*500)),mx=x-m[0],my=y-m[1],mz=z-m[2];if(mx*mx+my*my+mz*mz<R*R)return 217}
      if(uz<-.62&&Math.abs(ux)<.14)return 214;return 213}
    const ex=x-t[0],ey=y-(t[1]+.036),ez=z-(t[2]-.022);if(ex*ex+ey*ey+ez*ez<(1.15*CMU)**2)return 215;
    if(r<1.22&&uz>0)return 216}
  return 218}
/* posiciones de los cálculos y masas, calculadas una vez desde la anatomía del volumen */
let MS=null;
function ecoMasas(){const E=ECO,L=E.L,nx=E.nx,ny=E.ny,p=E.pitch,r=E.meta.ref,c=i=>[E.lo[0]+(i%nx+.5)*p,E.lo[1]+((Math.floor(i/nx)%ny)+.5)*p,E.lo[2]+(Math.floor(i/(nx*ny))+.5)*p];
  const at=(x,y,z)=>{const xi=Math.round((x-E.lo[0])/p-.5),yi=Math.round((y-E.lo[1])/p-.5),zi=Math.round((z-E.lo[2])/p-.5);return L[xi+nx*(yi+ny*zi)]};
  const cen=(test)=>{let a=0,b=0,d=0,n=0;for(let i=0;i<L.length;i++)if(test(L[i],i)){const q=c(i);a+=q[0];b+=q[1];d+=q[2];n++}return n?[a/n,b/n,d/n]:null};
  const sn=tq('seno'),cz=tq('corteza'),md=tq('medula'),hg=tq('higado'),vj=tq('vejiga'),ti=tq('tiroides');
  // riñón derecho: seno renal (polo inferior) y polo superior
  const rd=cen((l,i)=>(l===sn)&&c(i)[0]<0)||r.rinones[0];let ys=[];for(let i=0;i<L.length;i++)if((L[i]===cz||L[i]===md||L[i]===sn)&&Math.abs(c(i)[0]-rd[0])<.04){const q=c(i);if(Math.abs(q[2]-rd[2])<.04)ys.push(q[1])}
  ys.sort((a,b)=>a-b);const ytop=ys.length?ys[Math.floor(ys.length*.93)]:rd[1]+.05,ybot=ys.length?ys[Math.floor(ys.length*.1)]:rd[1]-.05;
  const kr=[rd[0],rd[1]-.3*(rd[1]-ybot),rd[2],.6*CMU];
  const rm=[rd[0]-.012,ytop-.01,rd[2]-.004,2.3*CMU];
  // unión ureterovesical izquierda (detrás y a la izquierda del cuello de la vejiga)
  const bv=r.vejiga;let bot=bv[1];for(let k=0;k<40;k++){if(at(bv[0],bot-.0045,bv[2])!==vj)break;bot-=.0045}
  // en la altura del corte suprapúbico: pared posterior de la vejiga a cada lado del trígono
  const yu=bv[1]-.015,pw=(xx)=>{let zz=bv[2];for(let k=0;k<60;k++){if(at(xx,yu,zz-.0025)!==vj)break;zz-=.0025}return zz};
  const zl=pw(bv[0]+.02),zr=pw(bv[0]-.02);
  const ul=[bv[0]+.02,yu,zl-.3*CMU,.45*CMU];
  // pared de la vejiga: hacia atrás e izquierda desde el centro
  const dir=[.45,-.2,-.87];let k=0;for(;k<60;k++){const s=k*.0025;if(at(bv[0]+dir[0]*s,bv[1]+dir[1]*s,bv[2]+dir[2]*s)!==vj)break}
  const sw=k*.0025-.9*CMU,bm=[bv[0]+dir[0]*sw,bv[1]+dir[1]*sw,bv[2]+dir[2]*sw,1.4*CMU];
  // metástasis: puntos hondos del hígado (rodeados de hígado a 2 cm)
  const mt=[],o=Math.round(2*CMU/p);
  // cuatro lesiones fijas dentro del corte subcostal oblicuo (ventana «Hígado»); el resto al azar
  for(const a of [[-.118,.641,.073,1.3*CMU],[-.139,.634,-.001,1.6*CMU],[-.153,.645,-.077,1*CMU],[-.165,.596,-.038,.9*CMU]])if(at(a[0],a[1],a[2])===hg)mt.push(a);let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  for(let tr=0;tr<4000&&mt.length<7;tr++){const i=Math.floor(rnd()*L.length);if(L[i]!==hg)continue;if(L[i+o]!==hg||L[i-o]!==hg||L[i+o*nx]!==hg||L[i-o*nx]!==hg||L[i+o*nx*ny]!==hg||L[i-o*nx*ny]!==hg)continue;
    const q=c(i);if(mt.some(m=>Math.hypot(m[0]-q[0],m[1]-q[1],m[2]-q[2])<4*CMU))continue;mt.push([q[0],q[1],q[2],(1+.9*rnd())*CMU])}
  // nódulo del lóbulo tiroideo derecho: más alto (antero-posterior) que ancho
  const td=cen((l,i)=>l===ti&&c(i)[0]<-.006);const tn=td?[td[0]+.002,td[1],td[2]+.004,.5*CMU,.62*CMU,.7*CMU]:null;
  // chorros ureterales: orificios a cada lado del trígono
  const jo=[[bv[0]-.02,yu,zr+.4*CMU],[bv[0]+.02,yu,zl+.4*CMU]];
  MS={kr,rm,ul,bm,mt,tn,jo,bv}}
// válvula aórtica: vóxeles de válvula junto a la raíz de la aorta ascendente (se busca una vez)
let AV=null;
function ecoAV(){const E=ECO,L=E.L,nx=E.nx,ny=E.ny,p=E.pitch,c=i=>[E.lo[0]+(i%nx+.5)*p,E.lo[1]+((Math.floor(i/nx)%ny)+.5)*p,E.lo[2]+(Math.floor(i/(nx*ny))+.5)*p];
  let ymin=9,root=null;for(let i=0;i<L.length;i++)if(L[i]===40){const q=c(i);if(q[1]<ymin){ymin=q[1];root=q}}if(!root)return;
  const vt=tq('valva');let sx=0,sy=0,sz=0,n=0;for(let i=0;i<L.length;i++)if(L[i]===vt){const q=c(i),d=Math.hypot(q[0]-root[0],q[1]-root[1],q[2]-root[2]);if(d<1.6*CMU){sx+=q[0];sy+=q[1];sz+=q[2];n++}}
  AV=n?[sx/n,sy/n,sz/n,1.5*CMU,.95*CMU]:[root[0],root[1],root[2],1.5*CMU,.95*CMU]}
function flowAt(x,y,z){const E=ECO,p=E.pitch;const xi=Math.round((x-E.lo[0])/p-.5),yi=Math.round((y-E.lo[1])/p-.5),zi=Math.round((z-E.lo[2])/p-.5);
  if(xi<0||yi<0||zi<0||xi>=E.nx||yi>=E.ny||zi>=E.nz)return null;const i=xi+E.nx*(yi+E.ny*zi),a=E.FX[i],b=E.FY[i];if(!a)return null;
  let ox=(a-1)/254*2-1,oy=(b-1)/254*2-1,oz=1-Math.abs(ox)-Math.abs(oy);if(oz<0){const t=ox;ox=(1-Math.abs(oy))*Math.sign(t||1);oy=(1-Math.abs(t))*Math.sign(oy||1)}
  const n=Math.hypot(ox,oy,oz)||1;return[ox/n,oy/n,oz/n]}
function ecoRefs(){const r=ECO.meta.ref;ecoAV();ecoMasas();
  const vf=r.calculo||r.vesicula_fondo;US.stone=[vf[0],vf[1],vf[2],.75*CMU];
  const vj=r.vejiga;US.glob=[vj[0],vj[1]+3.2*CMU,vj[2]+.4*CMU,6*CMU,6.5*CMU,4.8*CMU];
  const A=r.aorta.slice().sort((a,b)=>a[1]-b[1]);if(A.length>2){const y0=A[0][1],y1=A[A.length-1][1];
    AAA={y0:y0+1*CMU,y1:y0+(y1-y0)*.55,at:y=>{let k=0;while(k<A.length-2&&A[k+1][1]<y)k++;const a=A[k],b=A[k+1],t=Math.max(0,Math.min(1,(y-a[1])/((b[1]-a[1])||1)));return[a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t]},
      R:function(y){const m=(this.y0+this.y1)/2,h=(this.y1-this.y0)/2,q=1-Math.pow((y-m)/h,2);return (1.1+1.5*Math.max(0,q))*CMU}}}}

/* ---------- formación de la imagen ---------- */
function ecoScan(t){if(ECO.st!==2||!US.ok)return false;if(!US.stone)ecoRefs();if(TQS<0){TQS=tq('seno');TQP=tq('pulmon');LBONE=tq('hueso')}
  const P=PROBES[US.pt],nl=P.nl,D=US.depth,dr=D/(NS-1),f=P.f,dU=dr*CMU,S=US.pat,ref=ECO.meta.ref;
  const br=breath(t),cd=cardio(t),hc=ref.corazon,Rh=.15,ks=.085*cd.sys-.03*cd.dia;
  SPC=1/0.0011*Math.pow(f/3.5,1.15);const att0=.5*f*.2303*dr,tgc=Math.exp(att0),gainLin=Math.pow(10,US.gain/20),slideY=br*1.6*CMU;
  const cav=ref.cav,ap=ref.apex,dirLV=nrm3([ap[0]-cav.ai[0],ap[1]-cav.ai[1],ap[2]-cav.ai[2]]),dirRV=nrm3([ap[0]-cav.ad[0],ap[1]-cav.ad[1],ap[2]-cav.ad[2]]);
  const iDL=tq('delgado_luz'),iCL=tq('colon_luz'),iEL=tq('estomago_luz'),iDia=tq('diafragma'),iLiv=tq('higado'),iBaz=tq('bazo'),iVI=tq('vi'),iVD=tq('vd'),iAI=tq('ai'),iAD=tq('ad'),iVal=tq('valva'),iPul=tq('pulmon');
  const cb0=Math.round(nl*.22),cb1=Math.round(nl*(S.ea?.97:.78)),ci0=Math.round(NS*.08),ci1=Math.round(NS*.92),doDop=US.dop,scale=US.pt==='s'?70:US.pt==='l'?30:40,cols=COL;
  const cnt={};
  for(let j=0;j<nl;j++){const g=lineGeo(j,nl),o=g.o,d=g.d,dx=d.x*dU,dy=d.y*dU,dz=d.z*dU;
    let T=1,prev=-1,prevZ=1.62,mode=0,r0=0,gap=0,ap0=0,bl=0,started=false,lastK=0,stn=false;
    const base=j*NS;
    let x=o.x-US.n.x*.06*CMU,y=o.y-US.n.y*.06*CMU,z=o.z-US.n.z*.06*CMU;
    // la piel se adapta a la cara de la sonda: se busca la piel hasta 1,6 cm y la imagen empieza ahí
    {let k=0;const st=.1*CMU;while(k<17&&labAt(x,y,z,0)===0){x+=d.x*st;y+=d.y*st;z+=d.z*st;k++}if(k>=17){for(let i=0;i<NS;i++){BUF[base+i]=0;LBL[base+i]=0;cols[base+i]=0}continue}}
    for(let i=0;i<NS;i++,x+=dx,y+=dy,z+=dz){const rc=i*dr;let out=0,lab=0;cols[base+i]=0;
      if(mode===0){
        // deformaciones: respiración (vísceras bajo la pared) y latido (alrededor del corazón)
        let qx=x,qy=y,qz=z;const wdep=Math.min(1,Math.max(0,(rc-1.2)/2.5));
        const isW=l=>l===1||l===2||l===4||l===LBONE||KIND[l]===5;
        let wall=false,l0=-1;if(wdep>0&&y>.55&&y<1.02){l0=labAt(x,y,z,hsh(j,i,7)-.5);wall=isW(l0)||l0===TQP} // la pared (piel, músculo, costillas) y el pulmón no se desplazan con la sonda (el pulmón se desliza aparte)
        if(wdep>0&&!wall&&y>.05&&y<1.02){qy+=1.5*CMU*br*wdep*Math.min(1,(1.02-y)/.12)*Math.min(1,(y-.05)/.15)}
        const hx=x-hc[0],hy=y-hc[1],hz=z-hc[2],hd=Math.sqrt(hx*hx+hy*hy+hz*hz);
        if(hd<Rh){const s=ks*(1-hd/Rh);qx=hc[0]+hx*(1+s);qy=hc[1]+hy*(1+s)+(qy-y);qz=hc[2]+hz*(1+s)}
        const dj=hsh(j,i,7)-.5;lab=wall?l0:labAt(qx,qy,qz,dj);if(l0>=0&&!wall&&(isW(lab)||lab===TQP))lab=l0;
        if(lab===0){ // fuera del cuerpo: el gel cubre hasta ~1 cm, más allá la sonda no toca
          if(!started){gap+=dr;if(gap>1.1){mode=9}out=0;prev=-1;LBL[base+i]=0;BUF[base+i]=0;continue}}
        if(lab===0){mode=9;BUF[base+i]=0;LBL[base+i]=0;continue}
        started=true;const K=KIND[lab];
        if(prev>=0&&lab!==prev){const za=prevZ,zb=ZI[lab];let R=Math.abs(zb-za)/(zb+za);
          R=Math.min(1.6,R*5.5)+(CAP[lab]+CAP[prev])*.5;out+=R*T*(.55+.45*spk(qx*1.7,qy*1.7,qz*1.7))}
        if(K===2&&lab===205){ /* cálculo: superficie muy hiperecoica (media luna blanca de ~3 mm) y luego sombra acústica limpia */
          out+=5.5*T*(.85+.15*spk(qx,qy,qz));ap0=T;T*=.012;mode=7;r0=rc;stn=true}
        else if(K===2){out+=2.6*T*(.7+.3*spk(qx,qy,qz));T*=.015;mode=2;r0=rc;stn=false}
        else if(K===3&&(prev===iDia||prev===iLiv||prev===iBaz||KIND[prev]===1&&prev!==iPul)&&i>8){ // desde el abdomen: el diafragma hace de espejo (imagen en espejo del hígado o del bazo)
          out+=2.2*T*(.6+.4*spk(qx,qy,qz));mode=6;r0=i}
        else if(K===3){ // pleura: línea brillante que se desliza; debajo, reverberación
          const sl=S.ptx[x<0?0:1]?0:slideY;out+=2.4*T*(.6+.4*spk(qx,qy+sl,qz));mode=3;r0=rc;ap0=T;
          bl=0;if(S.bl){const sL=(x*US.u.x+y*US.u.y+z*US.u.z)/(.5*CMU)+7.3,ci=Math.floor(sL),fr=sL-ci;if(hsh(ci,Math.floor(y/(4*CMU)),3)<.5)bl=Math.max(0,1-Math.abs(fr-.5)/.2)}US.sl=sl}
        else if(K===4){out+=2.2*T*(.6+.4*spk(qx,qy,qz));mode=4;r0=rc;ap0=T}
        else{let e=ECH[lab];
          if(lab===iVal)e*=(cd.dia>.3?.35:1);
          if(lab===219||lab===220)e*=.45+.9*spk(qx*.3,qy*.3,qz*.3);
          if(K===1&&lab>=40&&lab<64&&(lab===52||lab===54)){} // venas: anecoicas
          /* la vejiga llena aparta las asas: sin gas delante de ella */if(!(US.comp&&rc<11)&&!(MS&&y<.12&&z>MS.bv[2]&&Math.abs(x-MS.bv[0])<.08)&&(lab===iDL&&hsh(Math.floor(x/(2.4*CMU)),Math.floor(y/(2.4*CMU)),Math.floor(z/(2.4*CMU)))<.2||lab===iCL&&hsh(Math.floor(x/(3*CMU)),Math.floor(y/(3*CMU)),Math.floor(z/(3*CMU))+9)<.5||lab===iEL&&y>.6&&z>.0)){out+=2*T*(.6+.4*spk(qx,qy,qz));mode=4;r0=rc;ap0=T}
          else if(lab===iCL){out+=.3*T*spk(qx,qy,qz);T*=Math.exp(-.8*f*.2303*dr)}
          else{out+=e*T*spk(qx,qy,qz);T*=Math.exp(-ATT[lab]*f*.2303*dr)}
          if(doDop&&j>=cb0&&j<=cb1&&i>=ci0&&i<=ci1&&(lab>=213&&lab<=220||lab===tq('vejiga'))){let vt=0;
            if(lab===219||lab===220||lab===217||lab===213||lab===215){const cs=.35*CMU,a=Math.floor(qx/cs),b=Math.floor(qy/cs),cc=Math.floor(qz/cs),dens=lab===213?.05:lab===215?.08:lab===217?.36:lab===219?.3:.22,cell=hsh(a,b,cc+lab);
              if(cell<dens){const sg=hsh(a+7,b,cc+3)<.5?-1:1;vt=sg*(lab===213||lab===215?7:16)*(.4+.6*artWave(t,.35))*(.6+.6*cell/dens)}}
            else if(MS){for(let s2=0;s2<2;s2++){if(s2===1&&S.litu)continue;const ph=(t+(s2?2.1:0))%4.2;if(ph>1.3)continue; // chorros ureterales (el izquierdo falta si el uréter está obstruido)
              const o=MS.jo[s2],dJ=nrm3([MS.bv[0]-o[0],MS.bv[1]-o[1]+.012,MS.bv[2]-o[2]+.02]),ex=qx-o[0],ey=qy-o[1],ez=qz-o[2],ll=ex*dJ[0]+ey*dJ[1]+ez*dJ[2];if(ll<0||ll>3*CMU)continue;
              const pr=Math.hypot(ex-ll*dJ[0],ey-ll*dJ[1],ez-ll*dJ[2]);if(pr<.25*CMU+.15*ll){const v=32*Math.sin(Math.PI*ph/1.3)*(1-ll/(3*CMU));vt=-(dJ[0]*d.x+dJ[1]*d.y+dJ[2]*d.z)*v*(.7+.5*spk(qx*.5,qy*.5,qz*.5))}}}
            if(Math.abs(vt)>2.5)cols[base+i]=vt/scale}
          if(doDop&&K===1&&(lab>=22&&lab<=26||lab>=40&&lab<64||lab===207)){
            let v=0,fd=null;
            if(lab===iVI){fd=dirLV;v=cd.dia*55-cd.sys*95}else if(lab===iVD){fd=dirRV;v=cd.dia*45-cd.sys*70}
            if(S.ea&&AV&&cd.sys>.15&&(lab===40||lab===iVI)){const dd=Math.hypot(qx-AV[0],qy-AV[1],qz-AV[2]);if(lab===40||dd<1.4*CMU){fd=[0,1,0];v=cd.sys*(lab===40?420:160)*(hsh(i>>1,j>>1,Math.floor(t*24))<.3?-1:1)}}
            if(fd);else if(lab===iAI){fd=dirLV;v=cd.dia*35+cd.sys*10}else if(lab===iAD){fd=dirRV;v=cd.dia*30+cd.sys*8}
            else{fd=flowAt(qx,qy,qz);const tp=(ECO.meta.vasos[lab]||{}).t;
              if(lab===207){fd=[0,-1,0];v=40*artWave(t,.1)*(hsh(i>>2,j>>2,Math.floor(t*6))-.3)}
              else if(tp==='a')v=(lab<=43?110:lab===48?90:70)*artWave(t,lab===48||lab===45?.35:.08);
              else if(tp==='p')v=22;else v=lab===60?30*(.6+.4*cd.dia):25*(.5+.5*(1-br))}
            if(fd&&j>=cb0&&j<=cb1&&i>=ci0&&i<=ci1){const vt=-(fd[0]*d.x+fd[1]*d.y+fd[2]*d.z)*v*(.55+.6*spk(qx*.35+t*.02,qy*.35,qz*.35));if(Math.abs(vt)>4)cols[base+i]=vt/scale}}}
        prev=lab;prevZ=ZI[lab];
        // TGC: compensa la atenuación media del tejido
        out*=Math.pow(tgc,i)*gainLin;
      }else if(mode===7){const h=rc-r0;
        if(h<.32){out=5.5*ap0*Math.pow(1-h/.32,1.4)*(.8+.2*spk(x*2,y*2,z*2))*Math.pow(tgc,i)*gainLin;lab=205}
        else{mode=2;out=.006*spk(x,y,z)*Math.min(3,Math.pow(tgc,i))}
        if(doDop&&j>=cb0&&j<=cb1&&i>=ci0&&i<=ci1&&hsh(i>>1,j,Math.floor(t*30))<.75)cols[base+i]=(hsh(i,j>>1,Math.floor(t*30)+5)-.5)*2.8}
      else if(mode===2){out=.006*spk(x,y,z)*Math.min(3,Math.pow(tgc,i));
        // artefacto de centelleo («twinkling»): detrás de un cálculo el Doppler muestra un mosaico que parpadea
        if(doDop&&stn&&j>=cb0&&j<=cb1&&i>=ci0&&i<=ci1&&rc-r0<2.4&&hsh(i>>1,j,Math.floor(t*30))<.75)cols[base+i]=(hsh(i,j>>1,Math.floor(t*30)+5)-.5)*2.8}
      else if(mode===3){const h=rc-r0;let a=0;
        {for(let k=2;k<7;k++){const dd=rc-k*r0;if(Math.abs(dd)<.12)a+=1.6*Math.pow(.6,k-1)*(1-Math.abs(dd)/.12)*(S.bl?.45:1)}
          // debajo de la pleura: textura gris de reverberación (se mueve con la respiración si hay deslizamiento)
          const sl=S.ptx[x<0?0:1]?0:(US.sl||0)*1.3;a+=.42*Math.exp(-h/3.2)*spk(x*.7,y*.7+sl,z*.7)*(.55+.45*spk(x*.25,y*.25+sl,z*3))}
        // línea B: cola vertical brillante y estrecha desde la pleura hasta el fondo (borra las líneas A)
        if(bl>0)a=a*(1-bl)+bl*1.25*Math.exp(-h/16)*(.8+.2*spk(x*.6,y*.6,z*.6))
        out=a*ap0*Math.pow(tgc,Math.min(i,Math.round(r0/dr)))*gainLin;lab=iPul}
      else if(mode===6){const m=2*r0-i;out=m>0?BUF[base+m]*.42*(.7+.3*spk(x,y,z)):0;lab=iPul}
      else if(mode===4){const h=rc-r0;out=(.45*Math.exp(-h/1.6)+.08*Math.exp(-h/6))*(.4+.6*spk(x*.5,y*.5,z*2))*ap0*Math.pow(tgc,Math.min(i,Math.round(r0/dr)))*gainLin}
      else{out=0}
      BUF[base+i]=out+.0015*hsh(i,j,Math.floor(t*30));LBL[base+i]=lab;
      if(US.lab&&lab&&NAME[lab]){const c=cnt[lab]||(cnt[lab]={n:0,j:0,i:0});c.n++;c.j+=j;c.i+=i}}}
  ECO.cnt=cnt;return true}
function nrm3(v){const n=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/n,v[1]/n,v[2]/n]}

/* ---------- posproceso: suavizado lateral (haz), compresión logarítmica ---------- */
function ecoPost(){const nl=PROBES[US.pt].nl,A=BUF,O=IMG8,tmp=new Float32Array(nl*NS);
  for(let j=0;j<nl;j++){const jm=Math.max(0,j-1)*NS,jp=Math.min(nl-1,j+1)*NS,b=j*NS;for(let i=0;i<NS;i++)tmp[b+i]=.27*A[jm+i]+.46*A[b+i]+.27*A[jp+i]}
  const DR=52,off=31;
  for(let k=0;k<nl*NS;k++){const i=k%NS,a=.25*tmp[i>0?k-1:k]+.5*tmp[k]+.25*tmp[i<NS-1?k+1:k];let v=(20*Math.log10(a+1e-5)+off)/DR;v=v<0?0:v>1?1:v;O[k]=255*Math.pow(v,1.15)}}

/* ---------- dibujo de la pantalla del ecógrafo ---------- */
let usImg=null;
function ecoDraw(t){const cvs=$('uscv'),c=cvs.getContext('2d'),W2=cvs.width,H2=cvs.height;
  if(!LUT||LUTW!==W2||LUTH!==H2)ecoGeom();
  c.fillStyle='#000';c.fillRect(0,0,W2,H2);
  if(ECO.st!==2){c.fillStyle='rgba(200,215,235,.8)';c.font='600 17px Manrope,sans-serif';c.textAlign='center';c.fillText(ECO.st<0?'No se pudo cargar el ecógrafo.':'Encendiendo el ecógrafo…',W2/2,H2/2);c.textAlign='left';return}
  if(!US.ok){c.fillStyle='rgba(200,215,235,.8)';c.font='600 17px Manrope,sans-serif';c.textAlign='center';c.fillText('Toca el maniquí para apoyar la sonda',W2/2,H2/2);c.textAlign='left';return}
  if(!US.freeze){ecoScan((t-US.t0)/1000);ecoPost();if(US.mm){mmPush();mmPush();mmPush()}}
  if(!usImg||usImg.width!==W2||usImg.height!==H2)usImg=c.createImageData(W2,H2);
  const D=usImg.data,nl=PROBES[US.pt].nl;D.fill(0);for(let k=3;k<D.length;k+=4)D[k]=255;
  for(let k=0;k<LUT.length;k++){const b=LUT[k];if(b<0)continue;const fx=LUTF[k],fy=LUTG[k];
    const v=(IMG8[b]*(1-fy)+IMG8[b+1]*fy)*(1-fx)+(IMG8[b+NS]*(1-fy)+IMG8[b+NS+1]*fy)*fx;let r=v,g=v,bl=v*1.02;
    if(US.dop){const cv_=COL[b]||COL[b+NS]||COL[b+1];if(cv_){let a=cv_;a=((a+1)%2+2)%2-1;  // aliasing: se pasa del límite y cambia de color
        const m=Math.min(1,Math.abs(a)*1.15+.25);if(a>0){r=150+105*m;g=40+170*Math.max(0,m-.55)*2;bl=20}else{r=10;g=60+150*Math.max(0,m-.55)*2;bl=150+105*m}}}
    const o=k*4;D[o]=r;D[o+1]=g;D[o+2]=bl}
  if(US.mm)mmDraw(D,W2,H2);
  c.putImageData(usImg,0,0);
  ecoOverlay(c,W2,H2,t)}
function mmPush(){const nl=PROBES[US.pt].nl,j=nl>>1;for(let i=0;i<NS;i++)MM[mmX*NS+i]=(IMG8[j*NS+i]+IMG8[(j+1)*NS+i])/2;mmX=(mmX+1)%MMW}
function mmDraw(D,W2,H2){const y0=Math.round(H2*.5)+18,y1=H2-16,x0=46,x1=W2-46,w=x1-x0,h=y1-y0;
  for(let py=y0;py<y1;py++){const i=Math.min(NS-1,Math.floor((py-y0)/h*NS));for(let px=x0;px<x1;px++){const col=Math.floor((px-x0)/w*MMW),k=((mmX+col)%MMW)*NS+i,v=MM[k],o=(py*W2+px)*4;D[o]=D[o+1]=v;D[o+2]=v*1.02}}}
function ecoOverlay(c,W2,H2,t){const P=PROBES[US.pt],D=US.depth;c.save();
  c.font='600 11px Manrope,sans-serif';c.fillStyle='rgba(190,205,225,.85)';
  const pre=US.pt==='s'?(US.p&&Math.abs(US.p.x)>.2?'Abd':'Card'):US.pt==='l'?(US.p&&US.p.y>1.1?'Tiroides':US.p&&US.p.y>.8?'Pulmón':'Vasc'):P.pre;c.fillText(`${P.code} · ${pre} · ${P.f.toFixed(1)} MHz`,10,15);c.textAlign='right';c.fillText(`Prof ${D} cm  ·  G ${50+US.gain}%  ·  ${US.freeze?'CONGELADA':'FR 24'}`,W2-10,15);c.textAlign='left';
  // escala de profundidad (cada 1 cm, números cada 2–5 cm)
  const sc=ECO.sc,step=D>12?5:D>6?2:1;c.strokeStyle='rgba(190,205,225,.7)';c.fillStyle='rgba(190,205,225,.8)';c.lineWidth=1;c.font='10px Manrope,sans-serif';
  const xr=IMX+IMW+8,y0=P.w?IMY:ECO.cy+P.rc*sc;
  for(let k=0;k<=D;k++){const y=y0+k*sc*(P.w?1:1);if(y>IMY+IMH+1)break;c.beginPath();c.moveTo(xr,y);c.lineTo(xr+(k%step?4:8),y);c.stroke();if(k%step===0&&k)c.fillText(k,xr+11,y+3)}
  // foco
  const fy=y0+D*.55*sc;c.fillStyle='rgba(233,185,73,.9)';c.beginPath();c.moveTo(xr-2,fy);c.lineTo(xr-8,fy-4);c.lineTo(xr-8,fy+4);c.fill();
  // marca de orientación (lado del indicador)
  const left=US.pt!=='s';c.fillStyle='#5ad1ff';c.beginPath();c.arc(left?IMX+6:IMX+IMW-6,IMY+4,4,0,6.3);c.fill();
  c.fillStyle='rgba(190,205,225,.7)';c.font='10px Manrope,sans-serif';c.fillText(planoTxt(),10,H2-5);
  c.textAlign='right';c.fillText('Simulación (esquema) · anatomía BodyParts3D',W2-10,H2-5);c.textAlign='left';
  if(US.dop){const x=12,y=36,h=70;const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#ffd24a');g.addColorStop(.35,'#c8201a');g.addColorStop(.5,'#000');g.addColorStop(.65,'#1a3fc8');g.addColorStop(1,'#4ad2ff');c.fillStyle=g;c.fillRect(x,y,8,h);
    const sv=US.pt==='s'?70:US.pt==='l'?30:40;c.fillStyle='rgba(190,205,225,.85)';c.fillText('+'+sv,x+11,y+8);c.fillText('−'+sv,x+11,y+h);c.fillText('cm/s',x+11,y+h/2+3)}
  if(US.dop){const nl=P.nl,j0=Math.round(nl*.22),j1=Math.round(nl*(US.pat.ea?.97:.78)),i0=Math.round(NS*.08),i1=Math.round(NS*.92);c.strokeStyle='rgba(220,230,240,.55)';c.lineWidth=1;c.beginPath();
    for(let j=j0;j<=j1;j++){const q=bufToPx(j,i0);j===j0?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1])}for(let i=i0;i<=i1;i+=4){const q=bufToPx(j1,i);c.lineTo(q[0],q[1])}
    for(let j=j1;j>=j0;j--){const q=bufToPx(j,i1);c.lineTo(q[0],q[1])}c.closePath();c.stroke()}
  if(US.mm){c.strokeStyle='rgba(233,185,73,.7)';c.setLineDash([3,4]);const nl=P.nl;// línea del modo M
    const a=lineGeo(nl>>1,nl);c.beginPath();if(P.w){c.moveTo(IMX+IMW/2,IMY);c.lineTo(IMX+IMW/2,IMY+IMH)}else{c.moveTo(ECO.cx,IMY);c.lineTo(ECO.cx,IMY+IMH)}c.stroke();c.setLineDash([]);
    c.fillStyle='rgba(190,205,225,.8)';c.fillText('Modo M',IMX,Math.round(H2*.5)+12)}
  // rótulos de lo que se ve
  if(US.lab&&ECO.cnt&&!US.mm){const nl=P.nl,L=[];for(const k in ECO.cnt){const q=ECO.cnt[k];if(q.n>NS*nl*.012&&NAME[k]&&!/^(Piel|Grasa|Músculo)/.test(NAME[k]))L.push([q.n,NAME[k],q.j/q.n,q.i/q.n])}
    L.sort((a,b)=>b[0]-a[0]);const seen=new Set();c.font='600 11px Manrope,sans-serif';
    for(const [n,nm,j,i] of L.slice(0,9)){if(seen.has(nm))continue;seen.add(nm);const p=bufToPx(j,i);c.fillStyle='rgba(0,0,0,.55)';const w=c.measureText(nm).width;c.fillRect(p[0]-w/2-4,p[1]-9,w+8,15);c.fillStyle='#f6dfa4';c.textAlign='center';c.fillText(nm,p[0],p[1]+2);c.textAlign='left'}}
  c.restore()}
function bufToPx(j,i){const P=PROBES[US.pt],nl=P.nl,sc=ECO.sc,r=i/(NS-1)*US.depth;
  if(P.w){return[ECO.cx+((j/(nl-1))-.5)*P.w*sc,ECO.cy+r*sc]}const th=RAD((j/(nl-1)-.5)*P.fov),R=(P.rc+r)*sc;return[ECO.cx+Math.sin(th)*R,ECO.cy+Math.cos(th)*R]}
function planoTxt(){const a=((US.rot%360)+360)%360,pl=a<20||a>340?'Longitudinal (indicador a la cabeza)':Math.abs(a-90)<20?'Transversal (indicador a la derecha del paciente)':Math.abs(a-270)<20?'Transversal (indicador a la izquierda)':Math.abs(a-180)<20?'Longitudinal (indicador a los pies)':'Oblicuo '+Math.round(a)+'°';
  return pl+(US.tilt?` · inclinada ${US.tilt>0?'+':''}${US.tilt}°`:'')}
