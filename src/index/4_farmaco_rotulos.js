/* farmacodinámica: estructura real PDB 3SN6 (CC0) */
const mem=new THREE.Group();mem.scale.setScalar(.4);mem.position.set(-.2,.55,0);
const M={},PH=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.4,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:.7,...o});
const EL={C:'#a7b0bb',O:'#ff4747',N:'#4f7dff',P:'#ff9f1c',S:'#ffd23f'},elMat={};for(const k in EL)elMat[k]=PH(EL[k],{roughness:.3});
const sphG=new THREE.SphereGeometry(1,20,14),cylG=new THREE.CylinderGeometry(1,1,1,10,1);
function ballStick(m,r=.06){const g=new THREE.Group(),bm=PH('#d9dee5',{roughness:.35});
  m.pos.forEach((p,i)=>{const a=new THREE.Mesh(sphG,elMat[m.el[i]]||elMat.C);a.position.set(...p);a.scale.setScalar(m.el[i]==='C'?r:r*1.12);g.add(a)});
  m.bonds.forEach(([i,j])=>{const a=new THREE.Vector3(...m.pos[i]),b=new THREE.Vector3(...m.pos[j]),c=new THREE.Mesh(cylG,bm);c.position.copy(a).add(b).multiplyScalar(.5);c.scale.set(r*.38,a.distanceTo(b),r*.38);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());g.add(c)});
  return g}
/* membrana: fosfolípidos y colesterol */
function tailGeo(){const gs=[];const mk=(pts)=>gs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),16,.07,6,false));
  mk([[-.12,-.15,0],[-.13,-.7,0],[-.1,-1.25,.02],[-.12,-1.75,0]]);mk([[.12,-.15,0],[.13,-.6,0],[.3,-.95,.05],[.32,-1.35,.03],[.25,-1.7,0]]);
  const g=THREE.BufferGeometryUtils?THREE.BufferGeometryUtils.mergeBufferGeometries(gs):gs[0];return g}
const lipids=new THREE.Group();mem.add(lipids);
let spots=[];
function buildMembrane(foot){
  const S=[];for(let x=-9.5;x<=14.5;x+=.82)for(let z=-10;z<=-1.2;z+=.82){const px=x+(Math.random()-.5)*.25,pz=z+(Math.random()-.5)*.25+((x*1.2|0)%2)*.41;
    if(pz>-1.6||foot.some(([fx,fz])=>(fx-px)**2+(fz-pz)**2<.62**2))continue;if((px-ACX)**2+pz**2<1.5**2)continue;S.push([px,pz])}
  spots=S;const n=S.length*2,heads=new THREE.InstancedMesh(sphG,PH('#f2a65a',{roughness:.5}),n),chol=new THREE.InstancedMesh(sphG,PH('#7fb7e6',{roughness:.5}),n),
  tails=new THREE.InstancedMesh(tailGeo(),PH('#efe1c4',{roughness:.6,clearcoat:.2}),n),ster=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.13,1.2,8),PH('#ffd166',{roughness:.45}),n);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1);let k=0,c=0;
  S.forEach(([x,z])=>{for(const sg of[1,-1]){const y=sg*1.9+(Math.random()-.5)*.12;
    if(Math.random()<.13){q.setFromEuler(e.set((Math.random()-.5)*.2,0,(Math.random()-.5)*.2));m.compose(new THREE.Vector3(x,y-sg*.8,z),q,one);ster.setMatrixAt(c++,m);continue}
    m.compose(new THREE.Vector3(x,y,z),q.identity(),new THREE.Vector3(.27,.24,.27));heads.setMatrixAt(k,m);
    m.compose(new THREE.Vector3(x+.05,y+sg*.26,z),q,new THREE.Vector3(.19,.19,.19));chol.setMatrixAt(k,m);
    q.setFromEuler(e.set(sg>0?0:Math.PI,Math.random()*6.28,0));m.compose(new THREE.Vector3(x,y,z),q,one);tails.setMatrixAt(k,m);k++}});
  for(const im of[heads,chol,tails])im.count=k;ster.count=c;lipids.add(heads,chol,tails,ster)}
/* adenilato ciclasa (esquema: no hay estructura en 3SN6) */
const ACX=8.2,ac=new THREE.Group();ac.position.set(ACX,0,0);mem.add(ac);
{const am=PH('#9fd3ff',{transparent:true,opacity:.55,roughness:.25,transmission:0});
 for(let b=0;b<2;b++)for(let i=0;i<6;i++){const a=i/6*6.28,h=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,4.2,10),am);h.position.set((b?.9:-.9)+Math.cos(a)*.45,0,Math.sin(a)*.45);h.rotation.z=.12*Math.sin(a*2);ac.add(h)}
 const cat=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),am);cat.scale.set(1.9,1.1,1.3);cat.position.y=-3.6;ac.add(cat);ac.userData.cat=cat}
const acMark=new THREE.Object3D();acMark.position.set(0,-3.6,0);ac.add(acMark);
let R=null;const gA=new THREE.Group(),gBG=new THREE.Group(),rec=new THREE.Group();mem.add(rec,gA,gBG);
let lig,gdp,gtp,campTpl,camps=[];const ligM=new THREE.Object3D(),gaM=new THREE.Object3D(),gbM=new THREE.Object3D(),recM=new THREE.Object3D(),memM=new THREE.Object3D(),campM=new THREE.Object3D();
memM.position.set(12.5,-2.2,-3);mem.add(memM);
const lin=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)};
let atomMode=false,atomsMesh=null;
fetch('receptor.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{R=d;
  for(const m of d.meshes){const q=b64(m.pos,Uint16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=m.min[a]+q[i]/65535*(m.max[a]-m.min[a])}
    const cu=b64(m.col,Uint8Array),cf=new Float32Array(cu.length);for(let i=0;i<cu.length;i++)cf[i]=lin(cu[i]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(b64(m.nor,Int8Array),3,true));g.setAttribute('color',new THREE.BufferAttribute(cf,3));g.setIndex(new THREE.BufferAttribute(b64(m.idx,m.i32?Uint32Array:Uint16Array),1));
    const mesh=new THREE.Mesh(g,PH('#ffffff',{vertexColors:true,roughness:.36,clearcoat:.6}));M[m.name]=mesh;(m.name==='R'?rec:m.name==='A'?gA:gBG).add(mesh)}
  const s=d.sites;gaM.position.set(...s.gas);gA.add(gaM);gbM.position.set(...s.gb);gBG.add(gbM);recM.position.set(s.rec_ext[0]+.6,s.rec_ext[1]+.3,s.rec_ext[2]);rec.add(recM);
  lig=ballStick({pos:d.ligand.pos.map(p=>[p[0]-s.pocket[0],p[1]-s.pocket[1],p[2]-s.pocket[2]]),el:d.ligand.el,bonds:d.ligand.bonds},.075);mem.add(lig);
  gdp=ballStick(d.gdp,.07);gtp=ballStick(d.gtp,.07);gA.add(gdp);mem.add(gtp);campTpl=d.camp;
  for(let i=0;i<7;i++){const c=ballStick(d.camp,.06);c.visible=false;mem.add(c);camps.push(c)}campM.position.set(0,0,0);
  /* átomos (modo superficie) */
  const A=d.atoms,q=b64(A.pos,Uint16Array),n=q.length/3,CH={R:'#7fd3ff',A:'#f2c14e',B:'#2fc4a8',G:'#b48cff'};
  const am={};for(const c in CH)am[c]=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,10,8),PH(CH[c],{roughness:.55,clearcoat:.2}),n);for(const c in am)am[c].count=0;
  const mtx=new THREE.Matrix4();for(let i=0;i<n;i++){const c=A.ch[i],x=A.min[0]+q[i*3]/65535*(A.max[0]-A.min[0]),y=A.min[1]+q[i*3+1]/65535*(A.max[1]-A.min[1]),z=A.min[2]+q[i*3+2]/65535*(A.max[2]-A.min[2]);
    const im=am[c];mtx.makeTranslation(x,y,z);im.setMatrixAt(im.count,mtx);const tint=new THREE.Color(CH[c]).multiplyScalar(A.el[i]==='O'?.78:A.el[i]==='N'?.88:1);im.setColorAt(im.count,tint);im.count++}
  atomsMesh=am;rec.add(am.R);gA.add(am.A);gBG.add(am.B,am.G);setAtoms();
  buildMembrane(s.footprint);$('loading2')?.remove()}).catch(e=>{console.error(e)});
