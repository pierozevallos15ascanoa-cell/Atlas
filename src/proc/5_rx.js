/* ================= Rayos X simulados (pestaña «Rayos X») =================
   Pedido de Piero: «la radiografía simulada», hecha con el mismo cuerpo que el ecógrafo.
   Radiografía reconstruida por proyección (DRR): rx.json (scripts/construir_rx.py) trae mallas cerradas en el marco del
   maniquí: esqueleto, cartílagos, vía aérea y bronquios por lóbulo, los 5 lóbulos, corazón y vísceras (BodyParts3D) y el
   árbol vascular pulmonar (esquema). Para cada píxel del detector se suma, con la tarjeta gráfica, el largo que el rayo
   recorre dentro de cada malla (cara de atrás +, cara de adelante −) por la densidad de su tejido; luego
   I = I0·e^(−µ·largo) con µ que depende del kV (el hueso pierde contraste con más kV). La fuente es puntual (magnifica
   lo que está lejos del detector: por eso el corazón se ve más grande en AP). Patologías: se deforman o se rellenan las
   mismas mallas (derrame con menisco, neumotórax con el pulmón retraído al hilio, consolidación de un lóbulo con
   broncograma aéreo, cardiomegalia…). Es simulación docente: no es la radiografía de un paciente. */
const RX={st:0,G:{},ref:null,proj:'pa',pat:'normal',kv:0,mas:1,rot:0,insp:1,inv:false,ict:false,lab:false,zoom:1,ox:0,oy:0,dirty:true,
  r:null,sc:null,cam:null,rt:null,quad:null,qs:null,W:0,H:0,dome:null,reto:null};
