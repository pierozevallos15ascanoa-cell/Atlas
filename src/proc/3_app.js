
/* ================= puntos (mismo nivel que todo el atlas) ================= */
const SK='atlas_puntos_v1';let XP={xp:0,best:{}};
try{const o=localStorage.getItem(SK);if(o)Object.assign(XP,JSON.parse(o));XP.best=XP.best||{}}catch(_){}
function save(){try{localStorage.setItem(SK,JSON.stringify(XP))}catch(_){}}
function xpUI(){$('xp').innerHTML=atlasLigaChip(XP.xp)}
function award(n,el){if(!n)return;XP.xp+=n;save();xpUI();
  const V=stage.getBoundingClientRect(),r=el?el.getBoundingClientRect():{left:V.left+V.width*.5,top:V.top+V.height*.4,width:0};
  const f=document.createElement('div');f.className='plus';f.textContent='+'+n;f.style.left=Math.max(30,Math.min(V.width-30,r.left+r.width/2-V.left))+'px';f.style.top=Math.max(40,r.top-V.top)+'px';stage.appendChild(f);setTimeout(()=>f.remove(),1150);
  const x=$('xp');x.classList.remove('pop');void x.offsetWidth;x.classList.add('pop')}
function toast(t){const d=$('toast');d.textContent=t;d.hidden=false;d.style.animation='none';void d.offsetWidth;d.style.animation='';clearTimeout(d._t);d._t=setTimeout(()=>d.hidden=true,2800)}
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const stars=p=>p>=.9?3:p>=.7?2:p>=.4?1:0,starStr=n=>'★'.repeat(n)+'☆'.repeat(3-n);

/* ================= escena ================= */
const stage=$('stage'),cv=$('view');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));THREE.ColorManagement&&(THREE.ColorManagement.legacyMode=false);
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.02,100);
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(),.04).texture;
scene.add(new THREE.HemisphereLight('#cfd8ff','#2a1838',.45));
const key=new THREE.DirectionalLight('#fff1e4',1.0);key.position.set(2.5,4,5);scene.add(key);
const rim=new THREE.DirectionalLight('#8f7bff',1.0);rim.position.set(-4,2,-4);scene.add(rim);
/* los toques del maniquí se registran antes que OrbitControls para poder apagarlo al arrastrar la sonda */
let down=null,dragProbe=false;
cv.addEventListener('pointerdown',onDown);
const controls=new THREE.OrbitControls(camera,cv);controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=.25;controls.maxDistance=8;
const root=new THREE.Group();scene.add(root);
let SW=1,SH=1,offX=0,FW=1,FH=1;
const HTM=document.documentElement;
function size(){const r=stage.getBoundingClientRect();SW=r.width||1;SH=r.height||1;FW=SW;FH=SH;renderer.setSize(SW,SH,false);camera.aspect=SW/SH;
  if(HTM.classList.contains('pfull')){
    /* pantalla completa: el maniquí se centra en el espacio que dejan libre la tarjeta y los paneles */
    const hb=$('h-title').getBoundingClientRect();for(const id of ['lay','usmon','rxmon'])$(id).style.top=SW>760?(id!=='lay'&&HTM.classList.contains('usbig')?'12px':Math.max(80,hb.bottom-r.top+12)+'px'):'';
    let L=0,R=SW,T=0,B=SH;const c=$('card').getBoundingClientRect(),narrow=c.width>SW*.7;
    if(c.width){if(narrow)B=Math.min(B,c.top-r.top-8);else R=Math.min(R,c.left-r.left-12)}
    for(const id of ['lay','usmon','rxmon']){const e=$(id);if(e.hidden)continue;const q=e.getBoundingClientRect();if(narrow)T=Math.max(T,q.bottom-r.top);else L=Math.max(L,q.right-r.left+8)}
    if(R-L<SW*.2){L=0}if(B-T<SH*.2){T=0}
    $('tools').style.bottom=narrow?(SH-B+4)+'px':'';$('tools').style.left=!narrow&&L>0?(L+4)+'px':'';
    FW=R-L;FH=B-T;offX=SW/2-(L+R)/2;const offY=SH/2-(T+B)/2;
    if(offX||offY)camera.setViewOffset(SW,SH,offX,offY,SW,SH);else camera.clearViewOffset();camera.updateProjectionMatrix();return}
  for(const id of ['lay','usmon','tools'])$(id).style.top=$(id).style.bottom='';$('tools').style.left='';
  const wide=SW>760&&SW>SH*.8,panel=!$('lay').hidden||!$('usmon').hidden;offX=wide?(panel?SW*.2:SW*.06):0;const offY=!wide&&panel?-SH*.22:0;
  if(offX||offY)camera.setViewOffset(SW,SH,offX,offY,SW,SH);else camera.clearViewOffset();camera.updateProjectionMatrix()}
const RO=new ResizeObserver(()=>size());RO.observe(stage);size();

const MCOL={corazon:'#a8323b',pulmon:'#e8a3a8',higado:'#7c302b',estomago:'#e2978c',bazo:'#7b3b5c',vesicula:'#4f9e5d',rinon:'#8f3a35',colon:'#c9997a',intestino:'#e7b08f',vejiga:'#d79a8a',cartilago:'#cfe1ea',arteria:'#d0323c',vena:'#3a64c8',tendon:'#e8e0cc',hueso:'#dfe6f5'};
let skin=null,skinMat=null,escM=null;const OM={};
/* escroto (esquema: el maniquí no lo trae): solo se ve en POCUS para la ecografía testicular */
function escGeo(){const g=new THREE.SphereGeometry(1,56,40),a=g.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  z-=.08*Math.exp(-x*x/.012)*Math.max(0,z);y*=1-.12*Math.max(0,y);a.setXYZ(i,ESC.c[0]+x*ESC.a[0],ESC.c[1]+y*ESC.a[1],ESC.c[2]+z*ESC.a[2])}g.computeVertexNormals();return g}
const skinList=()=>escM&&escM.visible?[skin,escM]:[skin];
const b64=(s,T)=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new T(b.buffer)};
function geo(m){const q=b64(m.pos,Uint16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=m.min[a]+q[i]/65535*(m.max[a]-m.min[a])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(b64(m.nor,Int8Array),3,true));
  g.setIndex(new THREE.BufferAttribute(b64(m.idx,m.i32?Uint32Array:Uint16Array),1));g.computeBoundingSphere();return g}
const ray=new THREE.Raycaster();

/* punto de la piel: rayo desde dentro del cuerpo hacia fuera (así no lo tapan los brazos) */
function skinAt(side,a,b){if(!skin)return null;const o=new THREE.Vector3(),d=new THREE.Vector3();
  if(side==='f'){o.set(a,b,-.04);d.set(0,0,1)}else if(side==='b'){o.set(a,b,.0);d.set(0,0,-1)}
  else if(side==='r'){o.set(-.02,a,b);d.set(-1,0,0)}else{o.set(.02,a,b);d.set(1,0,0)}
  const s0=skinMat.side;skinMat.side=THREE.DoubleSide;ray.set(o,d);const h=ray.intersectObject(skin,false)[0];skinMat.side=s0;
  if(!h)return null;const n=h.face.normal.clone();if(n.dot(d)<0)n.negate();return{p:h.point.clone(),n}}
function hitSkin(e){const r=cv.getBoundingClientRect(),m=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(m,camera);const h=skin&&ray.intersectObjects(skinList(),false)[0];if(!h)return null;const n=h.face.normal.clone();if(n.dot(ray.ray.direction)>0)n.negate();return{p:h.point.clone(),n}}

/* ================= rótulos (reparos y ventanas) ================= */
let LB=[],showLab=true;const tv=new THREE.Vector3(),cd=new THREE.Vector3();
function clearMarks(){LB.forEach(l=>l.el.remove());LB=[];MK.forEach(o=>{root.remove(o);o.geometry&&o.geometry.dispose()});MK.length=0}
const MK=[];
function addLabel(p,n,txt,c,cls){if(!cls&&p.x<-.03&&(!n||n.z>-.3))cls='left';const el=document.createElement('div');el.className='lm'+(cls?' '+cls:'');el.style.setProperty('--c',c||'#cfc6ff');el.innerHTML=`<i></i>${txt?`<span>${esc(txt)}</span>`:''}`;$('labels').appendChild(el);const L={p,n,el};LB.push(L);return L}
function addDot(p,n,c,r){const m=new THREE.Mesh(new THREE.SphereGeometry(r||.006,16,12),new THREE.MeshBasicMaterial({color:c||'#e9b949',depthTest:false,transparent:true,opacity:.95}));m.position.copy(p).addScaledVector(n,.002);m.renderOrder=20;root.add(m);MK.push(m);return m}
function addLine(side,pts,c,at){const P=[];const [a,b]=pts;for(let i=0;i<=24;i++){const t=i/24,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,h=side==='r'||side==='l'?skinAt(side,y,x):skinAt(side,x,y);if(h)P.push(h.p.addScaledVector(h.n,.0025))}
  if(P.length<2)return null;const lp=P[Math.max(0,Math.round(P.length*(at||.82))-1)];const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),48,.0022,6,false);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c||'#e9b949',depthTest:false,transparent:true,opacity:.9}));m.renderOrder=19;root.add(m);MK.push(m);return lp}
function placeLabels(){camera.getWorldDirection(cd);for(const L of LB){tv.copy(L.p).project(camera);const vis=tv.z<1&&Math.abs(tv.x)<1.1&&Math.abs(tv.y)<1.1;
  const facing=!L.n||L.n.dot(cd)<.15;L.el.classList.toggle('hide',!vis||tab==='pocus'&&!showLab&&!L.el.classList.contains('tg'));L.el.classList.toggle('dim',!facing);
  if(vis)L.el.style.transform=`translate(${((tv.x+1)/2*SW).toFixed(1)}px,${((1-tv.y)/2*SH).toFixed(1)}px)`}}

/* ================= cámara ================= */
let fly=null;const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function flyTo(t,pos,ms=900){fly={t0:performance.now(),ms,a:{t:controls.target.clone(),p:camera.position.clone()},b:{t,p:pos}}}
const fitK=()=>Math.max(1,.95*SH/FW,SH/FH);// pantallas angostas (celular): alejar para que entre el ancho
function camTo(c,dist){const t=new THREE.Vector3(...c.t),d=new THREE.Vector3(...c.d).normalize();flyTo(t,t.clone().addScaledVector(d,(dist||.95)*fitK()))}
function home(){const k=HTM.classList.contains('pfull')?fitK()*.82:1;flyTo(new THREE.Vector3(0,.55,0),new THREE.Vector3(0,.55+.2*k,4.4*k))}

/* ================= aguja y sonda ================= */
const needle=new THREE.Group();{const steel=new THREE.MeshPhysicalMaterial({color:'#dfe6ef',metalness:1,roughness:.22,envMapIntensity:1.2});
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.0011,.0011,1,10),steel);shaft.name='shaft';needle.add(shaft);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.0032,.0026,.022,16),new THREE.MeshPhysicalMaterial({color:'#7fd3ff',roughness:.35,transmission:.2,clearcoat:1}));hub.name='hub';needle.add(hub);
  const syr=new THREE.Mesh(new THREE.CylinderGeometry(.0075,.0075,.11,24,1,true),new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.08,transmission:.85,thickness:.01,transparent:true,opacity:.45,side:THREE.DoubleSide}));syr.name='syr';needle.add(syr);
  const fill=new THREE.Mesh(new THREE.CylinderGeometry(.0068,.0068,1,20),new THREE.MeshPhysicalMaterial({color:'#8fd3ff',roughness:.2,transparent:true,opacity:.75}));fill.name='fill';fill.visible=false;needle.add(fill);
  const plunger=new THREE.Mesh(new THREE.CylinderGeometry(.0078,.0078,.006,24),new THREE.MeshPhysicalMaterial({color:'#3a3f4a',roughness:.5}));plunger.name='pl';needle.add(plunger)}
