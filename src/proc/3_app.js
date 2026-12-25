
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
    const hb=$('h-title').getBoundingClientRect();for(const id of ['lay','usmon'])$(id).style.top=SW>760?Math.max(80,hb.bottom-r.top+12)+'px':'';
    let L=0,R=SW,T=0,B=SH;const c=$('card').getBoundingClientRect(),narrow=c.width>SW*.7;
    if(c.width){if(narrow)B=Math.min(B,c.top-r.top-8);else R=Math.min(R,c.left-r.left-12)}
    for(const id of ['lay','usmon']){const e=$(id);if(e.hidden)continue;const q=e.getBoundingClientRect();if(narrow)T=Math.max(T,q.bottom-r.top);else L=Math.max(L,q.right-r.left+8)}
    if(R-L<SW*.2){L=0}if(B-T<SH*.2){T=0}
    $('tools').style.bottom=narrow?(SH-B+4)+'px':'';
    FW=R-L;FH=B-T;offX=SW/2-(L+R)/2;const offY=SH/2-(T+B)/2;
    if(offX||offY)camera.setViewOffset(SW,SH,offX,offY,SW,SH);else camera.clearViewOffset();camera.updateProjectionMatrix();return}
  for(const id of ['lay','usmon','tools'])$(id).style.top=$(id).style.bottom='';
  const wide=SW>760&&SW>SH*.8,panel=!$('lay').hidden||!$('usmon').hidden;offX=wide?(panel?SW*.2:SW*.06):0;const offY=!wide&&panel?-SH*.22:0;
  if(offX||offY)camera.setViewOffset(SW,SH,offX,offY,SW,SH);else camera.clearViewOffset();camera.updateProjectionMatrix()}
const RO=new ResizeObserver(()=>size());RO.observe(stage);size();

const MCOL={corazon:'#a8323b',pulmon:'#e8a3a8',higado:'#7c302b',estomago:'#e2978c',bazo:'#7b3b5c',vesicula:'#4f9e5d',rinon:'#8f3a35',colon:'#c9997a',intestino:'#e7b08f',vejiga:'#d79a8a',cartilago:'#cfe1ea',arteria:'#d0323c',vena:'#3a64c8',tendon:'#e8e0cc',hueso:'#dfe6f5'};
let skin=null,skinMat=null;const OM={};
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
  ray.setFromCamera(m,camera);const h=skin&&ray.intersectObject(skin,false)[0];if(!h)return null;const n=h.face.normal.clone();if(n.dot(ray.ray.direction)>0)n.negate();return{p:h.point.clone(),n}}

/* ================= rótulos (reparos y ventanas) ================= */
let LB=[],showLab=true;const tv=new THREE.Vector3(),cd=new THREE.Vector3();
function clearMarks(){LB.forEach(l=>l.el.remove());LB=[];MK.forEach(o=>{root.remove(o);o.geometry&&o.geometry.dispose()});MK.length=0}
const MK=[];
function addLabel(p,n,txt,c,cls){if(!cls&&p.x<-.03&&(!n||n.z>-.3))cls='left';const el=document.createElement('div');el.className='lm'+(cls?' '+cls:'');el.style.setProperty('--c',c||'#cfc6ff');el.innerHTML=`<i></i>${txt?`<span>${esc(txt)}</span>`:''}`;$('labels').appendChild(el);const L={p,n,el};LB.push(L);return L}
function addDot(p,n,c,r){const m=new THREE.Mesh(new THREE.SphereGeometry(r||.006,16,12),new THREE.MeshBasicMaterial({color:c||'#e9b949',depthTest:false,transparent:true,opacity:.95}));m.position.copy(p).addScaledVector(n,.002);m.renderOrder=20;root.add(m);MK.push(m);return m}
function addLine(side,pts,c,at){const P=[];const [a,b]=pts;for(let i=0;i<=24;i++){const t=i/24,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,h=side==='r'||side==='l'?skinAt(side,y,x):skinAt(side,x,y);if(h)P.push(h.p.addScaledVector(h.n,.0025))}
  if(P.length<2)return null;const lp=P[Math.max(0,Math.round(P.length*(at||.82))-1)];const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),48,.0022,6,false);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c||'#e9b949',depthTest:false,transparent:true,opacity:.9}));m.renderOrder=19;root.add(m);MK.push(m);return lp}