/* uPc/uPr: empuje suave hacia afuera alrededor de un punto (el corazón grande corre a los pulmones; la malla sigue cerrada) */
const RXV='uniform vec3 uS,uT;uniform vec4 uPc,uPr;varying vec3 vW;void main(){vec3 p=position*uS+uT;if(uPc.w>0.){vec3 d=p-uPc.xyz;float r=length(d/uPr.xyz);p+=d/max(length(d),1e-4)*uPc.w*exp(-r*r);}vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
const RXN=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){return .5*vn(p)+.3*vn(p*2.03+7.1)+.2*vn(p*4.1+3.3);}`;
const RXF=`precision highp float;
uniform vec3 uSrc,uAx;uniform float uDRef,uDMid;uniform vec2 uSlab,uClamp;uniform vec4 uW,uGate,uGate2,uMod,uModP;uniform float uDome[16],uSg;
varying vec3 vW;
${RXN}
void main(){
  vec3 r=vW-uSrc;float dv=dot(r,uAx),cs=dv/length(r);
  vec3 M=uSrc+r*(uDMid/dv);            /* donde el rayo cruza el plano medio del cuerpo: igual para la entrada y la salida */
  int gm=int(uGate.x+.5);
  float f=1.;
  if(gm==1){float rr=length(M.xz-uGate2.xy);f=1.-smoothstep(-.003,.003,M.y-(uGate.y+uGate.z*rr*rr));if(f<.001)discard;}
  else if(gm==2){if(M.y<uGate.y)discard;}
  else if(gm==3){float u=uGate2.x>.5?M.z:M.x;float t=clamp((u-uGate.z)/(uGate.w-uGate.z),0.,1.)*15.;int i=int(floor(t));float a=0.,b=0.;
    for(int k=0;k<16;k++){if(k==i)a=uDome[k];if(k==i+1)b=uDome[k];}if(i>=15)b=a;float dm=mix(a,b,fract(t));if(M.y<dm-uGate.y||M.y>dm+.002||dm<-5.)discard;}
  else if(gm==4){if(M.y>uGate.y)discard;}
  else if(gm==5){if(M.y<uGate.y||M.y>uGate.z)discard;}
  else if(gm==7){float best=9.,yc=0.;for(int k=0;k<16;k++){if(float(k)<uGate.z){float dd=abs(M.y-uDome[k]);if(dd<best){best=dd;yc=uDome[k];}}}float cel=floor(M.x/.07+yc*13.),lv=yc+uGate.y*(h21(vec2(cel,yc*97.))-.5)*1.1;f=smoothstep(lv-uGate.y*.05,lv+uGate.y*.05,M.y);if(f<.001)discard;}
  else if(gm==6){f=uGate.z>0.?smoothstep(uGate.y-uGate.z,uGate.y+uGate.z,M.y):1.-smoothstep(uGate.y+uGate.z,uGate.y-uGate.z,M.y);}
  int mm=int(uMod.x+.5);vec2 q=M.xy*51.+M.z*31.;
  if(mm==1)f*=mix(1.-uMod.y,1.,smoothstep(.3,.7,fbm(q*uMod.z+uModP.xy)));
  else if(mm==2){float d=min(length(M.xy-uModP.xy),length(M.xy-uModP.zw));f*=exp(-d*d/(uMod.y*uMod.y))*(.55+.45*fbm(q*uMod.z));}
  else if(mm==3){float s=M.y/uMod.y,ci=floor(s),fy=fract(s);float on=step(.4,h21(vec2(ci,3.7)));float ln=1.-smoothstep(.08,.2,abs(fy-.5));
    float t=clamp((M.y-uModP.x)/(uModP.y-uModP.x),0.,1.)*15.;int i=int(floor(t));float a=0.,b=0.;for(int k=0;k<16;k++){if(k==i)a=uDome[k];if(k==i+1)b=uDome[k];}if(i>=15)b=a;
    float e=mix(a,b,fract(t)),L=uMod.z*(.55+.6*h21(vec2(ci,9.1)));f*=on*ln*smoothstep(e-L-.002,e-L+.002,abs(M.x))*step(M.y,uMod.w);}
  else if(mm==4){float v=vn(q*uMod.z+uModP.xy);float tube=1.-smoothstep(.06,.15,abs(v-.5));f*=tube;
    if(uMod.y>.5){vec2 c=floor(q/4.2);float lvl=(c.y+.3+.4*h21(c+.37))*4.2;f*=smoothstep(lvl-.15,lvl+.15,q.y);}}
  else if(mm==5){float d=min(length(M.xy-uModP.xy),length(M.xy-uModP.zw));f*=1.-uMod.y*smoothstep(uMod.z,uMod.w,d);}
  else if(mm==7){float u=fract(M.x*51./.75+.25*sin(M.y*120.));f*=1.-.28*(smoothstep(.86,.91,u)-smoothstep(.93,.98,u));}
  else if(mm==6){f*=1.-smoothstep(.75,1.,length((M.xy-uModP.xy)/uModP.zw));}
  float lo=max(uClamp.x,uSlab.x),hi=min(uClamp.y,uSlab.y);
  float d=clamp(dv,lo,hi)-uDRef;
  gl_FragColor=uW*(uSg*d*f/cs);
}`;
const RXC=`precision highp float;
uniform sampler2D tAcc;uniform vec2 uRes;uniform float muS,muB,uLo,uHi,uE,uInv,uFlip,uEnh,uNoise,uSeed;
uniform vec3 uSrc,uDc,uDu,uDv;uniform vec4 uWin;uniform vec4 uSph[4];uniform vec4 uSphD[4];uniform int nSph;
varying vec2 vUv;
${RXN}
float att(vec2 uv){vec4 a=texture2D(tAcc,uv);return muS*(a.r+.04*(1.-exp(-max(a.b,0.)/.04)))+muB*a.g;}
void main(){
  vec2 ru=vec2(uFlip>.5?1.-vUv.x:vUv.x,vUv.y);
  /* punto del detector (para las esferas analíticas: nódulo, masa, caverna) */
  float du=uWin.x+vUv.x*uWin.z,dvv=uWin.y+(1.-vUv.y)*uWin.z;float cu=uFlip>.5?1.-du:du,cv=1.-dvv;
  vec3 P=uDc+(2.*cu-1.)*uDu+(2.*cv-1.)*uDv,dir=normalize(P-uSrc);
  float A=att(ru),B=0.;vec2 px=1./uRes;
  for(int k=0;k<8;k++){float an=float(k)*.7854;vec2 o=vec2(cos(an),sin(an));B+=att(ru+o*px*3.)+att(ru+o*px*9.);}
  B/=16.;
  for(int i=0;i<4;i++){if(i>=nSph)break;vec3 oc=uSrc-uSph[i].xyz;float b=dot(oc,dir);
    float c=dot(oc,oc)-uSph[i].w*uSph[i].w;float h=b*b-c;if(h>0.){float ch=2.*sqrt(h);float e=muS*uSphD[i].x*ch;
      float ri=uSphD[i].y;if(ri>0.){float c2=dot(oc,oc)-ri*ri,h2=b*b-c2;if(h2>0.){float yc=uSrc.y+dir.y*(-b);float air=step(uSphD[i].w,yc);e+=muS*uSphD[i].z*2.*sqrt(h2)*air;}}
      A+=e;B+=e;}}
  A=A+uEnh*(A-B);
  float L=max(A-log(uE),0.);
  float v=pow(clamp((L-uLo)/(uHi-uLo),0.,1.),.85);v=mix(v,v*v*(3.-2.*v),.35);
  v+=(h21(gl_FragCoord.xy+uSeed)-.5)*uNoise*(.35+exp(min(L,7.)*.22)*.12);
  v=clamp(v,0.,1.);if(uInv>.5)v=1.-v;
  gl_FragColor=vec4(vec3(v),1.);
}`;

/* proyecciones (unidades del maniquí; 1 cm = CMU) */
const RXP={
  pa:{n:'PA de tórax',s:'De pie, 180 cm',up:1,sid:180,ax:[0,0,1],det:.205,mid:-.05,c:.90,w:35,h:43,kv:115,flip:1,lo:2.2,hi:6.9,tor:1},
  ap:{n:'AP en cama',s:'Acostado, 100 cm',up:0,sid:100,ax:[0,0,-1],det:-.30,mid:-.05,c:.90,w:35,h:43,kv:90,flip:0,lo:2.6,hi:7.8,tor:1},
  lat:{n:'Lateral izquierda',s:'De pie, 180 cm',up:1,sid:180,ax:[1,0,0],det:.245,mid:0,c:.90,w:35,h:43,kv:120,flip:1,lo:3.0,hi:8.8,tor:1,slab:.235},
  abdp:{n:'Abdomen de pie',s:'AP, 100 cm',up:1,sid:100,ax:[0,0,-1],det:-.27,mid:-.05,c:.36,w:35,h:43,kv:78,flip:0,lo:3.4,hi:8.6,tor:0},
  abds:{n:'Abdomen acostado',s:'AP supino, 100 cm',up:0,sid:100,ax:[0,0,-1],det:-.27,mid:-.05,c:.36,w:35,h:43,kv:78,flip:0,lo:3.4,hi:8.6,tor:0}};
function rxMu(kv){return{s:11.4*Math.pow(115/kv,.5),b:12.5*Math.pow(115/kv,2.0)}}

function rxLoad(){if(RX.st)return;RX.st=1;
  fetch('rx.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
    for(const m of d.meshes){const q=b64(m.pos,Uint16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=m.min[a]+q[i]/65535*(m.max[a]-m.min[a])}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(b64(m.idx,Uint16Array),1));
      g.computeBoundingBox();g.userData={mat:m.mat,lob:m.lob,side:m.side};RX.G[m.name]=g}
    RX.ref=d.ref;const H=d.ref.hilio;RX.hil={d:H.dart.map((v,i)=>(v+H.dven[i])/2),i:H.iart.map((v,i)=>(v+H.iven[i])/2)};
    RX.st=2;rxInit();RX.dirty=true;if(typeof renderRxCard==='function'&&tab==='rx')renderRxCard()}).catch(e=>{console.error(e);RX.st=-1;if(tab==='rx')renderRxCard()})}

function rxInit(){const c=$('rxcv');RX.r=new THREE.WebGLRenderer({canvas:c,antialias:false,preserveDrawingBuffer:true});RX.r.setPixelRatio(1);
  const ext=RX.r.extensions;RX.ft=ext.has('EXT_float_blend')&&ext.has('EXT_color_buffer_float')?THREE.FloatType:THREE.HalfFloatType;
  RX.sc=new THREE.Scene();RX.cam=new THREE.PerspectiveCamera(10,35/43,.5,8);
  RX.U={uSrc:{value:new THREE.Vector3()},uAx:{value:new THREE.Vector3()},uDRef:{value:0},uDMid:{value:0},uSlab:{value:new THREE.Vector2(-9,9)}};
  RX.qs=new THREE.Scene();RX.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  RX.qm=new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:RXC,depthTest:false,depthWrite:false,
    uniforms:{tAcc:{value:null},uRes:{value:new THREE.Vector2()},muS:{value:11},muB:{value:12},uLo:{value:2},uHi:{value:6},uE:{value:1},uInv:{value:0},uFlip:{value:0},uEnh:{value:.85},uNoise:{value:.035},uSeed:{value:0},
      uSrc:RX.U.uSrc,uDc:{value:new THREE.Vector3()},uDu:{value:new THREE.Vector3()},uDv:{value:new THREE.Vector3()},uWin:{value:new THREE.Vector4(0,0,1,1)},
      uSph:{value:[0,1,2,3].map(()=>new THREE.Vector4())},uSphD:{value:[0,1,2,3].map(()=>new THREE.Vector4())},nSph:{value:0}}});
  RX.qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),RX.qm));
  RX.G.piel=skin.geometry;rxDomes()}
/* cúpula del hígado (para el neumoperitoneo): altura máxima del hígado por franjas de x o de z */
function rxDomes(){const g=RX.G.higado;if(!g)return;const p=g.attributes.position.array,mk=(ax,lo,hi)=>{const t=new Float32Array(16).fill(-9);
    for(let i=0;i<p.length;i+=3){const u=p[i+ax],k=Math.round((u-lo)/(hi-lo)*15);if(k>=0&&k<16&&p[i+1]>t[k])t[k]=p[i+1]}return{t,lo,hi}};
  RX.dome={x:mk(0,-.22,-.02),z:mk(2,-.12,.14)};
  /* borde lateral de los pulmones por altura (para las líneas B de Kerley, que nacen en la pleura) */
  const lo=.64,hi=1.0,t=new Float32Array(16);for(const l of LOBS){const a=RX.G['pulmon_'+l].attributes.position.array;
    for(let i=0;i<a.length;i+=3){const k=Math.round((a[i+1]-lo)/(hi-lo)*15);if(k>=0&&k<16)t[k]=Math.max(t[k],Math.abs(a[i]))}}
  RX.edge={t,lo,hi}}

/* ---------- lo que se dibuja: [malla, pesos (blando, hueso), transformación, compuerta, modulación, recorte] ---------- */
const XI=[[1,1,1],[0,0,0]];
function xfAbout(c,s){return[s,[c[0]*(1-s[0]),c[1]*(1-s[1]),c[2]*(1-s[2])]]}
function xfComp(b,a){return[[b[0][0]*a[0][0],b[0][1]*a[0][1],b[0][2]*a[0][2]],[b[0][0]*a[1][0]+b[1][0],b[0][1]*a[1][1]+b[1][1],b[0][2]*a[1][2]+b[1][2]]]}
function xfOff(o){return[[1,1,1],o]}
const LOBS=['lsd','lm','lid','lsi','lii'],LDER=['lsd','lm','lid'],LIZQ=['lsi','lii'];
function rxScene(){const P=RXP[RX.proj],up=!!P.up,k=RX.insp,D=[],mats=RX.G;
  const add=(g,w,o={})=>{if(!mats[g])return null;const d=Object.assign({g,w:[w[0],w[1]||0,w[2]||0,0],xf:XI,gate:[0,0,0,0],gate2:[0,0,0,0],mod:[0,0,0,0],modP:[0,0,0,0],clamp:[-9,9]},o);D.push(d);return d};
  /* inspiración: pulmones más cortos, vísceras arriba, corazón más ancho */
  const xLung=xfAbout([0,1.16,0],[1,.84+.16*k,1]),xAbd=xfOff([0,(1-k)*.05,0]),xHeart=xfAbout([.03,.80,0],[1+(1-k)*.1,1,1+(1-k)*.05]);
  const ctx={P,up,k,add,D,xLung,xAbd,xHeart,lung:{},vas:{},bro:{},heart:null,sph:[],tr:null};
  add('piel',[1,0]);
  for(const n in mats){const u=mats[n].userData;if(u.mat==='hueso')add(n,[0,1]);else if(u.mat==='cart')add(n,[.02,.1])}
  ctx.tr=add('traquea',[-.82,0]);add('bronquios_x',[-.45,0],{xf:xLung});
  for(const l of LOBS){ctx.lung[l]=add('pulmon_'+l,[-.79+.05*(1-k),0],{xf:xLung});ctx.bro[l]=add('bronquios_'+l,[-.16,0],{xf:xLung})}
  /* los vasos van en el canal azul: en la composición se limita su recorrido (un vaso de punta no debe salir como una bola blanca) */
  for(const n of ['vasos_d','vasos_i'])ctx.vas[n]=add(n,[0,0,1.35],{xf:xLung});
  ctx.heart=add('corazon',[.25,0],{xf:xHeart});
  add('higado',[.03,0],{xf:xAbd});add('bazo',[.03,0],{xf:xAbd});add('rinones',[.07,0]);add('vejiga',[.02,0]);
  const sg=mats.estomago&&mats.estomago.boundingBox;
  if(sg){if(up)add('estomago',[-.8,0],{xf:xAbd,gate:[2,sg.max.y-.038+(1-k)*.05,0,0]});
    else add('estomago',[-.7,0],{xf:xAbd,clamp:[-9,rxDepth([0,0,sg.max.z-.05])]})}
  ctx.colon=add('colon',[-.62,0],{mod:[1,.85,.11,0],modP:[3.1,1.7,0,0]});
  ctx.del=add('intestino',[-.1,0],{mod:[1,.9,.16,0],modP:[8.3,2.2,0,0]});
  const pt=RXPAT[RX.pat];if(pt&&pt.fx)pt.fx(ctx);
  if(ctx.push)for(const d of D)if(/^(pulmon|bronquios|vasos)/.test(d.g)){d.push=ctx.push;d.pushR=ctx.pushR}
  return ctx}
/* profundidad (a lo largo del eje del haz) de un punto del cuerpo */
function rxDepth(p){const g=rxGeo();return(p[0]-g.src[0])*g.ax[0]+(p[1]-g.src[1])*g.ax[1]+(p[2]-g.src[2])*g.ax[2]}
function rxGeo(){const P=RXP[RX.proj],a=RX.rot*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
  /* giro del paciente = giro del tubo y del detector alrededor del eje vertical del cuerpo */
  const rot=v=>[v[0]*ca+v[2]*sa,v[1],-v[0]*sa+v[2]*ca];
  const ax=rot(P.ax),sid=P.sid*CMU,base=[P.ax[0]*P.det,P.c,P.ax[2]*P.det];
  const dc=rot([P.ax[0]?P.det:0,0,P.ax[2]?P.det:0]);dc[1]=P.c;
  const src=[dc[0]-ax[0]*sid,dc[1],dc[2]-ax[2]*sid];
  const mid=rot([P.ax[0]?P.mid:0,0,P.ax[2]?P.mid:0]);const dMid=(mid[0]-src[0])*ax[0]+(mid[2]-src[2])*ax[2];
  return{P,ax,src,dc,sid,dMid,base}}

function rxRender(){if(RX.st!==2||!RX.r)return;const c=$('rxcv'),W=c.width,H=c.height;
  if(!RX.rt||RX.W!==W||RX.H!==H){RX.rt&&RX.rt.dispose();RX.rt=new THREE.WebGLRenderTarget(W,H,{type:RX.ft,format:THREE.RGBAFormat,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});RX.W=W;RX.H=H;RX.r.setSize(W,H,false)}
  const g=rxGeo(),P=g.P,cam=RX.cam,hw=P.w/2*CMU,hh=P.h/2*CMU;
  cam.position.set(...g.src);cam.up.set(0,1,0);cam.lookAt(...g.dc);cam.fov=2*Math.atan(hh/g.sid)*180/Math.PI;cam.aspect=P.w/P.h;
  cam.near=g.sid*.3;cam.far=g.sid*1.2;
  const z=RX.zoom,sz=1/z;RX.ox=Math.max(0,Math.min(1-sz,RX.ox));RX.oy=Math.max(0,Math.min(1-sz,RX.oy));
  const cx=P.flip?1-RX.ox-sz:RX.ox;cam.setViewOffset(W,H,cx*W,RX.oy*H,sz*W,sz*H);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const U=RX.U;U.uSrc.value.set(...g.src);U.uAx.value.set(...g.ax);U.uDMid.value=g.dMid;U.uDRef.value=g.dMid;
  if(P.slab){const d0=rxDepth([0,0,0]);U.uSlab.value.set(d0-P.slab,d0+P.slab)}else U.uSlab.value.set(-9,9);
  /* escena de mallas */
  const ctx=rxScene();RX.last=ctx;
  while(RX.sc.children.length)RX.sc.remove(RX.sc.children[0]);
  /* cada malla se dibuja dos veces: caras de adelante (entrada del rayo, −) y de atrás (salida, +); no se usa gl_FrontFacing
     porque algunos controladores lo informan mal */
  for(const d of ctx.D){const un={uS:{value:new THREE.Vector3(...d.xf[0])},uT:{value:new THREE.Vector3(...d.xf[1])},uW:{value:new THREE.Vector4(d.w[0],d.w[1],d.w[2]||0,0)},
        uGate:{value:new THREE.Vector4(...d.gate)},uGate2:{value:new THREE.Vector4(...d.gate2)},uMod:{value:new THREE.Vector4(...d.mod)},uModP:{value:new THREE.Vector4(...d.modP)},
        uClamp:{value:new THREE.Vector2(...d.clamp)},uPc:{value:new THREE.Vector4(...(d.push||[0,0,0,0]))},uPr:{value:new THREE.Vector4(...(d.pushR||[1,1,1,0]))},uDome:{value:Array.from(d.dome||new Float32Array(16).fill(-9))}};
    for(const sg of [-1,1]){const mat=new THREE.ShaderMaterial({vertexShader:RXV,fragmentShader:RXF,side:sg<0?THREE.FrontSide:THREE.BackSide,depthTest:false,depthWrite:false,transparent:true,
      blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquationAlpha:THREE.AddEquation,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,
      uniforms:Object.assign({uSg:{value:sg}},un,U)});
    const m=new THREE.Mesh(RX.G[d.g],mat);m.frustumCulled=false;RX.sc.add(m)}}
  RX.r.setRenderTarget(RX.rt);RX.r.setClearColor(0x000000,0);RX.r.clear();RX.r.render(RX.sc,cam);RX.r.setRenderTarget(null);
  RX.sc.children.forEach(m=>m.material.dispose());
  /* composición: atenuación → película */
  const q=RX.qm.uniforms,mu=rxMu(RX.kv||P.kv);q.tAcc.value=RX.rt.texture;q.uRes.value.set(W,H);q.muS.value=mu.s;q.muB.value=mu.b;
  const kvAdj=Math.log(mu.s/rxMu(P.kv).s)*0;q.uLo.value=P.lo*(mu.s/rxMu(P.kv).s)+kvAdj;q.uHi.value=P.hi*(mu.s/rxMu(P.kv).s);
  q.uE.value=RX.mas;q.uInv.value=RX.inv?1:0;q.uFlip.value=P.flip;q.uSeed.value=17.3;
  const Fw=new THREE.Vector3(...g.ax),Rt=new THREE.Vector3().crossVectors(Fw,new THREE.Vector3(0,1,0)).normalize(),Up=new THREE.Vector3().crossVectors(Rt,Fw).normalize();
  q.uDc.value.set(...g.dc);q.uDu.value.copy(Rt).multiplyScalar(hw);q.uDv.value.copy(Up).multiplyScalar(hh);q.uWin.value.set(RX.ox,RX.oy,sz,sz);
  q.nSph.value=Math.min(4,ctx.sph.length);ctx.sph.slice(0,4).forEach((s,i)=>{q.uSph.value[i].set(s.c[0],s.c[1],s.c[2],s.r);q.uSphD.value[i].set(s.d,s.ri||0,s.di||0,s.lv===undefined?-9:s.lv)});
  RX.r.render(RX.qs,RX.qc);RX.dirty=false;rxOverlay(g,ctx)}

/* ---------- pacientes (patologías) ---------- */
const RXPAT={
 normal:{n:'Normal',g:'Tórax',b:'Radiografía sin hallazgos: úsala para aprender a leer (calidad, vía aérea, pulmones, corazón, diafragma y huesos).'},
 neu_lid:{n:'Neumonía del lóbulo inferior derecho',g:'Tórax',img:'rx_consolidacion_lsd',
  b:'Opacidad en la base derecha con <b>broncograma aéreo</b>; el hemidiafragma derecho se borra (signo de la silueta) pero el borde derecho del corazón se ve. En la lateral, la opacidad queda detrás del corazón, sobre la columna (la columna «no se aclara» hacia abajo).',
  fx(c){c.lung.lid.w[0]+=.66;c.lung.lid.mod=[1,.3,.09,0];c.bro.lid.w[0]-=.62}},
 neu_lm:{n:'Neumonía del lóbulo medio',g:'Tórax',img:'atelectasia',
  b:'Opacidad junto al corazón que <b>borra el borde derecho del corazón</b> (signo de la silueta) con el diafragma conservado. En la lateral se ve como una banda sobre la silueta cardiaca, entre las cisuras.',
  fx(c){c.lung.lm.w[0]+=.68;c.lung.lm.mod=[1,.25,.1,0];c.bro.lm.w[0]-=.6}},
 neu_lsd:{n:'Neumonía del lóbulo superior derecho',g:'Tórax',img:'rx_consolidacion_lsd',
  b:'Opacidad en el campo superior derecho limitada abajo por la <b>cisura menor</b> (línea recta horizontal), con broncograma aéreo. La tráquea sigue en la línea media.',
  fx(c){c.lung.lsd.w[0]+=.66;c.lung.lsd.mod=[1,.28,.09,0];c.bro.lsd.w[0]-=.62}},
 der_d:{n:'Derrame pleural derecho',g:'Tórax',img:'derrame',
  b:'De pie: opacidad homogénea en la base que <b>borra el ángulo costofrénico</b> y sube por el costado en <b>menisco</b> (curva cóncava). Acostado (AP en cama) el líquido se va atrás: no hay menisco, solo un velo gris en todo el hemitórax, más denso abajo.',
  fx(c){for(const l of LDER){if(c.up)c.add('pulmon_'+l,[.79,0],{xf:c.xLung,gate:[1,.835-(1-c.k)*.02,1.5,0],gate2:[-.04,-.05,0,0]});else c.add('pulmon_'+l,[.62,0],{xf:c.xLung,clamp:[rxDepth([0,0,-.07]),9]})}}},
 ntx_i:{n:'Neumotórax izquierdo',g:'Tórax',img:'rx_neumotorax_izq',
  b:'<b>Línea pleural visceral</b> fina y blanca separada de la pared, y por fuera de ella <b>no hay trama vascular</b> (negro). El pulmón se retrae hacia el hilio. Mejor visto de pie y en espiración.',
  fx(c){rxNtx(c,LIZQ,'i',.62)}},
 ntx_t:{n:'Neumotórax a tensión derecho',g:'Tórax',img:'rx_neumotorax_tension',
  b:'Hemitórax derecho negro sin trama, pulmón colapsado en el hilio, <b>desviación del mediastino y la tráquea al lado contrario</b>, hemidiafragma aplanado y espacios intercostales anchos. Es un diagnóstico clínico: se descomprime antes de la placa.',
  fx(c){rxNtx(c,LDER,'d',.42);const sh=.034;c.tr.xf=xfOff([sh,0,0]);c.heart.xf=xfComp(xfOff([sh,0,0]),c.xHeart);
    for(const l of LIZQ){c.lung[l].xf=xfComp(xfAbout([.25,.9,0],[.9,1,1]),c.xLung);c.bro[l].xf=c.lung[l].xf}
    c.vas.vasos_i.xf=c.lung.lsi.xf;
    for(const l of LDER)c.add('pulmon_'+l,[-.2,0],{xf:xfComp(xfAbout([-.25,1.16,0],[1.14,1.07,1]),c.xLung)})}},
 npe:{n:'Neumoperitoneo',g:'Abdomen',img:'rx_neumoperitoneo_pa',
  b:'De pie: <b>aire libre debajo del diafragma</b> (semiluna negra entre el diafragma y el hígado). Se ve mejor en la PA de tórax de pie o en la lateral. Acostado casi no se nota: por eso se pide la placa de pie o en decúbito lateral izquierdo.',
  fx(c){if(!RX.dome)return;const lat=c.P.ax[0]!==0,dm=lat?RX.dome.z:RX.dome.x,o=c.up?{gate:[3,.026,dm.lo,dm.hi],gate2:[lat?1:0,0,0,0],dome:dm.t.map(v=>v+(1-c.k)*.05)}:{mod:[6,0,0,0],modP:[0,.42,.13,.07],clamp:[-9,rxDepth([0,0,.10])]};
    c.add(c.up?'higado':'piel',[c.up?-1:-.5,0],Object.assign({xf:c.up?c.xAbd:XI},o))}},
 cmg:{n:'Cardiomegalia',g:'Tórax',img:'cardio',
  b:'<b>Índice cardiotorácico &gt; 0,5</b> en una PA bien inspirada (ancho máximo del corazón / ancho interno del tórax). En AP o con poca inspiración el corazón se ve más grande: ahí no se mide.',
  fx(c){rxBigHeart(c,[1.3,1.12,1.2],[.03,.84,0],3.2,[.17,.13,.15,0])}},
 dpc:{n:'Derrame pericárdico',g:'Tórax',img:'derrame_pericardico_rx',
  b:'Silueta cardiaca grande, simétrica y redondeada, «en <b>botellón</b>», con bordes nítidos y sin congestión pulmonar. La ecografía lo confirma.',
  fx(c){rxBigHeart(c,[1.4,1.22,1.3],[.03,.81,0],4.2,[.16,.12,.15,0])}},
 edema:{n:'Edema agudo de pulmón',g:'Tórax',img:'rx_edema_kerley',
  b:'Opacidades en <b>alas de mariposa</b> alrededor de los hilios, <b>líneas B de Kerley</b> (rayitas horizontales en las bases, junto a la pleura), cardiomegalia y pequeños derrames que borran los ángulos costofrénicos.',
  fx(c){rxBigHeart(c,[1.2,1.08,1.12],[.03,.84,0],2.2,[.17,.13,.15,0]);const h=RX.hil;
    for(const l of LOBS){c.add('pulmon_'+l,[.62,0],{xf:c.xLung,mod:[2,.085,.12,0],modP:[h.d[0],h.d[1],h.i[0],h.i[1]]});
      c.add('pulmon_'+l,[.55,0],{xf:c.xLung,mod:[3,.0125,.022,.84],modP:[RX.edge.lo,RX.edge.hi,0,0],dome:RX.edge.t});
      if(c.up)c.add('pulmon_'+l,[.79,0],{xf:c.xLung,gate:[1,.72,1.6,0],gate2:[LDER.includes(l)?-.04:.06,-.05,0,0]})}}},
 atl_lsd:{n:'Atelectasia del lóbulo superior derecho',g:'Tórax',img:'rx_atelectasia_lsd',
  b:'Opacidad triangular en el vértice derecho con <b>pérdida de volumen</b>: la cisura menor sube, la <b>tráquea se desvía hacia la lesión</b> y el hilio derecho se eleva.',
  fx(c){const x=xfComp(xfAbout([-.035,1.13,-.03],[.42,.55,.55]),c.xLung);c.add('pulmon_lsd',[.95,0],{xf:x});c.tr.xf=xfOff([-.02,0,0]);c.vas.vasos_d.xf=xfComp(xfOff([0,.02,0]),c.xLung)}},
 nod:{n:'Nódulo pulmonar solitario',g:'Tórax',img:'masa_bien_delimitada',
  b:'Opacidad redonda de <b>menos de 3 cm</b> rodeada de pulmón. Se describe tamaño, bordes (lisos, lobulados o espiculados), calcio y si creció; se compara con placas previas y se sigue con TC.',
  fx(c){c.sph.push({c:[-.125,.985,.03],r:1.4*CMU,d:1})}},
 masa:{n:'Masa pulmonar',g:'Tórax',img:'rx_masa_apical',
  b:'Opacidad de <b>más de 3 cm</b>: hasta demostrar lo contrario, cáncer de pulmón. Busca destrucción de costillas, ensanchamiento hiliar o mediastínico y derrame.',
  fx(c){c.sph.push({c:[.12,.95,-.02],r:3.1*CMU,d:1})}},
 tbc:{n:'Tuberculosis cavitada',g:'Tórax',img:'tb_cavitaria',
  b:'Infiltrado en el <b>vértice</b> (segmentos apical y posterior del lóbulo superior) con una <b>caverna</b>: anillo de pared gruesa con aire dentro. Es la forma más contagiosa (baciloscopía positiva).',
  fx(c){c.add('pulmon_lsi',[.5,0],{xf:c.xLung,gate:[6,1.0,.025,0],mod:[1,.65,.12,0],modP:[2.1,.3,0,0]});c.sph.push({c:[.105,1.06,-.04],r:1.9*CMU,d:.86,ri:1.2*CMU,di:-.98,lv:1.052})}},
 epoc:{n:'EPOC con enfisema',g:'Tórax',img:'enfisema_rx',
  b:'<b>Hiperinsuflación</b>: diafragmas aplanados y bajos (más de 10 arcos costales posteriores), pulmones más negros con <b>pocos vasos en la periferia</b>, corazón alargado y estrecho («en gota»), espacio retroesternal amplio en la lateral.',
  fx(c){const h=RX.hil;for(const l of LOBS){const s=LDER.includes(l)?-1:1;const x=xfComp(xfAbout([.25*s,1.16,0],[1.05,1.12,1.06]),c.xLung);c.lung[l].xf=x;c.lung[l].w[0]-=.08;c.bro[l].xf=x}
    for(const n in c.vas){const s=n==='vasos_d'?-1:1;c.vas[n].xf=xfComp(xfAbout([.25*s,1.16,0],[1.05,1.12,1.06]),c.xLung);c.vas[n].mod=[5,.82,.05,.13];c.vas[n].modP=[h.d[0],h.d[1],h.i[0],h.i[1]]}
    c.heart.xf=xfComp(xfAbout([.03,.98,0],[.86,1.06,.92]),c.xHeart);c.add('corazon',[-.25,0],{xf:xfComp(xfAbout([.03,.98,0],[1,1,1]),c.xHeart)})}},
 obs:{n:'Obstrucción del intestino delgado',g:'Abdomen',img:'rx_obstruccion_id',
  b:'<b>Asas de delgado dilatadas</b> (&gt; 3 cm) en el centro del abdomen, con pliegues que cruzan todo el asa; de pie, <b>niveles hidroaéreos</b> «en escalera». Poco o nada de gas en el colon y el recto.',
  fx(c){rxAsas();c.del.w[0]=.02;c.colon.w[0]=-.1;c.colon.mod=[1,.95,.11,0];
    const o={mod:[7,0,0,0]};if(c.up)Object.assign(o,{gate:[7,RX.asas.r,RX.asas.y.length,0],dome:RX.asas.y.concat(Array(16-RX.asas.y.length).fill(-9))});c.add('asas',[-.9,0],o);
    if(c.up)c.add('estomago',[-.6,0],{xf:c.xAbd,gate:[6,RX.G.estomago.boundingBox.max.y-.05,.004,0]});else c.add('estomago',[-.45,0],{xf:c.xAbd})}}};
/* asas de delgado dilatadas (esquema): un tubo de 3,4 cm que serpentea por el centro del abdomen, cerrado con tapas */
function rxAsas(){if(RX.G.asas)return;const ys=[.505,.435,.365,.295],r=1.7*CMU,pts=[],SEG=300,RAD=20;
  /* asas de delgado dilatadas (esquema): un tubo que serpentea con curvas desiguales; el calibre varía un poco a lo largo */
  let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  ys.forEach((y,i)=>{const L=.085+.03*rnd(),a=(i%2?1:-1)*L,b=-(i%2?1:-1)*(.07+.035*rnd()),n=5;
    for(let k=0;k<=n;k++){const t=k/n,x=a+(b-a)*t;pts.push(new THREE.Vector3(x,y+.012*Math.sin(t*Math.PI*(1.5+rnd()))+.006*(rnd()-.5),.045+.02*rnd()))}});
  const cur=new THREE.CatmullRomCurve3(pts,false,'centripetal',.5),tg=new THREE.TubeGeometry(cur,SEG,r,RAD,false),pa=tg.attributes.position.array;
  for(let i=0;i<=SEG;i++){const c=cur.getPointAt(i/SEG),k=1+.12*Math.sin(i*.21)+.07*Math.sin(i*.53+1.7);
    for(let j=0;j<=RAD;j++){const o=(i*(RAD+1)+j)*3;for(let q=0;q<3;q++)pa[o+q]=c.getComponent(q)+(pa[o+q]-c.getComponent(q))*k}}
  const P=Array.from(tg.toNonIndexed().attributes.position.array);
  for(const t of [0,1]){const c=cur.getPointAt(t),T=cur.getTangentAt(t),base=(t?SEG:0)*(RAD+1),ring=[];
    for(let j=0;j<=RAD;j++)ring.push(new THREE.Vector3(pa[(base+j)*3],pa[(base+j)*3+1],pa[(base+j)*3+2]));
    for(let j=0;j<RAD;j++){const a=ring[j],b=ring[j+1],n=new THREE.Vector3().subVectors(a,c).cross(new THREE.Vector3().subVectors(b,c));
      const out=t?T:T.clone().negate();if(n.dot(out)>0)P.push(c.x,c.y,c.z,a.x,a.y,a.z,b.x,b.y,b.z);else P.push(c.x,c.y,c.z,b.x,b.y,b.z,a.x,a.y,a.z)}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.computeBoundingBox();G.userData={mat:'asas'};RX.G.asas=G;RX.asas={y:ys,r}}
function rxNtx(c,lobs,side,s){const h0=RX.hil[side],h=[h0[0]*.62,h0[1]-.01,h0[2]],x=xfComp(xfAbout(h,[s,s*.97,s]),c.xLung),x2=xfComp(xfAbout(h,[s*1.03,s*.97*1.03,s*1.03]),c.xLung);
  /* línea pleural visceral: cáscara fina alrededor del pulmón retraído (se ve blanca donde el rayo la toca de canto) */
  for(const l of lobs){c.add('pulmon_'+l,[-.21,0],{xf:c.xLung});c.add('pulmon_'+l,[.21+.2*(1-s),0],{xf:x});c.add('pulmon_'+l,[.9,0],{xf:x2});c.add('pulmon_'+l,[-.9,0],{xf:x});c.bro[l].xf=x}
  for(const n in c.vas)if(n==='vasos_'+side)c.vas[n].xf=x}
function rxBigHeart(c,s,o,A,R){const big=xfComp(xfAbout(o,s),c.xHeart);c.heart.xf=big;c.heartBig=big;c.push=[o[0],o[1],o[2],A*CMU];c.pushR=R}

/* ---------- capa sobre la placa: letra D, índice cardiotorácico y rótulos ---------- */
function rxProj(g,p){const v=new THREE.Vector3(...p).project(RX.cam);let u=(v.x+1)/2,w=(1-v.y)/2;if(g.P.flip)u=1-u;return[u,w]}
function rxXf(xf,p){return[p[0]*xf[0][0]+xf[1][0],p[1]*xf[0][1]+xf[1][1],p[2]*xf[0][2]+xf[1][2]]}
function rxExt(g,name,xf,fn){const G=RX.G[name];if(!G)return null;const a=G.attributes.position.array;let r=null;
  for(let i=0;i<a.length;i+=9){const w=rxXf(xf,[a[i],a[i+1],a[i+2]]);if(fn&&!fn(w))continue;const s=rxProj(g,w);if(!r)r={x0:s[0],x1:s[0],y0:s[1],y1:s[1],p0:s,p1:s};
    if(s[0]<r.x0){r.x0=s[0];r.p0=s}if(s[0]>r.x1){r.x1=s[0];r.p1=s}r.y0=Math.min(r.y0,s[1]);r.y1=Math.max(r.y1,s[1])}return r}
function rxOverlay(g,ctx){const o=$('rxov');if(!o)return;const P=g.P,W=1000,H=1000*P.h/P.w,z=RX.zoom;let h='',fx='';
  /* coordenadas de la placa entera → de la vista (con lupa los rótulos se mueven con la imagen) */
  const X=u=>((u-RX.ox)*z*W).toFixed(1),Y=v=>((v-RX.oy)*z*H).toFixed(1);
  /* marcador de lado: D = derecha del paciente (en la lateral, I = lado izquierdo contra el detector) */
  const lat=P.ax[0]!==0,rs=lat?null:rxProj(g,[-.2,P.c,0]);
  fx+=`<text x="${rs&&rs[0]>.5?W-60:28}" y="58" class="mk">${lat?'I':'D'}</text>`;
  RX.ictV=null;
  if(RX.ict&&P.tor&&!lat){const hx=ctx.heartBig||ctx.heart.xf,hb=rxExt(g,'corazon',hx);
    let lx=1,rx=0,ly=0;for(const l of LOBS){const e=rxExt(g,'pulmon_'+l,ctx.lung[l].xf);if(e){lx=Math.min(lx,e.x0);rx=Math.max(rx,e.x1);ly=Math.max(ly,e.y1)}}
    if(hb){const yc=hb.y1-.04,yt=Math.min(ly-.05,yc+.03),ict=(hb.x1-hb.x0)/(rx-lx);RX.ictV=ict;
      h+=`<line x1="${X(hb.x0)}" y1="${Y(yc)}" x2="${X(hb.x1)}" y2="${Y(yc)}" class="ic"/><line x1="${X(lx)}" y1="${Y(yt)}" x2="${X(rx)}" y2="${Y(yt)}" class="it"/>`;
      fx+=`<text x="${W/2}" y="${(H-28).toFixed(0)}" class="iv">ICT ≈ ${ict.toFixed(2).replace('.',',')}${P.flip?'':' · en AP se ve más grande'}</text>`}}
  if(RX.lab){const L=[];const pt=(p,t)=>{const s=rxProj(g,p);L.push([s,t])};
    const tb=RX.G.traquea.boundingBox;pt(rxXf(ctx.tr.xf,[(tb.min.x+tb.max.x)/2-.006,1.06,(tb.min.z+tb.max.z)/2]),'Tráquea');
    if(P.tor&&!lat){const hx=ctx.heartBig||ctx.heart.xf,hb=rxExt(g,'corazon',hx);
      if(hb){L.push([[hb.p0[0]+.012,hb.p0[1]],P.flip?'Aurícula derecha':'Ventrículo izquierdo']);L.push([[hb.p1[0]-.012,hb.p1[1]],P.flip?'Ventrículo izquierdo':'Aurícula derecha'])}
      pt([.04,1.03,-.03],'Botón aórtico');pt(RX.hil.d,'Hilio derecho');pt(RX.hil.i,'Hilio izquierdo');
      const ld=rxExt(g,'pulmon_lid',ctx.lung.lid.xf),li=rxExt(g,'pulmon_lii',ctx.lung.lii.xf);
      if(ld)L.push([[(ld.x0+ld.x1)/2,ld.y1-.06],'Hemidiafragma derecho']);if(li)L.push([[(li.x0+li.x1)/2,li.y1-.06],'Hemidiafragma izquierdo']);
      pt([-.13,1.21,.04],'Clavícula')}
    else if(P.tor){pt([0,.84,.1],'Corazón');pt([0,.95,.16],'Espacio retroesternal');pt([0,.86,-.17],'Columna dorsal')}
    else{pt([0,.40,-.13],'Columna lumbar');pt([-.13,.64,0],'Hígado');pt([.13,.6,-.06],'Bazo');pt([.02,.1,-.08],'Pelvis')}
    for(const[s,t]of L)h+=`<g class="lb"><circle cx="${X(s[0])}" cy="${Y(s[1])}" r="5"/><text x="${X(s[0])}" y="${(+Y(s[1])-11).toFixed(1)}">${t}</text></g>`}
  o.setAttribute('viewBox',`0 0 ${W} ${H.toFixed(0)}`);o.innerHTML=h+fx}

/* ---------- pestaña: tubo y detector en el 3D, monitor, tarjeta, reto ---------- */
let rxGear=null;
function rxRound(w,h,d,r,col,em){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:r*.4,bevelSize:r*.4,bevelSegments:4,curveSegments:8});g.translate(0,0,-d/2);
  return new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:col,roughness:.38,metalness:.15,clearcoat:.5,emissive:em||'#000000'}))}
function rxGearMake(){const G=new THREE.Group(),tube=new THREE.Group(),det=new THREE.Group();
  const shell=new THREE.MeshPhysicalMaterial({color:'#dfe3ea',roughness:.3,metalness:.25,clearcoat:.7});
  const h=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.24,10,28),shell);h.rotation.z=Math.PI/2;tube.add(h);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.077,.008,10,32),new THREE.MeshPhysicalMaterial({color:'#e9b949',roughness:.3,metalness:.6}));ring.rotation.y=Math.PI/2;ring.position.x=.1;tube.add(ring);
  const col=rxRound(.15,.13,.11,.02,'#3a3f4b');col.position.z=.12;tube.add(col);
  const lens=new THREE.Mesh(new THREE.PlaneGeometry(.1,.085),new THREE.MeshBasicMaterial({color:'#9fdcff',transparent:true,opacity:.75}));lens.position.z=.186;tube.add(lens);
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.9,16),shell);arm.position.y=.5;tube.add(arm);
  const panel=rxRound(.74,.9,.035,.035,'#2b303b');det.add(panel);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.686,.843),new THREE.MeshPhysicalMaterial({color:'#11141b',roughness:.5,emissive:'#0d1a26'}));face.position.z=.033;det.add(face);
  const fr=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(.686,.843)),new THREE.LineBasicMaterial({color:'#5ad1ff',transparent:true,opacity:.7}));fr.position.z=.034;det.add(fr);
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(36),3));
  const beam=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:'#8fd3ff',transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24),3));
  const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#8fd3ff',transparent:true,opacity:.35}));
  G.add(tube,det,beam,lines);G.userData={tube,det,beam,lines};root.add(G);return G}
function rxGearPlace(){if(!rxGear)rxGear=rxGearMake();rxGear.visible=true;const g=rxGeo(),P=g.P,U=rxGear.userData;
  U.tube.position.set(...g.src);U.tube.lookAt(...g.dc);U.det.position.set(...g.dc);U.det.lookAt(...g.src);
  const Fw=new THREE.Vector3(...g.ax),Rt=new THREE.Vector3().crossVectors(Fw,new THREE.Vector3(0,1,0)).normalize(),Up=new THREE.Vector3(0,1,0);
  const hw=P.w/2*CMU,hh=P.h/2*CMU,C=new THREE.Vector3(...g.dc),S=new THREE.Vector3(...g.src).addScaledVector(Fw,.19);
  const cn=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>C.clone().addScaledVector(Rt,a*hw).addScaledVector(Up,b*hh));
  const pa=U.beam.geometry.attributes.position.array,la=U.lines.geometry.attributes.position.array;
  for(let i=0;i<4;i++){const a=cn[i],b=cn[(i+1)%4];pa.set([S.x,S.y,S.z,a.x,a.y,a.z,b.x,b.y,b.z],i*9);la.set([S.x,S.y,S.z,a.x,a.y,a.z],i*6)}
  U.beam.geometry.attributes.position.needsUpdate=true;U.lines.geometry.attributes.position.needsUpdate=true;U.beam.geometry.computeBoundingSphere();U.lines.geometry.computeBoundingSphere()}
function rxCam(){const g=rxGeo(),Fw=new THREE.Vector3(...g.ax),side=new THREE.Vector3().crossVectors(Fw,new THREE.Vector3(0,1,0)).normalize();
  const t=new THREE.Vector3(0,g.P.c-.05,0).addScaledVector(Fw,-.55),k=HTM.classList.contains('pfull')?fitK():1;
  flyTo(t,t.clone().addScaledVector(side,-2.4*k).addScaledVector(Fw,-1.1*k).add(new THREE.Vector3(0,.55*k,0)))}
function rxSizeCanvas(big){const c=$('rxcv');if(big){c.width=880;c.height=1081}else{c.width=560;c.height=688}RX.dirty=true}
let rxRun=false;function rxLoop(){if(rxRun)return;rxRun=true;const f=()=>{if(tab!=='rx'){rxRun=false;return}requestAnimationFrame(f);if(RX.dirty&&RX.st===2)rxRender()};requestAnimationFrame(f)}
function rxSet(o){Object.assign(RX,o);RX.dirty=true;if(o.proj!==undefined){RX.kv=RXP[RX.proj].kv;RX.zoom=1;RX.ox=RX.oy=0;rxGearPlace();rxCam()}if(o.rot!==undefined)rxGearPlace();renderRxv();if(!RX.reto||o.pat)renderRxCard()}
function openRx(){tab='rx';needle.visible=false;$('lay').hidden=true;$('intub').hidden=true;$('usmon').hidden=true;probe.visible=false;fan.visible=false;$('rxmon').hidden=false;skinIn=false;
  rxSizeCanvas(HTM.classList.contains('usbig'));applyLook();size();rxLoad();
  $('h-kick').textContent='Rayos X · simulación';$('h-title').textContent='Radiografía simulada';$('h-desc').textContent='La placa se forma con los rayos que atraviesan la anatomía real del maniquí. Elige la proyección, la técnica y el paciente.';
  rxHash();clearMarks();if(!RX.kv)RX.kv=RXP[RX.proj].kv;
  rxGearPlace();renderRail();renderRxCard();renderRxv();rxCam();RX.dirty=true;rxLoop()}
function rxHash(){try{history.replaceState(null,'','#rx'+(RX.pat!=='normal'&&!RX.reto?'/'+RX.pat:''))}catch(_){}}
function rxClose(){$('rxmon').hidden=true;if(rxGear)rxGear.visible=false;RX.reto=null}
const RXSH={pa:'PA',ap:'AP',lat:'Lateral',abdp:'Abd. de pie',abds:'Abd. acostado'};
function renderRxv(){const P=RXP[RX.proj];$('rx-s').textContent=`${P.n} · ${RX.kv} kV`+(RX.reto?'':' · '+RXPAT[RX.pat].n);
  const B=(id,t,on,tip)=>`<button data-k="${id}" aria-pressed="${!!on}"${tip?` title="${tip}"`:''}>${t}</button>`;
  $('rxv').innerHTML=`<div class="ur">${Object.keys(RXP).map(k=>B('p:'+k,RXSH[k],k===RX.proj,RXP[k].n+' · '+RXP[k].s)).join('')}</div>`+
   `<div class="ur">${B('kv-','−',0,'Menos kV: más contraste del hueso')}<span class="uv">${RX.kv} kV</span>${B('kv+','+',0,'Más kV: más penetración, menos contraste')}<i></i>`+
   `${B('ma-','−',0,'Menos dosis (mAs)')}<span class="uv">${Math.round(RX.mas*100)}%</span>${B('ma+','+',0,'Más dosis (mAs)')}<i></i>`+
   `${B('ro-','↺',0,'Girar al paciente')}<span class="uv">${RX.rot>0?'+':''}${RX.rot}°</span>${B('ro+','↻',0,'Girar al paciente')}<i></i>${B('ins',RX.insp>=1?'Inspiración buena':'Inspiración pobre',RX.insp<1,'Inspiración')}</div>`+
   `<div class="ur">${B('lab','Rótulos',RX.lab)}${B('ict','Índice cardiotorácico',RX.ict)}${B('inv','Invertir',RX.inv)}${RX.zoom>1?B('z1','Lupa 1×',0):''}<span class="uv" style="margin-left:auto;min-width:0;color:#8b95a8">rueda o pellizco: lupa</span></div>`;
  $('rxv').querySelectorAll('button').forEach(b=>b.onclick=()=>rxKey(b.dataset.k))}
function rxKey(k){if(k.startsWith('p:'))return rxSet({proj:k.slice(2)});
  const m={'kv-':()=>({kv:Math.max(55,RX.kv-5)}),'kv+':()=>({kv:Math.min(140,RX.kv+5)}),'ma-':()=>({mas:Math.max(.25,+(RX.mas/1.25).toFixed(3))}),'ma+':()=>({mas:Math.min(4,+(RX.mas*1.25).toFixed(3))}),
    'ro-':()=>({rot:Math.max(-20,RX.rot-5)}),'ro+':()=>({rot:Math.min(20,RX.rot+5)}),ins:()=>({insp:RX.insp>=1?0:1}),lab:()=>({lab:!RX.lab}),ict:()=>({ict:!RX.ict}),inv:()=>({inv:!RX.inv}),z1:()=>({zoom:1,ox:0,oy:0})}[k];
  if(m)rxSet(m())}
/* lupa: rueda o pellizco; arrastrar mueve la placa */
(()=>{const c=$('rxcv');let drag=null,pin=null;
  const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  const zoomAt=(u,v,f)=>{const z0=RX.zoom,z=Math.max(1,Math.min(6,z0*f));const px=RX.ox+u/z0,py=RX.oy+v/z0;RX.zoom=z;RX.ox=px-u/z;RX.oy=py-v/z;RX.dirty=true;if((z0>1)!==(z>1))renderRxv()};
  c.addEventListener('wheel',e=>{e.preventDefault();const[u,v]=at(e);zoomAt(u,v,Math.exp(-e.deltaY*.0015))},{passive:false});
  const pts=new Map();
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,at(e));if(pts.size===1)drag={p:at(e),ox:RX.ox,oy:RX.oy};else{const a=[...pts.values()];pin={d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),z:RX.zoom};drag=null}});
  c.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,at(e));
    if(pin&&pts.size>=2){const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);zoomAt((a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2,pin.z*d/pin.d/RX.zoom)}
    else if(drag&&RX.zoom>1){const p=at(e);RX.ox=drag.ox-(p[0]-drag.p[0])/RX.zoom;RX.oy=drag.oy-(p[1]-drag.p[1])/RX.zoom;RX.dirty=true}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pin=null;if(!pts.size)drag=null};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  c.addEventListener('dblclick',()=>setUsSize('big'))})();

function rxQual(){const P=RXP[RX.proj],k=RX.kv-P.kv,out=[];
  out.push(Math.abs(RX.rot)>=5?`<b>Rotada ${Math.abs(RX.rot)}°</b>: las cabezas de las clavículas ya no quedan a la misma distancia de las apófisis espinosas y un hilio parece más grande.`:'<b>Sin rotación</b>: las apófisis espinosas quedan en medio de las dos clavículas.');
  if(P.tor)out.push(RX.insp>=1?'<b>Inspiración buena</b>: el hemidiafragma derecho llega al 10.º arco costal posterior (o 6.º anterior).':'<b>Inspiración pobre</b>: el diafragma queda alto (8–9 arcos posteriores); el corazón parece grande y las bases, más blancas. No midas el índice cardiotorácico así.');
  const ex=Math.log(RX.mas)/Math.log(1.25)+k/5;
  out.push(ex<=-3?'<b>Poco penetrada</b>: placa blanca; no se ven las vértebras detrás del corazón y el pulmón parece «sucio».':ex>=3?'<b>Muy penetrada / sobreexpuesta</b>: placa negra; se pierden los vasos finos del pulmón.':'<b>Penetración adecuada</b>: los cuerpos vertebrales se adivinan detrás del corazón.');
  if(RX.proj==='ap')out.push('<b>AP</b>: el corazón queda lejos del detector y se magnifica; las escápulas tapan los pulmones.');
  return out}
const RXLECT=[['Calidad','Paciente correcto, proyección, rotación, inspiración y penetración.'],['A · Vía aérea','Tráquea en la línea media, carina y bronquios principales.'],
  ['B · Pulmones y pleura','Compara de arriba abajo los dos lados: opacidades, hiperclaridad, línea pleural, ángulos costofrénicos.'],['C · Corazón y mediastino','Tamaño (ICT en PA), bordes nítidos (signo de la silueta), botón aórtico, hilios.'],
  ['D · Diafragma','El derecho más alto que el izquierdo; ángulos agudos; aire debajo (neumoperitoneo).'],['E · Todo lo demás','Huesos (costillas, clavículas, columna), partes blandas, sondas y catéteres.']];
function renderRxCard(){const c=$('card');c.style.setProperty('--c','#9fd8ff');
  if(RX.st===-1){c.innerHTML='<h2>Rayos X</h2><p>No se pudo cargar el modelo de la radiografía.</p>';return}
  if(RX.reto)return rxRetoCard();
  const p=RXPAT[RX.pat];let h=`<div class="tags"><span class="tag" style="color:#9fd8ff">Rayos X</span><span class="tag" style="color:var(--mute)">simulación</span></div><h2>${p.n}</h2>`;
  if(RX.st!==2)h+='<p class="hint">Preparando la radiografía…</p>';
  h+=`<div class="sec"><h4>Qué buscar</h4><p>${p.b}</p></div>`;
  h+=`<div class="sec"><h4>Calidad de esta placa</h4><ul>${rxQual().map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
  if(RX.ictV&&RX.ict)h+=`<p class="small">Índice cardiotorácico medido en esta placa: <b>${RX.ictV.toFixed(2).replace('.',',')}</b> ${RXP[RX.proj].flip?'(normal ≤ 0,5 en PA)':'(en AP no vale: el corazón se magnifica)'}</p>`;
  h+=`<details class="antes"><summary>Lectura sistemática</summary><div class="sec"><ul>${RXLECT.map(([a,b])=>`<li><b>${a}:</b> ${b}</li>`).join('')}</ul></div></details>`;
  if(p.img)h+=`<div class="btns"><a class="ghost" href="imagenes.html#${p.img}">Comparar con una radiografía real ›</a></div>`;
  h+=`<div class="btns"><button class="ghost" id="rxr">Reto: ¿qué tiene el paciente?</button></div>`;
  h+=`<p class="small">Simulación con la anatomía real del maniquí (BodyParts3D); el árbol de vasos pulmonares y las patologías son esquema. Prueba cambiar la proyección, el kV, la rotación y la inspiración para ver cómo cambia la placa.</p>`;
  c.innerHTML=h;$('rxr').onclick=rxStartReto}