needle.visible=false;root.add(needle);
const NL=.17;// largo de la aguja (≈ 9 cm, como un trocar espinal; más que la capa más profunda)
function setNeedle(p,d,depth,fillCol){const up=new THREE.Vector3(0,1,0),q=new THREE.Quaternion().setFromUnitVectors(up,d.clone().negate());needle.quaternion.copy(q);
  const tip=p.clone().addScaledVector(d,depth);needle.position.copy(tip);// el eje local +y apunta hacia fuera del cuerpo
  const sh=needle.getObjectByName('shaft');sh.scale.y=NL;sh.position.y=NL/2;const hb=needle.getObjectByName('hub');hb.position.y=NL+.011;
  const sy=needle.getObjectByName('syr');sy.position.y=NL+.022+.055;const pl=needle.getObjectByName('pl');pl.position.y=NL+.022+.11;
  const fl=needle.getObjectByName('fill');if(fillCol){fl.visible=true;fl.material.color.set(fillCol);fl.scale.y=.05;fl.position.y=NL+.022+.025}else fl.visible=false}

/* sonda del ecógrafo (esquema hecho con código, medidas reales en cm; sin marca): cuerpo por secciones de
   rectángulo redondeado (superelipse) que cambian de tamaño a lo largo del mango; cara convexa, plana o pequeña
   según la sonda; muesca + luz del indicador en +x (= lado del indicador de la imagen); gel debajo; cable con gravedad */
const PRB={c:{len:12.5,sec:[[0,2.95,1.0,5],[1.2,2.85,1.08,5],[3.2,1.85,1.2,3.2],[5.5,1.45,1.25,2.4],[9.5,1.5,1.28,2.4],[11.6,1.05,.95,2.2],[12.5,.55,.55,2]],lensH:.45,arc:1},
 l:{len:11.5,sec:[[0,2.25,.72,6],[1,2.2,.82,6],[3,1.55,1.0,3.5],[5,1.25,1.1,2.6],[9,1.3,1.12,2.5],[10.7,.95,.9,2.2],[11.5,.5,.5,2]],lensH:.35,arc:0},
 s:{len:11,sec:[[0,1.25,.98,4],[1.5,1.3,1.05,4],[3.5,1.35,1.15,3],[6,1.3,1.18,2.5],[9,1.32,1.18,2.4],[10.3,.95,.9,2.2],[11,.5,.5,2]],lensH:.4,arc:0}};
const prbBody=new THREE.MeshPhysicalMaterial({color:'#e9ecf1',roughness:.38,clearcoat:.6,clearcoatRoughness:.25});
const prbDark=new THREE.MeshPhysicalMaterial({color:'#3a4150',roughness:.55,clearcoat:.3});
const prbLens=new THREE.MeshPhysicalMaterial({color:'#8d96a5',roughness:.62});
const prbGel=new THREE.MeshPhysicalMaterial({color:'#cfe9ff',roughness:.04,metalness:0,clearcoat:1,transparent:true,opacity:.42,depthWrite:false});
const prbLed=new THREE.MeshBasicMaterial({color:'#5ad1ff'});
function prbGeo(k){const D=PRB[k],C=CMU,NA=48,sec=D.sec,rc=PROBES[k].rc||0;
  const at=(y)=>{let i=0;while(i<sec.length-2&&sec[i+1][0]<y)i++;const a=sec[i],b=sec[i+1],t0=Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0]))),t=t0*t0*(3-2*t0);return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]};
  const ys=[];for(let y=0;y<=D.lensH+1e-6;y+=D.lensH/3)ys.push(y);for(let y=D.lensH+.25;y<D.len;y+=.25)ys.push(y);ys.push(D.len);
  const nLens=4,pos=[],idx=[];
  // cara convexa: la curva de la lente (radio real) sube hacia los bordes y se pierde en ~2 cm
  const sag=(x)=>D.arc&&rc?Math.max(0,rc-Math.sqrt(Math.max(0,rc*rc-x*x))):0;
  for(const y of ys){const [a,b,n]=at(y),w=Math.max(0,1-y/2.2);
    for(let i=0;i<NA;i++){const th=i/NA*Math.PI*2,c=Math.cos(th),s=Math.sin(th),x=a*Math.sign(c)*Math.pow(Math.abs(c),2/n),z=b*Math.sign(s)*Math.pow(Math.abs(s),2/n);
      pos.push(x*C,(y+sag(x)*w+(k==='l'&&y===0?-.04*(1-Math.pow(x/a,2)):0))*C,z*C)}}
  const R=ys.length;for(let r=0;r<R-1;r++)for(let i=0;i<NA;i++){const a=r*NA+i,b=r*NA+(i+1)%NA,c=a+NA,d=b+NA;idx.push(a,c,b,b,c,d)}
  const nL=nLens*NA*6;
  // tapas: cara (con su curva) y extremo del cable
  const c0=pos.length/3;pos.push(0,(k==='l'?-.05:0)*C,0);for(let i=0;i<NA;i++)idx.push(c0,i,(i+1)%NA);
  const c1=pos.length/3;pos.push(0,D.len*C,0);for(let i=0;i<NA;i++)idx.push(c1,(R-1)*NA+(i+1)%NA,(R-1)*NA+i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  // grupos: 0 lente (primeros anillos + tapa de la cara), 1 cuerpo
  const nBody=(R-1)*NA*6;g.addGroup(0,nL,0);g.addGroup(nL,nBody-nL,1);g.addGroup(nBody,NA*3,0);g.addGroup(nBody+NA*3,NA*3,1);
  g.computeVertexNormals();return g}
const probe=new THREE.Group();probe.userData.k=null;
const prbCab=new THREE.Mesh(new THREE.BufferGeometry(),prbDark);prbCab.frustumCulled=false;
function buildProbe(k){while(probe.children.length){const o=probe.children.pop();if(o.geometry)o.geometry.dispose()}
  const D=PRB[k],C=CMU,top=D.sec[D.sec.length-2];probe.userData.k=k;
  probe.add(new THREE.Mesh(prbGeo(k),[prbLens,prbBody]));
  // indicador: muesca en relieve y luz, del lado +x, cerca de la cara
  const f=D.sec[1],mk=new THREE.Mesh(new THREE.CapsuleGeometry(.12*C,.8*C,4,10),prbDark);mk.position.set((f[1]+.03)*C,(f[0]+.9)*C,0);probe.add(mk);
  const led=new THREE.Mesh(new THREE.SphereGeometry(.13*C,12,8),prbLed);led.position.set((f[1]*.92)*C,(f[0]+2.2)*C,(f[2]*.75)*C);probe.add(led);
  // alivio del cable
  const sr=new THREE.Mesh(new THREE.CylinderGeometry(.32*C,.55*C,2.6*C,20),prbDark);sr.position.y=(D.len+1.1)*C;probe.add(sr);
  // gel bajo la cara
  const gl=new THREE.Mesh(new THREE.SphereGeometry(1,28,12,0,Math.PI*2,0,Math.PI/2),prbGel);gl.scale.set((D.sec[0][1]+.45)*C,.28*C,(D.sec[0][2]+.45)*C);gl.rotation.x=Math.PI;gl.position.y=.12*C;gl.renderOrder=2;probe.add(gl);
  probe.userData.cabTop=new THREE.Vector3(0,(D.len+2.3)*C,0)}
// cable: sale hacia arriba del mango y cae por la gravedad hacia el costado de la camilla (marco del mundo)
let cabKey='';function probeCable(){if(!probe.visible||!prbCab.parent){prbCab.visible=false;return}prbCab.visible=probe.visible;
  probe.updateMatrixWorld();const a=probe.userData.cabTop.clone().applyMatrix4(probe.matrixWorld),ax=new THREE.Vector3(0,1,0).transformDirection(probe.matrixWorld);
  const key=a.toArray().map(v=>v.toFixed(4)).join()+ax.toArray().map(v=>v.toFixed(2)).join();if(key===cabKey)return;cabKey=key;
  // el ecógrafo está a la derecha del paciente: el cable sube un poco, va hacia ese lado y cae fuera de la camilla
  root.updateMatrixWorld();const side=new THREE.Vector3(-1,0,0).transformDirection(root.matrixWorld),dn=new THREE.Vector3(0,0,-1).transformDirection(root.matrixWorld),up=dn.clone().negate();   // paciente acostado: «abajo» = hacia su espalda
  const p1=a.clone().addScaledVector(ax,.04),p2=p1.clone().addScaledVector(ax,.03).addScaledVector(up,.03).addScaledVector(side,.08),
    p3=p2.clone().addScaledVector(side,.17).addScaledVector(dn,.03),p4=p3.clone().addScaledVector(side,.06).addScaledVector(dn,.4);
  const inv=prbCab.parent.matrixWorld.clone().invert(),cv=new THREE.CatmullRomCurve3([a,p1,p2,p3,p4].map(v=>v.applyMatrix4(inv)),false,'centripetal');
  prbCab.geometry.dispose();prbCab.geometry=new THREE.TubeGeometry(cv,64,.27*CMU,10)}
probe.visible=false;root.add(probe);root.add(prbCab);prbCab.visible=false;
function setProbe(p,n){probe.visible=true;probe.position.copy(p).addScaledVector(n,.001);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),n);probe.quaternion.copy(q);
  // el indicador (x local) mira hacia la cabeza cuando se puede
  const xl=new THREE.Vector3(1,0,0).applyQuaternion(q),want=new THREE.Vector3(0,1,0).addScaledVector(n,-n.y).normalize();
  if(want.lengthSq()>.01){const ang=Math.atan2(new THREE.Vector3().crossVectors(xl,want).dot(n),xl.dot(want));probe.rotateY(ang)}}

/* ================= estado ================= */
/* Modo libre (pedido de Piero: «se supone que yo estoy haciendo el procedimiento, nadie me va a estar indicando»):
   tocas la piel donde quieras, inclinas la aguja y la metes tú; el simulador solo responde (resistencia, «pop», líquido,
   hueso, complicaciones) y evalúa al final. Las instrucciones paso a paso quedan detrás del botón «Guía» (apagado). */
let tab='proc',cur=PR[0],mode='libre',mark=null,tries=0,bad=0,ag=null,res=null,flown=false,skinIn=false,qs=null,lmUser=false;
let guia=false;try{guia=localStorage.getItem('atlas_proc_guia')==='1'}catch(_){}
let win=null,vi=0,reto=null,usT=0,seenT={};
const RAD=THREE.MathUtils.degToRad;