function placeLabels(){camera.getWorldDirection(cd);for(const L of LB){tv.copy(L.p).project(camera);const vis=tv.z<1&&Math.abs(tv.x)<1.1&&Math.abs(tv.y)<1.1;
  const facing=!L.n||L.n.dot(cd)<.15;L.el.classList.toggle('hide',!vis||!showLab&&!L.el.classList.contains('tg'));L.el.classList.toggle('dim',!facing);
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

const probe=new THREE.Group();{const body=new THREE.MeshPhysicalMaterial({color:'#2b3140',roughness:.35,clearcoat:.8,clearcoatRoughness:.2});
  const pts=[];for(let i=0;i<=24;i++){const t=i/24,y=t*.075;const r=.0105+.004*Math.sin(Math.PI*Math.min(1,t*1.4))-(t>.85?(t-.85)*.06:0);pts.push(new THREE.Vector2(Math.max(.002,r),y))}
  const h=new THREE.Mesh(new THREE.LatheGeometry(pts,32),body);h.scale.set(1.7,1,.85);probe.add(h);
  const foot=new THREE.Mesh(new THREE.CapsuleGeometry(.007,.022,6,16),new THREE.MeshPhysicalMaterial({color:'#9aa4b6',roughness:.5}));foot.rotation.z=Math.PI/2;foot.scale.set(1,1,.55);foot.position.y=.002;probe.add(foot);
  const dot=new THREE.Mesh(new THREE.SphereGeometry(.0022,12,8),new THREE.MeshBasicMaterial({color:'#5ad1ff'}));dot.position.set(.0185,.03,0);probe.add(dot);
  const cab=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,.075,0),new THREE.Vector3(0,.11,0),new THREE.Vector3(.03,.16,0),new THREE.Vector3(.09,.2,0)]),24,.0035,8),body);probe.add(cab)}
probe.visible=false;root.add(probe);
function setProbe(p,n){probe.visible=true;probe.position.copy(p).addScaledVector(n,.001);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),n);probe.quaternion.copy(q);
  // el indicador (x local) mira hacia la cabeza cuando se puede
  const xl=new THREE.Vector3(1,0,0).applyQuaternion(q),want=new THREE.Vector3(0,1,0).addScaledVector(n,-n.y).normalize();
  if(want.lengthSq()>.01){const ang=Math.atan2(new THREE.Vector3().crossVectors(xl,want).dot(n),xl.dot(want));probe.rotateY(ang)}}

/* ================= estado ================= */
let tab='proc',cur=PR[0],step=0,mark=null,tries=0,depth=0,layerI=-1,dirV=null,skinIn=false,qs=null;
let win=null,vi=0,reto=null,usT=0,seenT={};
const STEPS=['Prepárate','Reparos','Marca el sitio','Introduce la aguja','Repaso'],STEPS_I=['Prepárate','Reparos','Vía aérea','Confirma','Repaso'];

function applyLook(){const showU=new Set(skinIn||(tab==='proc'&&step>=3)?(tab==='proc'?cur.show:['huesos']):[]);
  if(tab==='proc'&&cur.intub&&step>=1)showU.add('laringe');
  for(const k in OM){OM[k].visible=showU.has(k)}
  const inside=skinIn||(tab==='proc'&&step>=3&&!cur.intub);skinMat.opacity=inside?.28:1;skinMat.depthWrite=!inside;skin.renderOrder=inside?5:0;
  $('b-skin').setAttribute('aria-pressed',inside)}

/* ================= riel ================= */
const ICP={pl:'<path d="M12 2v20M8 6h8M8 11h8M8 16h8"/>',tc:'<path d="M5 4c4 2 4 14 0 16M19 4c-4 2-4 14 0 16M12 9v8"/>',pa:'<circle cx="12" cy="13" r="7"/><path d="M12 6V2M9 13h6"/>',cvc:'<path d="M8 3c0 6 8 6 8 12v6"/><path d="M5 9h6"/>',fem:'<path d="M7 3l5 9 5-9M12 12v9"/>',iot:'<path d="M6 4c6 0 10 4 10 10v7"/><path d="M12 21h8"/>'};
function renderRail(){const r=$('rail');
  if(tab==='proc'){r.innerHTML='<h3>Procedimientos</h3>'+PR.map((p,i)=>{const b=XP.best['proc_'+p.id]||0;return`<button data-i="${i}" aria-current="${p===cur}" style="--c:${p.c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICP[p.id]}</svg><span><b>${p.n}</b><small>${p.s}</small><small class="st${b?'':' z'}">${starStr(stars(b))}</small></span><span class="go">›</span></button>`}).join('')+
     '<div class="legend"><span><i style="color:#6ff0c0"></i>Sitio correcto</span><span><i style="color:#e9b949"></i>Reparo anatómico</span><span><i style="color:#ff7a8a"></i>Peligro</span></div>';
    r.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>openProc(PR[+b.dataset.i]))}
  else{r.innerHTML='<h3>Ventanas</h3>'+W.map((w,i)=>`<button data-i="${i}" aria-current="${w===win}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v7a3 3 0 0 1-6 0z"/><path d="M12 13v3"/></svg><span><b>${w.n}</b><small>${w.s}</small></span><span class="go">›</span></button>`).join('')+
     `<div class="legend"><span><i style="color:#5ad1ff"></i>Arrastra la sonda sobre la piel</span><span><i style="color:#e9b949"></i>Mejor marca del reto: ${starStr(stars(XP.best.pocus_reto||0))}</span></div>`;
    r.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>goWin(W[+b.dataset.i]))}}

/* ================= procedimientos ================= */
function openProc(p,s){cur=p;step=s||0;mark=null;tries=0;depth=0;layerI=-1;dirV=null;qs=null;skinIn=false;needle.visible=false;$('lay').hidden=true;$('intub').hidden=true;
  try{history.replaceState(null,'','#'+p.id)}catch(_){}
  $('h-kick').textContent='Procedimiento · esquema sobre anatomía real';$('h-title').textContent=p.n;$('h-desc').textContent=p.desc;
  renderRail();drawMarks();applyLook();size();camTo(p.cam,p.cam.r);renderCard()}