const RXGR=[['Tórax',k=>RXPAT[k].g==='Tórax'],['Abdomen',k=>RXPAT[k].g==='Abdomen']];
function rxRail(r){const L=Object.keys(RXPAT);
  r.innerHTML=RXGR.map(([t,f])=>`<h3>${t}</h3>`+L.filter(f).map(k=>`<button data-x="${k}" aria-current="${!RX.reto&&k===RX.pat}"${RX.reto?' disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8c1 3 1 7 0 9M15 8c-1 3-1 7 0 9M12 6v12"/></svg><span><b>${RXPAT[k].n}</b><small>${k==='normal'?'Para aprender a leer':RXPAT[k].g}</small></span><span class="go">›</span></button>`).join('')).join('')+
   `<div class="legend"><span><i style="color:#e9b949"></i>Mejor marca del reto: ${starStr(stars(XP.best.rx_reto||0))}</span></div>`;
  r.querySelectorAll('button[data-x]').forEach(b=>b.onclick=()=>{const k=b.dataset.x,up=RXPAT[k].g==='Abdomen'&&!RXP[RX.proj].tor?{}:RXPAT[k].g==='Abdomen'&&k!=='npe'?{proj:'abdp'}:RXPAT[k].g==='Tórax'&&!RXP[RX.proj].tor?{proj:'pa'}:{};rxSet(Object.assign({pat:k},up));rxHash();renderRail()})}