/* sensación de cada capa (lo que sientes en la mano, sin nombrarla) y resistencia: < 1 cuesta avanzar */
const FEEL={
 pl:[['Resistencia leve al atravesar la piel.',.8],['Avanza fácil.',1.6],['Una banda fibrosa firme.',.6],['Resistencia firme y pareja.',.6],['La resistencia más dura…',.35],['¡Pop! Pérdida brusca de resistencia.',1.3],['Un segundo «pop», más sutil.',1],['',1]],
 tc:[['Resistencia leve al atravesar la piel.',.8],['Avanza fácil.',1.6],['Músculo: resistencia elástica.',.8],['Resistencia firme entre las costillas.',.6],['Pequeño «pop».',1],['',1]],
 pa:[['Resistencia leve al atravesar la piel.',.8],['Avanza fácil.',1.6],['Músculo: resistencia elástica.',.8],['Una lámina fibrosa delgada.',.7],['Otra vez grasa: avanza fácil.',1.5],['«Pop» y pérdida de resistencia.',1],['',1]],
 cvc:[['Resistencia leve al atravesar la piel.',.8],['Poca grasa: avanza fácil.',1.5],['Músculo muy delgado.',.9],['Avanza sin atravesar músculo grueso.',1.1],['Una lámina fibrosa delgada.',.8],['',1]],
 fem:[['Resistencia leve al atravesar la piel.',.8],['Avanza fácil.',1.6],['Una fascia firme.',.6],['Una lámina fibrosa delgada.',.8],['',1]]};
/* qué sale al llegar al objetivo y qué pasa si sigues de largo */
const TGT={pl:'Retiras el mandril y gotea líquido claro.',tc:'Aspiras: entra líquido en la jeringa.',pa:'Aspiras: sale líquido amarillo claro.',cvc:'Aspiras: sangre oscura que no late llena la jeringa.',fem:'Aspiras: sangre oscura que no late llena la jeringa.'};
const OVER={pl:'Pasaste el espacio subaracnoideo: tocas el cuerpo vertebral y el plexo venoso de delante. Sale sangre (punción traumática). Retira un poco.',
 tc:'Demasiado profundo: la punta llega al pulmón. Riesgo de neumotórax: retira hasta que vuelva a salir líquido.',
 pa:'Demasiado profundo: la punta puede pinchar un asa intestinal. Retira hasta el líquido.',
 cvc:'Atravesaste la pared posterior de la vena. Detrás están la cúpula pleural y la arteria subclavia: retira despacio aspirando hasta que vuelva la sangre.',
 fem:'Atravesaste la pared posterior de la vena. Retira despacio aspirando hasta que vuelva la sangre.'};
const OVERN={pl:'Cuerpo vertebral',tc:'Pulmón',pa:'Asas intestinales',cvc:'Detrás de la vena',fem:'Detrás de la vena'};
/* capa donde está el hueso con el que choca la aguja mal dirigida */
const HB={pl:3,tc:3};
/* inclinación medida desde la perpendicular a la piel, positiva hacia la cabeza (o hacia el pezón en la yugular) */
const ANG={normal:{id:0,lo:-25,hi:25,pos:'la cabeza',neg:'los pies'},cefalico:{id:15,lo:0,hi:35,pos:'la cabeza',neg:'los pies'},
 cefalico45:{id:45,lo:25,hi:65,pos:'la cabeza',neg:'los pies'},pezon:{id:52,lo:35,hi:65,pos:'el pezón derecho',neg:'el lado contrario'}};
const AMSG={pl:{o:'hueso',lo:'La aguja apuntaba hacia los pies y chocó con la apófisis espinosa de abajo. Se inclina unos 10–15° hacia la cabeza (hacia el ombligo).',hi:'Demasiado inclinada hacia la cabeza: chocó con la apófisis espinosa de arriba. Bastan unos 10–15°.'},
 tc:{o:'hueso',lo:'Muy inclinada: la aguja chocó con la costilla. En la toracocentesis entra perpendicular a la piel, por el borde superior de la costilla.',hi:'Muy inclinada: la aguja chocó con la costilla. En la toracocentesis entra perpendicular a la piel, por el borde superior de la costilla.'},
 pa:{o:'nada',lo:'Muy inclinada: el trayecto por la pared es largo y no llegaste al líquido. Entra perpendicular (con la técnica en Z en la piel).',hi:'Muy inclinada: el trayecto por la pared es largo y no llegaste al líquido. Entra perpendicular (con la técnica en Z en la piel).'},
 cvc:{o:'nada',lo:'Muy vertical (o hacia el lado contrario): la aguja se fue hacia atrás, no encontró la vena y se acercó a la cúpula pleural. Entra con 30–45° respecto a la piel, hacia el pezón del mismo lado.',hi:'Muy plana: la aguja corrió bajo la piel y no llegó a la vena. Usa 30–45° respecto a la piel, hacia el pezón del mismo lado.'},
 fem:{o:'nada',lo:'Muy vertical (o hacia los pies): entraste y saliste de la vena sin aspirar sangre. Usa unos 45° hacia la cabeza.',hi:'Muy plana: no llegaste a la vena. Usa unos 45° hacia la cabeza.'}};

function applyLook(){if(tab==='rx'){const sh=new Set(['huesos','corazon','pulmon_lsd','pulmon_lm','pulmon_lid','pulmon_lsi','pulmon_lii']);for(const k in OM)OM[k].visible=sh.has(k);if(escM)escM.visible=false;skinMat.opacity=.3;skinMat.depthWrite=false;skin.renderOrder=5;$('b-skin').setAttribute('aria-pressed',true);return}
  const ins=tab==='proc'&&!cur.intub&&!!(ag&&ag.inSkin);const showU=new Set(skinIn||ins?(tab==='proc'?cur.show:['huesos']):[]);
  if(tab==='proc'&&cur.intub)showU.add('laringe');
  for(const k in OM){OM[k].visible=showU.has(k)}
  if(escM)escM.visible=tab==='pocus';
  const inside=skinIn||ins;skinMat.opacity=inside?.28:1;skinMat.depthWrite=!inside;skin.renderOrder=inside?5:0;
  $('b-skin').setAttribute('aria-pressed',inside)}

/* ================= riel ================= */
const ICP={pl:'<path d="M12 2v20M8 6h8M8 11h8M8 16h8"/>',tc:'<path d="M5 4c4 2 4 14 0 16M19 4c-4 2-4 14 0 16M12 9v8"/>',pa:'<circle cx="12" cy="13" r="7"/><path d="M12 6V2M9 13h6"/>',cvc:'<path d="M8 3c0 6 8 6 8 12v6"/><path d="M5 9h6"/>',fem:'<path d="M7 3l5 9 5-9M12 12v9"/>',iot:'<path d="M6 4c6 0 10 4 10 10v7"/><path d="M12 21h8"/>'};
function renderRail(){const r=$('rail');
  if(tab==='rx')return rxRail(r);
  if(tab==='proc'){r.innerHTML='<h3>Procedimientos</h3>'+PR.map((p,i)=>{const b=XP.best['proc_'+p.id]||0;return`<button data-i="${i}" aria-current="${p===cur}" style="--c:${p.c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICP[p.id]}</svg><span><b>${p.n}</b><small>${p.s}</small><small class="st${b?'':' z'}">${starStr(stars(b))}</small></span><span class="go">›</span></button>`}).join('')+
     '<div class="legend"><span><i style="color:#6ff0c0"></i>Sitio correcto</span><span><i style="color:#e9b949"></i>Reparo anatómico</span><span><i style="color:#ff7a8a"></i>Peligro</span></div>';
    r.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>openProc(PR[+b.dataset.i]))}
  else{r.innerHTML='<h3>Ventanas</h3>'+W.map((w,i)=>`<button data-i="${i}" aria-current="${w===win}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v7a3 3 0 0 1-6 0z"/><path d="M12 13v3"/></svg><span><b>${w.n}</b><small>${w.s}</small></span><span class="go">›</span></button>`).join('')+
     `<div class="legend"><span><i style="color:#5ad1ff"></i>Arrastra la sonda sobre la piel</span><span><i style="color:#e9b949"></i>Mejor marca del reto: ${starStr(stars(XP.best.pocus_reto||0))}</span></div>`;
    r.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>goWin(W[+b.dataset.i]))}}

/* ================= procedimientos ================= */
function openProc(p,rep){cur=p;mode=rep?'repaso':'libre';mark=null;tries=0;bad=0;ag=null;res=null;flown=false;qs=rep?{i:0,ok:0,o:shuf(p.Q)}:null;skinIn=false;needle.visible=false;$('lay').hidden=true;$('intub').hidden=true;
  try{history.replaceState(null,'','#'+p.id)}catch(_){}
  $('h-kick').textContent='Procedimiento · esquema sobre anatomía real';$('h-title').textContent=p.n;$('h-desc').textContent=p.desc;
  $('b-lab').setAttribute('aria-pressed',lmUser);
  if(p.intub&&mode==='libre')openIntub();
  renderRail();drawMarks();applyLook();size();camTo(p.cam,p.cam.r);renderCard()}
function drawMarks(){clearMarks();if(tab!=='proc')return;const p=cur;
  if(guia||lmUser)for(const l of p.lm){if(l.line){const mid=addLine(l.s,l.line,l.c,l.at);if(mid)addLabel(mid,null,l.n,l.c)}else{const h=skinAt(l.s,l.x,l.y);if(h)addLabel(h.p,h.n,l.n,l.c||'#e9b949')}}
  if(mark&&!p.intub){const r=mark.r,ev=guia||res;addDot(mark.p,mark.n,!ev?'#dfe6ef':r.ok?'#6ff0c0':r.near&&!r.o?'#ffc85a':'#ff7a8a',.0065)}
  if(p.tg&&guia&&bad>=2&&!(mark&&mark.r.ok)){const h=skinAt(p.side,p.tg[0],p.tg[1]);if(h)addLabel(h.p,h.n,'Sitio correcto','#6ff0c0','tg')}}

function antesH(p){return`<details class="antes"><summary>Antes de empezar</summary><div class="sec"><h4>Indicaciones</h4><ul>${p.ind.map(x=>`<li>${x}</li>`).join('')}</ul></div><div class="sec"><h4>Contraindicaciones</h4><ul>${p.contra.map(x=>`<li>${x}</li>`).join('')}</ul></div><div class="sec"><h4>Material</h4><ul>${p.mat.map(x=>`<li>${x}</li>`).join('')}</ul></div><div class="sec"><h4>Posición</h4><p>${p.pos}</p></div><p class="small">Consentimiento informado, lavado de manos, técnica estéril y anestesia local.</p></details>`}
const IGUIA='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>';
function angTxt(a){const A=ANG[cur.dir]||ANG.normal,v=Math.round(a);return v===0?'perpendicular a la piel':`${Math.abs(v)}° hacia ${v>0?A.pos:A.neg} (${90-Math.abs(v)}° con la piel)`}
function cmTxt(x){return(Math.round(x*10)/10).toString().replace('.',',')}

function renderCard(){const c=$('card'),p=cur;c.style.setProperty('--c',p.c);
  let h=`<button class="gbtn" id="b-guia" type="button" aria-pressed="${guia}">${IGUIA}Guía</button><div class="tags"><span class="tag" style="color:${p.c}">Procedimiento</span><span class="tag" style="color:var(--mute)">esquema</span></div><h2>${p.n}</h2>`;
  if(mode==='repaso'){h+=quizH()+`<div class="btns"><button class="ghost" id="bv">‹ Volver al procedimiento</button></div>`}
  else if(p.intub){h+=intubCardH()}
  else{
    if(guia)h+=guiaH();
    else if(!mark)h+=`<p class="hint">Toca la piel para apoyar la aguja.</p>`;
    if(res)h+=resH();
    h+=`<div class="btns">${mark?'<button class="ghost" id="rs">Empezar de nuevo</button>':''}<button class="ghost" id="rp">Preguntas de repaso</button></div>`+antesH(p)}
  c.innerHTML=h;
  $('b-guia').onclick=()=>{guia=!guia;try{localStorage.setItem('atlas_proc_guia',guia?'1':'0')}catch(_){}drawMarks();if(cur.intub&&!$('intub').hidden)drawIntub();if(ag)buildLay();renderCard()};
  if($('bv'))$('bv').onclick=()=>openProc(cur);
  if($('rp'))$('rp').onclick=()=>openProc(cur,true);
  if($('rs'))$('rs').onclick=()=>openProc(cur);
  bindQuiz()}