function drawMarks(){clearMarks();if(tab!=='proc')return;const p=cur;if(step<1)return;
  for(const l of p.lm){if(l.line){const mid=addLine(l.s,l.line,l.c,l.at);if(mid)addLabel(mid,null,l.n,l.c)}else{const h=skinAt(l.s,l.x,l.y);if(h)addLabel(h.p,h.n,l.n,l.c||'#e9b949')}}
  if(mark){addDot(mark.p,mark.n,mark.ok?'#6ff0c0':mark.near?'#ffc85a':'#ff7a8a',.0075)}
  if(p.tg&&(step>=3||tries>=2&&!(mark&&mark.ok))){const h=skinAt(p.side,p.tg[0],p.tg[1]);if(h&&!(mark&&mark.ok))addLabel(h.p,h.n,'Sitio correcto','#6ff0c0','tg')}}
function stepsH(){const S=cur.intub?STEPS_I:STEPS;return`<div class="steps">${S.map((s,i)=>`<i class="${i===step?'on':i<step?'ok':''}">${i+1}. ${s}</i>`).join('')}</div>`}
function renderCard(){const c=$('card'),p=cur;c.style.setProperty('--c',p.c);let h=`<div class="tags"><span class="tag" style="color:${p.c}">Procedimiento</span><span class="tag" style="color:var(--mute)">esquema</span></div><h2>${p.n}</h2>`+stepsH();
  if(step===0){h+=`<p class="where">${p.desc}</p><div class="sec"><h4>Indicaciones</h4><ul>${p.ind.map(x=>`<li>${x}</li>`).join('')}</ul></div><div class="sec"><h4>Contraindicaciones</h4><ul>${p.contra.map(x=>`<li>${x}</li>`).join('')}</ul></div><div class="sec"><h4>Material</h4><ul>${p.mat.map(x=>`<li>${x}</li>`).join('')}</ul></div><div class="sec"><h4>Posición</h4><p>${p.pos}</p></div>
    <p class="small">Antes de empezar: consentimiento informado, lavado de manos, técnica estéril y anestesia local.</p><div class="btns"><button class="next" id="nx">Ver los reparos ›</button></div>`}
  else if(step===1){h+=`<p class="where">${p.intub?'Reparos del cuello (sirven también para una cricotiroidotomía de emergencia). Gira el maniquí para verlos.':'Ubica los reparos sobre el maniquí. Gíralo y acércate con la rueda o con dos dedos.'}</p><div class="sec"><h4>Reparos</h4><ul>${p.lm.map(l=>`<li>${l.n}</li>`).join('')}</ul></div>
    <div class="btns"><button class="next" id="nx">${p.intub?'Ir a la vía aérea ›':'Marcar el sitio de punción ›'}</button><button class="ghost" id="bk">‹ Atrás</button></div>`}
  else if(step===2&&p.intub){h+=intubCard()}
  else if(step===2){h+=`<p class="where">Toca sobre la piel del maniquí el punto donde harías la punción.</p>`+(mark?`<div class="fb ${mark.ok?'ok':mark.near?'near':'bad'}">${mark.ok?'<b>¡Correcto!</b> ':mark.near?'<b>Casi.</b> ':'<b>Así no.</b> '}${mark.msg}</div>`:'')+
    (tries>=2&&!(mark&&mark.ok)?`<p class="small">El punto verde que late es el sitio correcto: tócalo para seguir.</p>`:'')+
    `<div class="btns">${mark&&mark.ok?'<button class="next" id="nx">Introducir la aguja ›</button>':''}<button class="ghost" id="bk">‹ Reparos</button></div>`}
  else if(step===3&&p.intub){h+=`<p class="where">${p.fin}</p><div class="btns"><button class="next" id="nx">Repaso ›</button></div>`}
  else if(step===3){const L=p.layers,done=layerI>=L.length-1;h+=`<p class="where">Avanza capa por capa. La piel se vuelve transparente para ver qué hay debajo.</p><ol class="sec" style="padding-left:20px;margin:0">${L.map((l,i)=>`<li style="${i===layerI?'color:#ffe7a6;font-weight:600':i<layerI?'color:var(--mute)':''}">${l[0]}</li>`).join('')}</ol>`+
    (done?`<div class="fb ok">${p.fin}</div>`:'')+`<div class="btns">${done?'<button class="next" id="nx">Repaso ›</button>':'<button class="next" id="adv">Avanzar la aguja ›</button>'}<button class="ghost" id="rs">Reiniciar</button></div>`}
  else if(step===4){h+=quizH()}
  c.innerHTML=h;
  if($('nx'))$('nx').onclick=()=>{step++;if(step===3&&!p.intub)startNeedle();if(step===2&&p.intub)openIntub();if(step===3&&p.intub)$('intub').hidden=true;if(step===4){qs={i:0,ok:0,o:shuf(p.Q)}}drawMarks();applyLook();size();renderCard()};
  if($('bk'))$('bk').onclick=()=>{step--;mark=step>=2?mark:null;$('intub').hidden=true;drawMarks();applyLook();renderCard()};
  if($('adv'))$('adv').onclick=advance;
  if($('rs'))$('rs').onclick=()=>{startNeedle();renderCard()};
  bindIntub();bindQuiz()}