function setAtoms(){if(!atomsMesh)return;for(const k in atomsMesh){atomsMesh[k].visible=atomMode;M[k].visible=!atomMode}}
const memTags=[['Agonista β2',null,null,'lig'],['Receptor β2-adrenérgico',recM],['Gαs',gaM],['Gβγ',gbM],['GDP',null,null,'gdp'],['GTP',null,null,'gtp'],['Adenilato ciclasa (esquema)',acMark],['AMPc',null,null,'camp'],['Membrana: fosfolípidos y colesterol',memM]];
const STEPS=['<b>1. Unión.</b> El agonista entra desde el espacio extracelular al bolsillo del receptor, entre las hélices transmembrana.',
 '<b>2. Activación.</b> El receptor cambia de forma, abre su cara interna y acopla la proteína Gs.',
 '<b>3. Intercambio.</b> Gαs suelta el GDP y une GTP.',
 '<b>4. Disociación.</b> Gαs‑GTP se separa de Gβγ y se desplaza por la cara interna de la membrana.',
 '<b>5. Segundo mensajero.</b> Gαs activa la adenilato ciclasa: ATP → AMPc. El AMPc activa la PKA (en bronquio: relajación del músculo liso).'];
const PD_SPEED=.42; /* la animación corre al 42 %: ~40 s por ciclo, 5-15 s por paso */
const ease=u=>u*u*(3-2*u);let playing=true,tl=0,lastT=0;
/* custom model */
const custom=new THREE.Group();
/* modelo propio .glb: se elige en ⚙️ Ajustes › Avanzado, que lo guarda en IndexedDB y abre index.html?glb=1 */
function loadGlbBuf(buf){new THREE.GLTFLoader().parse(buf,'',g=>{custom.clear();const m=g.scene;const b=new THREE.Box3().setFromObject(m),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());m.position.sub(c);const k=3.6/Math.max(s.x,s.y,s.z);custom.scale.setScalar(k);custom.add(m);useCustom=true;$('glbx').hidden=false;setScene()},err=>alert0('No se pudo leer ese archivo.'))}
$('glbx').onclick=()=>{custom.clear();useCustom=false;$('glbx').hidden=true;setScene()};
if(/[?&]glb=1/.test(location.search)){try{const r=indexedDB.open('atlas',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{const q=r.result.transaction('f').objectStore('f').get('glb');q.onsuccess=()=>{if(q.result)setTimeout(()=>loadGlbBuf(q.result),300)}}}catch(_){}try{history.replaceState(null,'',location.pathname+location.hash)}catch(_){}}
function alert0(t){$('cap').hidden=false;$('cap').textContent=t}
let useCustom=false;
scene.add(heart,mem,custom);
const bokeh=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const dust=new THREE.Group();scene.add(dust);
[['#8f78ff',260,.55,.22],['#5ad1ff',160,.9,.16],['#ff7ae0',70,1.4,.12]].forEach(([col,n,sz,op])=>{const g=new THREE.BufferGeometry(),P=[];for(let i=0;i<n;i++){const r=6+Math.random()*12,th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1);P.push(r*Math.sin(ph)*Math.cos(th),r*Math.cos(ph)*.7,r*Math.sin(ph)*Math.sin(th))}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));dust.add(new THREE.Points(g,new THREE.PointsMaterial({color:col,size:sz,map:bokeh,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending})))});

/* rótulos: 0 = ordenados solos (si se enciman, el menos importante queda como punto),
   1 = solo puntos (se toca un punto para leerlo), 2 = sin rótulos */
let labelMode=innerWidth>600?0:1,pinned=-1,beat=false;const LBL=['Rótulos','Solo puntos','Sin rótulos'];
const setLabelBtn=()=>{const b=$('b-labels');b.dataset.tip=LBL[labelMode];b.setAttribute('aria-label',LBL[labelMode]);b.setAttribute('aria-pressed',labelMode<2);if(b.matches(':hover')||b._t){b.classList.add('tipon');clearTimeout(b._t);b._t=setTimeout(()=>{b.classList.remove('tipon');b._t=0},1300)}};setLabelBtn();
const tagsEl=$('tags');let tagList=[],tagW=[];
tagsEl.addEventListener('click',e=>{const el=e.target.closest('.tag');if(!el)return;const i=[...tagsEl.children].indexOf(el);pinned=pinned===i?-1:i;e.stopPropagation()});
window.setScene=()=>{
  const ph=view==='farmacologia';
  const sv=SYS[cur]&&SYS[cur].views,sid=sv&&sv[sub].org||SYS[cur]&&SYS[cur].id,o=view==='sistemas'&&!useCustom&&ORG[sid]?getOrg(sid):null;
  act=o;for(const k in org)org[k].g.visible=org[k]===o;occ.length=0;
  ldOrg.hidden=!o||o.ready;if(o&&!o.ready)ldOrg.textContent=o.err?'No se pudo cargar el modelo 3D.':'Cargando modelo 3D…';
  controls.minDistance=o&&ORG[o.id].minD||4;
  heart.visible=!ph&&!useCustom&&!o;custom.visible=!ph&&useCustom;mem.visible=ph;
  $('cap').hidden=!ph;
  for(const id of['b-style','b-in','b-beat'])$(id).hidden=ph;$('b-beat').hidden=ph||!!o;$('b-in').hidden=ph||!!(o&&!ORG[o.id].shell.length);for(const id of['b-cut','b-cond'])$(id).hidden=ph||!!o||useCustom;$('cutr').hidden=ph||!!o||!cutMode;for(const id of['b-play','b-step','b-atoms'])$(id).hidden=!ph;$('note').textContent=ph?'Estructura: PDB 3SN6 (Rasmussen et al., 2011), dominio público. Adenilato ciclasa: esquema.':o?ORG[o.id].note:BP4+(cond?'. Sistema de conducción: esquema.':'');applyMats();
  tagList=ph?memTags.map(([n,o,v,k])=>({n,o,v,k})):(useCustom?[]:o?o.tags:heartTagList());
  tagsEl.innerHTML=tagList.map(t=>`<div class="tag"><em>${esc(t.n)}</em></div>`).join('');pinned=-1;tagW=[...tagsEl.children].map(el=>el.querySelector('em').offsetWidth||120);
  home();
};
function home(){const ph=view==='farmacologia',w=stage.clientWidth<760;camera.position.set(ph?.8:0,ph?4.2:.6,ph?(w?15.5:12.5):(w?12:10));controls.target.set(ph?1.1:-.45,ph?-.1:.55,0)}
setScene();

$('b-rot').onclick=e=>{controls.autoRotate=!controls.autoRotate;e.currentTarget.setAttribute('aria-pressed',controls.autoRotate)};
$('b-labels').onclick=()=>{labelMode=(labelMode+1)%3;pinned=-1;setLabelBtn()};
{let dn=null;renderer.domElement.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<6)pinned=-1;dn=null})}
$('b-front').onclick=home;
$('b-style').onclick=e=>{realStyle=!realStyle;e.currentTarget.setAttribute('aria-pressed',!realStyle);applyMats()};
$('b-in').onclick=e=>{inside=!inside;e.currentTarget.setAttribute('aria-pressed',inside);if(!realStyle){realStyle=true;$('b-style').setAttribute('aria-pressed',false)}applyMats();if(!act)setScene()};
$('b-play').onclick=e=>{playing=!playing;e.currentTarget.setAttribute('aria-pressed',playing);e.currentTarget.textContent=playing?'Pausar':'Reproducir'};
$('b-step').onclick=()=>{const b=[0,3,5.5,7.5,10.5,17];const nx=b.find(x=>x>tl+.05)??0;tl=nx>=17?0:nx+.01;if(nx<17&&!playing){}};
$('b-atoms').onclick=e=>{atomMode=!atomMode;e.currentTarget.setAttribute('aria-pressed',atomMode);setAtoms()};
$('b-cut').onclick=e=>{if(!HI.ready)return;cutMode=(cutMode+1)%3;const b=e.currentTarget;b.setAttribute('aria-pressed',cutMode>0);b.textContent=['Corte','Corte: 4 cámaras','Corte: eje corto'][cutMode];
  $('cutpos').value=cutMode===1?50:6;if(cutMode&&!realStyle){realStyle=true;$('b-style').setAttribute('aria-pressed',false)}
  if(cutMode){controls.autoRotate=false;$('b-rot').setAttribute('aria-pressed',false)}setCutPlane();setScene();
  if(cutMode){heart.updateMatrixWorld();const P=cutMode===1?HI.planes.cuatro:HI.planes.corto,n=new THREE.Vector3(...P.n).transformDirection(heart.matrixWorld),c=new THREE.Vector3(...P.p).applyMatrix4(heart.matrixWorld);
    const dist=stage.clientWidth<760?11:9;camera.position.copy(c).addScaledVector(n,-dist);if(cutMode===2)camera.position.y+=.5;controls.target.copy(c)}};