/* lo que dice la guía según lo que estés haciendo */
function guiaH(){const p=cur,A=ANG[p.dir]||ANG.normal;let h='';
  if(!mark||!ag)return`<p class="where">Ubica los reparos (gira el maniquí y acércate) y toca la piel donde harías la punción.</p><div class="sec"><h4>Reparos</h4><ul>${p.lm.map(l=>`<li>${l.n}</li>`).join('')}</ul></div>`+(bad>=2?`<p class="small">El punto verde es el sitio correcto.</p>`:'');
  const r=mark.r;
  if(!ag.inSkin){h+=`<div class="fb ${r.ok?'ok':r.near&&!r.o?'near':'bad'}">${r.ok?'<b>Buen sitio.</b> ':r.near&&!r.o?'<b>Aceptable.</b> ':'<b>Así no.</b> '}${r.msg}</div>`;
    h+=`<p class="where" style="margin-top:10px">Inclinación recomendada: <b>${angTxt(A.id)}</b>. Ahora: ${angTxt(ag.a)}.</p><p class="small">Para avanzar: mantén pulsado «Avanzar» (o la flecha ↓), o arrastra la aguja del panel hacia abajo.</p>`;return h}
  const L=p.layers,i=ag.i;
  h+=`<p class="where">Avanza despacio y fíjate en cada cambio de resistencia.</p><ol class="sec lays">${L.map((l,k)=>`<li class="${k===i?'cur':k<i?'done':''}">${l[0]}</li>`).join('')}</ol>`;
  if(i>=0)h+=`<p class="small"><b>${L[i][0]}:</b> ${L[i][3]}</p>`;return h}

function resH(){const p=cur,r=mark.r,A=ANG[p.dir]||ANG.normal,okA=ag.a>=A.lo&&ag.a<=A.hi;
  const cls=res.ok===2?'ok':res.ok===1?'near':'bad';
  let h=`<div class="fb ${cls}"><b>${res.t}</b> ${res.m||''}</div><div class="eva">`+
   `<div class="${r.ok?'y':r.near&&!r.o?'m':'n'}"><span>Sitio</span><p>${r.msg}</p></div>`+
   `<div class="${okA?'y':'n'}"><span>Ángulo</span><p>${angTxt(res.a)}${okA?'':` · recomendado: ${angTxt(A.id)}`}</p></div>`+
   `<div class="${res.over?'n':'y'}"><span>Profundidad</span><p>${cmTxt(res.pd)} cm de la piel${res.over?' · demasiado profundo':''}</p></div>`+
   `<div><span>Intentos</span><p>${tries}</p></div></div>`;
  if(res.ok>=1&&!res.over)h+=`<div class="sec"><h4>Después</h4><p>${p.fin}</p></div>`;
  return h}

/* tocar la piel: apoyar la aguja ahí */
function onTap(h){const p=cur;if(ag&&ag.inSkin){toast('Primero retira la aguja.');return}
  const r=p.check(h.p);mark={p:h.p,n:h.n,r};if(!r.ok)bad++;
  if(!ag)ag={a:0,d:0,v:0,i:-1,inSkin:false};ag.d=0;ag.i=-1;res=null;
  const L=p.layers;ag.cum=[0];L.forEach(l=>ag.cum.push(ag.cum[ag.cum.length-1]+l[1]));
  aim();needle.visible=true;$('lay').hidden=false;buildLay();updNeedle();drawMarks();size();
  if(!flown){flown=true;const t=mark.p.clone(),side=mark.n.clone();side.y*=.3;side.normalize();const perp=new THREE.Vector3().crossVectors(side,new THREE.Vector3(0,1,0)).normalize();
    const k=Math.max(.45,p.cam.r*.55)*fitK();flyTo(t,t.clone().addScaledVector(side,.62*k/.8).addScaledVector(perp,.55*k/.8).add(new THREE.Vector3(0,.12*k/.8,0)))}
  renderCard()}

/* dirección de la aguja y lo que va a pasar con este sitio y este ángulo */
function axisT(){const n=mark.n,tang=v=>{const t=v.clone().addScaledVector(n,-v.dot(n));return t.lengthSq()<1e-6?new THREE.Vector3(0,0,1):t.normalize()};
  if(cur.dir==='pezon'){const t=skinAt('f',-.145,.80);if(t)return tang(t.p.clone().sub(mark.p))}
  return tang(new THREE.Vector3(0,1,0))}
function aim(){const a=RAD(ag.a);ag.dir=mark.n.clone().negate().multiplyScalar(Math.cos(a)).add(axisT().multiplyScalar(Math.sin(a))).normalize();
  const r=mark.r,A=ANG[cur.dir]||ANG.normal;let o=null,why='';
  if(!r.ok&&!(r.near&&!r.o)){o=r.o||'nada';why=r.msg}
  else if(ag.a<A.lo||ag.a>A.hi){const m=AMSG[cur.id];o=m.o;why=ag.a<A.lo?m.lo:m.hi}
  ag.o=o;ag.why=why;ag.stop=o==='hueso'?ag.cum[HB[cur.id]||2]+.2:Infinity}
function layerAt(pd){let i=-1;for(let k=0;k<cur.layers.length;k++)if(pd>ag.cum[k]+1e-6)i=k;return i}
function pdOf(){return ag.d*Math.cos(RAD(ag.a))}

function updNeedle(){const p=cur,L=p.layers,n=L.length,tot=ag.cum[n];
  /* tope: hueso o el largo de la aguja */
  const ca=Math.cos(RAD(ag.a)),maxD=Math.min(NL/CM-.6,ag.stop/ca);if(ag.d>maxD){ag.d=maxD;ag.v=0}if(ag.d<0){ag.d=0;ag.v=0}
  const pd=pdOf(),i=layerAt(pd),inS=ag.d>.04;
  if(inS!==ag.inSkin){ag.inSkin=inS;if(inS){tries++;res=null;ag.got=0;ag.hitB=0;ag.over=0;ag.fill=null;feel('')}const r=$('ang');if(r)r.disabled=inS;const ln=$('lockn');if(ln)ln.hidden=!inS;applyLook();drawMarks();renderCard()}
  if(i!==ag.i){const up=i>ag.i;ag.i=i;if(up&&i>=0&&i<n-1)feel(FEEL[p.id][i][0]);if(guia)renderCard()}
  if(ag.stop<Infinity&&pd>=ag.stop-.02&&!ag.hitB){ag.hitB=1;ag.v=0;feel('Choca con hueso: la aguja no avanza.');result(0,'Chocaste con hueso.',ag.why)}
  if(i===n-1&&!ag.got)reach();
  if(pd>tot+.3&&!ag.over){ag.over=1;feel(OVER[p.id]);if(res){res.over=1;res.pd=pd;if(res.ok===2)res.ok=1}else result(0,'Demasiado profundo.',OVER[p.id]);renderCard()}
  setNeedle(mark.p,ag.dir,ag.d*CM,ag.fill);updLay()}

function reach(){const p=cur;ag.got=1;const o=ag.o;
  if(!o){ag.fill=p.layers[p.layers.length-1][2];feel(TGT[p.id]);result(2,'¡Lo lograste!',TGT[p.id])}
  else if(o==='riesgo'){ag.fill=p.layers[p.layers.length-1][2];feel(TGT[p.id]);result(1,'Llegaste, pero con riesgo.',ag.why)}
  else if(o==='arteria'){ag.fill='#e0303c';feel('Sangre roja y pulsátil llena la jeringa: ¡es una arteria!');result(0,'Puncionaste la arteria.',ag.why+' Retira la aguja y comprime 10 minutos.')}
  else{feel('Aspiras y no sale nada.');result(0,'No sale nada.',ag.why)}}
function result(ok,t,m){res={ok,t,m,a:ag.a,pd:pdOf(),over:ag.over};
  if(ok===2){const k='proc_'+cur.id+'_aguja';if(!XP.best[k]){XP.best[k]=1;save();award(tries===1?10:5)}}
  drawMarks();renderCard()}
function feel(t){ag.msg=t;const e=$('lt');if(e)e.textContent=t||''}

/* panel de la aguja: corte esquemático, ángulo y controles */
const LW=330,LT=34;
function layY(){const L=cur.layers;let y=LT;const Y=[y];L.forEach(l=>{y+=Math.max(14,l[1]*30);Y.push(y)});Y.push(y+30);return Y}
function depthY(pd,Y){const c=ag.cum,n=cur.layers.length;if(pd<=0)return Y[0]+pd*30;for(let k=0;k<n;k++)if(pd<=c[k+1])return Y[k]+(pd-c[k])/(c[k+1]-c[k])*(Y[k+1]-Y[k]);return Y[n]+(pd-c[n])*30}
function buildLay(){const p=cur,L=p.layers,Y=layY(),H=Y[Y.length-1]+4;let s='';
  L.forEach((l,k)=>{s+=`<rect x="0" y="${Y[k].toFixed(1)}" width="${LW}" height="${(Y[k+1]-Y[k]).toFixed(1)}" fill="${l[2]}" opacity=".9"/>`;if(guia)s+=`<text class="ln" x="6" y="${((Y[k]+Y[k+1])/2+4).toFixed(1)}">${esc(l[0])}</text>`});
  s+=`<rect x="0" y="${Y[L.length].toFixed(1)}" width="${LW}" height="30" fill="#5b3a44" opacity=".85"/>`+(guia?`<text class="ln" x="6" y="${(Y[L.length]+19).toFixed(1)}">${esc(OVERN[p.id])}</text>`:'');
  s+=`<line id="ln-o" stroke="rgba(0,0,0,.55)" stroke-width="6" stroke-linecap="round"/><line id="ln-n" stroke="#eef3fa" stroke-width="3" stroke-linecap="round"/><line id="ln-h" stroke="#7fd3ff" stroke-width="9" stroke-linecap="round"/><circle id="ln-t" r="3.5" fill="#fff"/>`;
  const A=ANG[p.dir]||ANG.normal,lock=ag.inSkin;
  $('lay').innerHTML=`<h4>Aguja · esquema</h4><svg id="lsv" viewBox="0 0 ${LW} ${H}" role="img" aria-label="Corte de los tejidos con la aguja">${s}</svg>
   <div class="lt" id="lt">${ag.msg||''}</div>
   <label class="angc">Inclinación<input type="range" id="ang" min="-30" max="70" step="1" value="${Math.round(ag.a)}" ${lock?'disabled':''}><b id="angv">${angTxt(ag.a)}</b></label>
   <small id="lockn" ${lock?'':'hidden'}>Para cambiar la inclinación, retira la aguja hasta la piel.</small>
   <div class="hold"><button type="button" id="b-in" class="next">▼ Avanzar</button><button type="button" id="b-out" class="ghost">▲ Retirar</button><button type="button" id="b-off" class="ghost" aria-label="Sacar la aguja">Sacar</button></div>
   <small id="ldep"></small>`;
  const hold=(b,v)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();ag.v=v;b.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>{if(ag.v===v)ag.v=0}))};
  hold($('b-in'),1);hold($('b-out'),-1);
  $('b-off').onclick=()=>{mark=null;ag=null;res=null;needle.visible=false;$('lay').hidden=true;applyLook();drawMarks();size();renderCard()};
  $('ang').oninput=e=>{ag.a=+e.target.value;aim();$('angv').textContent=angTxt(ag.a);updNeedle();if(guia)renderCard()};
  /* arrastrar dentro del corte: hacia abajo avanza, hacia arriba retira */
  const sv=$('lsv');let dy=null;sv.addEventListener('pointerdown',e=>{dy=e.clientY;sv.setPointerCapture(e.pointerId)});
  sv.addEventListener('pointermove',e=>{if(dy===null)return;const d=e.clientY-dy;dy=e.clientY;const f=d>0?resist():1.5;ag.d+=d*.03*f*(LW/sv.getBoundingClientRect().width);updNeedle()});
  ['pointerup','pointercancel'].forEach(t=>sv.addEventListener(t,()=>dy=null));
  sv.addEventListener('wheel',e=>{e.preventDefault();ag.d+=Math.sign(e.deltaY)*.15*(e.deltaY>0?resist():1);updNeedle()},{passive:false});
  updLay()}