function onMark(h){const p=cur;if(tries>=2&&!(mark&&mark.ok)){const t=skinAt(p.side,p.tg[0],p.tg[1]);if(t&&h.p.distanceTo(t.p)<.03){mark={...t,ok:1,msg:'Ese es el sitio. Fíjate en los reparos que lo rodean.'};drawMarks();renderCard()}return}
  const r=p.check(h.p);mark={p:h.p,n:h.n,ok:!!r.ok,near:!!r.near,msg:r.msg};tries+=r.ok?0:1;
  if(r.ok){const k='proc_'+p.id+'_sitio';if(!XP.best[k]){XP.best[k]=1;save();award(tries===0?10:5)}}
  drawMarks();renderCard()}

/* aguja: dirección según el procedimiento */
function needleDir(){const n=mark.n.clone(),inn=n.clone().negate();let d=inn.clone();
  const tang=v=>v.clone().addScaledVector(n,-v.dot(n)).normalize();
  if(cur.dir==='cefalico')d=inn.clone().add(tang(new THREE.Vector3(0,1,0)).multiplyScalar(.18)).normalize();
  else if(cur.dir==='cefalico45')d=inn.clone().multiplyScalar(Math.sin(Math.PI/4)).add(tang(new THREE.Vector3(0,1,0)).multiplyScalar(Math.cos(Math.PI/4))).normalize();
  else if(cur.dir==='pezon'){const t=skinAt('f',-.145,.80);const T=tang(t.p.clone().sub(mark.p));const a=THREE.MathUtils.degToRad(38);d=inn.clone().multiplyScalar(Math.sin(a)).add(T.multiplyScalar(Math.cos(a))).normalize()}
  return d}
let nAnim=null;
function startNeedle(){layerI=-1;depth=0;dirV=needleDir();needle.visible=true;setNeedle(mark.p,dirV,0);$('lay').hidden=false;drawLayers();size();
  const t=mark.p.clone(),side=mark.n.clone();side.y*=.3;side.normalize();const perp=new THREE.Vector3().crossVectors(side,new THREE.Vector3(0,1,0)).normalize();
  const k=Math.max(.45,cur.cam.r*.55)*fitK();flyTo(t,t.clone().addScaledVector(side,.62*k/.8).addScaledVector(perp,.55*k/.8).add(new THREE.Vector3(0,.12*k/.8,0)))}
function advance(){const L=cur.layers;if(layerI>=L.length-1)return;layerI++;const to=L.slice(0,layerI+1).reduce((a,l)=>a+l[1],0)-(layerI===L.length-1?L[layerI][1]*.5:0);
  const from=depth,t0=performance.now(),ms=900;nAnim={from,to,t0,ms};depth=to;drawLayers();renderCard();
  if(layerI===L.length-1){const k='proc_'+cur.id+'_aguja';if(!XP.best[k]){XP.best[k]=1;save();award(5)}}}
function drawLayers(){const L=cur.layers,tot=L.reduce((a,l)=>a+l[1],0),Hh=260,pad=6;let y=pad,s='';const sc=(Hh-2*pad)/tot;
  L.forEach((l,i)=>{const h=Math.max(10,l[1]*sc);s+=`<rect x="0" y="${y.toFixed(1)}" width="200" height="${h.toFixed(1)}" fill="${l[2]}" opacity="${i<=layerI?1:.45}"/><text x="206" y="${(y+h/2+4).toFixed(1)}" font-size="11" fill="${i===layerI?'#ffe7a6':'#c9c5da'}" font-weight="${i===layerI?700:500}">${esc(l[0].length>22?l[0].slice(0,21)+'…':l[0])}</text>`;l._y=y;l._h=h;y+=h});
  const dpx=layerI<0?0:(L[layerI]._y+(layerI===L.length-1?L[layerI]._h*.5:L[layerI]._h)-pad),x=70;
  s+=`<line x1="${x}" y1="0" x2="${x}" y2="${(pad+dpx).toFixed(1)}" stroke="#eef3fa" stroke-width="3" stroke-linecap="round"/><polygon points="${x-4},${(pad+dpx-6).toFixed(1)} ${x+4},${(pad+dpx-6).toFixed(1)} ${x},${(pad+dpx+3).toFixed(1)}" fill="#eef3fa"/>`;
  const cmT=L.slice(0,layerI+1).reduce((a,l)=>a+l[1],0);
  $('lay').innerHTML=`<h4>Capas que atraviesa la aguja · esquema</h4><svg viewBox="0 0 330 ${Hh}" role="img" aria-label="Capas">${s}</svg><div class="lt">${layerI<0?'La aguja está sobre la piel. Pulsa <b>Avanzar</b>.':`<b>${L[layerI][0]}</b>: ${L[layerI][3]}`}</div><small>Profundidad aproximada: ${layerI<0?0:(Math.round(cmT*10)/10).toString().replace('.',',')} cm (adulto promedio)</small>`}