$('cutpos').oninput=setCutPlane;
$('b-cond').onclick=e=>{if(!HI.ready)return;cond=!cond;e.currentTarget.setAttribute('aria-pressed',cond);if(cond&&!realStyle){realStyle=true;$('b-style').setAttribute('aria-pressed',false)}setScene()};
$('b-beat').onclick=e=>{beat=!beat;e.currentTarget.setAttribute('aria-pressed',beat);if(!beat)heart.scale.setScalar(1)};
const big=$('b-big');
const BIGI=['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'];
function setBig(on){document.body.classList.toggle('focus',on);big.setAttribute('aria-pressed',on);big.innerHTML=BIGI[on?1:0];const t=on?'Reducir':'Agrandar';big.dataset.tip=t;big.setAttribute('aria-label',t)}
setBig(false);
/* en pantallas táctiles el nombre del botón se muestra un momento al tocarlo */
document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const b=e.target.closest('.chip.ic,.xbig');if(!b)return;b.classList.add('tipon');clearTimeout(b._t);b._t=setTimeout(()=>{b.classList.remove('tipon');b._t=0},1300)});
big.onclick=()=>setBig(!document.body.classList.contains('focus'));
addEventListener('keydown',e=>{if(e.key==='Escape')setBig(false)});
const bg=$('bgfx');let px=0,py=0;
addEventListener('pointermove',e=>{px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5},{passive:true});

const tl0=document.querySelector('.tools');new ResizeObserver(()=>{if(innerWidth>760)$('note').style.bottom=(tl0.offsetHeight+30)+'px'}).observe(tl0);
let SW=stage.clientWidth,SH=stage.clientHeight;
const ro=new ResizeObserver(()=>{const w=SW=stage.clientWidth,h=SH=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<600?46:36;camera.updateProjectionMatrix()});ro.observe(stage);

const clock=new THREE.Clock(),tmp=new THREE.Vector3(),tagShow={};
/* ¿hay algo opaco entre la cámara y el rótulo? Vale para el corazón (con interior, corte y conducción)
   y para todos los órganos. Lo transparente (vidrio, fantasma, holograma) no tapa, y en el corte
   no cuenta lo que el plano ya quitó. */
let occL=[],occF=-1;const rdir=new THREE.Vector3();
function occluded(p){
  if(occF!==fr){occF=fr;occL=[];const root=act?(act.ready&&act.g):heart.visible&&heart;
    if(root)root.traverseVisible(m=>{const M=m.material;if(m.isMesh&&M&&!M.isShaderMaterial&&!(M.transparent&&M.opacity<.5))occL.push(m)})}
  if(!occL.length)return false;const d=p.distanceTo(camera.position);rc.set(camera.position,rdir.copy(p).sub(camera.position).normalize());rc.far=d-(act&&ORG[act.id].occTol||.08);
  const hits=rc.intersectObjects(occL,false);return hits.some(h=>!(cutMode&&heart.visible&&cutPlane.distanceToPoint(h.point)<0))}