function resist(){const F=FEEL[cur.id],pd=pdOf(),i=layerAt(pd+.05);return i<0?1:F[Math.min(i,F.length-1)][1]}
function updLay(){const sv=$('lsv');if(!sv||!ag)return;const Y=layY(),a=RAD(ag.a),pd=pdOf(),ty=depthY(pd,Y),x0=LW/2-Math.tan(a)*(Y[cur.layers.length]-Y[0])/2;
  const tx=x0+Math.tan(a)*(ty-Y[0]),hx=tx-Math.sin(a)*(ty+10)/Math.max(.2,Math.cos(a)),hy=-10;
  const n=$('ln-n'),hh=$('ln-h'),t=$('ln-t');for(const l of [n,$('ln-o')]){l.setAttribute('x1',tx);l.setAttribute('y1',ty);l.setAttribute('x2',hx);l.setAttribute('y2',hy)}
  const k=14/Math.hypot(tx-hx,ty-hy);hh.setAttribute('x1',hx);hh.setAttribute('y1',hy);hh.setAttribute('x2',hx+(tx-hx)*k);hh.setAttribute('y2',hy+(ty-hy)*k);t.setAttribute('cx',tx);t.setAttribute('cy',ty);
  if(ag.fill){hh.setAttribute('stroke',ag.fill)}else hh.setAttribute('stroke','#7fd3ff');
  const e=$('ldep');if(e)e.textContent=`Aguja dentro: ${cmTxt(ag.d)} cm · a ${cmTxt(pd)} cm de la piel (adulto promedio)`}

/* teclado: ↓/S avanza, ↑/W retira, ←/→ inclina */
document.addEventListener('keydown',e=>{if(tab!=='proc'||mode!=='libre'||!ag||!mark||e.target.closest('input,textarea'))return;
  const k=e.key;if(k==='ArrowDown'||k==='s'||k==='S'){e.preventDefault();ag.v=1}else if(k==='ArrowUp'||k==='w'||k==='W'){e.preventDefault();ag.v=-1}
  else if((k==='ArrowLeft'||k==='ArrowRight')&&!ag.inSkin){e.preventDefault();ag.a=Math.max(-30,Math.min(70,ag.a+(k==='ArrowRight'?1:-1)));aim();const r=$('ang');if(r)r.value=ag.a;$('angv').textContent=angTxt(ag.a);updNeedle()}});
document.addEventListener('keyup',e=>{if(!ag)return;if(['ArrowDown','ArrowUp','s','S','w','W'].includes(e.key))ag.v=0});
function stepNeedle(dt){if(!ag||!ag.v||!mark)return;ag.d+=ag.v*dt*(ag.v>0?1.4*resist():2.2);updNeedle()}

/* repaso */
function quizH(){const p=cur;if(!qs)qs={i:0,ok:0,o:shuf(p.Q)};const q=qs.o[qs.i];
  if(!q){const r=qs.ok/qs.o.length,k='proc_'+p.id,first=!(XP.best[k]>=r);if(first){XP.best[k]=r;save()}return`<p class="where">Repaso terminado.</p><div class="bigstars">${starStr(stars(r))}</div><p>${qs.ok} de ${qs.o.length} correctas.</p><div class="btns"><button class="next" id="qa">Otra vez</button><button class="ghost" id="qn">Siguiente procedimiento ›</button></div>`}
  if(!q._o)q._o=shuf(q[1]);return`<div class="q"><p class="where">Pregunta ${qs.i+1} de ${qs.o.length}</p><p style="font-weight:600;margin:0 0 4px">${q[0]}</p><div class="opts">${q._o.map((o,i)=>`<button data-i="${i}">${o}</button>`).join('')}</div><div id="qr"></div></div>`}
function bindQuiz(){if(mode!=='repaso')return;const c=$('card');if($('qa'))$('qa').onclick=()=>{qs={i:0,ok:0,o:shuf(cur.Q)};renderCard()};if($('qn'))$('qn').onclick=()=>openProc(PR[(PR.indexOf(cur)+1)%PR.length]);
  c.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{const q=qs.o[qs.i],o=q._o[+b.dataset.i],good=o===q[1][0];c.querySelectorAll('.opts button').forEach(x=>{x.disabled=true;if(q._o[+x.dataset.i]===q[1][0])x.classList.add('ok')});if(!good)b.classList.add('bad');
    if(good){qs.ok++;award(3,b)}$('qr').innerHTML=`<div class="fb ${good?'ok':'bad'}">${good?'<b>Correcto.</b> ':'<b>No.</b> '}${q[2]}</div><div class="btns"><button class="next" id="qx">${qs.i+1<qs.o.length?'Siguiente ›':'Ver resultado ›'}</button></div>`;
    $('qx').onclick=()=>{delete q._o;qs.i++;renderCard();renderRail()}})}

/* ================= intubación (esquema sagital) ================= */
/* libre: arrastras la hoja del laringoscopio desde la boca y luego el tubo; se evalúa donde sueltas */
let ib={st:0,bad:0};
function openIntub(){ib={st:0,bad:0};$('intub').hidden=false;drawIntub()}
function drawIntub(){const lab=ib.st>=2||guia,v=ib.st;
  $('intub').innerHTML=`<span class="tag2">Corte sagital de cabeza y cuello · esquema</span><svg viewBox="0 0 400 400" id="isv" role="img" aria-label="Corte sagital de la vía aérea">
  <path class="sil" d="M300 28C340 34 352 70 350 100L372 128 352 138C356 146 352 152 346 156C350 162 348 170 340 174C346 188 342 206 330 216C312 226 290 232 268 236C262 260 258 300 256 400L160 400C162 330 158 280 150 248C120 230 100 190 102 140C104 80 160 26 300 28Z"/>
  <path class="air" d="M352 132C320 126 260 120 222 126L214 150C250 146 300 146 348 148Z"/>
  <path class="air" d="M346 160L300 158C270 157 250 160 238 170L228 186C226 200 220 214 214 232L206 256 200 270 212 274 220 262C222 248 226 236 232 226C238 214 246 200 258 190C290 180 318 176 340 172Z"/>
  <path class="bone" d="M345 154L262 151"/><path class="wall" d="M262 151C246 153 234 164 229 184"/>
  <path class="tng" d="M340 174C300 180 262 186 244 196C232 206 225 218 225 230C238 234 252 234 262 232C290 226 314 216 330 208C338 196 342 186 340 174Z"/>
  <path class="epi" d="M216 262C217 242 222 224 236 214C239 226 231 248 223 264Z"/>
  <path class="wall" d="M218 120C208 160 202 210 199 250L197 300 196 400"/>
  <path class="air" d="M214 284L244 280 246 400 212 400Z"/>
  <path class="cart" d="M246 252C256 262 258 286 248 300"/><path class="cart" d="M248 306C252 312 252 322 247 328"/>
  ${[300,316,332,348,364,380].map(y=>`<line class="ring" x1="215" y1="${y}" x2="245" y2="${y-2}"/>`).join('')}
  <line class="cord" x1="242" y1="281" x2="216" y2="285"/>
  <path class="wall" d="M210 276L208 400" style="stroke:#c98b84"/>
  ${lab?`<text x="268" y="206">Lengua</text><text x="240" y="211" text-anchor="end">Vallécula</text><text x="170" y="250">Epiglotis</text><text x="252" y="278">Cuerdas vocales</text><text x="252" y="360">Tráquea</text><text x="150" y="340">Esófago</text><text x="255" y="300">Tiroides</text><text x="256" y="326">Cricoides</text>`:`<text x="268" y="206">Lengua</text>`}
  ${v>=1?`<line class="handle" x1="350" y1="164" x2="388" y2="104"/><path class="blade" d="M348 165C304 168 262 186 236 224"/>`:''}
  ${v>=2?`<path class="tube" d="M356 158C306 162 258 196 234 250L229 282 228 336"/><ellipse class="cuff" cx="228" cy="318" rx="15" ry="9"/>`:''}
  <line id="iph" class="handle" x1="350" y1="164" x2="388" y2="104" style="display:none"/><path id="ipv" class="${v===0?'blade':'tube'}" d="" style="display:none"/>
  ${ib.mk?`<circle class="mk${ib.mk.ok?' ok':''}" cx="${ib.mk.x}" cy="${ib.mk.y}" r="5"/>`:''}</svg>`}
function svgPt(e){const sv=$('isv'),pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(sv.getScreenCTM().inverse())}
function ibMove(e){const q=svgPt(e),pv=$('ipv');if(!pv)return;pv.style.display='';
  if(ib.st===0){$('iph').style.display='';pv.setAttribute('d',`M348 165Q${(q.x+(348-q.x)*.45).toFixed(1)} ${(165+(q.y-165)*.12).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`)}
  else pv.setAttribute('d',`M356 158Q${(q.x+(356-q.x)*.35).toFixed(1)} ${(158+(q.y-158)*.2).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`)}
{const IB=$('intub');
 IB.addEventListener('pointerdown',e=>{if(ib.st>=2||!e.target.closest('#isv'))return;e.preventDefault();ib.drag=true;IB.setPointerCapture(e.pointerId);ibMove(e)});
 IB.addEventListener('pointermove',e=>{if(ib.drag)ibMove(e)});
 IB.addEventListener('pointerup',e=>{if(!ib.drag)return;ib.drag=false;const q=svgPt(e);intubClick(q.x,q.y)});
 IB.addEventListener('pointercancel',()=>{ib.drag=false;const pv=$('ipv');if(pv)pv.style.display='none';const ph=$('iph');if(ph)ph.style.display='none'})}