/* repaso */
function quizH(){const p=cur;if(!qs)qs={i:0,ok:0,o:shuf(p.Q)};const q=qs.o[qs.i];
  if(!q){const r=qs.ok/qs.o.length,k='proc_'+p.id,first=!(XP.best[k]>=r);if(first){XP.best[k]=r;save()}return`<p class="where">Repaso terminado.</p><div class="bigstars">${starStr(stars(r))}</div><p>${qs.ok} de ${qs.o.length} correctas.</p><div class="btns"><button class="next" id="qa">Otra vez</button><button class="ghost" id="qn">Siguiente procedimiento ›</button></div>`}
  if(!q._o)q._o=shuf(q[1]);return`<div class="q"><p class="where">Pregunta ${qs.i+1} de ${qs.o.length}</p><p style="font-weight:600;margin:0 0 4px">${q[0]}</p><div class="opts">${q._o.map((o,i)=>`<button data-i="${i}">${o}</button>`).join('')}</div><div id="qr"></div></div>`}
function bindQuiz(){if(step!==4)return;const c=$('card');if($('qa'))$('qa').onclick=()=>{qs={i:0,ok:0,o:shuf(cur.Q)};renderCard()};if($('qn'))$('qn').onclick=()=>openProc(PR[(PR.indexOf(cur)+1)%PR.length]);
  c.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{const q=qs.o[qs.i],o=q._o[+b.dataset.i],good=o===q[1][0];c.querySelectorAll('.opts button').forEach(x=>{x.disabled=true;if(q._o[+x.dataset.i]===q[1][0])x.classList.add('ok')});if(!good)b.classList.add('bad');
    if(good){qs.ok++;award(3,b)}$('qr').innerHTML=`<div class="fb ${good?'ok':'bad'}">${good?'<b>Correcto.</b> ':'<b>No.</b> '}${q[2]}</div><div class="btns"><button class="next" id="qx">${qs.i+1<qs.o.length?'Siguiente ›':'Ver resultado ›'}</button></div>`;
    $('qx').onclick=()=>{delete q._o;qs.i++;renderCard();renderRail()}})}