let prevT=0,fr=0,pbx='',pby='',pgt='',ema=.016,dragging=false;const DPR=Math.min(devicePixelRatio,2);
controls.addEventListener('start',()=>{dragging=true});controls.addEventListener('end',()=>{dragging=false;setTimeout(()=>{if(!dragging&&renderer.getPixelRatio()!==DPR)renderer.setPixelRatio(DPR)},250)});
function frame(){
  const t=clock.getElapsedTime();uT.value=t;
  if(heart.visible&&cutMode&&HI.ready){heart.updateMatrixWorld();cutPlane.copy(cutLocal).applyMatrix4(heart.matrixWorld)}
  if(heart.visible&&cond&&HI.ready){const u=t/1.8%1,pk=x=>Math.exp(-Math.pow((u-x)/.05,2));
    HI.cm.sa.emissiveIntensity=.55+2.4*pk(.03);HI.cm.av.emissiveIntensity=.55+2.2*(u>.1&&u<.2?1:pk(.1)+pk(.2));HI.cm.his.emissiveIntensity=.55+2*pk(.23);
    HI.cm.rama_der.emissiveIntensity=HI.cm.rama_izq.emissiveIntensity=.55+2*Math.max(pk(.33),pk(.43));HI.cm.purkinje.emissiveIntensity=.55+2.2*pk(.56);
    for(const s of HI.spark){const a=(u-s.t+.04)/.11;s.sp.visible=a>0&&a<1;if(s.sp.visible)s.sp.position.copy(s.c.getPoint(a))}}
  if(heart.visible){if(beat){const b=t*1.1%1,s=1+.012*Math.exp(-Math.pow((b-.1)*14,2))+.007*Math.exp(-Math.pow((b-.32)*14,2));heart.scale.setScalar(s)}}
  if(mem.visible&&R){
    if(playing)tl=(tl+Math.min(t-lastT,.1)*PD_SPEED)%17;const T=tl;
    const st=T<3?0:T<5.5?1:T<7.5?2:T<10.5?3:4;$('cap').innerHTML=STEPS[st];
    const s=R.sites,pk=new THREE.Vector3(...s.pocket);
    const u0=ease(Math.min(T/3,1));lig.position.set(pk.x+(1-u0)*2,pk.y+(1-u0)*6,pk.z+(1-u0)*1.5);lig.rotation.y=(1-u0)*4;ligM.position.copy(lig.position);
    const dock=T<3?1:T<5.5?1-ease((T-3)/2.5):0;gA.position.set(0,-2.6*dock,0);gBG.position.set(0,-2.6*dock,0);
    const nu=new THREE.Vector3(...s.nucleotide);
    gdp.visible=T<7.2;const ug=T<5.5?0:ease(Math.min((T-5.5)/1.6,1));gdp.position.set(nu.x+ug*1.5,nu.y-ug*3.5,nu.z+ug*1.2);
    gtp.visible=T>5.8;const ut=T<5.8?0:ease(Math.min((T-5.8)/1.6,1));
    const gaOff=T<7.5?0:ease(Math.min((T-7.5)/3,1));const gaTarget=new THREE.Vector3(ACX-s.gas[0]-1.6,1.4,-s.gas[2]+.4);
    gA.position.add(gaTarget.clone().multiplyScalar(gaOff));
    gtp.position.set(nu.x-(1-ut)*1.8,nu.y-(1-ut)*3.5,nu.z+(1-ut)*1.5).add(gA.position);gtp.rotation.y=t*.4;
    const act=T<10.5?0:Math.min((T-10.5)/1,1);ac.userData.cat.material.emissive=new THREE.Color('#5ad1ff');ac.userData.cat.material.emissiveIntensity=act*.6*(.75+.25*Math.sin(t*5));
    camps.forEach((c,i)=>{const tt=T-10.8-i*.45;c.visible=tt>0;if(tt>0){const a=i*1.7;c.position.set(ACX+Math.cos(a)*(1.2+tt*.9),-3.9-tt*.75,Math.sin(a)*(1+tt*.8));c.rotation.set(t*.6+i,t*.4,0)}});
    tagShow.lig=lig;tagShow.gdp=gdp.visible?gdp:null;tagShow.gtp=gtp.visible?gtp:null;tagShow.camp=camps[0].visible?camps[0]:null;
  }
  lastT=t;dust.rotation.y=t*.015;
  const az=controls.getAzimuthalAngle(),bx=(-px*36+Math.sin(az)*18).toFixed(0),by=(-py*24).toFixed(0),gt=`translate(${(-px*60+Math.sin(az)*40).toFixed(0)}px,${(-py*40).toFixed(0)}px)`;
  if(document.body.classList.contains('focus')){if(bx!==pbx||by!==pby){pbx=bx;pby=by;stage.style.setProperty('--bx',bx+'px');stage.style.setProperty('--by',by+'px')}}else if(gt!==pgt){pgt=gt;bg.style.transform=gt}
  /* resolución adaptativa: solo mientras se arrastra y solo si el equipo no llega a ~45 cuadros por segundo; quieto, vuelve a la nitidez completa */
  const dt=t-prevT;prevT=t;ema=ema*.9+Math.min(dt,.1)*.1;if(dragging&&ema>.022&&renderer.getPixelRatio()>1.01){renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()*.8));ema=.016}
  controls.update();renderer.render(scene,camera);
  const W=SW,H=SH,kids=tagsEl.children;
  const cand=[];
  tagList.forEach((tg,i)=>{const el=kids[i];if(!el)return;el.style.pointerEvents='none';
    if(tg.off){el.style.opacity=0;return}
    const ob=tg.k?tagShow[tg.k]:tg.o;if(tg.k&&!ob){el.style.opacity=0;return}
    if(ob)tmp.setFromMatrixPosition(ob.matrixWorld);else tmp.copy(tg.v).applyMatrix4((mem.visible?mem:act?act.g:heart).matrixWorld);
    if(!tg.o&&!dragging&&(fr+i)%10===0)occ[i]=occluded(tmp);
    const hid=(heart.visible||!!act)&&occ[i];if(heart.visible&&cutMode&&cutPlane.distanceToPoint(tmp)<-.3){el.style.opacity=0;return}
    tmp.project(camera);const x=(tmp.x*.5+.5)*W,y=(-tmp.y*.5+.5)*H;
    const show=labelMode<2&&tmp.z<1&&x>10&&x<W-10;el.style.opacity=show?(hid&&pinned!==i?.18:1):0;if(!show)return;
    const l=x>W*.82;el.classList.toggle('l',l);el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(${l?'calc(-100% + 6px)':'-6px'},-50%)`;el.style.pointerEvents='auto';cand.push({i,el,x,y,l,hid})});
  /* orden: el fijado primero, luego los visibles en su orden de importancia, al final los ocultos */
  cand.sort((a,b)=>(b.i===pinned)-(a.i===pinned)||a.hid-b.hid||a.i-b.i);const placed=[];
  for(const c of cand){const w=(tagW[c.i]||120)+22,x0=c.l?c.x-w:c.x-6,box=[x0,c.y-14,x0+w,c.y+14];
    let text=c.i===pinned||(labelMode===0&&!c.hid&&!placed.some(b=>box[0]<b[2]+4&&box[2]>b[0]-4&&box[1]<b[3]+3&&box[3]>b[1]-3));
    if(text)placed.push(box);c.el.classList.toggle('dot',!text);c.el.classList.toggle('pin',c.i===pinned)}
  fr++;requestAnimationFrame(frame);
}
frame();

/* transición suave al cambiar de órgano o vista (pedido de Piero: "que no aparezca de golpe"):
   el modelo actual se achica y se desvanece; el nuevo entra pequeño y crece con un leve rebote. */
(()=>{const piv=new THREE.Group();scene.add(piv);const cv=renderer.domElement,tg=$('tags');
 const RM=matchMedia('(prefers-reduced-motion: reduce)');let last=null,anim=0,busy=false;
 const keyNow=()=>[view,cur,sub,useCustom].join('|');
 const adopt=()=>{for(const it of [heart,custom,mem,...Object.values(org).map(o=>o.g)])if(it&&it.parent===scene)piv.add(it)};
 const setS=s=>{const P=controls.target;piv.scale.setScalar(s);piv.position.set(P.x*(1-s),P.y*(1-s),P.z*(1-s))};
 const run=(dur,f,done)=>{const id=++anim,t0=performance.now();const st=t=>{if(id!==anim)return;const u=Math.min(1,(t-t0)/dur);f(u);if(u<1)requestAnimationFrame(st);else done&&done()};requestAnimationFrame(st)};
 const inner=window.setScene;
 window.setScene=function(){const k=keyNow();adopt();
  if(last===null||k===last||RM.matches||document.hidden){last=k;inner.apply(this,arguments);adopt();return}
  last=k;const args=arguments;busy=true;cv.style.transition='none';
  run(170,u=>{const e=u*u;setS(1-.22*e);cv.style.opacity=String(1-e);tg.style.opacity=String(1-e)},()=>{
   inner.apply(this,args);adopt();setS(.62);
   run(420,u=>{const c=1.7,e=1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);setS(.62+.38*e);cv.style.opacity=String(Math.min(1,u*1.6));tg.style.opacity=String(Math.max(0,(u-.55)/.45))},()=>{setS(1);cv.style.opacity='';tg.style.opacity='';busy=false})})};
 last=keyNow();adopt()})();
/* Pares craneales: encender/apagar cada par y reto «¿qué par es?» */
(()=>{
 const NV=[['olfatorio','I','Olfatorio','¿Qué par lleva el olfato?'],['optico','II','Óptico','¿Qué par lleva la visión?'],
  ['oculomotor','III','Oculomotor','¿Qué par mueve la mayoría de los músculos del ojo, eleva el párpado y contrae la pupila?'],
  ['troclear','IV','Troclear','¿Qué par inerva el oblicuo superior (mirar abajo y adentro)?'],
  ['trigemino','V','Trigémino','¿Qué par da la sensibilidad de la cara y mueve los músculos de la masticación?'],
  ['abducens','VI','Abducens','¿Qué par inerva el recto lateral (llevar el ojo hacia afuera)?'],
  ['facial','VII','Facial','¿Qué par mueve los músculos de la expresión facial y da el gusto de los 2/3 anteriores de la lengua?'],
  ['vestibulococlear','VIII','Vestibulococlear','¿Qué par lleva la audición y el equilibrio?'],
  ['glosofaringeo','IX','Glosofaríngeo','¿Qué par da el gusto del 1/3 posterior de la lengua y la vía aferente del reflejo nauseoso?'],
  ['vago','X','Vago','¿Qué par eleva el velo del paladar, mueve las cuerdas vocales y da la inervación parasimpática a tórax y abdomen?'],
  ['accesorio','XI','Accesorio','¿Qué par inerva el esternocleidomastoideo y el trapecio?'],
  ['hipogloso','XII','Hipogloso','¿Qué par mueve la lengua (al lesionarse, la lengua se desvía hacia el lado dañado)?']];
 const RO=['XII','XI','IX','X','VIII','VII','VI','IV','V','III','II','I'];
 const st=document.createElement('style');st.textContent=`#pcard[hidden]{display:none}#pcard .pgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0}
#pcard .pv{display:flex;align-items:center;gap:5px;padding:6px 7px;border-radius:10px;border:1px solid var(--line);background:rgba(20,18,30,.6);color:inherit;font:inherit;font-size:12.5px;cursor:pointer;text-align:left;min-width:0;overflow:hidden}
#pcard .pv span{min-width:0;overflow-wrap:anywhere;hyphens:auto;line-height:1.15}
#pcard .pv i{width:10px;height:10px;border-radius:50%;flex:none;background:var(--c);box-shadow:0 0 8px var(--c)}
#pcard .pv b{width:24px;flex:none;font-weight:700}
#pcard .pv[aria-pressed=false]{opacity:.42}#pcard .pv[aria-pressed=false] i{background:transparent;box-shadow:none;border:1px solid var(--c)}
#pcard .prow{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:6px}
#pcard .pb{padding:8px;border-radius:10px;border:1px solid var(--line);background:rgba(20,18,30,.6);color:inherit;font:inherit;font-size:13px;cursor:pointer}
#pcard .pb.gold{border-color:#e9b949;color:#e9b949}
#pcard .phd{display:flex;justify-content:space-between;font-size:12px;color:var(--mute);margin:4px 0 8px}
#pcard .pq{font-size:14px;line-height:1.45;margin:0 0 10px}
#pcard .pops{display:grid;gap:6px}#pcard .pops button{text-align:left;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:rgba(20,18,30,.6);color:inherit;font:inherit;font-size:13.5px;cursor:pointer}
#pcard .pops button.ok{border-color:#4cc38a;background:rgba(76,195,138,.16)}#pcard .pops button.no{border-color:#e5484d;background:rgba(229,72,77,.14)}
#pcard .pex{font-size:13px;line-height:1.45;margin:10px 0 0;color:var(--mute)}#pcard .pex:empty{display:none}`;document.head.appendChild(st);
 const card=document.createElement('div');card.className='card panel';card.id='pcard';card.hidden=true;
 const gl=document.querySelector('.side .glow');if(gl)gl.after(card);else return;
 let on={},quiz=null,shown=false;NV.forEach(v=>on[v[0]]=true);
 const P=()=>act&&act.id==='pares'&&act.ready?act:null;
 const col=k=>{const a=P();const m=a&&a.real[k];return m&&m.color?'#'+m.color.getHexString():'#e9b949'};
 const nerveOf=n=>{if(/^Quiasma/.test(n))return 'optico';if(/^Ramas del facial/.test(n))return 'facial';const r=n.match(/^(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)(?=[\s·0-9])/);if(!r)return null;const v=NV.find(v=>v[1]===r[1]);return v?v[0]:null};
 function apply(){const a=P();if(!a)return;const tgt=quiz&&quiz.cur&&(quiz.cur.t==='ver'||quiz.done)?quiz.cur.v[0]:null;
  NV.forEach(([k])=>{const m=a.parts[k];if(!m)return;m.visible=!!on[k];const mt=a.real[k];if(mt&&mt.emissive){mt.emissive.set(k===tgt?'#c58a12':'#000000');mt.emissiveIntensity=k===tgt?.55:0}});
  (a.tags||[]).forEach(t=>{const k=nerveOf(t.n);t.off=!!(k&&(!on[k]||(quiz&&quiz.cur&&!quiz.done)))})}
 function grid(){card.innerHTML=`<h2>Pares craneales</h2><p style="margin:-6px 0 0;font-size:13px;color:var(--mute)">Toca un par para encenderlo o apagarlo.</p>
  <div class="pgrid">${NV.map(v=>`<button class="pv" data-k="${v[0]}" aria-pressed="${on[v[0]]}" style="--c:${col(v[0])}"><i></i><b>${v[1]}</b><span>${v[2]}</span></button>`).join('')}</div>
  <div class="prow"><button class="pb" data-a="todos">Todos</button><button class="pb" data-a="nada">Ninguno</button><button class="pb gold" data-a="reto">Reto: ¿qué par es?</button></div>`;apply()}
 function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
 function startQuiz(){const vs=shuf(NV.slice()).slice(0,8);quiz={rs:vs.map((v,i)=>({v,t:i%2?'fun':'ver'})),i:0,ok:0};NV.forEach(v=>on[v[0]]=true);round()}
 function round(){const r=quiz.rs[quiz.i];quiz.cur=r;quiz.done=false;
  const ops=shuf([r.v,...shuf(NV.filter(v=>v!==r.v)).slice(0,3)]);
  card.innerHTML=`<h2>Reto: pares craneales</h2><div class="phd"><span>Pregunta ${quiz.i+1} de ${quiz.rs.length}</span><span>Aciertos: ${quiz.ok}</span></div>
  <p class="pq">${r.t==='ver'?'Mira el nervio que brilla en dorado en el modelo. <b>¿Qué par craneal es?</b>':r.v[3]}</p>
  <div class="pops">${ops.map(v=>`<button data-k="${v[0]}">${v[1]} · ${v[2]}</button>`).join('')}</div><p class="pex"></p>
  <div class="prow" style="grid-template-columns:1fr;margin-top:10px"><button class="pb" data-a="salir">Salir del reto</button></div>`;apply()}
 function answer(k){if(quiz.done)return;quiz.done=true;const r=quiz.cur,ok=k===r.v[0];if(ok)quiz.ok++;
  try{window.atlasSfx&&atlasSfx(ok?'ok':'mal')}catch(e){}
  card.querySelectorAll('.pops button').forEach(b=>{b.disabled=true;if(b.dataset.k===r.v[0])b.classList.add('ok');else if(b.dataset.k===k)b.classList.add('no')});
  card.querySelector('.pex').innerHTML=(ok?'¡Correcto! ':'Era el <b>'+r.v[1]+' · '+r.v[2]+'</b>. ')+'Ahora está encendido en el modelo.';
  const nx=document.createElement('button');nx.className='pb gold';nx.dataset.a='sig';nx.style.marginTop='8px';nx.style.width='100%';nx.textContent=quiz.i+1<quiz.rs.length?'Siguiente →':'Ver resultado';card.querySelector('.pex').after(nx);apply()}
 function fin(){const n=quiz.rs.length,ok=quiz.ok;quiz=null;
  try{const P0=JSON.parse(localStorage.atlas_puntos_v1||'{}');P0.xp=(P0.xp||0)+ok*5;P0.best=P0.best||{};const sts=ok>=n?3:ok>=n*.75?2:ok>=n*.5?1:0;P0.best.pares_reto=Math.max(P0.best.pares_reto||0,sts);localStorage.atlas_puntos_v1=JSON.stringify(P0)}catch(e){}
  card.innerHTML=`<h2>Reto terminado</h2><p class="pq">Acertaste <b>${ok} de ${n}</b> (+${ok*5} XP).</p><div class="prow" style="grid-template-columns:1fr 1fr"><button class="pb gold" data-a="reto">Otra vez</button><button class="pb" data-a="salir">Volver</button></div>`;apply()}
 card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(b.classList.contains('pv')){on[b.dataset.k]=!on[b.dataset.k];b.setAttribute('aria-pressed',on[b.dataset.k]);apply();return}
  if(quiz&&b.closest('.pops')){answer(b.dataset.k);return}
  if(a==='todos'||a==='nada'){NV.forEach(v=>on[v[0]]=a==='todos');grid()}
  else if(a==='reto')startQuiz();else if(a==='salir'){quiz=null;grid()}
  else if(a==='sig'){quiz.i++;if(quiz.i<quiz.rs.length)round();else fin()}});
 setInterval(()=>{const a=P();if(!!a!==shown){shown=!!a;card.hidden=!a;if(a){quiz=null;grid()}}},400);
})();