function intubClick(x,y){if(ib.st>=2)return;const T=ib.st===0?[233,228]:[229,283],d=Math.hypot(x-T[0],y-T[1]);
  if(d<15){ib.mk={x,y,ok:1};ib.st++;if(ib.st===2){const k='proc_iot_sitio';if(!XP.best[k]){XP.best[k]=1;save();award(ib.bad?5:10)}}ib.msg=ib.st===1?'La punta de la hoja quedó en la vallécula. Levantas hacia arriba y adelante (sin hacer palanca): la epiglotis se eleva y aparecen las cuerdas.':'¡Tubo entre las cuerdas vocales! Inflas el balón y retiras el fiador.';ib.ok=1}
  else{ib.bad++;ib.mk={x,y};ib.ok=0;
    const toE=Math.hypot(x-205,y-300)<28&&x<212;ib.msg=ib.st===0?(y>250?'Demasiado profundo: la hoja curva no pasa la epiglotis; se apoya delante de ella.':'La hoja no quedó bien apoyada: no se ve la glotis.'):(toE?'¡Esófago! Un tubo esofágico no ventila: el abdomen se distiende y no hay CO₂. Retíralo y vuelve a intentar.':'El tubo no pasó entre las cuerdas vocales.')}
  drawIntub();renderCard()}
function intubCardH(){const p=cur;let h='';
  if(guia){const t=['Arrastra desde la boca y suelta donde va la <b>punta de la hoja curva</b> del laringoscopio.','Ahora arrastra el <b>tubo</b> y suéltalo por donde debe pasar.','Listo.'][Math.min(ib.st,2)];h+=`<p class="where">El laringoscopio entra por el lado derecho de la boca y desplaza la lengua a la izquierda. ${t}</p>`}
  else if(!ib.st&&!ib.msg)h+=`<p class="hint">Arrastra desde la boca del esquema.</p>`;
  if(ib.msg)h+=`<div class="fb ${ib.ok?'ok':'bad'}">${ib.msg}</div>`;
  if(ib.st>=2)h+=`<div class="sec"><h4>Después</h4><p>${p.fin}</p></div>`;
  return h+`<div class="btns">${ib.st||ib.bad?'<button class="ghost" id="rs">Empezar de nuevo</button>':''}<button class="ghost" id="rp">Preguntas de repaso</button></div>`+antesH(p)}

/* ================= POCUS ================= */
const IMG={};function img(src){if(!IMG[src]){const i=new Image();i.src=src;IMG[src]=i}return IMG[src]}
let META=null;fetch('img/imagenes_meta.json').then(r=>r.json()).then(j=>META=j).catch(()=>{});
function credit(k){const m=META&&META[k];if(!m)return'Imagen real con licencia libre (ver Ajustes → Créditos).';if(m.col==='pmc')return`Imagen real: ${esc((m.autores||[]).join(', '))} (${esc(m.lic||'CC BY')}), ${esc(m.pmcid||'')}.`;return'Imagen real: Imaging Data Commons / TCIA (CC BY 4.0).'}
function winPos(w){if(w._h!==undefined)return w._h;
  if(w.esc){const x=w.x,y=w.y,u=(x-ESC.c[0])/ESC.a[0],v=(y-ESC.c[1])/ESC.a[1],z=ESC.c[2]+ESC.a[2]*Math.sqrt(Math.max(0,1-u*u-v*v)),n=new THREE.Vector3(u/ESC.a[0],v/ESC.a[1],(z-ESC.c[2])/ESC.a[2]/ESC.a[2]).normalize();return w._h={p:new THREE.Vector3(x,y,z),n}}const h=w.side==='r'||w.side==='l'?skinAt(w.side,w.y,w.z):skinAt(w.side,w.x,w.y);w._h=h;return h}
function openPocus(){tab='pocus';needle.visible=false;$('lay').hidden=true;$('intub').hidden=true;$('usmon').hidden=false;skinIn=false;applyLook();size();ecoLoad();
  $('h-kick').textContent='POCUS · ecografía en la cabecera';$('h-title').textContent='Ecógrafo en vivo';$('h-desc').textContent='Arrastra la sonda por todo el cuerpo: la imagen se forma en vivo con la anatomía real del maniquí (simulación).';
  try{history.replaceState(null,'','#pocus')}catch(_){}
  clearMarks();if(showLab)W.forEach(w=>{const h=winPos(w);if(h)addLabel(h.p,h.n,w.n,w.c)});
  if(!US.ok){applyWin(W[0])}else{ecoBasis()}
  renderRail();home();renderPocusCard();renderUSV();loopUS()}
function applyWin(w){const h=winPos(w);if(!h)return;US.pt=w.p||'c';US.rot=w.rot||0;US.tilt=w.tilt||0;US.depth=w.d||PROBES[US.pt].d0;US.mm=false;US.comp=!!w.comp;ecoGeom();probeMoved(h,true);renderUSV()}
function goWin(w){const h=winPos(w);if(!h)return;applyWin(w);const n=h.n.clone();n.y=0;n.normalize();flyTo(h.p.clone(),h.p.clone().addScaledVector(n,1.6).add(new THREE.Vector3(0,.12,0)))}
function setWin(w){if(w!==win){win=w;vi=0;usT=performance.now();renderRail();renderPocusCard()}}
function nearest(p){let best=null,bd=9;for(const w of W){const h=winPos(w);if(!h)continue;const d=h.p.distanceTo(p);if(d<bd){bd=d;best=w}}return{w:best,d:bd}}
let qual=0;
function probeMoved(h){ecoPose(h.p,h.n);const r=nearest(h.p);qual=r.d<.05?1:r.d<.09?(.09-r.d)/.04:0;if(qual>0)setWin(r.w);else if(win){win=null;renderRail();renderPocusCard()}}
let usRun=false;
// ~24 cuadros/s; en equipos lentos baja solo la frecuencia del ecógrafo (no la del 3D)
let usGap=40;function loopUS(){if(usRun)return;usRun=true;let last=0;const f=t=>{if(tab!=='pocus'){usRun=false;return}requestAnimationFrame(f);if(t-last<usGap)return;last=t;const t0=performance.now();ecoDraw(t);const c=performance.now()-t0;usGap=Math.max(40,Math.min(100,usGap*.9+c*2.2*.1));retoSeen(t)};requestAnimationFrame(f)}
function retoSeen(t){const k=win&&(win.req||win.id);
  if(reto&&k&&qual>=1&&REQ.includes(k)){if(seenT.id!==k)seenT={id:k,t0:t};if(t-seenT.t0>=1500&&!reto.seen[k]){reto.seen[k]=1;renderPocusCard()}}else seenT={}}
/* patologías del paciente simulado (modo libre) */
const PAT=[
 {id:'normal',n:'Normal',o:{},t:'Sin hallazgos. Recorre las ventanas y aprende cómo se ve lo normal: interfases nítidas, sin franjas negras donde no debe haber líquido, pleura que se desliza.'},
 {id:'hemo',n:'Hemoperitoneo',o:{ff:[15,16,10]},t:'Franja negra (anecoica) entre el hígado y el riñón (Morison), alrededor del bazo y detrás de la vejiga. En el trauma inestable es sangrado hasta demostrar lo contrario.'},
 {id:'pelv',n:'Líquido pélvico',o:{ff:[0,13,0]},t:'Líquido negro detrás de la vejiga (fondo de saco, el sitio más declive). En una mujer joven con atraso y dolor: embarazo ectópico roto.'},
 {id:'asc',n:'Ascitis',o:{asc:20},t:'Mucho líquido libre: las asas intestinales flotan y el hígado queda rodeado de negro. Busca el bolsillo más grande para la paracentesis (fosa ilíaca izquierda).'},
 {id:'peri',n:'Derrame pericárdico',o:{pe:5},t:'Espacio negro que rodea al corazón (mejor en la subxifoidea y la paraesternal). Con hipotensión, cava dilatada y colapso del VD en diástole: taponamiento.'},
 {id:'pleu',n:'Derrame pleural derecho',o:{pl:[11,0]},t:'En la base derecha, encima del diafragma, un espacio negro con el pulmón colapsado flotando dentro (signo de la medusa). Se ve la columna por encima del diafragma (signo de la columna).'},
 {id:'ptxd',n:'Neumotórax derecho',o:{ptx:[1,0]},t:'Pulmón derecho anterior: la pleura no se desliza y en el modo M sale el «código de barras» (sin la arena de la orilla del mar). Compara con el lado izquierdo.'},
 {id:'ptxi',n:'Neumotórax izquierdo',o:{ptx:[0,1]},t:'Pulmón izquierdo anterior sin deslizamiento pleural y con código de barras en el modo M.'},
 {id:'edema',n:'Edema pulmonar',o:{bl:1},t:'Líneas B: colas verticales brillantes que salen de la pleura hasta el fondo y borran las líneas A. Más de 3 por espacio, en ambos lados: síndrome intersticial (edema, neumonía).'},
 {id:'lit',n:'Colelitiasis',o:{lit:1},t:'En la vesícula: un punto muy brillante en el fondo con sombra acústica limpia detrás (como el hueso). Se mueve al cambiar de posición.'},
 {id:'hidro',n:'Hidronefrosis izquierda',o:{hidro:1},t:'El seno del riñón izquierdo, que normalmente es brillante, está ocupado por líquido negro (pelvis y cálices dilatados). Compara con el derecho.'},
 {id:'aaa',n:'Aneurisma de aorta',o:{aaa:1},t:'En la aorta abdominal infrarrenal (transversal en el epigastrio, bajando al ombligo): calibre de más de 3 cm con trombo gris en la pared. Mide de pared externa a pared externa.'},
 {id:'litr',n:'Litiasis renal',o:{litr:1},t:'Riñón derecho (ventana del flanco derecho o hepatorrenal): dentro del seno renal, una <b>media luna blanca muy brillante</b> (hiperecoica: el calcio refleja casi todo el sonido) con <b>sombra acústica limpia</b> detrás (franja negra, porque el sonido no pasa). Compárala con la corteza, gris oscura (hipoecoica), y con un quiste o la orina, negros (anecoicos, con refuerzo detrás, no sombra). Prende el Doppler: detrás del cálculo aparece un <b>mosaico de colores que parpadea</b> (artefacto de centelleo o «twinkling»), que confirma que es un cálculo aunque sea pequeño. Sin obstrucción el seno no está dilatado.'},
 {id:'litu',n:'Cálculo ureteral obstructivo',o:{litu:1,hidro:1},t:'Cólico renal izquierdo. En el riñón izquierdo, el seno ocupado por líquido negro (<b>hidronefrosis</b>). En la pelvis, a través de la vejiga llena, el cálculo en la <b>unión ureterovesical izquierda</b>: punto brillante con sombra y centelleo con Doppler. Con Doppler sobre la vejiga se ven los <b>chorros ureterales</b>: el derecho sale cada pocos segundos; el <b>izquierdo no aparece</b> (uréter obstruido).'},
 {id:'crr',n:'Tumor renal',o:{crr:1},t:'Polo superior del riñón derecho: <b>masa sólida</b> redondeada que deforma el contorno, de ecos mixtos (no es negra como un quiste) y con un halo fino. Con Doppler tiene <b>vasos dentro</b> (un quiste simple no tiene flujo). En un adulto, una masa sólida renal es carcinoma de células renales hasta demostrar lo contrario: sigue la TC con contraste.'},
 {id:'met',n:'Metástasis hepáticas',o:{met:1},t:'Ventana Hígado (subcostal derecho oblicuo), barriendo todo el lóbulo derecho: <b>varias lesiones redondas</b> de distinto tamaño con centro más brillante y <b>halo oscuro</b> alrededor (imagen en «ojo de buey» o diana). Varias lesiones sólidas en el hígado hacen pensar en metástasis (colon, páncreas, mama, pulmón).'},
 {id:'sem',n:'Tumor testicular (seminoma)',o:{sem:1},t:'Ventana Testículos, sonda lineal. Testículo derecho: <b>masa hipoecoica homogénea</b> bien delimitada dentro del testículo, con <b>flujo aumentado</b> en el Doppler; el testículo izquierdo es normal para comparar. Una masa sólida <b>intratesticular</b> es maligna hasta demostrar lo contrario (el seminoma es el más frecuente entre los 25 y 45 años): marcadores (β-hCG, AFP, LDH) y orquiectomía inguinal, nunca biopsia por el escroto.'},
 {id:'vej',n:'Tumor vesical',o:{vej:1},t:'Pelvis, a través de la vejiga llena: <b>masa sólida que sale de la pared</b> hacia la luz, de borde irregular, que no se mueve al girar al paciente (un coágulo sí se mueve) y con <b>vasos</b> en el Doppler. Hematuria indolora en un fumador mayor: carcinoma urotelial hasta demostrar lo contrario; sigue la cistoscopía.'},
 {id:'tir',n:'Nódulo tiroideo sospechoso',o:{tir:1},t:'Ventana Tiroides, sonda lineal. Lóbulo derecho: nódulo <b>sólido, muy hipoecoico</b>, de borde irregular, <b>más alto que ancho</b> en el corte transversal y con <b>microcalcificaciones</b> (puntos brillantes sin sombra). Son los signos de sospecha del TI-RADS (categoría 5): indica punción con aguja fina.'},
 {id:'ea',n:'Estenosis aórtica',o:{ea:1},t:'Mejor en la paraesternal eje largo: la válvula aórtica se ve <b>gruesa, muy brillante (calcio) y casi no se abre</b> en la sístole; las paredes del VI están engrosadas (hipertrofia concéntrica, > 12 mm). Con Doppler color, chorro en mosaico (aliasing) que sale por la válvula hacia la aorta en cada sístole. Esquema: la gravedad real se mide con Doppler continuo (velocidad > 4 m/s, gradiente medio > 40 mmHg, área < 1 cm²).'},
 {id:'globo',n:'Globo vesical',o:{globo:1},t:'Vejiga enorme, negra, que sube por encima del pubis (retención urinaria). Volumen ≈ largo × ancho × alto × 0,52.'}];