/* reto: ¿qué tiene el paciente? (la placa no dice el diagnóstico) */
function rxStartReto(){const ks=shuf(Object.keys(RXPAT)).slice(0,6);RX.reto={i:0,ok:0,ks,ans:null};rxRetoRound()}
function rxRetoRound(){const R=RX.reto,k=R.ks[R.i],g=RXPAT[k].g;
  const proj=g==='Abdomen'?(k==='npe'?(Math.random()<.5?'pa':'abdp'):(Math.random()<.5?'abdp':'abds')):(k==='der_d'||k==='cmg'||k==='dpc'||Math.random()<.75?'pa':'lat');
  R.ans=null;R.opts=shuf([k,...atlasParecidos(k,Object.keys(RXPAT).filter(x=>x!==k),3,x=>RXPAT[x].n)]);
  Object.assign(RX,{pat:k,proj,kv:RXP[proj].kv,mas:1,rot:0,insp:1,lab:false,ict:false,zoom:1,ox:0,oy:0,dirty:true});rxGearPlace();rxHash();renderRxv();renderRail();rxRetoCard()}
function rxRetoCard(){const R=RX.reto,c=$('card'),k=R.ks[R.i];
  let h=`<div class="tags"><span class="tag" style="color:#e9b949">Reto ${R.i+1} / ${R.ks.length}</span><span class="tag" style="color:var(--mute)">simulación</span></div><h2>¿Qué tiene el paciente?</h2><p class="where">Mira la placa (${RXP[RX.proj].n}). Puedes cambiar la proyección, usar la lupa o los rótulos.</p><div class="opts">`;
  h+=R.opts.map(o=>`<button class="opt${R.ans?(o===k?' ok':o===R.ans?' bad':''):''}" data-o="${o}"${R.ans?' disabled':''}>${RXPAT[o].n}</button>`).join('')+'</div>';
  if(R.ans)h+=`<div class="fb ${R.ans===k?'ok':'bad'}"><b>${R.ans===k?'¡Correcto!':'Era: '+RXPAT[k].n+'.'}</b> ${RXPAT[k].b}</div><div class="btns"><button class="ghost" id="rxn">${R.i+1<R.ks.length?'Siguiente ›':'Ver resultado'}</button></div>`;
  h+=`<div class="btns"><button class="ghost" id="rxq">Salir del reto</button></div>`;
  c.innerHTML=h;c.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{R.ans=b.dataset.o;if(R.ans===k){R.ok++;award(5,b)}renderRxv();rxRetoCard()});
  if($('rxn'))$('rxn').onclick=()=>{R.i++;if(R.i<R.ks.length)return rxRetoRound();const r=R.ok/R.ks.length;if(!(XP.best.rx_reto>=r)){XP.best.rx_reto=r;save()}if(R.ok===R.ks.length)award(10);
    c.innerHTML=`<div class="tags"><span class="tag" style="color:#e9b949">Reto terminado</span></div><h2>${R.ok} de ${R.ks.length}</h2><p class="stars">${starStr(stars(r))}</p><div class="btns"><button class="ghost" id="rxa">Otra vez</button><button class="ghost" id="rxq">Volver</button></div>`;
    $('rxa').onclick=rxStartReto;$('rxq').onclick=()=>{RX.reto=null;rxHash();renderRxv();renderRail();renderRxCard()}};
  if($('rxq'))$('rxq').onclick=()=>{RX.reto=null;rxHash();renderRxv();renderRail();renderRxCard()}}