/* ===== Vías nerviosas (vista de Nervioso, vias.json): tubos de cada vía, impulso animado, lesiones y reto ===== */
(function(){
 const TRK=[['cs','Corticoespinal (piramidal)','#ff6b5a','Motora. De la corteza motora baja por la cápsula interna, el pedúnculo y la pirámide; <b>cruza en la decusación piramidal</b> (bulbo inferior) y baja por el cordón lateral hasta el asta anterior (2.ª motoneurona).'],
  ['dc','Columna dorsal – lemnisco medial','#c39bff','Tacto fino, vibración y posición. Sube <b>sin cruzar</b> por el cordón posterior (fascículo grácil) hasta el núcleo grácil; ahí <b>cruza</b> (fibras arcuatas internas) y sube como lemnisco medial al tálamo (VPL) y a la corteza sensitiva.'],
  ['st','Espinotalámica','#4fd1ff','Dolor y temperatura. Entra al asta posterior y <b>cruza enseguida</b> (1–2 segmentos) por la comisura blanca anterior; sube por el cordón anterolateral del otro lado hasta el tálamo (VPL) y la corteza.'],
  ['scp','Espinocerebelosa posterior','#5ee69a','Propiocepción inconsciente de la pierna. Hace sinapsis en el núcleo dorsal de Clarke (T1–L2), sube <b>sin cruzar</b> y entra al cerebelo del mismo lado por el pedúnculo cerebeloso inferior.'],
  ['sca','Espinocerebelosa anterior','#d4ef6a','Propiocepción inconsciente. <b>Cruza dos veces</b>: en la médula y otra vez en el cerebelo, al que entra por el pedúnculo cerebeloso superior; por eso también informa al cerebelo del mismo lado.']];
 const TN=Object.fromEntries(TRK.map(t=>[t[0],t]));
 const LZ=[
  ['corteza','Corteza (área de la pierna)','Corteza motora y sensitiva izquierda, cara medial: ACV de la arteria cerebral anterior izquierda.',
   [['Motor','Debilidad de la <b>pierna derecha</b>, mucho más que del brazo y la cara; de 1.ª motoneurona (Babinski e hiperreflexia derechos).'],['Sensitivo','Pierde el tacto, la posición y el dolor de la pierna derecha; si es cortical, también falla reconocer objetos y discriminar dos puntos.'],['Otros','Incontinencia urinaria y abulia (lóbulo frontal medial).']],
   'Mujer de 70 años con debilidad y adormecimiento de la pierna derecha, mucho más que del brazo, y Babinski derecho.'],
  ['capsula','Cápsula interna','Brazo posterior de la cápsula interna izquierda: infarto lacunar (lipohialinosis de las lenticuloestriadas por hipertensión).',
   [['Motor','<b>Hemiparesia derecha</b> que toma por igual cara, brazo y pierna: todas las fibras pasan juntas.'],['Sensitivo','Si toma las fibras talamocorticales, hemihipoestesia derecha.'],['Otros','Sin afasia, sin alteración visual ni de la conciencia: la corteza está sana.']],
   'Hombre hipertenso de 65 años con hemiparesia derecha que afecta por igual cara, brazo y pierna, sin afasia.'],
  ['weber','Mesencéfalo (Weber)','Base del pedúnculo cerebral izquierdo: ramas de la arteria cerebral posterior.',
   [['Motor','<b>Hemiparesia derecha</b>: la vía corticoespinal todavía no cruzó.'],['Pares','<b>III par izquierdo</b>: ojo abajo y afuera, ptosis y midriasis izquierdas.'],['Regla','Síndrome alterno: el par craneal del lado de la lesión y el cuerpo del lado opuesto.']],
   'Ojo izquierdo desviado abajo y afuera, con ptosis y pupila dilatada, y hemiparesia derecha.'],
  ['dejerine','Bulbo medial (Dejerine)','Bulbo medial izquierdo: arteria espinal anterior o vertebral.',
   [['Motor','<b>Hemiparesia derecha</b> (pirámide izquierda).'],['Sensitivo','Pérdida de tacto fino, vibración y posición en el <b>lado derecho</b>: el lemnisco medial ya cruzó. El dolor se conserva (la espinotalámica va por fuera).'],['Pares','<b>XII izquierdo</b>: la lengua se desvía a la izquierda al sacarla.']],
   'Hemiparesia derecha, pérdida de vibración y posición en el lado derecho, y la lengua se desvía a la izquierda al sacarla.'],
  ['wallenberg','Bulbo lateral (Wallenberg)','Bulbo lateral izquierdo: arteria cerebelosa posteroinferior (PICA) o vertebral.',
   [['Dolor y temperatura','Perdidos en el <b>cuerpo derecho</b> (espinotalámica) y en la <b>cara izquierda</b> (núcleo espinal del trigémino).'],['Coordinación','<b>Ataxia izquierda</b>: pedúnculo cerebeloso inferior.'],['Otros','Horner izquierdo, disfagia y disfonía (núcleo ambiguo), vértigo y nistagmo. La fuerza se conserva: la pirámide es medial.']],
   'Vértigo, disfagia, Horner izquierdo y pérdida del dolor en la cara izquierda y en el cuerpo derecho, con la fuerza conservada.'],
  ['hemi','Hemisección medular (Brown-Séquard)','Mitad derecha de la médula a nivel T10 (p. ej. herida por arma blanca).',
   [['Motor','<b>Pierna derecha</b> débil y espástica, con Babinski (1.ª motoneurona).'],['Vibración y posición','Perdidas en la <b>pierna derecha</b>: la columna dorsal sube sin cruzar.'],['Dolor y temperatura','Perdidos en la <b>pierna izquierda</b>, desde 1–2 segmentos debajo: la espinotalámica ya cruzó.'],['Al nivel','Banda de anestesia y signos de 2.ª motoneurona del lado derecho.']],
   'Herida con cuchillo en la espalda: la pierna derecha está débil y no siente la vibración; la izquierda no siente el dolor ni el calor.'],
  ['completa','Sección medular completa','Toda la médula a nivel T10 (trauma).',
   [['Motor','<b>Paraplejia</b>: al inicio flácida (shock medular), luego espástica con Babinski bilateral.'],['Sensitivo','Pérdida de <b>toda la sensibilidad</b> debajo de T10 (el ombligo).'],['Otros','Vejiga e intestino neurogénicos.']],
   'Caída de altura: no mueve ninguna pierna, no siente nada debajo del ombligo y tiene retención urinaria.'],
  ['anterior','Síndrome medular anterior','Dos tercios anteriores de la médula a nivel T10: infarto de la arteria espinal anterior (p. ej. tras cirugía de la aorta).',
   [['Motor','<b>Paraplejia</b>.'],['Dolor y temperatura','Perdidos en ambas piernas.'],['Vibración y posición','<b>Conservadas</b>: las columnas dorsales las irrigan las arterias espinales posteriores.'],['Otros','Vejiga neurogénica.']],
   'Tras la cirugía de un aneurisma de aorta no mueve las piernas ni siente dolor o temperatura, pero sí la vibración y la posición de los dedos.'],
  ['posterior','Cordones posteriores','Columnas dorsales a nivel T10: déficit de vitamina B12 (degeneración combinada subaguda) o tabes dorsal (sífilis).',
   [['Sensitivo','Pérdida de <b>vibración y posición</b> en ambas piernas.'],['Signos','<b>Romberg positivo</b> y marcha atáxica que talonea.'],['Se conserva','Fuerza y dolor (en la B12 suele sumarse la vía corticoespinal).']],
   'Vegano estricto de 50 años que no siente la vibración en los pies, con Romberg positivo y fuerza normal.']];
 const LN=Object.fromEntries(LZ.map(l=>[l[0],l]));
 const st=document.createElement('style');st.textContent=`#vcard[hidden]{display:none}#vcard:not([hidden])~.card{display:none}@media(min-width:1101px){#vcard{max-height:max(380px,calc(100vh - 560px));overflow:auto;scrollbar-width:thin}}#vcard .vl{display:grid;gap:5px;margin:10px 0}
#vcard .vt{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;border:1px solid var(--line);background:rgba(20,18,30,.6);color:inherit;font:inherit;font-size:13px;cursor:pointer;text-align:left}
#vcard .vt i{width:11px;height:11px;border-radius:50%;flex:none;background:var(--c);box-shadow:0 0 8px var(--c)}#vcard .vt span{flex:1;min-width:0}
#vcard .vt[aria-pressed=false]{opacity:.42}#vcard .vt[aria-pressed=false] i{background:transparent;box-shadow:none;border:1px solid var(--c)}
#vcard .vt.cut{border-color:#e5484d}#vcard .vt em{font-style:normal;font-size:11px;color:#ff8a8d;white-space:nowrap}
#vcard .vrow{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
#vcard .vb{padding:8px;border-radius:10px;border:1px solid var(--line);background:rgba(20,18,30,.6);color:inherit;font:inherit;font-size:13px;cursor:pointer}
#vcard .vb.gold{border-color:#e9b949;color:#e9b949}#vcard .vb[aria-pressed=true]{border-color:#e9b949;background:rgba(233,185,73,.14)}
#vcard h3{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin:14px 0 6px}
#vcard .vls{display:flex;flex-wrap:wrap;gap:5px}#vcard .vls button{padding:6px 9px;border-radius:999px;border:1px solid var(--line);background:rgba(20,18,30,.6);color:inherit;font:inherit;font-size:12.5px;cursor:pointer}
#vcard .vls button[aria-pressed=true]{border-color:#ff6b6b;background:rgba(229,72,77,.16);color:#ffc9c9}
#vcard .vinfo{font-size:13px;line-height:1.5;color:#d9d4e8;margin:8px 0 0}#vcard .vinfo b{color:#fff}
#vcard .vdx{margin:10px 0 0;padding:10px 12px;border-radius:12px;border:1px solid rgba(229,72,77,.4);background:rgba(229,72,77,.08)}
#vcard .vdx p{margin:0 0 6px;font-size:13px;line-height:1.45}#vcard .vdx p:last-child{margin:0}#vcard .vdx em{font-style:normal;color:#ffb3b3;font-weight:700}
#vcard .vdx .vw{color:var(--mute);font-size:12.5px}
#vcard svg.vsec{width:100%;max-width:240px;display:block;margin:8px auto 0}
#vcard .phd{display:flex;justify-content:space-between;font-size:12px;color:var(--mute);margin:4px 0 8px}#vcard .pq{font-size:14px;line-height:1.45;margin:0 0 10px}
#vcard .pops{display:grid;gap:6px}#vcard .pops button{text-align:left;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:rgba(20,18,30,.6);color:inherit;font:inherit;font-size:13.5px;cursor:pointer}
#vcard .pops button.ok{border-color:#4cc38a;background:rgba(76,195,138,.16)}#vcard .pops button.no{border-color:#e5484d;background:rgba(229,72,77,.14)}
#vcard .pex{font-size:13px;line-height:1.45;margin:10px 0 0;color:var(--mute)}#vcard .pex:empty{display:none}`;document.head.appendChild(st);
 const card=document.createElement('div');card.className='card panel';card.id='vcard';card.hidden=true;
 const gl=document.querySelector('.side .glow');if(gl)gl.after(card);else return;
 let on={},both=true,pulse=true,les=null,quiz=null,shown=false,G=null,built=null;TRK.forEach(t=>on[t[0]]=true);
 const A=()=>act&&act.id==='vias'&&act.ready&&act.x?act:null;
 /* --- geometría --- */
 const spT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
 const TR={};// id -> {curve,len,mesh,halo,dead,sp:[],k,side}
 function build(a){if(built===a)return;built=a;if(G)G.parent&&G.parent.remove(G);G=new THREE.Group();a.g.add(G);
  for(const t of a.x.tr){const [k,side]=t.id.split('_'),pts=t.pts.map(p=>new THREE.Vector3(...p));const curve=new THREE.CatmullRomCurve3(pts,false,'centripetal');
   TR[t.id]={k,side,pts,curve,len:curve.getLength(),n:pts.length,sp:[],grp:new THREE.Group()};G.add(TR[t.id].grp)}
  const mk=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:'#ff4d4d',transparent:true,opacity:.28,depthWrite:false,depthTest:false}));mk.renderOrder=9;mk.visible=false;mk.name='lesion';const core=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),new THREE.MeshBasicMaterial({color:'#ff2d2d',transparent:true,opacity:.85,depthWrite:false,depthTest:false}));core.renderOrder=10;mk.add(core);G.add(mk);G.userData.mk=mk;
  rebuild()}
 function tubeOf(curve,a0,a1,r,mat){const n=Math.max(8,Math.round((a1-a0)*240));const sub=new THREE.Curve();sub.getPoint=u=>curve.getPointAt(a0+(a1-a0)*u);return new THREE.Mesh(new THREE.TubeGeometry(sub,n,r,8,false),mat)}
 function rebuild(){const a=A();if(!a||!G)return;const cut=les?a.x.les[les].x:{};
  for(const id in TR){const T=TR[id],g=T.grp;while(g.children.length){const c=g.children.pop();c.geometry&&c.geometry.dispose()}
   const main=T.side==='d',col=TN[T.k][2],r=main?.0055:.0035;T.cut=cut[id]>=0?cut[id]:-1;
   const uc=T.cut>=0?Math.max(.001,uOf(T,T.cut)):1;T.uc=uc;
   const live=new THREE.MeshBasicMaterial({color:col,transparent:!main,opacity:main?1:.45});
   g.add(tubeOf(T.curve,0,uc,r,live));
   if(main)g.add(tubeOf(T.curve,0,uc,r*1.9,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false})));
   if(uc<1)g.add(tubeOf(T.curve,uc,1,r*.9,new THREE.MeshBasicMaterial({color:'#5b5f6e',transparent:true,opacity:main?.55:.3})));
   T.sp.forEach(s=>s.parent&&s.parent.remove(s));T.sp=[];
   const ns=main?3:2;for(let i=0;i<ns;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:spT,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));
    s.scale.setScalar(main?.045:.03);s.userData.u=i/ns*uc;s.userData.f=0;g.add(s);T.sp.push(s)}
   g.visible=!!on[T.k]&&(both||main)}
  const mk=G.userData.mk;if(les){const c=a.x.les[les].c;mk.position.set(...c);const big=['corteza'].includes(les)?.09:['capsula','weber','dejerine','wallenberg'].includes(les)?.05:.06;mk.scale.setScalar(big);mk.visible=true}else mk.visible=false}
 function uOf(T,idx){// fracción de largo del punto idx
  let L=0;for(let i=1;i<=idx&&i<T.n;i++)L+=T.pts[i].distanceTo(T.pts[i-1]);return Math.min(1,L/T.len)}
 let lt=performance.now();
 (function anim(){requestAnimationFrame(anim);const a=A(),now=performance.now(),dt=Math.min(.05,(now-lt)/1000);lt=now;if(!a||!G)return;
  const t=now/1000;if(G.userData.mk.visible)G.userData.mk.material.opacity=.3+.14*Math.sin(t*4);
  for(const id in TR){const T=TR[id];if(!T.grp.visible)continue;
   for(const s of T.sp){s.visible=pulse;if(!pulse)continue;const ud=s.userData;
    if(ud.f>0){ud.f-=dt;s.material.color.set('#ff4d4d');s.scale.setScalar((T.side==='d'?.045:.03)*(1+2*(1-ud.f/.6)));s.material.opacity=Math.max(0,ud.f/.6);if(ud.f<=0){ud.u=0;s.material.color.set(TN[T.k][2]);s.material.opacity=1;s.scale.setScalar(T.side==='d'?.045:.03)}continue}
    ud.u+=dt*.55/T.len;if(ud.u>=T.uc){if(T.uc<1){ud.f=.6;ud.u=T.uc}else ud.u=0}
    s.position.copy(T.curve.getPointAt(Math.min(ud.u,1)))}}})();
 /* --- cámara --- */
 let fly=null;
 function focus(id){const a=A();if(!a)return;const c=new THREE.Vector3(...a.x.les[id].c);a.g.updateMatrixWorld();a.g.localToWorld(c);
  const dir=camera.position.clone().sub(controls.target).normalize(),far=['corteza','capsula'].includes(id)?3.4:['weber','dejerine','wallenberg'].includes(id)?2.4:2.6;
  const t0=performance.now(),p0=camera.position.clone(),q0=controls.target.clone(),p1=c.clone().addScaledVector(dir,far);
  fly={t0,p0,q0,p1,q1:c};(function st(){if(!fly)return;const u=Math.min(1,(performance.now()-fly.t0)/900),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
   camera.position.lerpVectors(fly.p0,fly.p1,e);controls.target.lerpVectors(fly.q0,fly.q1,e);if(u<1)requestAnimationFrame(st);else fly=null})()}
 /* --- corte de la médula (esquema) --- */
 function secSVG(id){if(!['hemi','completa','anterior','posterior'].includes(id))return '';
  // vista con lo posterior arriba; el lado derecho del paciente a la izquierda del dibujo
  const cl={hemi:'<path d="M120 22 A92 70 0 0 0 120 162 Z"/>',completa:'<ellipse cx="120" cy="92" rx="92" ry="70"/>',anterior:'<path d="M28 76 Q120 70 212 76 A92 70 0 0 1 28 76 Z"/>',posterior:'<path d="M80 30 Q120 14 160 30 L132 92 L108 92 Z"/>'}[id];
  const dot=(x,y,c,r=11)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".85"/>`;
  return `<svg class="vsec" viewBox="0 0 240 196" role="img" aria-label="Corte de la médula con la zona lesionada (esquema)">
  <ellipse cx="120" cy="92" rx="92" ry="70" fill="rgba(239,227,207,.14)" stroke="rgba(239,227,207,.6)" stroke-width="1.5"/>
  <path d="M120 40 C100 44 84 54 78 70 C74 82 86 92 100 96 C88 104 80 116 84 130 C96 132 110 120 120 108 C130 120 144 132 156 130 C160 116 152 104 140 96 C154 92 166 82 162 70 C156 54 140 44 120 40 Z" fill="rgba(180,170,210,.22)" stroke="rgba(200,190,230,.5)"/>
  ${dot(106,44,'#c39bff')}${dot(134,44,'#c39bff')}${dot(52,80,'#ff6b5a',12)}${dot(188,80,'#ff6b5a',12)}${dot(34,96,'#5ee69a',7)}${dot(206,96,'#5ee69a',7)}${dot(40,120,'#d4ef6a',7)}${dot(200,120,'#d4ef6a',7)}${dot(64,132,'#4fd1ff',11)}${dot(176,132,'#4fd1ff',11)}
  <g fill="rgba(229,72,77,.38)" stroke="#ff5a5f" stroke-width="2" stroke-dasharray="5 4">${cl}</g>
  <text x="120" y="12" text-anchor="middle" font-size="11" fill="#b9b4cc">posterior</text><text x="120" y="190" text-anchor="middle" font-size="11" fill="#b9b4cc">anterior</text>
  <text x="8" y="96" font-size="11" fill="#b9b4cc">Der.</text><text x="232" y="96" text-anchor="end" font-size="11" fill="#b9b4cc">Izq.</text></svg>
  <p style="text-align:center;font-size:11px;color:var(--mute);margin:2px 0 0">Corte a nivel T10 (esquema). Rojo = zona lesionada.</p>`}
 /* --- tarjeta --- */
 function trkList(){const a=A();const cut=les&&a?a.x.les[les].x:{};
  return `<div class="vl">${TRK.map(t=>{const d=les&&cut[t[0]+'_d']>=0,i=les&&cut[t[0]+'_i']>=0,c=d||i;return `<button class="vt${c?' cut':''}" data-k="${t[0]}" aria-pressed="${on[t[0]]}" style="--c:${t[2]}"><i></i><span>${t[1]}</span>${c?`<em>${d&&i?'cortada (ambos lados)':d?'cortada (lado der.)':'cortada (lado izq.)'}</em>`:''}</button>`}).join('')}</div>`}
 function main(){const L=les&&LN[les];
  card.innerHTML=`<h2>Vías nerviosas</h2><p style="margin:-6px 0 0;font-size:13px;color:var(--mute)">Esquema. En color vivo, las vías del <b>lado derecho del cuerpo</b>; las finas son las del izquierdo.</p>
  ${trkList()}
  <div class="vrow"><button class="vb" data-a="pulse" aria-pressed="${pulse}">Impulso ${pulse?'encendido':'apagado'}</button><button class="vb" data-a="both" aria-pressed="${!both}">${both?'Solo lado derecho':'Ambos lados'}</button></div>
  <p class="vinfo" id="vinfo">${L?'':'Toca una vía para leer qué lleva y dónde cruza.'}</p>
  <h3>Lesión</h3><div class="vls">${LZ.map(l=>`<button data-l="${l[0]}" aria-pressed="${les===l[0]}">${l[1]}</button>`).join('')}</div>
  ${L?`<div class="vdx"><p class="vw">${L[2]}</p>${L[3].map(r=>`<p><em>${r[0]}:</em> ${r[1]}</p>`).join('')}</div>${secSVG(les)}`:''}
  <div class="vrow">${les?'<button class="vb" data-a="quitar">Quitar lesión</button>':'<button class="vb" data-a="ver">Ver todo</button>'}<button class="vb gold" data-a="reto">Reto: ¿dónde está la lesión?</button></div>`}
 function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
 function startQuiz(){quiz={rs:shuf(LZ.slice()).slice(0,6),i:0,ok:0};les=null;rebuild();round()}
 function round(){const r=quiz.rs[quiz.i];quiz.done=false;const ops=shuf([r,...shuf(LZ.filter(v=>v!==r)).slice(0,3)]);
  card.innerHTML=`<h2>Reto: vías nerviosas</h2><div class="phd"><span>Caso ${quiz.i+1} de ${quiz.rs.length}</span><span>Aciertos: ${quiz.ok}</span></div>
  <p class="pq">${r[4]} <b>¿Dónde está la lesión?</b></p><div class="pops">${ops.map(v=>`<button data-l="${v[0]}">${v[1]}</button>`).join('')}</div><p class="pex"></p>
  <div class="vrow" style="grid-template-columns:1fr;margin-top:10px"><button class="vb" data-a="salir">Salir del reto</button></div>`}
 function answer(k){if(quiz.done)return;quiz.done=true;const r=quiz.rs[quiz.i],ok=k===r[0];if(ok)quiz.ok++;try{window.atlasSfx&&atlasSfx(ok?'ok':'mal')}catch(e){}
  card.querySelectorAll('.pops button').forEach(b=>{b.disabled=true;if(b.dataset.l===r[0])b.classList.add('ok');else if(b.dataset.l===k)b.classList.add('no')});
  card.querySelector('.pex').innerHTML=(ok?'¡Correcto! ':'Era <b>'+r[1]+'</b>. ')+r[2]+' Mira en el modelo qué vías se cortan.';les=r[0];rebuild();focus(r[0]);
  const nx=document.createElement('button');nx.className='vb gold';nx.dataset.a='sig';nx.style.cssText='margin-top:8px;width:100%';nx.textContent=quiz.i+1<quiz.rs.length?'Siguiente →':'Ver resultado';card.querySelector('.pex').after(nx)}
 function fin(){const n=quiz.rs.length,ok=quiz.ok;quiz=null;
  try{const P0=JSON.parse(localStorage.atlas_puntos_v1||'{}');P0.xp=(P0.xp||0)+ok*5;P0.best=P0.best||{};const s=ok>=n?3:ok>=n*.75?2:ok>=n*.5?1:0;P0.best.vias_reto=Math.max(P0.best.vias_reto||0,s);localStorage.atlas_puntos_v1=JSON.stringify(P0)}catch(e){}
  card.innerHTML=`<h2>Reto terminado</h2><p class="pq">Acertaste <b>${ok} de ${n}</b> (+${ok*5} XP).</p><div class="vrow"><button class="vb gold" data-a="reto">Otra vez</button><button class="vb" data-a="salir">Volver</button></div>`}
 card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(quiz&&b.closest('.pops')){answer(b.dataset.l);return}
  if(b.classList.contains('vt')){const k=b.dataset.k;if(on[k]&&card.querySelector('#vinfo').dataset.k!==k){const i=card.querySelector('#vinfo');i.dataset.k=k;i.innerHTML=`<b style="color:${TN[k][2]}">${TN[k][1]}.</b> ${TN[k][3]}`;return}
   on[k]=!on[k];b.setAttribute('aria-pressed',on[k]);rebuild();return}
  if(b.dataset.l&&!quiz){les=les===b.dataset.l?null:b.dataset.l;rebuild();main();if(les)focus(les);return}
  if(a==='pulse'){pulse=!pulse;main()}else if(a==='both'){both=!both;rebuild();main()}
  else if(a==='quitar'){les=null;rebuild();main()}else if(a==='ver'){home()}
  else if(a==='reto')startQuiz();else if(a==='salir'){quiz=null;les=null;rebuild();main()}
  else if(a==='sig'){quiz.i++;les=null;rebuild();if(quiz.i<quiz.rs.length)round();else fin()}});
 setInterval(()=>{const a=A();if(a)build(a);if(!!a!==shown){shown=!!a;card.hidden=!a;if(a){quiz=null;main()}}},300);
})();

}
}
</script>