let patSel=PAT[0];
function setPat(p){patSel=p;patSet(p.o);renderPocusCard()}
function renderPocusCard(){const c=$('card');c.style.setProperty('--c','#5ad1ff');
  if(reto){const done=REQ.every(k=>reto.seen[k]);let h=`<div class="tags"><span class="tag" style="color:#e9b949">Reto eFAST</span><span class="tag" style="color:var(--mute)">simulación</span></div><h2>Caso ${reto.n}</h2><p class="where">${reto.t}</p><p class="small" style="margin-top:0">Haz el eFAST tú mismo: lleva la sonda a cada una de las 6 ventanas (o tócalas en la lista) y quédate un momento mirando. El paciente simulado tiene lo que tiene este caso.</p>
     <div class="chk">${REQ.map(k=>{const w=W.find(x=>x.id===k);return`<span class="${reto.seen[k]?'ok':''}">${reto.seen[k]?'✓ ':''}${w.n}</span>`}).join('')}</div>`;
    if(!done)h+=`<div class="btns"><button class="ghost" id="rx">Salir del reto</button></div>`;
    else if(!reto.res)h+=`<div class="qq"><p>¿Líquido libre en el abdomen?</p><div class="gsel" data-q="liq"><button data-v="1">Sí</button><button data-v="0">No</button></div></div><div class="qq"><p>¿Derrame pericárdico?</p><div class="gsel" data-q="per"><button data-v="1">Sí</button><button data-v="0">No</button></div></div><div class="qq"><p>¿Neumotórax?</p><div class="gsel" data-q="ntx"><button data-v="no">No</button><button data-v="der">Derecho</button><button data-v="izq">Izquierdo</button></div></div><div class="btns"><button class="next" id="ra" disabled>Responder</button></div>`;
    else h+=reto.res;
    c.innerHTML=h;
    c.querySelectorAll('.gsel').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));reto.ans[g.dataset.q]=b.dataset.v;$('ra').disabled=Object.keys(reto.ans).length<3}));
    if($('ra'))$('ra').onclick=()=>retoAnswer($('ra'));if($('rx'))$('rx').onclick=()=>{reto=null;setPat(patSel);$('b-pracl').textContent='Reto eFAST';renderPocusCard()};if($('rn'))$('rn').onclick=startReto;return}
  let h=`<div class="tags"><span class="tag" style="color:#5ad1ff">Ecógrafo en vivo</span><span class="tag" style="color:var(--mute)">simulación · esquema</span></div>`;
  h+=win?`<h2>${win.n}</h2><p class="where">${win.s}</p><div class="sec"><h4>Dónde va la sonda</h4><p>${win.how}</p></div>`:`<h2>Escanea donde quieras</h2><p class="where">Arrastra la sonda sobre la piel. Gírala y inclínala para encontrar cada órgano, como en un paciente real.</p>`;
  h+=`<div class="sec"><h4>Paciente</h4><div class="gsel pat">${PAT.map(p=>`<button data-p="${p.id}" aria-pressed="${p===patSel}">${p.n}</button>`).join('')}</div><p class="small" style="margin-top:8px">${patSel.t}</p></div>`;
  if(win&&win.v&&win.v.length){const v=win.v[Math.min(vi,win.v.length-1)];h+=`<details class="antes" id="cmpd"${ECO.cmp?' open':''}><summary>Comparar con una ecografía real</summary>${win.v.length>1?`<div class="gsel" style="margin:8px 0">${win.v.map((x,i)=>`<button data-v="${i}" aria-pressed="${i===vi}">${esc(x[0])}</button>`).join('')}</div>`:''}<img src="${v[1]}" alt="" style="width:100%;border-radius:10px;margin-top:6px;background:#000"><p class="small">${esc(v[0])}: ${v[3]}</p><p class="small">${credit(v[2])}</p></details>`}
  h+=`<details class="antes"><summary>Controles</summary><ul class="small" style="padding-left:18px;margin:6px 0"><li>Arrastra la sonda sobre la piel (o toca una ventana en la lista).</li><li><b>Q / E</b> o ⟲ ⟳: girar la sonda (longitudinal ↔ transversal).</li><li><b>R / F</b> o Inclinar: abanicar el haz hacia la cabeza o los pies.</li><li><b>B</b> o ⤢ (o doble clic en la imagen): agrandar la ecografía; <b>−</b>: minimizar el monitor; <b>H</b> o el ícono del panel: ocultar esta tarjeta para ver el maniquí completo.</li><li><b>Z / X</b>: profundidad. <b>Doppler</b>: rojo se acerca a la sonda, azul se aleja; si el vaso va perpendicular al haz no hay color (inclina la sonda). <b>Modo M</b>: movimiento en la línea central (pulmón: orilla del mar o código de barras).</li><li>El punto celeste de la pantalla marca el lado del indicador de la sonda (en la sectorial, a la derecha: convención cardiológica).</li></ul></details>`;
  h+=`<div class="btns"><button class="next" id="rn">Reto eFAST ›</button></div>`;
  c.innerHTML=h;$('rn').onclick=startReto;
  c.querySelectorAll('.pat button').forEach(b=>b.onclick=()=>setPat(PAT.find(p=>p.id===b.dataset.p)));
  c.querySelectorAll('#cmpd [data-v]').forEach(b=>b.onclick=()=>{vi=+b.dataset.v;ECO.cmp=1;renderPocusCard()});
  const cd=$('cmpd');if(cd)cd.ontoggle=()=>{ECO.cmp=cd.open?1:0}}
function renderUSV(){const u=$('usv');if(!u)return;const P=PROBES[US.pt],a=((US.rot%360)+360)%360;
  const B=(id,t,pr,tip)=>`<button data-k="${id}"${pr!==undefined?` aria-pressed="${pr}"`:''}${tip?` title="${tip}"`:''}>${t}</button>`;
  u.innerHTML=`<div class="ur">${B('pc','Convexa',US.pt==='c')}${B('pl','Lineal',US.pt==='l')}${B('ps','Sectorial',US.pt==='s')}<i></i>${B('long','Long',a<20||a>340)}${B('trans','Trans',Math.abs(a-90)<20)}${B('rl','⟲',undefined,'Girar (Q)')}${B('rr','⟳',undefined,'Girar (E)')}${B('tu','Incl ▲',undefined,'Inclinar hacia la cabeza (R)')}${B('td','Incl ▼',undefined,'Inclinar hacia los pies (F)')}</div>
  <div class="ur">${B('dm','−')}<span class="uv">${US.depth} cm</span>${B('dp','+')}<i></i>${B('gm','G −')}<span class="uv">${50+US.gain}%</span>${B('gp','G +')}<i></i>${B('dop','Doppler',US.dop)}${B('mm','Modo M',US.mm)}${B('cmp','Comprimir',!!US.comp,'Compresión gradual: aparta el gas de las asas (C)')}${B('fz','Congelar',US.freeze)}${B('lab','Rótulos',US.lab)}</div>`;
  u.querySelectorAll('button').forEach(b=>b.onclick=()=>usKey(b.dataset.k));
  $('usc').textContent='Simulación con la anatomía real del maniquí (BodyParts3D, CC BY 4.0). No es la imagen de un paciente.'}
function usKey(k){const P=PROBES[US.pt],di=P.d.indexOf(US.depth);
  if(k==='pc'||k==='pl'||k==='ps'){US.pt=k[1];US.depth=PROBES[US.pt].d0}
  else if(k==='long')US.rot=0;else if(k==='trans')US.rot=90;else if(k==='rl')US.rot-=15;else if(k==='rr')US.rot+=15;
  else if(k==='tu')US.tilt=Math.min(70,US.tilt+(US.rot%180===0?5:5));else if(k==='td')US.tilt=Math.max(-70,US.tilt-5);
  else if(k==='dm')US.depth=P.d[Math.max(0,(di<0?P.d.indexOf(P.d0):di)-1)];else if(k==='dp')US.depth=P.d[Math.min(P.d.length-1,(di<0?P.d.indexOf(P.d0):di)+1)];
  else if(k==='gm')US.gain=Math.max(-30,US.gain-5);else if(k==='gp')US.gain=Math.min(30,US.gain+5);
  else if(k==='dop')US.dop=!US.dop;else if(k==='mm'){US.mm=!US.mm;mmX=0;MM.fill(0)}else if(k==='fz')US.freeze=!US.freeze;else if(k==='cmp')US.comp=!US.comp;else if(k==='lab')US.lab=!US.lab;
  US.rot=((US.rot%360)+360)%360;ecoGeom();ecoBasis();renderUSV()}
document.addEventListener('keydown',e=>{if(tab!=='pocus'||e.target.closest('input,textarea'))return;const m={q:'rl',e:'rr',r:'tu',f:'td',z:'dm',x:'dp',c:'cmp'}[e.key.toLowerCase()];if(m){usKey(m);e.preventDefault()}});
function startReto(){const o=shuf(RS)[0];reto={...o,n:RS.indexOf(o)+1,seen:{},ans:{}};seenT={};const f=o.f;
  patSet({ff:[f.ruq?10:0,f.pel?13:0,f.ruq&&f.pel?5:0],pe:f.cor?5:0,ptx:[f.pud?1:0,f.pui?1:0]});
  $('b-pracl').textContent='Nuevo caso';win=null;renderPocusCard();renderUSV();home()}