/* ================= intubación (esquema sagital) ================= */
let ib={st:0,bad:0};
function openIntub(){ib={st:0,bad:0};$('intub').hidden=false;drawIntub()}
function drawIntub(){const lab=ib.st>=2,v=ib.st;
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
  ${lab?`<text x="268" y="206">Lengua</text><text x="240" y="211" text-anchor="end">Vallécula</text><text x="170" y="250">Epiglotis</text><text x="252" y="278">Cuerdas vocales</text><text x="252" y="360">Tráquea</text><text x="150" y="340">Esófago</text><text x="255" y="300">Tiroides</text><text x="256" y="326">Cricoides</text>`:`<text x="268" y="206">Lengua</text><text x="252" y="360">Tráquea</text><text x="150" y="340">Esófago</text>`}
  ${v>=1?`<line class="handle" x1="350" y1="164" x2="388" y2="104"/><path class="blade" d="M348 165C304 168 262 186 236 224"/>`:''}
  ${v>=2?`<path class="tube" d="M356 158C306 162 258 196 234 250L229 282 228 336"/><ellipse class="cuff" cx="228" cy="318" rx="15" ry="9"/>`:''}
  <circle class="hit" id="h-val" cx="233" cy="228" r="13"/><circle class="hit" id="h-glo" cx="229" cy="283" r="12"/>
  ${ib.mk?`<circle class="mk${ib.mk.ok?' ok':''}" cx="${ib.mk.x}" cy="${ib.mk.y}" r="5"/>`:''}</svg>`;
  $('isv').onclick=e=>{const sv=$('isv'),pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(sv.getScreenCTM().inverse());intubClick(q.x,q.y)}}
function intubClick(x,y){if(ib.st>=2)return;const T=ib.st===0?[233,228]:[229,283],d=Math.hypot(x-T[0],y-T[1]);
  if(d<15){ib.mk={x,y,ok:1};ib.st++;if(ib.st===2){const k='proc_iot_sitio';if(!XP.best[k]){XP.best[k]=1;save();award(ib.bad?5:10)}}ib.msg=ib.st===1?'Bien: la punta de la hoja curva va en la vallécula, entre la base de la lengua y la epiglotis. Ahora levanta hacia arriba y adelante (sin hacer palanca): la epiglotis se eleva y aparecen las cuerdas.':'¡Tubo entre las cuerdas vocales! Infla el balón y retira el fiador.';ib.ok=1}
  else{ib.bad++;ib.mk={x,y};ib.ok=0;
    const toE=Math.hypot(x-205,y-300)<28&&x<212;ib.msg=ib.st===0?(y>250?'Demasiado profundo: la hoja curva no pasa la epiglotis; se apoya delante de ella.':'Ahí no. Sigue la curva de la lengua hasta el fondo, delante de la epiglotis.'):(toE?'¡Eso es el esófago! Un tubo esofágico no ventila: el abdomen se distiende y no hay CO₂. Retíralo y vuelve a intentar.':'Busca la abertura entre las cuerdas vocales, debajo y detrás de la epiglotis.')}
  drawIntub();renderCard()}
function intubCard(){const t=['Toca en el esquema dónde va la <b>punta de la hoja curva</b> del laringoscopio.','Ahora toca por dónde debe pasar el <b>tubo</b>.','Listo.'][Math.min(ib.st,2)];
  return`<p class="where">El laringoscopio entra por el lado derecho de la boca y desplaza la lengua a la izquierda. ${t}</p>`+(ib.msg?`<div class="fb ${ib.ok?'ok':'bad'}">${ib.msg}</div>`:'')+
   `<div class="btns">${ib.st>=2?'<button class="next" id="nx">Confirmar la posición ›</button>':''}<button class="ghost" id="bk">‹ Reparos</button></div>`}
function bindIntub(){}

/* ================= POCUS ================= */
const IMG={};function img(src){if(!IMG[src]){const i=new Image();i.src=src;IMG[src]=i}return IMG[src]}
let META=null;fetch('img/imagenes_meta.json').then(r=>r.json()).then(j=>META=j).catch(()=>{});
function credit(k){const m=META&&META[k];if(!m)return'Imagen real con licencia libre (ver Ajustes → Créditos).';if(m.col==='pmc')return`Imagen real: ${esc((m.autores||[]).join(', '))} (${esc(m.lic||'CC BY')}), ${esc(m.pmcid||'')}.`;return'Imagen real: Imaging Data Commons / TCIA (CC BY 4.0).'}
function winPos(w){if(w._h!==undefined)return w._h;const h=w.side==='r'||w.side==='l'?skinAt(w.side,w.y,w.z):skinAt(w.side,w.x,w.y);w._h=h;return h}
function openPocus(){tab='pocus';needle.visible=false;$('lay').hidden=true;$('intub').hidden=true;$('usmon').hidden=false;skinIn=false;applyLook();size();
  $('h-kick').textContent='POCUS · ecografía en la cabecera';$('h-title').textContent='Ecografía en el punto de atención';$('h-desc').textContent='Arrastra la sonda sobre la piel: en cada ventana aparece una ecografía real de esa zona.';
  try{history.replaceState(null,'','#pocus')}catch(_){}
  clearMarks();W.forEach(w=>{const h=winPos(w);if(h)addLabel(h.p,h.n,w.n,w.c)});
  if(!probe.visible){const h=winPos(W[0]);if(h){setProbe(h.p,h.n)}}
  renderRail();home();renderPocusCard();loopUS()}
function goWin(w){const h=winPos(w);if(!h)return;probeMoved(h);const n=h.n.clone();n.y=0;n.normalize();flyTo(h.p.clone(),h.p.clone().addScaledVector(n,1.6).add(new THREE.Vector3(0,.12,0)))}
function setWin(w){if(w!==win){win=w;vi=0;usT=performance.now();renderRail();renderPocusCard()}}
function nearest(p){let best=null,bd=9;for(const w of W){const h=winPos(w);if(!h)continue;const d=h.p.distanceTo(p);if(d<bd){bd=d;best=w}}return{w:best,d:bd}}
let qual=0;
function probeMoved(h){setProbe(h.p,h.n);const r=nearest(h.p);qual=r.d<.05?1:r.d<.09?(.09-r.d)/.04:0;if(qual>0)setWin(r.w);else if(win){win=null;renderRail();renderPocusCard()}}
function curImg(){if(!win)return null;if(reto){const f=reto.f[win.id];if(win.lung)return f?LUNGV[2]:LUNGV[1];return f&&win.v[1]?win.v[1]:win.v[0]}return win.v[Math.min(vi,win.v.length-1)]}
const usc=$('uscv'),ux=usc.getContext('2d');let noiseC=null;
function mkNoise(){noiseC=document.createElement('canvas');noiseC.width=320;noiseC.height=240;const c=noiseC.getContext('2d'),d=c.createImageData(320,240);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}c.putImageData(d,0,0)}
let usRun=false;
function loopUS(){if(usRun)return;usRun=true;let last=0;const f=t=>{if(tab!=='pocus'){usRun=false;return}requestAnimationFrame(f);if(t-last<60)return;last=t;drawUS(t)};requestAnimationFrame(f)}
function drawUS(t){if(!noiseC)mkNoise();const W2=usc.width,H2=usc.height;ux.fillStyle='#000';ux.fillRect(0,0,W2,H2);const v=curImg();
  if(v&&qual>0){const im=img(v[1]);if(im.complete&&im.naturalWidth){const s=Math.min(W2/im.naturalWidth,H2/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;const k=Math.min(1,(t-usT)/350)*qual;
      ux.globalAlpha=k;ux.filter=`brightness(${.95+.06*Math.sin(t/300)})`;ux.drawImage(im,(W2-w)/2,(H2-h)/2,w,h);ux.filter='none';ux.globalAlpha=1}}
  const na=v&&qual>0?.06+(1-qual)*.75:.85;ux.globalAlpha=na;ux.globalCompositeOperation='screen';const ox=Math.random()*40,oy=Math.random()*30;ux.drawImage(noiseC,-ox,-oy,W2+60,H2+50);ux.globalCompositeOperation='source-over';ux.globalAlpha=1;
  if(!(v&&qual>0)){ux.fillStyle='rgba(200,215,235,.75)';ux.font='600 18px Manrope,sans-serif';ux.textAlign='center';ux.fillText(probe.visible?'Busca una ventana: arrastra la sonda':'Toca el maniquí para apoyar la sonda',W2/2,H2/2);ux.textAlign='left'}
  ux.fillStyle='rgba(170,190,210,.7)';for(let i=0;i<=8;i++){ux.fillRect(W2-14,20+i*(H2-40)/8,i%2?5:10,2)}
  $('us-t').textContent=win&&qual>0?'POCUS · '+win.n:'POCUS';$('us-s').textContent=win&&qual>0?(qual<1?'ajusta la sonda…':win.s):'';
  if(reto&&win&&qual>=1&&REQ.includes(win.id)){if(seenT.id!==win.id)seenT={id:win.id,t0:t};if(t-seenT.t0>=700&&!reto.seen[win.id]){reto.seen[win.id]=1;renderPocusCard()}}else seenT={}}
function renderPocusCard(){const c=$('card');c.style.setProperty('--c','#5ad1ff');
  if(reto){const done=REQ.every(k=>reto.seen[k]);let h=`<div class="tags"><span class="tag" style="color:#e9b949">Reto eFAST</span></div><h2>Caso ${reto.n}</h2><p class="where">${reto.t}</p><p class="small" style="margin-top:0">Explora las 6 ventanas del eFAST (quédate un momento en cada una). Las imágenes son reales; la de cada ventana depende del caso.</p>
     <div class="chk">${REQ.map(k=>{const w=W.find(x=>x.id===k);return`<span class="${reto.seen[k]?'ok':''}">${reto.seen[k]?'✓ ':''}${w.n}</span>`}).join('')}</div>`;
    if(!done)h+=`<div class="btns"><button class="ghost" id="rx">Salir del reto</button></div>`;
    else if(!reto.res)h+=`<div class="qq"><p>¿Líquido libre en el abdomen?</p><div class="gsel" data-q="liq"><button data-v="1">Sí</button><button data-v="0">No</button></div></div><div class="qq"><p>¿Derrame pericárdico?</p><div class="gsel" data-q="per"><button data-v="1">Sí</button><button data-v="0">No</button></div></div><div class="qq"><p>¿Neumotórax?</p><div class="gsel" data-q="ntx"><button data-v="no">No</button><button data-v="der">Derecho</button><button data-v="izq">Izquierdo</button></div></div><div class="btns"><button class="next" id="ra" disabled>Responder</button></div>`;
    else h+=reto.res;
    c.innerHTML=h;
    c.querySelectorAll('.gsel').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));reto.ans[g.dataset.q]=b.dataset.v;$('ra').disabled=Object.keys(reto.ans).length<3}));
    if($('ra'))$('ra').onclick=()=>retoAnswer($('ra'));if($('rx'))$('rx').onclick=()=>{reto=null;$('b-pracl').textContent='Reto eFAST';renderPocusCard()};if($('rn'))$('rn').onclick=startReto;return}
  if(!win){c.innerHTML=`<div class="tags"><span class="tag" style="color:#5ad1ff">POCUS</span></div><h2>Ecografía en la cabecera</h2><p class="where">El POCUS responde preguntas concretas de sí o no al lado del paciente: ¿hay líquido libre?, ¿hay derrame pericárdico?, ¿hay neumotórax?</p>
    <div class="sec"><h4>Cómo usarlo</h4><ul><li>Arrastra la sonda sobre la piel del maniquí (o elige una ventana a la izquierda).</li><li>En cada ventana aparece una ecografía real de esa zona.</li><li>En la ventana, cambia entre lo normal y lo patológico.</li></ul></div>
    <div class="sec"><h4>eFAST</h4><p>Hepatorrenal, esplenorrenal, pelvis, corazón y ambos pulmones. Lo negro (anecoico) donde no debería haber nada = líquido.</p></div><div class="btns"><button class="next" id="rn">Reto eFAST ›</button></div>`;$('rn').onclick=startReto;renderUSV();return}
  const v=curImg();c.innerHTML=`<div class="tags"><span class="tag" style="color:${win.c}">Ventana</span><span class="tag" style="color:var(--mute)">imagen real</span></div><h2>${win.n}</h2><p class="where">${win.s}</p><div class="sec"><h4>Dónde va la sonda</h4><p>${win.how}</p></div><div class="sec"><h4>${esc(v[0])}</h4><p>${v[3]}</p></div><p class="small">${credit(v[2])}</p>`;
  renderUSV()}
function renderUSV(){const u=$('usv');if(reto||!win){u.innerHTML='';$('usc').textContent=reto?'Imágenes reales con licencia libre (Créditos).':'';return}
  u.innerHTML=win.v.map((v,i)=>`<button data-i="${i}" aria-pressed="${i===vi}">${esc(v[0])}</button>`).join('');u.querySelectorAll('button').forEach(b=>b.onclick=()=>{vi=+b.dataset.i;usT=performance.now();renderPocusCard()});
  $('usc').textContent=credit(curImg()[2])}
function startReto(){const o=shuf(RS)[0];reto={...o,n:RS.indexOf(o)+1,seen:{},ans:{}};seenT={};$('b-pracl').textContent='Nuevo caso';win=null;renderPocusCard();renderUSV();home()}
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
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;if(tab==='proc'&&step===2&&!cur.intub){const h=hitSkin(e);if(h)onMark(h)}});

/* ================= pestañas y botones ================= */
function setTab(t){$('t-proc').setAttribute('aria-selected',t==='proc');$('t-pocus').setAttribute('aria-selected',t==='pocus');$('b-pracl').textContent=t==='proc'?'Practicar':'Reto eFAST';
  if(t==='pocus'){openPocus()}else{tab='proc';$('usmon').hidden=true;probe.visible=false;reto=null;openProc(cur)}}
$('t-proc').onclick=()=>setTab('proc');$('t-pocus').onclick=()=>setTab('pocus');
$('b-prac').onclick=()=>{if(tab==='pocus')startReto();else{openProc(cur,4);qs={i:0,ok:0,o:shuf(cur.Q)};renderCard()}};
$('b-skin').onclick=()=>{skinIn=!skinIn;applyLook()};
$('b-lab').onclick=()=>{showLab=!showLab;$('b-lab').setAttribute('aria-pressed',showLab);MK.forEach(m=>m.visible=showLab||m.geometry.type!=='TubeGeometry')};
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
$('b-list').onclick=()=>{const o=HTM.classList.toggle('prail');$('b-list').setAttribute('aria-pressed',o)};
$('rail').addEventListener('click',e=>{if(e.target.closest('button[data-i]')){HTM.classList.remove('prail');$('b-list').setAttribute('aria-pressed',false);if(!HTM.classList.contains('pfull'))setFull(true,true)}});
['t-proc','t-pocus'].forEach(id=>$(id).addEventListener('click',()=>{if(!HTM.classList.contains('pfull'))setFull(true,true)}));
/* el navegador solo deja pasar a pantalla completa con un toque: se pide con el primero */
document.addEventListener('pointerdown',e=>{if(!pidio&&HTM.classList.contains('pfull')&&e.target.closest('.sem,.sbar')&&!e.target.closest('#b-full'))apiOn()},true);
document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement){apiFull=true}else if(apiFull){apiFull=false;if(HTM.classList.contains('pfull'))setFull(false)}requestAnimationFrame(()=>{pft();size()})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&HTM.classList.contains('pfull')&&!document.fullscreenElement)setFull(false)});
RO.observe($('card'));new ResizeObserver(pft).observe(document.querySelector('.sbar'));
setFull(true,false);

$('b-home').onclick=()=>{if(tab==='proc')camTo(cur.cam,cur.cam.r);else home()};

/* ================= carga ================= */
function init(){camera.position.set(0,.75,4.4);controls.target.set(0,.55,0);
  fetch('semiologia.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
    for(const m of d.meshes){if(m.name==='ojos')continue;const g=geo(m);
      if(m.name==='piel'){skinMat=new THREE.MeshPhysicalMaterial({color:'#b77a60',roughness:.6,sheen:.3,sheenRoughness:.6,sheenColor:new THREE.Color('#ffc9b0'),clearcoat:.08,envMapIntensity:.32,transparent:true,opacity:1});skin=new THREE.Mesh(g,skinMat);root.add(skin)}
      else{const mt=m.mat==='hueso'?new THREE.MeshPhysicalMaterial({color:MCOL.hueso,roughness:.6,transparent:true,opacity:.36,depthWrite:false}):new THREE.MeshPhysicalMaterial({color:MCOL[m.mat]||'#d8c7b5',roughness:.42,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:.55});
        const o=new THREE.Mesh(g,mt);o.visible=false;OM[m.name]=o;root.add(o)}}
    $('ld').hidden=true;const hs=location.hash.slice(1);
    if(hs.startsWith('pocus')){const w=W.find(x=>x.id===hs.split('/')[1]);setTab('pocus');if(w)goWin(w)}else{const p=PR.find(x=>x.id===hs);if(p)cur=p;setTab('proc')}
  }).catch(e=>{console.error(e);$('ld').innerHTML='No se pudo cargar el maniquí 3D.'});
  renderRail();renderCard()}
function loop(now){requestAnimationFrame(loop);
  if(fly){const k=Math.min(1,(now-fly.t0)/fly.ms),e=ease(k);controls.target.lerpVectors(fly.a.t,fly.b.t,e);camera.position.lerpVectors(fly.a.p,fly.b.p,e);if(k>=1)fly=null}
  if(nAnim&&mark){const k=Math.min(1,(now-nAnim.t0)/nAnim.ms),e=ease(k),dd=nAnim.from+(nAnim.to-nAnim.from)*e;const L=cur.layers,last=layerI===L.length-1&&k>=1;setNeedle(mark.p,dirV,dd*CM,last?L[L.length-1][2]:null);if(k>=1)nAnim=null}
  controls.update();renderer.render(scene,camera);placeLabels()}
requestAnimationFrame(loop);