function retoAnswer(btn){const f=reto.f,want={liq:(f.ruq||f.pel)?'1':'0',per:f.cor?'1':'0',ntx:f.pud?'der':f.pui?'izq':'no'};let ok=0;const L=[];
  const nm={liq:'Líquido libre',per:'Derrame pericárdico',ntx:'Neumotórax'},tx={'1':'sí','0':'no',no:'no',der:'derecho',izq:'izquierdo'};
  for(const k of ['liq','per','ntx']){const g=reto.ans[k]===want[k];ok+=g;L.push(`<li>${g?'✓':'✗'} ${nm[k]}: ${tx[want[k]]}${g?'':` (dijiste ${tx[reto.ans[k]]})`}</li>`)}
  let cond=[];if(want.liq==='1')cond.push('Líquido libre + hipotensión en trauma = hemorragia intraabdominal: cirugía (laparotomía). Una mujer joven con líquido pélvico y atraso: embarazo ectópico roto.');
  if(want.per==='1')cond.push('Derrame pericárdico + hipotensión e ingurgitación yugular = taponamiento: pericardiocentesis o ventana pericárdica urgente.');
  if(want.ntx!=='no')cond.push('Sin deslizamiento pleural (código de barras) con dificultad respiratoria: neumotórax. Si hay hipotensión, descompresión con aguja y luego tubo de tórax.');
  if(!cond.length)cond.push('eFAST negativo: no descarta lesiones (retroperitoneo, víscera hueca). Si sigue inestable, repítelo y busca otra causa.');
  const r=ok/3;if(!(XP.best.pocus_reto>=r)){XP.best.pocus_reto=r;save()}award(ok*4+(ok===3?6:0),btn);
  reto.res=`<div class="fb ${ok===3?'ok':ok?'near':'bad'}"><b>${ok} de 3.</b><ul style="margin:6px 0 0;padding-left:18px">${L.join('')}</ul></div><div class="sec"><h4>Conducta</h4><p>${cond.join(' ')}</p></div><div class="btns"><button class="next" id="rn">Otro caso ›</button></div>`;
  renderPocusCard();renderRail()}

/* ================= toques ================= */
function onDown(e){down=[e.clientX,e.clientY];if(tab==='pocus'&&skin){const h=hitSkin(e);if(h){dragProbe=true;controls.enabled=false;cv.setPointerCapture(e.pointerId);probeMoved(h)}}}
cv.addEventListener('pointermove',e=>{if(dragProbe){const h=hitSkin(e);if(h)probeMoved(h)}});
cv.addEventListener('pointerup',e=>{if(dragProbe){dragProbe=false;controls.enabled=true;return}
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;if(tab==='proc'&&mode==='libre'&&!cur.intub){const h=hitSkin(e);if(h)onTap(h)}});

/* ================= pestañas y botones ================= */
function setTab(t){$('t-proc').setAttribute('aria-selected',t==='proc');$('t-pocus').setAttribute('aria-selected',t==='pocus');$('t-rx').setAttribute('aria-selected',t==='rx');$('b-pracl').textContent=t==='proc'?'Repaso':t==='rx'?'Reto: ¿qué tiene?':'Reto eFAST';if(t!=='rx')rxClose();if(t==='rx'){$('usmon').hidden=true;reto=null;return openRx()}$('b-lab').setAttribute('aria-pressed',t==='proc'?lmUser:showLab);
  if(t==='pocus'){openPocus()}else{tab='proc';$('usmon').hidden=true;probe.visible=false;fan.visible=false;reto=null;openProc(cur)}}
$('t-proc').onclick=()=>setTab('proc');$('t-pocus').onclick=()=>setTab('pocus');$('t-rx').onclick=()=>setTab('rx');
$('b-prac').onclick=()=>{if(tab==='rx')rxStartReto();else if(tab==='pocus')startReto();else openProc(cur,true)};
$('b-skin').onclick=()=>{skinIn=!skinIn;applyLook()};
$('b-lab').onclick=()=>{if(tab==='rx'){rxKey('lab');$('b-lab').setAttribute('aria-pressed',RX.lab);return}if(tab==='proc'){lmUser=!lmUser;$('b-lab').setAttribute('aria-pressed',lmUser);drawMarks();return}showLab=!showLab;$('b-lab').setAttribute('aria-pressed',showLab);MK.forEach(m=>m.visible=showLab||m.geometry.type!=='TubeGeometry')};
/* ================= pantalla completa ================= */
const IFULL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  ISAL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
let apiFull=false,pidio=false;
function pft(){HTM.style.setProperty('--pft',(HTM.classList.contains('pfull')?Math.ceil(document.querySelector('.sbar').getBoundingClientRect().bottom)+8:72)+'px')}
function apiOn(){if(document.fullscreenElement||!HTM.requestFullscreen)return;pidio=true;HTM.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}
function setFull(on,api){HTM.classList.toggle('pfull',on);HTM.classList.remove('prail');$('b-list').setAttribute('aria-pressed',false);
  const b=$('b-full');b.innerHTML=on?ISAL:IFULL;setTip(b,on?'Salir de pantalla completa':'Pantalla completa');b.setAttribute('aria-pressed',on);
  pft();size();requestAnimationFrame(()=>{pft();size()});
  if(api&&on)apiOn();if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
$('b-full').onclick=()=>setFull(!HTM.classList.contains('pfull'),true);
/* tamaño de la vista (pedido de Piero: «el maniquí chiquito no se nota; tengo que poder agrandar la ecografía»):
   ocultar la tarjeta, agrandar el monitor (lienzo de más resolución) o minimizarlo; el maniquí se centra en lo que queda libre */
let cardMan=false;
function relayout(){requestAnimationFrame(()=>{size();requestAnimationFrame(size)})}
function setCard(hide,man){if(man)cardMan=hide;HTM.classList.toggle('nocard',hide);const b=$('b-card');b.setAttribute('aria-pressed',hide);setTip(b,hide?'Mostrar la tarjeta (H)':'Ocultar la tarjeta (H)');relayout()}
function setUsSize(k){const big=k==='big'&&!HTM.classList.contains('usbig'),min=k==='min'&&!HTM.classList.contains('usmin');
  HTM.classList.toggle('usbig',big);HTM.classList.toggle('usmin',min);$('us-big').setAttribute('aria-pressed',big);$('us-min').setAttribute('aria-pressed',min);
  $('us-big').title=big?'Volver al tamaño normal (B)':'Agrandar la ecografía (B)';
  const cv=$('uscv');if(big){cv.width=1024;cv.height=768}else{cv.width=720;cv.height=540}rxSizeCanvas(big);$('rx-big').setAttribute('aria-pressed',big);$('rx-min').setAttribute('aria-pressed',min);$('rx-big').title=big?'Volver al tamaño normal (B)':'Agrandar la radiografía (B)';
  if(big)setCard(true);else if(!cardMan)setCard(false);relayout()}
$('b-card').onclick=()=>setCard(!HTM.classList.contains('nocard'),true);
$('us-big').onclick=()=>setUsSize('big');$('us-min').onclick=()=>setUsSize('min');$('rx-big').onclick=()=>setUsSize('big');$('rx-min').onclick=()=>setUsSize('min');
$('uscv').addEventListener('dblclick',()=>setUsSize('big'));
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea'))return;const k=e.key.toLowerCase();
  if(k==='h'){setCard(!HTM.classList.contains('nocard'),true);e.preventDefault()}else if(k==='b'&&(tab==='pocus'||tab==='rx')){setUsSize('big');e.preventDefault()}});
$('b-list').onclick=()=>{const o=HTM.classList.toggle('prail');$('b-list').setAttribute('aria-pressed',o)};
$('rail').addEventListener('click',e=>{if(e.target.closest('button[data-i]')){HTM.classList.remove('prail');$('b-list').setAttribute('aria-pressed',false);if(!HTM.classList.contains('pfull'))setFull(true,true)}});
['t-proc','t-pocus','t-rx'].forEach(id=>$(id).addEventListener('click',()=>{if(!HTM.classList.contains('pfull'))setFull(true,true)}));
/* el navegador solo deja pasar a pantalla completa con un toque: se pide con el primero */
document.addEventListener('pointerdown',e=>{if(!pidio&&HTM.classList.contains('pfull')&&e.target.closest('.sem,.sbar')&&!e.target.closest('#b-full'))apiOn()},true);
document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement){apiFull=true}else if(apiFull){apiFull=false;if(HTM.classList.contains('pfull'))setFull(false)}requestAnimationFrame(()=>{pft();size()})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&HTM.classList.contains('pfull')&&!document.fullscreenElement)setFull(false)});
RO.observe($('card'));new ResizeObserver(pft).observe(document.querySelector('.sbar'));
setFull(true,false);

$('b-home').onclick=()=>{if(tab==='proc')camTo(cur.cam,cur.cam.r);else if(tab==='rx')rxCam();else home()};

/* ================= carga ================= */
function init(){camera.position.set(0,.75,4.4);controls.target.set(0,.55,0);
  fetch('semiologia.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
    for(const m of d.meshes){if(m.name==='ojos')continue;const g=geo(m);
      if(m.name==='piel'){skinMat=new THREE.MeshPhysicalMaterial({color:'#b77a60',roughness:.6,sheen:.3,sheenRoughness:.6,sheenColor:new THREE.Color('#ffc9b0'),clearcoat:.08,envMapIntensity:.32,transparent:true,opacity:1});skin=new THREE.Mesh(g,skinMat);root.add(skin);escM=new THREE.Mesh(escGeo(),skinMat);escM.visible=false;root.add(escM)}
      else{const mt=m.mat==='hueso'?new THREE.MeshPhysicalMaterial({color:MCOL.hueso,roughness:.6,transparent:true,opacity:.36,depthWrite:false}):new THREE.MeshPhysicalMaterial({color:MCOL[m.mat]||'#d8c7b5',roughness:.42,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:.55});
        const o=new THREE.Mesh(g,mt);o.visible=false;OM[m.name]=o;root.add(o)}}
    $('ld').hidden=true;const hs=location.hash.slice(1);
    if(hs.startsWith('rx')){const k=hs.split('/')[1];if(RXPAT[k]){RX.pat=k;if(RXPAT[k].g==='Abdomen'&&k!=='npe')RX.proj='abdp'}setTab('rx')}else if(hs.startsWith('pocus')){const w=W.find(x=>x.id===hs.split('/')[1]);setTab('pocus');if(w)goWin(w)}else{const p=PR.find(x=>x.id===hs);if(p)cur=p;setTab('proc')}
  }).catch(e=>{console.error(e);$('ld').innerHTML='No se pudo cargar el maniquí 3D.'});
  renderRail();renderCard()}
function loop(now){requestAnimationFrame(loop);
  if(fly){const k=Math.min(1,(now-fly.t0)/fly.ms),e=ease(k);controls.target.lerpVectors(fly.a.t,fly.b.t,e);camera.position.lerpVectors(fly.a.p,fly.b.p,e);if(k>=1)fly=null}
  stepNeedle(Math.min(.15,(now-(loop._t||now))/1000));loop._t=now;
  controls.update();probeCable();renderer.render(scene,camera);placeLabels()}
requestAnimationFrame(loop);
