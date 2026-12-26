/* ===== ECOE 3D: motor (Three.js r147). Personaje, pasillo con 6 consultorios, puertas, puntos para examinar ===== */
const SK='atlas_puntos_v1';let PT={xp:0,best:{}};try{const o=localStorage.getItem(SK);if(o)Object.assign(PT,JSON.parse(o))}catch(_){}
function savePT(){try{localStorage.setItem(SK,JSON.stringify(PT))}catch(_){}}
function xpUI(){if(window.atlasLigaChip)$('xp').innerHTML=atlasLigaChip(PT.xp)}
function award(n){if(!n)return;PT.xp+=n;savePT();xpUI()}
const CFG=Object.assign({cam:'1',n:4,t:7,door:false,sens:1,inv:false,sh:true,q:1,map:true,snd:true},(()=>{try{return JSON.parse(localStorage.getItem('atlas_ecoe_cfg'))||{}}catch(_){return{}}})());
if(matchMedia('(pointer:coarse)').matches&&!localStorage.getItem('atlas_ecoe_cfg')){CFG.sh=false;CFG.q=1;CFG.door=true}
function saveCfg(){try{localStorage.setItem('atlas_ecoe_cfg',JSON.stringify(CFG))}catch(_){}}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let AC=null;function beep(f,d,v,type){if(!CFG.snd)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.06,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d+.05)}catch(_){}}
let AUD=null;function playSnd(f){try{if(AUD)AUD.pause();AUD=new Audio('snd/'+f);AUD.play()}catch(_){}}

/* --- escena --- */
const cv=$('cv'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.95;R.shadowMap.enabled=CFG.sh;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene();S.background=new THREE.Color(0x0a0d1c);S.fog=new THREE.Fog(0x0a0d1c,28,60);
const CAM=new THREE.PerspectiveCamera(60,1,.1,120);
S.add(new THREE.HemisphereLight(0xdfe8ff,0x1c1f33,.85));
const SUN=new THREE.DirectionalLight(0xffffff,.75);SUN.position.set(8,18,6);SUN.castShadow=true;SUN.shadow.mapSize.set(2048,2048);
Object.assign(SUN.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:1,far:50});SUN.target.position.set(2,0,0);S.add(SUN,SUN.target);
function resize(){R.setPixelRatio(Math.min(devicePixelRatio||1,CFG.q));R.setSize(innerWidth,innerHeight,false);CAM.aspect=innerWidth/innerHeight;CAM.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:.05},o||{}));
function tex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function mesh(g,m,x,y,z,sh){const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);if(sh!==false){o.castShadow=true;o.receiveShadow=true}return o}
function rbox(w,h,d,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const g=new THREE.ExtrudeGeometry(s,{depth:d-2*Math.min(r,d/2.2),bevelEnabled:true,bevelThickness:Math.min(r,d/2.2),bevelSize:Math.min(r,d/2.2)*.9,bevelSegments:3,curveSegments:4});g.center();return g}

/* --- suelo y paredes --- */
const floorT=tex(512,512,(x,w,h)=>{x.fillStyle='#1a1f36';x.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#1d2340':'#181d33';x.fillRect(i*128+2,j*128+2,124,124)}x.strokeStyle='rgba(155,123,255,.18)';x.lineWidth=2;for(let i=0;i<=512;i+=128){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(512,i);x.stroke()}});
floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(14,12);
const floor=mesh(new THREE.PlaneGeometry(28,24),M(0xffffff,{map:floorT,roughness:.45,metalness:.15}),1,0,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;S.add(floor);
const roomFloorM=M(0x7d8aa6,{roughness:.75});
const WALLS=[],COL=[],WH=2.8,WT=.2,wallM=M(0x252b47,{roughness:.8}),wallIn=M(0x9aa6c0,{roughness:.85}),stripM=new THREE.MeshBasicMaterial({color:0x9b7bff}),stripC=new THREE.MeshBasicMaterial({color:0x5ad1ff});
function wall(x1,z1,x2,z2,m,strip){const L=Math.hypot(x2-x1,z2-z1);if(L<.01)return;const g=new THREE.BoxGeometry(L,WH,WT),o=mesh(g,m||wallM,(x1+x2)/2,WH/2,(z1+z2)/2);o.rotation.y=-Math.atan2(z2-z1,x2-x1);S.add(o);WALLS.push(o);
 const hx=Math.abs(x2-x1)/2+WT/2,hz=Math.abs(z2-z1)/2+WT/2;COL.push({x:(x1+x2)/2,z:(z1+z2)/2,hx,hz});
 if(strip){const s=new THREE.Mesh(new THREE.BoxGeometry(L,.05,WT+.02),strip);s.position.set(o.position.x,.9,o.position.z);s.rotation.y=o.rotation.y;S.add(s)}}
/* pasillo x 0..31, z -2..2 ; consultorios a cada lado en x = 5, 15, 25 ; recepción x -10..0 */
const RX=[6],DW=1.6,ROOMS=[],XEND=12;
for(const side of [1,-1]){const zc=side*2;let x0=0;for(const c of RX){wall(x0,zc,c-DW/2,zc,wallM,side>0?stripM:stripC);x0=c+DW/2}wall(x0,zc,XEND,zc,wallM,side>0?stripM:stripC);
 for(const c of RX){const zf=side*8.2;wall(c-4.1,zc,c-4.1,zf,wallIn);wall(c+4.1,zc,c+4.1,zf,wallIn);wall(c-4.1,zf,c+4.1,zf,wallIn);
  const rf=mesh(new THREE.PlaneGeometry(8.2,6.2),roomFloorM,c,.005,side*5.1);rf.rotation.x=-Math.PI/2;rf.castShadow=false;S.add(rf);
  ROOMS.push({c,side,zc:side*5.1,minx:c-4.1,maxx:c+4.1,minz:Math.min(zc,zf),maxz:Math.max(zc,zf)})}}
wall(XEND,-2,XEND,2);wall(0,2,0,5);wall(0,-2,0,-5);wall(-10,-5,-10,5);wall(-10,5,0,5);wall(-10,-5,0,-5);
/* sesión: casos al azar sin repetir */
/* ecoe.html#caso=<id>: practicar solo esa estación (desde las tarjetas de Clínica) */
const PICK=decodeURIComponent((location.hash.match(/caso=([\w-]+)/)||[])[1]||''),PST=ST.find(s=>s.id===PICK);
const QUEUE=PST?[PST]:shuf(ST.slice()).slice(0,Math.min(CFG.n||4,ST.length)),DONE=[];let NEXT=0;
if(PST){const I=document.getElementById('intro');I.querySelector('.kick').textContent='Práctica de una estación · '+PST.tema;I.querySelector('h1').textContent=PST.n;
 I.querySelector('p').innerHTML=`<b>${PST.p}.</b> ${PST.task}<br><br>Tu paciente te espera en el <b>consultorio 1</b>. Examínalo tocando los <b style="color:var(--gold)">puntos de luz</b> y responde la hoja de la estación (Q).`;
 $('go').textContent='Comenzar esta estación';const a=document.createElement('a');a.className='btn ghost';a.href='ecoe.html';a.textContent='🎲 Mejor un ECOE al azar';a.style.textDecoration='none';a.onclick=()=>{location.href='ecoe.html';location.reload()};$('go').parentNode.appendChild(a)}
/* letrero de la entrada y cartel de cada puerta */
function signTex(t1,t2,col){return tex(512,160,(x,w,h)=>{x.fillStyle='#0c0f22';x.fillRect(0,0,w,h);x.strokeStyle=col;x.lineWidth=6;x.strokeRect(5,5,w-10,h-10);x.fillStyle=col;x.font='800 54px Manrope,sans-serif';x.textAlign='center';x.fillText(t1,w/2,72);x.fillStyle='#e8ebff';x.font='600 34px Manrope,sans-serif';x.fillText(t2,w/2,124)})}
const SIGNS=[];
/* --- puertas --- */
const DOORS=[];const doorM=M(0xe9eef8,{roughness:.5}),doorFr=M(0x3a4166,{roughness:.6}),glassM=new THREE.MeshStandardMaterial({color:0x9fd8ff,transparent:true,opacity:.35,roughness:.1});
ROOMS.forEach((r,i)=>{const z=r.side*2,piv=new THREE.Group();piv.position.set(r.c-DW/2,0,z);S.add(piv);
 const pan=mesh(rbox(DW-.04,2.2,.08,.04),doorM,DW/2,1.1,0);piv.add(pan);const win=mesh(new THREE.PlaneGeometry(.5,.7),glassM,DW/2,1.55,r.side*.045,false);win.rotation.y=r.side>0?Math.PI:0;piv.add(win);
 const hd=mesh(new THREE.CylinderGeometry(.025,.025,.22,10),M(0xc8ccd8,{metalness:.8,roughness:.3}),DW-.18,1.05,-r.side*.08);hd.rotation.x=Math.PI/2;piv.add(hd);
 const top=mesh(new THREE.BoxGeometry(DW+.2,WH-2.25,WT),doorFr,r.c,2.25+(WH-2.25)/2,z);S.add(top);WALLS.push(top);
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.53),new THREE.MeshBasicMaterial({map:signTex('Consultorio '+(i+1),'','#e9b949')}));sg.position.set(r.c,2.62,z-r.side*.12);sg.rotation.y=r.side>0?Math.PI:0;S.add(sg);SIGNS.push(sg);
 DOORS.push({piv,pan,r,a:0,open:false,x:r.c,z,i})});
const entrySign=new THREE.Mesh(new THREE.PlaneGeometry(4,1.25),new THREE.MeshBasicMaterial({map:signTex('ECOE',QUEUE.length+' estaciones · casos al azar →','#9b7bff')}));entrySign.position.set(-9.88,2,0);entrySign.rotation.y=Math.PI/2;S.add(entrySign);

/* --- muebles y pacientes --- */
const HOT=[];const hotGeo=new THREE.SphereGeometry(.045,16,12),hotM=new THREE.MeshBasicMaterial({color:0xe9b949}),ringGeo=new THREE.RingGeometry(.065,.085,32),ringM=new THREE.MeshBasicMaterial({color:0xe9b949,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false});
const bedM=M(0xf2f5fb,{roughness:.6}),metal=M(0xb8c0d0,{metalness:.7,roughness:.35}),sheetM=M(0xe6ecf7,{roughness:.9});
function capsule(r,l,m,x,y,z){return mesh(new THREE.CapsuleGeometry(r,l,6,14),m,x,y,z)}
/* cama articulada: respaldo a REC rad alrededor de PIV (cintura); el paciente se reclina igual (pedido de Piero: «como la foto») */
const REC=.5,PIV=[-.05,.65];
function recl(p){if(p[0]>=PIV[0])return p;const dx=p[0]-PIV[0],dy=p[1]-PIV[1],c=Math.cos(REC),sn=Math.sin(REC);return[PIV[0]+dx*c+dy*sn,PIV[1]-dx*sn+dy*c,p[2]]}
function makePatient(st){const g0=new THREE.Group(),up=new THREE.Group(),skin=M(st.skin,{roughness:.65}),gown=M(st.gown,{roughness:.85}),hair=M(st.hair,{roughness:.9});
 up.position.set(PIV[0],PIV[1],0);up.rotation.z=-REC;g0.add(up);
 // las partes con x < cintura van al grupo que se reclina
 const g={add(o){if(o.position.x<PIV[0]-.02){o.position.x-=PIV[0];o.position.y-=PIV[1];up.add(o)}else g0.add(o)}};
 const Y=.72;const tor=capsule(.2,.62,gown,-.25,Y,0);tor.rotation.z=Math.PI/2;tor.scale.set(1,1,.75);g.add(tor);
 if(st.preg){const b=mesh(new THREE.SphereGeometry(.24,24,18),gown,.02,Y+.1,0);b.scale.set(1,.85,.9);g.add(b)}
 const pel=capsule(.18,.2,gown,.12,Y-.02,0);pel.rotation.z=Math.PI/2;pel.scale.set(1,1,.8);g.add(pel);
 const nk=capsule(.06,.08,skin,-.66,Y+.02,0);nk.rotation.z=Math.PI/2;g.add(nk);
 const hd=mesh(new THREE.SphereGeometry(.13,24,18),skin,-.84,Y+.06,0);hd.scale.set(1.05,1,.92);g.add(hd);
 const hr=mesh(new THREE.SphereGeometry(.135,24,18,0,Math.PI*2,0,Math.PI*.55),hair,-.86,Y+.06,0);hr.rotation.z=Math.PI/2;g.add(hr);
 for(const s of [-1,1]){const e=mesh(new THREE.SphereGeometry(.016,8,6),M(0x1a1a22),-.8,Y+.17,s*.045);g.add(e)}
 const ns=mesh(new THREE.SphereGeometry(.022,8,6),skin,-.77,Y+.19,0);g.add(ns);
 for(const s of [-1,1]){const ua=capsule(.055,.26,gown,-.42,Y-.02,s*.29);ua.rotation.z=Math.PI/2;g.add(ua);const fa=capsule(.045,.24,skin,-.1,Y-.04,s*.31);fa.rotation.z=Math.PI/2;g.add(fa);
  const hn=mesh(new THREE.SphereGeometry(.05,12,10),skin,.1,Y-.04,s*.31);hn.scale.set(1.3,.6,.9);g.add(hn);
  const th=capsule(.085,.36,sheetM,.48,Y-.03,s*.1);th.rotation.z=Math.PI/2;g.add(th);const sh=capsule(.065,.36,sheetM,.92,Y-.05,s*.1);sh.rotation.z=Math.PI/2;g.add(sh);
  const ft=capsule(.055,.1,sheetM,1.16,Y+.0,s*.1);g.add(ft)}
 const A={cabeza:[-.86,Y+.2,0],ojos:[-.8,Y+.2,0],boca:[-.74,Y+.13,0],cuello:[-.64,Y+.1,0],torax:[-.4,Y+.2,0],toraxD:[-.3,Y+.15,.14],toraxI:[-.3,Y+.15,-.14],abdomen:[0,Y+(st.preg?.32:.16),0],fid:[.14,Y+.13,.13],fii:[.14,Y+.13,-.13],brazo:[-.05,Y+.02,.36],pierna:[.7,Y+.06,.1],piel:[.95,Y+.03,-.1],hcd:[-.13,Y+.15,.13],epi:[-.17,Y+.17,0],flanco:[-.02,Y+.08,.22],flancoI:[-.02,Y+.08,-.22],mano:[.2,Y+.04,.36],pies:[1.1,Y+.08,0]};
 for(const k in A)A[k]=recl(A[k]);
 return{g:g0,A}}
function addHot(r,pos,h,hi){const m=new THREE.Mesh(hotGeo,hotM);m.position.copy(pos);S.add(m);const rg=new THREE.Mesh(ringGeo,ringM.clone());rg.position.copy(pos);S.add(rg);
 const o={m,rg,pos:pos.clone(),h,r,hi,done:false};m.userData.hot=o;HOT.push(o);return o}
function buildBed(bed,s){const blue=M(0x5b7fa6,{roughness:.55}),dark=M(0x3a3f4c,{roughness:.6}),hx=PIV[0];
 // base, patas y ruedas
 bed.add(mesh(rbox(2.25,.07,.78,.03),bedM,.08,.42,0));
 for(const a of [-.86,1.0])for(const b of [-.32,.32]){bed.add(mesh(new THREE.CylinderGeometry(.028,.028,.3,10),metal,a,.25,b));const w=mesh(new THREE.CylinderGeometry(.055,.055,.04,16),dark,a,.065,b);w.rotation.x=Math.PI/2;bed.add(w)}
 bed.add(mesh(rbox(1.5,.06,.12,.03),metal,0,.17,0));
 // colchón: parte de los pies plana y respaldo levantado
 bed.add(mesh(rbox(1.24-hx,.14,.82,.06),sheetM,(1.24+hx)/2,.58,0));
 const hp=new THREE.Group();hp.position.set(hx,.58,0);hp.rotation.z=-REC;bed.add(hp);
 hp.add(mesh(rbox(.95,.14,.82,.06),sheetM,-.475,0,0));hp.add(mesh(rbox(.36,.1,.6,.05),M(0xf6f8fc,{roughness:.95}),-.75,.12,0));
 hp.add(mesh(rbox(.95,.05,.78,.02),bedM,-.475,-.095,0));
 // cabecera y piecera
 bed.add(mesh(rbox(.06,.6,.86,.04),bedM,-1.03,.76,0));bed.add(mesh(rbox(.065,.36,.7,.03),blue,-1.03,.8,0));
 bed.add(mesh(rbox(.06,.42,.86,.04),bedM,1.27,.66,0));bed.add(mesh(rbox(.065,.22,.7,.03),blue,1.27,.69,0));
 // barandas laterales (marco blanco y panel azul), arriba en los dos lados
 for(const z of [-.44,.44]){for(const [x0,L,y0] of [[-.6,.62,.84],[.5,.7,.78]]){const fr=mesh(rbox(L,.24,.03,.05),bedM,x0,y0,z);bed.add(fr);const pn=mesh(rbox(L-.08,.14,.034,.03),blue,x0,y0,z);bed.add(pn);
   for(const a of [-L/2+.05,L/2-.05])bed.add(mesh(new THREE.CylinderGeometry(.012,.012,.2,8),metal,x0+a,y0-.17,z))}}
 // soporte de suero con bolsa
 const ivx=-1.12,ivz=s*.5;bed.add(mesh(new THREE.CylinderGeometry(.013,.013,1.9,8),metal,ivx,.95,ivz));bed.add(mesh(new THREE.CylinderGeometry(.16,.16,.02,12),metal,ivx,.02,ivz));
 bed.add(mesh(new THREE.TorusGeometry(.06,.006,6,16),metal,ivx,1.9,ivz));const bag=mesh(rbox(.13,.22,.04,.03),new THREE.MeshStandardMaterial({color:0xdfefff,transparent:true,opacity:.6,roughness:.2}),ivx,1.72,ivz);bed.add(bag);
 // panel de cabecera en la pared: tomas de oxígeno (verde), vacío (amarillo), aire, llamado y lámpara
 const pw=new THREE.Group();pw.position.set(-1.22,0,0);bed.add(pw);pw.add(mesh(rbox(.05,.34,1.5,.03),M(0xe9edf3,{roughness:.5}),0,1.42,0));
 [[0x2fa35a,-.42],[0xf0c419,-.27],[0x1c1c22,-.12],[0xd7263d,.42]].forEach(([c,z])=>{pw.add(mesh(new THREE.CylinderGeometry(.03,.03,.04,14),M(c,{roughness:.4}),.04,1.42,z).rotateZ(Math.PI/2))});
 pw.add(mesh(rbox(.04,.08,.06,.01),M(0xf4f4f4),.04,1.42,.24));const lamp=mesh(rbox(.06,.05,1.1,.02),new THREE.MeshStandardMaterial({color:0xfff6e0,emissive:0xfff1cc,emissiveIntensity:.8}),.03,1.66,0);pw.add(lamp);
 // timbre de llamado sobre la cama
 const cb=mesh(rbox(.05,.12,.03,.01),M(0xe8e8e8),-.3,.7,s*.3);bed.add(cb)}
const MON=[];
function monTex(){const c=document.createElement('canvas');c.width=320;c.height=200;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return{c,x:c.getContext('2d'),t}}
ROOMS.forEach((r,i)=>{const s=r.side,bz=r.zc+s*.9;
 // camilla
 const bed=new THREE.Group();bed.position.set(r.c,0,bz);S.add(bed);
 buildBed(bed,s);
 // mesa de noche con pañuelos y vaso
 const tb=new THREE.Group();tb.position.set(r.c-.55,0,bz+s*.95);S.add(tb);tb.add(mesh(rbox(.46,.62,.46,.04),bedM,0,.31,0));tb.add(mesh(rbox(.52,.04,.52,.02),M(0xd9cbb4,{roughness:.6}),0,.64,0));
 tb.add(mesh(new THREE.BoxGeometry(.4,.008,.002),M(0x9aa3b5),0,.45,.232));tb.add(mesh(rbox(.2,.1,.12,.02),M(0x8fc7e0,{roughness:.8}),-.06,.71,0));tb.add(mesh(new THREE.CylinderGeometry(.035,.03,.1,14),M(0xf0f0f0,{roughness:.4}),.13,.71,.06));
 COL.push({x:r.c-.55,z:bz+s*.95,hx:.28,hz:.28});
 // silla con las pertenencias del paciente (bolso; solo se ve si el caso trae `bolso`)
 const ch=new THREE.Group(),chx=r.c+.75,chz=bz+s*1.05;ch.position.set(chx,0,chz);ch.rotation.y=s>0?Math.PI:0;S.add(ch);const chm=M(0x6d7a8c,{roughness:.6});
 ch.add(mesh(rbox(.46,.06,.44,.03),chm,0,.46,0));ch.add(mesh(rbox(.46,.44,.05,.03),chm,0,.72,-.21));
 for(const a of [-.2,.2])for(const b of [-.18,.18])ch.add(mesh(new THREE.CylinderGeometry(.015,.015,.45,8),metal,a,.225,b));
 const bag=new THREE.Group();bag.position.set(0,.49,.02);ch.add(bag);const lea=M(0x2a2420,{roughness:.45,metalness:.08});
 bag.add(mesh(rbox(.34,.22,.14,.05),lea,0,.11,0));bag.add(mesh(rbox(.36,.03,.15,.015),M(0x3b322c,{roughness:.5}),0,.22,0));
 const hdl=mesh(new THREE.TorusGeometry(.08,.012,8,20,Math.PI),lea,0,.23,0);bag.add(hdl);bag.add(mesh(new THREE.BoxGeometry(.04,.025,.012),M(0xc9a14a,{metalness:.8,roughness:.3}),0,.19,.076));
 bag.visible=false;COL.push({x:chx,z:chz,hx:.26,hz:.26});
 COL.push({x:r.c+.08,z:bz,hx:1.2,hz:.45});
 // monitor en su pie
 const mz=bz-s*.75,mon=new THREE.Group();mon.position.set(r.c-1.35,0,mz);S.add(mon);mon.add(mesh(new THREE.CylinderGeometry(.03,.03,1.3,8),metal,0,.65,0));mon.add(mesh(new THREE.CylinderGeometry(.22,.22,.04,16),metal,0,.02,0));
 const mt=monTex();const scr=mesh(rbox(.62,.42,.06,.03),M(0x10131f),0,1.45,0);mon.add(scr);const face=new THREE.Mesh(new THREE.PlaneGeometry(.56,.35),new THREE.MeshBasicMaterial({map:mt.t}));face.position.set(0,1.45,.035);mon.add(face);
 mon.lookAt(r.c+.6,0,r.zc-s*2.6);r.mon={mt,st:null,ph:Math.random()*3};MON.push(r.mon);COL.push({x:r.c-1.35,z:mz,hx:.25,hz:.25});
 // mesa con papel y laptop
 const dx=r.c+2.6,dz=r.zc-s*1.6,desk=new THREE.Group();desk.position.set(dx,0,dz);S.add(desk);
 desk.add(mesh(rbox(1.4,.06,.7,.02),M(0x8f6f52,{roughness:.6}),0,.76,0));for(const a of [-.62,.62])for(const b of [-.28,.28])desk.add(mesh(new THREE.BoxGeometry(.05,.74,.05),metal,a,.37,b));
 const pap=mesh(new THREE.BoxGeometry(.3,.01,.4),M(0xffffff),-.2,.8,0);pap.rotation.y=.2;desk.add(pap);
 desk.add(mesh(new THREE.BoxGeometry(.4,.02,.28),M(0x2b2f40,{metalness:.5}),.35,.8,0));const lid=mesh(new THREE.BoxGeometry(.4,.26,.02),M(0x2b2f40,{metalness:.5}),.35,.93,-s*.13);desk.add(lid);
 COL.push({x:dx,z:dz,hx:.75,hz:.4});
 // negatoscopio (siempre en la pared; se enciende si el caso trae radiografía)
 const nega=new THREE.Group();nega.position.set(r.c-4.0,1.6,r.zc);nega.rotation.y=Math.PI/2;S.add(nega);nega.add(mesh(rbox(1,1.1,.06,.03),M(0xdde6f5),0,0,0));
 const im=new THREE.Mesh(new THREE.PlaneGeometry(.86,.96),new THREE.MeshBasicMaterial({color:0x9aa6c0}));im.position.z=.035;nega.add(im);
 Object.assign(r,{bed,mz,dx,dz,bag,bagP:new THREE.Vector3(chx,.92,chz),negaIm:im,patient:null,hots:[],st:null,state:null,num:0})});
const TEXC={};
function loadCase(r){if(r.patient){r.bed.remove(r.patient);r.patient=null}
 r.hots.forEach(h=>{S.remove(h.m);S.remove(h.rg);const k=HOT.indexOf(h);if(k>=0)HOT.splice(k,1)});r.hots=[];r.reload=false;
 const i=ROOMS.indexOf(r),sg=SIGNS[i];
 if(NEXT>=QUEUE.length){r.st=null;r.state=null;r.mon.st=null;r.negaIm.material.map=null;r.negaIm.material.color.set(0x9aa6c0);r.negaIm.material.needsUpdate=true;
  r.bag.visible=false;sg.material.map=signTex('Consultorio '+(i+1),'Sin más pacientes','#8a90b0');drawMonOff(r.mon);return}
 const st=QUEUE[NEXT++];r.st=st;r.num=NEXT;r.state={on:false,t:0,done:false,seen:{},ans:{},score:0,ord:{},ordOps:{}};r.mon.st=st;
 const P=makePatient(st);r.bed.add(P.g);r.patient=P.g;r.bed.updateMatrixWorld(true);
 r.bag.visible=st.hot.some(h=>h.a==='bolso');
 const ni=st.hot.find(h=>h.a==='nega'),m=r.negaIm.material;
 if(ni){const set=t=>{m.map=t;m.color.set(0xffffff);m.needsUpdate=true};if(TEXC[ni.img])set(TEXC[ni.img]);else new THREE.TextureLoader().load(ni.img,t=>{t.encoding=THREE.sRGBEncoding;TEXC[ni.img]=t;if(r.st===st)set(t)})}
 else{m.map=null;m.color.set(0x9aa6c0);m.needsUpdate=true}
 st.hot.forEach((h,hi)=>{let p;if(h.a==='monitor')p=new THREE.Vector3(r.c-1.35,1.82,r.mz);else if(h.a==='mesa')p=new THREE.Vector3(r.dx-.2,.95,r.dz);else if(h.a==='lap')p=new THREE.Vector3(r.dx+.35,1.12,r.dz);else if(h.a==='nega')p=new THREE.Vector3(r.c-3.85,2.25,r.zc);else if(h.a==='bolso')p=r.bagP.clone();else p=r.bed.localToWorld(new THREE.Vector3(...P.A[h.a]));r.hots.push(addHot(r,p,h,hi))});
 sg.material.map=signTex('Estación '+r.num+' de '+QUEUE.length,st.n,'#e9b949');sg.material.needsUpdate=true;drawMon(r.mon,0)}
function drawMonOff(m){const{x,c}=m.mt;x.fillStyle='#05070d';x.fillRect(0,0,c.width,c.height);m.mt.t.needsUpdate=true}

/* --- recepción y salida --- */
{const d=new THREE.Group();d.position.set(-6,0,-3);S.add(d);d.add(mesh(rbox(3,1.05,.8,.08),M(0x2a3150),0,.52,0));d.add(mesh(new THREE.BoxGeometry(3.05,.05,.85),new THREE.MeshBasicMaterial({color:0xe9b949}),0,1.06,0));COL.push({x:-6,z:-3,hx:1.55,hz:.45});
 const k=new THREE.Group();k.position.set(-3,0,3.4);S.add(k);k.add(mesh(rbox(.9,1.3,.5,.06),M(0x2a3150),0,.65,0));const kt=new THREE.Mesh(new THREE.PlaneGeometry(.7,.5),new THREE.MeshBasicMaterial({map:signTex('Terminar','Ver mi nota','#3fd17f')}));kt.position.set(0,1.2,.26);k.add(kt);COL.push({x:-3,z:3.4,hx:.5,hz:.3});
 addHot(null,new THREE.Vector3(-3,1.55,3.1),{n:'Terminar el ECOE y ver mi nota',fin:1},-1)}

/* --- personaje (original: médico con bata) --- */
function makeDoc(){const g=new THREE.Group(),coat=M(0xf4f6fb,{roughness:.75}),scrub=M(0x2e7d8c,{roughness:.8}),skin=M(0xc9946c,{roughness:.6}),hairM=M(0x1d150f),shoe=M(0x1b1e2b);
 const L={};for(const s of [-1,1]){const hip=new THREE.Group();hip.position.set(s*.11,.9,0);g.add(hip);hip.add(capsule(.075,.62,scrub,0,-.4,0));hip.add(mesh(rbox(.14,.08,.26,.03),shoe,0,-.86,.05));L[s>0?'lr':'ll']=hip}
 g.add(capsule(.23,.42,coat,0,1.24,0));const tail=mesh(new THREE.CylinderGeometry(.24,.29,.36,20,1,true),coat,0,.93,0);g.add(tail);
 g.add(mesh(new THREE.BoxGeometry(.08,.5,.02),scrub,0,1.3,.205));
 for(const s of [-1,1]){const sh=new THREE.Group();sh.position.set(s*.3,1.48,0);g.add(sh);sh.add(capsule(.065,.5,coat,0,-.3,0));sh.add(mesh(new THREE.SphereGeometry(.06,12,10),skin,0,-.62,0));L[s>0?'ar':'al']=sh}
 g.add(capsule(.06,.06,skin,0,1.62,0));const hd=mesh(new THREE.SphereGeometry(.16,24,18),skin,0,1.8,0);g.add(hd);
 const hr=mesh(new THREE.SphereGeometry(.168,24,18,0,Math.PI*2,0,Math.PI*.5),hairM,0,1.82,-.01);g.add(hr);
 for(const s of [-1,1])g.add(mesh(new THREE.SphereGeometry(.018,8,6),M(0x111),s*.055,1.82,.148));
 const st=mesh(new THREE.TorusGeometry(.13,.012,8,24,Math.PI*1.3),M(0x222634,{metalness:.4}),0,1.52,.1);st.rotation.set(Math.PI/2.3,0,Math.PI*.85);g.add(st);
 g.add(mesh(new THREE.CylinderGeometry(.03,.03,.015,12),metal,.06,1.33,.23));
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return{g,L}}
const DOC=makeDoc();S.add(DOC.g);
const PL={x:-7,z:0,y:0,vy:0,yaw:Math.PI/2,face:Math.PI/2,walk:0};DOC.g.position.set(PL.x,0,PL.z);
let camYaw=-Math.PI/2,camPitch=.32,camD=4.6,fpPitch=-.08;
const FP=()=>CFG.cam!=='3';
/* --- manos en primera persona (originales: mangas de bata, manos con dedos y estetoscopio) --- */
S.add(CAM);
const HANDS=new THREE.Group();CAM.add(HANDS);
function makeHand(side){const g=new THREE.Group(),skin=M(0xc9946c,{roughness:.55}),coat=M(0xf4f6fb,{roughness:.7}),cuff=M(0x2e7d8c,{roughness:.8});
 // manga de la bata (tubo que se afina) y puño del uniforme
 const sl=new THREE.Mesh(new THREE.CylinderGeometry(.052,.068,.42,24,1,true),coat);sl.rotation.x=Math.PI/2;sl.position.z=.24;g.add(sl);
 const cf=new THREE.Mesh(new THREE.TorusGeometry(.05,.012,10,24),cuff);cf.position.z=.03;g.add(cf);
 const wr=capsuleM(.034,.05,skin);wr.rotation.x=Math.PI/2;wr.position.z=-.005;g.add(wr);
 // palma redondeada
 const pa=new THREE.Mesh(new THREE.SphereGeometry(.05,24,18),skin);pa.scale.set(1,.42,1.05);pa.position.set(0,0,-.07);g.add(pa);
 // 4 dedos de 3 falanges suaves, un poco flexionados
 for(let f=0;f<4;f++){let par=new THREE.Group();par.position.set((f-1.5)*.021*side,.002,-.115);par.rotation.x=-.25-f*.05;g.add(par);
  let len=[.032,.036,.034,.027][f];for(let k=0;k<3;k++){const ph=capsuleM(.0095-k*.0012,len*(1-k*.2),skin);ph.rotation.x=Math.PI/2;ph.position.z=-len*(1-k*.2)/2;par.add(ph);
   const nx=new THREE.Group();nx.position.z=-len*(1-k*.2)-.006;nx.rotation.x=-.28;par.add(nx);par=nx}}
 // pulgar
 let th=new THREE.Group();th.position.set(.045*side,-.005,-.055);th.rotation.set(-.2,.7*side,-.5*side);g.add(th);
 for(let k=0;k<2;k++){const ph=capsuleM(.0115-k*.0015,.026,skin);ph.rotation.x=Math.PI/2;ph.position.z=-.016;th.add(ph);const nx=new THREE.Group();nx.position.z=-.034;nx.rotation.x=-.3;th.add(nx);th=nx}
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.renderOrder=10}});return g}
function capsuleM(r,l,m){return new THREE.Mesh(new THREE.CapsuleGeometry(r,l,6,16),m)}
const HR=makeHand(1),HL=makeHand(-1);HANDS.add(HR,HL);
// estetoscopio en la mano derecha: campana metálica y tubo
{const met=M(0xd5dae6,{metalness:.85,roughness:.25}),tube=M(0x1d2130,{roughness:.5});
 const bell=new THREE.Mesh(new THREE.CylinderGeometry(.026,.03,.014,32),met);bell.position.set(-.008,-.004,-.165);bell.rotation.x=1.15;HR.add(bell);
 const dia=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,.003,32),M(0x30364a,{roughness:.3}));dia.position.set(-.008,-.011,-.169);dia.rotation.x=1.15;HR.add(dia);
 const cv2=new THREE.CatmullRomCurve3([new THREE.Vector3(-.008,.01,-.16),new THREE.Vector3(.04,-.03,-.06),new THREE.Vector3(.05,-.06,.03),new THREE.Vector3(.02,-.12,.12),new THREE.Vector3(-.03,-.2,.25)]);
 HR.add(new THREE.Mesh(new THREE.TubeGeometry(cv2,32,.006,10,false),tube))}
HANDS.scale.setScalar(.82);HR.position.set(.25,-.25,-.47);HR.rotation.set(.32,-.22,.42);HL.position.set(-.27,-.27,-.5);HL.rotation.set(.28,.2,-.5);
const HRB=HR.position.clone(),HLB=HL.position.clone(),HRR=HR.rotation.clone();let reachT=0,reachTgt=null;
function handsUpdate(dt,t,moving){HANDS.visible=FP();if(!FP())return;
 const b=moving?Math.sin(PL.walk)*.012:Math.sin(t*1.6)*.003,b2=moving?Math.abs(Math.cos(PL.walk))*.01:0;
 reachT=Math.max(0,reachT-dt*1.4);const k=Math.sin(Math.min(1,reachT)*Math.PI);
 HR.position.set(HRB.x+b-k*.13,HRB.y+b2+k*.1,HRB.z-k*.16);HR.rotation.set(HRR.x+k*.5,HRR.y+k*.25,HRR.z);
 HL.position.set(HLB.x-b,HLB.y+b2*.8,HLB.z)}

/* --- controles --- */
const K={};let paused=true;
addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA'||e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();K[k]=true;
 if(k==='escape'){if($('zoom').style.display==='flex')zoomClose();else if($('panel').style.display==='flex')closePanel();else toggleMenu()}
 if(paused)return;if(k==='e')interact();if(k==='v'){CFG.cam=FP()?'3':'1';saveCfg();toast(FP()?'Primera persona':'Tercera persona')}if(k==='q')openAnswers();if(k==='m'){CFG.map=!CFG.map;saveCfg();$('mini').style.display=CFG.map?'':'none'}
 if(k===' '&&PL.y<=0.001){PL.vy=4.2;e.preventDefault()}
 if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault()});
addEventListener('keyup',e=>{K[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{for(const k in K)K[k]=false});
let drag=null;
cv.addEventListener('pointerdown',e=>{if(paused)return;cv.focus();drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
 camYaw-=dx*.005*CFG.sens;if(FP())fpPitch=Math.max(-1.2,Math.min(1.2,fpPitch-(CFG.inv?-1:1)*dy*.004*CFG.sens));else camPitch=Math.max(-.1,Math.min(1.25,camPitch+(CFG.inv?-1:1)*dy*.004*CFG.sens))});
cv.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;if(d.moved<8)clickPick(e.clientX,e.clientY)});
cv.addEventListener('wheel',e=>{if(FP())return;camD=Math.max(1.8,Math.min(9,camD+e.deltaY*.004));e.preventDefault()},{passive:false});
/* joystick táctil */
const JOY={x:0,y:0,id:null};const joy=$('joy'),knob=joy.firstElementChild;
if(matchMedia('(pointer:coarse)').matches){joy.style.display='block'}
joy.addEventListener('pointerdown',e=>{JOY.id=e.pointerId;joy.setPointerCapture(e.pointerId);moveJoy(e)});
joy.addEventListener('pointermove',e=>{if(JOY.id===e.pointerId)moveJoy(e)});
const endJoy=()=>{JOY.id=null;JOY.x=JOY.y=0;knob.style.transform=''};joy.addEventListener('pointerup',endJoy);joy.addEventListener('pointercancel',endJoy);
function moveJoy(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const L=Math.hypot(dx,dy),m=r.width/2-20;if(L>m){dx*=m/L;dy*=m/L}JOY.x=dx/m;JOY.y=dy/m;knob.style.transform=`translate(${dx}px,${dy}px)`}
$('act').onclick=()=>interact();$('ansb').onclick=()=>openAnswers();

/* --- colisiones --- */
const PR=.32;
function collide(x,z){for(const b of COL){const cx=Math.max(b.x-b.hx,Math.min(x,b.x+b.hx)),cz=Math.max(b.z-b.hz,Math.min(z,b.z+b.hz)),dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);
  if(d<PR){if(d>1e-5){x=cx+dx/d*PR;z=cz+dz/d*PR}else{x+=PR}}}
 for(const D of DOORS){if(D.a<.5){const hz=.08,hx=DW/2;const cx=Math.max(D.x-hx,Math.min(x,D.x+hx)),cz=Math.max(D.z-hz,Math.min(z,D.z+hz)),dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d<PR&&d>1e-5){x=cx+dx/d*PR;z=cz+dz/d*PR}}}
 return[x,z]}

/* --- interacción --- */
let NEAR=null;const ray=new THREE.Raycaster(),v2=new THREE.Vector2();
function roomAt(x,z){return ROOMS.find(r=>x>r.minx&&x<r.maxx&&z>r.minz&&z<r.maxz)}
const vDir=new THREE.Vector3(),vTo=new THREE.Vector3();
function findNear(){let best=null,bd=1e9;
 if(FP()){CAM.getWorldDirection(vDir);for(const h of HOT){vTo.copy(h.pos).sub(CAM.position);const d=vTo.length();if(d>2.3)continue;const ang=vDir.angleTo(vTo.normalize());if(ang<.32){const sc=ang*4+d*.3;if(sc<bd){bd=sc;best={k:'hot',o:h,t:h.h.n}}}}
  if(!best)for(const h of HOT){const d=Math.hypot(h.pos.x-PL.x,h.pos.z-PL.z);if(d<1.1&&d+2<bd){bd=d+2;best={k:'hot',o:h,t:h.h.n}}}}
 else for(const h of HOT){const d=Math.hypot(h.pos.x-PL.x,h.pos.z-PL.z);if(d<1.7&&d<bd){bd=d;best={k:'hot',o:h,t:h.h.n}}}
 for(const D of DOORS){const d=Math.hypot(D.x-PL.x,D.z-PL.z);if(d<1.8&&d+.35<bd){bd=d+.35;best={k:'door',o:D,t:D.open?'Cerrar la puerta':'Abrir la puerta'}}}
 return best}
function interact(){if(!NEAR)return;if(NEAR.k==='door')toggleDoor(NEAR.o);else openHot(NEAR.o)}
function toggleDoor(D){D.open=!D.open;beep(D.open?320:240,.18,.05,'triangle')}
function clickPick(cx,cy){v2.set(cx/innerWidth*2-1,-cy/innerHeight*2+1);ray.setFromCamera(v2,CAM);
 const hs=ray.intersectObjects(HOT.map(h=>h.m).concat(DOORS.map(d=>d.pan)),false);
 for(const it of hs){const h=it.object.userData.hot;if(h){if(Math.hypot(h.pos.x-PL.x,h.pos.z-PL.z)<3.2){openHot(h);return}else{toast('Acércate más para examinar');return}}
  const D=DOORS.find(d=>d.pan===it.object);if(D&&Math.hypot(D.x-PL.x,D.z-PL.z)<3.2){toggleDoor(D);return}}}
function toast(t){const d=$('toast');d.textContent=t;d.hidden=false;clearTimeout(d._t);d._t=setTimeout(()=>d.hidden=true,1800)}

/* --- estaciones: tiempo, hallazgos y preguntas --- */
let CUR=null;
function enterRoom(r){if(CUR===r)return;CUR=r;
 if(!r||!r.st){$('task').style.display='none';$('stn').textContent=r?'Consultorio vacío':(PL.x<0?'Recepción':'Pasillo');$('ansb').style.display='none';return}
 const s=r.state;$('stn').textContent=`${r.num}. ${r.st.n}`;$('ansb').style.display='';
 if(!s.on&&!s.done){s.on=true;s.t=CFG.t*60;const t=$('task');t.innerHTML=`<div class="kick">Estación ${r.num} de ${QUEUE.length} · ${r.st.tema}</div><b>${r.st.p}</b><p>${r.st.task}</p><p class="esq">Toca los puntos dorados para examinar y pulsa «Responder» (Q) cuando estés listo.</p>`;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',7000);beep(660,.25,.05)}}
function fmt(t){t=Math.max(0,Math.ceil(t));return`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`}
function openPanel(k,t,html){$('pk').textContent=k;$('pt').textContent=t;$('pb').innerHTML=html;$('panel').style.display='flex';$('pb').scrollTop=0}
function closePanel(){$('panel').style.display='none';if(AUD)AUD.pause();cv.focus()}
$('px').onclick=closePanel;
function openHot(h){reachT=1;if(h.h.fin){finish();return}const r=h.r,s=r.state;if(!s)return;
 if(h.h.ord&&!s.ord[h.hi]&&!s.done){openOrder(h);return}
 if(!s.done){s.seen[h.hi]=1;h.done=true;h.m.material=new THREE.MeshBasicMaterial({color:0x3fd17f});h.rg.material.color.set(0x3fd17f)}
 const x=h.h;openPanel(`Estación ${r.num} · ${r.st.p}`,x.n,`${x.pert?'<span class="pertag">Pertenencias</span>':''}<div class="find${x.pert?' pert':''}">${x.txt}</div>${x.snd?`<button class="btn ghost" id="psnd">▶ Escuchar (grabación real)</button>`:''}${x.ecg?'<div class="zwrap"><button class="zbtn" data-z="ecg">⤢ Agrandar</button><canvas class="ecgc" id="pecg"></canvas></div><p class="esq">Trazado esquemático generado con código.</p>':''}${x.img?`<div class="zwrap"><button class="zbtn" data-z="img">⤢ Agrandar</button><img class="rximg" id="pimg" src="${x.img}" alt="${esc(x.n)}"></div><p class="esq">Imagen real · fuente y licencia en Ajustes → Créditos</p>`:''}${x.lab?`<div class="zwrap"><button class="zbtn" data-z="lab">⤢ Agrandar</button>${labSheet(r,x,s.ord[h.hi])}</div><p class="esq">Hoja de resultados de un paciente ficticio; valores de referencia orientativos.</p>`:''}${x.foto?`<div class="zwrap"><button class="zbtn" data-z="foto">⤢ Agrandar</button><img class="rximg" id="pfoto" src="${x.foto.src}" alt="${esc(x.foto.t||x.n)}"></div><p class="esq">${x.foto.t?esc(x.foto.t)+' · ':''}Foto real · fuente y licencia en Ajustes → Créditos</p>`:''}
  <div class="row"><button class="btn" id="pans">📝 Responder la estación</button><button class="btn ghost" id="pcl">Seguir examinando</button></div>`);
 if(x.snd)$('psnd').onclick=()=>playSnd(x.snd);if(x.ecg){const E=ECGS.find(e=>e.id===x.ecg);if(E){drawECG($('pecg'),E);const z=()=>zoomOpen(x.n,'ecg',E);$('pecg').onclick=z;$('pb').querySelector('[data-z=ecg]').onclick=z}}
 if(x.img){const z=()=>zoomOpen(x.n,'img',x.img);$('pimg').onclick=z;$('pb').querySelector('[data-z=img]').onclick=z}
 if(x.lab){const z=()=>zoomOpen(x.n,'html',$('pb').querySelector('.lsheet'));$('pb').querySelector('.lsheet').onclick=z;$('pb').querySelector('[data-z=lab]').onclick=z}
 if(x.foto){const z=()=>zoomOpen(x.foto.t||x.n,'img',x.foto.src);$('pfoto').onclick=z;$('pb').querySelector('[data-z=foto]').onclick=z}
 $('pans').onclick=openAnswers;$('pcl').onclick=closePanel;beep(880,.12,.04)}
/* --- orden de laboratorio y hoja de resultados (papel) --- */
function openOrder(h){const r=h.r,s=r.state,x=h.h,ops=s.ordOps[h.hi]||(s.ordOps[h.hi]=shuf([...x.ord.ok,...x.ord.no]));
 openPanel(`Estación ${r.num} · ${r.st.p}`,'Orden de laboratorio',`<div class="lorder"><div class="lohd"><b>ORDEN DE EXÁMENES AUXILIARES</b><span>Hospital Atlas · paciente ficticio</span></div>
  <div class="lopt"><span>Paciente: <b>${esc(r.st.p)}</b></span><span>Servicio: Emergencia</span></div>
  <p class="esq" style="margin:8px 0">Marca solo lo que pedirías ahora para este paciente. Pedir de más también resta.</p>
  <div class="lochk">${ops.map((o,i)=>`<label><input type="checkbox" data-o="${i}"><span>${esc(o)}</span></label>`).join('')}</div>
  <div class="lofirma">Firma y sello del médico: <i>_______________</i></div></div>
  <div class="row"><button class="btn" id="pord">✍️ Firmar y enviar la orden</button><button class="btn ghost" id="pcl">Cancelar</button></div>`);
 $('pcl').onclick=closePanel;
 $('pord').onclick=()=>{const pick=[...$('pb').querySelectorAll('input:checked')].map(c=>ops[+c.dataset.o]);if(!pick.length){toast('Marca al menos un examen');return}
  const hit=pick.filter(o=>x.ord.ok.includes(o)).length,bad=pick.length-hit,p=Math.max(0,Math.min(1,hit/x.ord.ok.length-.5*bad/Math.max(1,x.ord.no.length)));
  s.ord[h.hi]={p,pick};beep(660,.15,.05);openHot(h)}}
function labSheet(r,x,o){const flag=f=>f==='A'?'<b class="lfa">↑ A</b>':f==='B'?'<b class="lfb">↓ B</b>':f==='!'?'<b class="lfa">!</b>':'';
 const sec=x.lab.map(L=>`<tr class="lsec"><td colspan="5">${esc(L.t)}${L.m?` <small>· muestra: ${esc(L.m)}</small>`:''}</td></tr>`+L.f.map(f=>`<tr class="${f[4]?'lout':''}"><td>${f[0]}</td><td class="lv">${f[1]}</td><td>${f[2]||''}</td><td>${f[3]||''}</td><td>${flag(f[4])}</td></tr>`).join('')).join('');
 let extra='';if(o){const no=o.pick.filter(p=>!x.ord.ok.includes(p)),miss=x.ord.ok.filter(p=>!o.pick.includes(p));
  extra=`<div class="lnote"><b>Tu orden:</b> ${Math.round(o.p*100)} % adecuada.${miss.length?` <br>Te faltó pedir: <i>${miss.map(esc).join(', ')}</i> (el evaluador te entrega sus resultados igual).`:''}${no.length?` <br>No aportaban ahora: <i>${no.map(esc).join(', ')}</i>${x.ord.why?` — ${esc(x.ord.why)}`:''}.`:''}</div>`}
 return`<div class="lsheet"><div class="lhd"><div><b>LABORATORIO CLÍNICO</b><span>Hospital Atlas · documento docente</span></div><div class="lno">N.° ${String(1000+r.num*137+x.n.length).padStart(6,'0')}</div></div>
  <div class="lpt"><span>Paciente: <b>${esc(r.st.p)}</b></span><span>Procedencia: Emergencia</span><span>Fecha: hoy · ${x.hora||'08:40'}</span></div>
  <table><thead><tr><th>Examen</th><th>Resultado</th><th>Unidad</th><th>Valor de referencia</th><th></th></tr></thead><tbody>${sec}</tbody></table>
  ${x.obs?`<div class="lobs"><b>Observaciones:</b> ${x.obs}</div>`:''}<div class="lsig"><span>A: alto · B: bajo</span><span>Tecnólogo médico responsable</span></div></div>${extra}`}
function grade(q,v){if(q.t==='c')return v?1:0;if(q.t==='n'){const n=parseFloat(String(v).replace(',','.'));return Math.abs(n-q.ans)<=q.tol?1:0}
 const t=norm(v||'');return q.kw.filter(g=>g.some(w=>t.includes(norm(w)))).length/q.kw.length}
function openAnswers(){const r=CUR;if(!r||!r.st){toast('Entra a un consultorio con paciente para responder');return}const s=r.state,st=r.st;
 if(!s.opts)s.opts=st.q.map(q=>q.t==='c'?shuf(q.o.map((t,i)=>({t,ok:!i}))):null);
 openPanel(`Estación ${r.num} · ${st.tema}`,'Hoja de respuestas',st.q.map((q,i)=>{const a=s.ans[i];return`<div class="q" data-i="${i}"><div class="tag">${q.t==='c'?'Pregunta cerrada':q.t==='n'?'Cálculo':'Pregunta abierta'}</div><h4>${i+1}. ${q.q}</h4>
  ${q.t==='c'?`<div class="opts">${s.opts[i].map((o,j)=>`<button data-j="${j}" class="${a!=null?(o.ok?'ok':a.j===j?'bad':''):''}" ${a!=null||s.done?'disabled':''}>${o.t}</button>`).join('')}</div>`:
   q.t==='n'?`<input type="number" step="any" inputmode="decimal" id="qn${i}" ${a!=null||s.done?'disabled':''} value="${a!=null?esc(a.v):''}"><div class="row" style="margin-top:8px">${a!=null||s.done?'':`<button class="btn ghost" data-send="${i}">Enviar</button>`}</div>`:
   `<textarea id="qa${i}" placeholder="Escribe tu respuesta como la dirías al evaluador…" ${a!=null||s.done?'disabled':''}>${a!=null?esc(a.v):''}</textarea><div class="row" style="margin-top:8px">${a!=null||s.done?'':`<button class="btn ghost" data-send="${i}">Enviar</button>`}</div>`}
  ${a!=null?`<div class="res ${a.p>=.99?'n':a.p>0?'':'p'}"><b>${a.p>=.99?'Correcto':a.p>0?`Parcial (${Math.round(a.p*100)} %)`:'Incorrecto'}</b> ${q.t==='a'?'<br><b>Respuesta modelo:</b> '+q.m:q.x}</div>`:''}</div>`}).join('')+
  `<div class="row"><span class="esq">Examinados: ${Object.keys(s.seen).length}/${st.hot.length} · Tiempo: ${s.done?'estación cerrada':CFG.t?fmt(s.t):'sin límite'}</span></div>`);
 const B=$('pb');B.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{const i=+b.closest('.q').dataset.i,j=+b.dataset.j;s.ans[i]={j,p:grade(st.q[i],s.opts[i][j].ok)};beep(s.ans[i].p?880:200,.2,.05);checkDone(r);openAnswers()});
 B.querySelectorAll('[data-send]').forEach(b=>b.onclick=()=>{const i=+b.dataset.send,q=st.q[i],el=$((q.t==='n'?'qn':'qa')+i),v=el.value.trim();if(!v){toast('Escribe tu respuesta');return}s.ans[i]={v,p:grade(q,v)};beep(s.ans[i].p>.5?880:300,.2,.05);checkDone(r);openAnswers()})}
function stScore(r){const s=r.state,st=r.st,keys=st.hot.map((h,i)=>h.key?i:-1).filter(i=>i>=0),oi=st.hot.map((h,i)=>h.ord?i:-1).filter(i=>i>=0),ex0=keys.filter(i=>s.seen[i]).length/keys.length,ex=oi.length?(ex0+oi.reduce((a,i)=>a+(s.ord[i]?s.ord[i].p:0),0)/oi.length)/2:ex0,qs=st.q.reduce((a,_,i)=>a+(s.ans[i]?s.ans[i].p:0),0)/st.q.length;return .3*ex+.7*qs}
function checkDone(r,timeout){const s=r.state;if(!s||s.done)return;if(timeout||r.st.q.every((_,i)=>s.ans[i])){s.done=true;s.on=false;s.score=stScore(r);DONE.push({st:r.st,score:s.score});
  const sg=SIGNS[ROOMS.indexOf(r)];sg.material.map=signTex('Estación '+r.num,`Listo · ${(s.score*20).toFixed(1)}/20`,s.score>=.55?'#3fd17f':'#ff5a7a');sg.material.needsUpdate=true;r.reload=true;
  const quedan=QUEUE.length-DONE.length;
  toast((timeout?'¡Tiempo! Estación cerrada':'Estación completada')+(quedan?(NEXT<QUEUE.length?' · sal y vuelve: entrará otro paciente':' · te falta la del otro consultorio'):''));
  beep(timeout?220:990,.4,.06);if(window.atlasSfx&&CFG.snd)atlasSfx(s.score>=.55?'ok':'mal');
  $('prog').textContent=DONE.length+'/'+QUEUE.length;if(!quedan)setTimeout(finish,900)}}
function finish(){ROOMS.forEach(r=>{if(r.state&&!r.state.done&&Object.keys(r.state.ans).length)checkDone(r,true)});
 const nota=DONE.reduce((a,d)=>a+d.score,0)/QUEUE.length*20,st=nota>=18?3:nota>=14?2:nota>=11?1:0;
 if(!PST){if(st>(PT.best.cl_ecoe||0))PT.best.cl_ecoe=st;if(nota>(PT.best.cl_ecoe_nota||0))PT.best.cl_ecoe_nota=+nota.toFixed(1)}else{const k='cl_ecoe_'+PST.id;if(nota>(PT.best[k]||0))PT.best[k]=+nota.toFixed(1)}const xp=Math.round(nota*(PST?1:2));savePT();award(xp);
 $('resb').innerHTML=`<div class="kick">${PST?'Resultado de la estación':'Resultado del ECOE'}</div><div class="nota">${nota.toFixed(1)}<small style="font-size:22px;color:var(--mute)"> / 20</small></div><p style="font-size:24px;color:var(--gold);margin:6px 0">${'★'.repeat(st)}${'☆'.repeat(3-st)}</p>
  <p>${nota>=14?'¡Aprobado con solidez!':nota>=11?'Aprobado: repasa las estaciones en rojo.':'Aún no: vuelve a intentarlo, cada estación enseña algo.'} Ganaste <b>+${xp} XP</b>.</p>
  <div class="stl">${QUEUE.map((q,i)=>{const d=DONE.find(x=>x.st===q);return`<div><span>${i+1}. ${q.n}</span><b style="color:${!d?'var(--mute)':d.score>=.55?'var(--ok)':'var(--bad)'}">${d?(d.score*20).toFixed(1)+'/20':'sin hacer'}</b></div>`}).join('')}</div>
  <p class="esq">Cada estación: 30 % examen (los puntos clave que tocaste) y 70 % respuestas. ${PST?'Práctica de una sola estación: cuenta para tu mejor nota de este caso, no para la del ECOE completo.':'Los casos salen al azar entre '+ST.length+'.'}</p>
  <div class="row">${PST?`<button class="btn" id="r-re">Repetir esta estación</button><a class="btn ghost" style="text-decoration:none" href="clinica.html#ecoe">Elegir otro caso</a><a class="btn ghost" style="text-decoration:none" href="ecoe.html" onclick="location.href='ecoe.html';location.reload();return false">🎲 ECOE al azar</a>`:`<button class="btn" id="r-re">Otra vez (casos nuevos)</button><button class="btn ghost" id="r-ok">Seguir recorriendo</button><a class="btn ghost" style="text-decoration:none" href="clinica.html#casos">Casos integrados</a>`}</div>`;
 $('res').style.display='grid';paused=true;$('r-re').onclick=()=>location.reload();if($('r-ok'))$('r-ok').onclick=()=>{$('res').style.display='none';paused=false}}

/* --- agrandar ECG o imagen a pantalla completa --- */
let ZS=1,zWasPaused=false;
function zoomApply(){const el=$('zs').firstElementChild;if(!el)return;const base=Math.min(innerWidth-28,el.dataset.w?+el.dataset.w:innerWidth);if(el.classList.contains('lsheet')){el.style.width=base+'px';el.style.zoom=ZS}else el.style.width=Math.round(base*ZS)+'px'}
function zoomOpen(cap,k,v){$('zcap').textContent=cap;const zs=$('zs');zs.innerHTML='';ZS=1;
 if(k==='ecg'){const c=document.createElement('canvas');zs.appendChild(c);drawECG(c,v);c.dataset.w=Math.max(innerWidth-28,0)}
 else if(k==='html'){const c=v.cloneNode(true);c.style.cursor='default';c.dataset.w=Math.min(innerWidth-28,980);zs.appendChild(c)}
 else{const im=new Image();im.src=v;im.alt=cap;zs.appendChild(im);im.style.maxHeight='none';im.onload=()=>{im.dataset.w=Math.min(innerWidth-28,(innerHeight-90)*im.naturalWidth/im.naturalHeight);zoomApply()}}
 zoomApply();$('zoom').style.display='flex';zWasPaused=paused;paused=true}
function zoomClose(){$('zoom').style.display='none';paused=zWasPaused}
$('zx').onclick=zoomClose;$('zp').onclick=()=>{ZS=Math.min(4,ZS*1.4);zoomApply()};$('zm').onclick=()=>{ZS=Math.max(1,ZS/1.4);zoomApply()};
$('zs').addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();ZS=Math.max(1,Math.min(4,ZS*(e.deltaY<0?1.15:1/1.15)));zoomApply()},{passive:false});
$('zs').addEventListener('dblclick',()=>{ZS=ZS>1.5?1:2.2;zoomApply()});

/* --- opciones --- */
function syncMenu(){$('o-cam').value=CFG.cam;$('o-n').value=String(CFG.n);$('o-t').value=String(CFG.t);$('o-door').checked=CFG.door;$('o-sens').value=CFG.sens;$('o-inv').checked=CFG.inv;$('o-sh').checked=CFG.sh;$('o-q').value=String(CFG.q);$('o-map').checked=CFG.map;$('o-snd').checked=CFG.snd}
function readMenu(){CFG.cam=$('o-cam').value;CFG.n=+$('o-n').value;CFG.t=+$('o-t').value;CFG.door=$('o-door').checked;CFG.sens=+$('o-sens').value;CFG.inv=$('o-inv').checked;CFG.sh=$('o-sh').checked;CFG.q=+$('o-q').value;CFG.map=$('o-map').checked;CFG.snd=$('o-snd').checked;saveCfg();
 R.shadowMap.enabled=CFG.sh;S.traverse(o=>{if(o.material)o.material.needsUpdate=true});resize();$('mini').style.display=CFG.map?'':'none'}
let wasPaused=false;function toggleMenu(){const m=$('menu');if(m.style.display==='grid'){readMenu();m.style.display='none';paused=wasPaused}else{if($('intro').style.display==='grid')return;wasPaused=paused;syncMenu();m.style.display='grid';paused=true}}
$('menub').onclick=toggleMenu;$('m-ok').onclick=toggleMenu;$('m-re').onclick=()=>location.reload();$('m-fin').onclick=()=>{readMenu();$('menu').style.display='none';finish()};
['o-cam','o-n','o-t','o-door','o-sens','o-inv','o-sh','o-q','o-map','o-snd'].forEach(id=>$(id).onchange=readMenu);
$('introset').onclick=()=>{syncMenu();$('intro').style.display='none';$('menu').style.display='grid';wasPaused=true;$('m-ok').onclick=()=>{readMenu();$('menu').style.display='none';$('intro').style.display='grid';$('m-ok').onclick=toggleMenu}};
$('go').onclick=()=>{$('intro').style.display='none';paused=false;cv.focus();beep(520,.15,.04)};
$('mini').style.display=CFG.map?'':'none';

/* --- monitor de signos vitales --- */
function drawMon(m,t){if(!m.st)return;const{x,c}=m.mt,v=m.st.vit,W=c.width,H=c.height;x.fillStyle='#05070d';x.fillRect(0,0,W,H);
 x.strokeStyle='#3fd17f';x.lineWidth=2.5;x.beginPath();const per=60/v.FC;for(let i=0;i<=W*.62;i+=2){const tt=t-(W*.62-i)/120,ph=((tt+m.ph)%per)/per;let y=0;y+=Math.exp(-(((ph-.2)/.025)**2))*.15;y+=Math.exp(-(((ph-.3)/.008)**2))*1-Math.exp(-(((ph-.33)/.01)**2))*.35;y+=Math.exp(-(((ph-.55)/.05)**2))*.28;const py=62-y*42;i?x.lineTo(i+6,py):x.moveTo(i+6,py)}x.stroke();
 x.font='800 40px Manrope,sans-serif';x.fillStyle='#3fd17f';x.textAlign='right';x.fillText(v.FC,W-10,48);x.font='600 15px Manrope';x.fillText('FC',W-10,66);
 x.fillStyle='#ff6f91';x.font='800 30px Manrope';x.fillText(v.PA,W-10,112);x.font='600 15px Manrope';x.fillText('PA mmHg',W-10,130);
 x.textAlign='left';x.fillStyle='#5ad1ff';x.font='800 30px Manrope';x.fillText(v.Sat+'%',10,150);x.font='600 15px Manrope';x.fillText('SatO₂',10,168);
 x.fillStyle='#e9b949';x.font='800 30px Manrope';x.fillText(v.FR,120,150);x.font='600 15px Manrope';x.fillText('FR',120,168);x.fillStyle='#e8ebff';x.font='800 30px Manrope';x.fillText(v.T+'°',190,150);x.font='600 15px Manrope';x.fillText('T °C',190,168);m.mt.t.needsUpdate=true}

/* --- mapa --- */
const mini=$('mini'),mx=mini.getContext('2d');
let miniW=0,miniH=0;
function drawMini(){const k=devicePixelRatio>1?2:1,cw=mini.clientWidth*k,ch=mini.clientHeight*k;if(cw!==miniW||ch!==miniH){mini.width=miniW=cw;mini.height=miniH=ch}
 const W=miniW,H=miniH,sx=W/24,sz=H/18,X=x=>(x+11)*sx,Z=z=>(z+9)*sz;mx.clearRect(0,0,W,H);
 mx.fillStyle='rgba(255,255,255,.06)';mx.fillRect(X(-10),Z(-5),10*sx,10*sz);mx.fillRect(X(0),Z(-2),XEND*sx,4*sz);
 ROOMS.forEach(r=>{const s=r.state;mx.fillStyle=!s?'rgba(138,144,176,.15)':s.done?(s.score>=.55?'rgba(63,209,127,.35)':'rgba(255,90,122,.35)'):s.on?'rgba(233,185,73,.35)':'rgba(155,123,255,.2)';mx.fillRect(X(r.minx),Z(r.minz),8.2*sx,(r.maxz-r.minz)*sz);mx.fillStyle='#e8ebff';mx.font=`700 ${Math.round(H/9)}px Manrope`;mx.textAlign='center';mx.fillText(r.st?r.num:'—',X(r.c),Z(r.zc)+H/30)});
 mx.save();mx.translate(X(PL.x),Z(PL.z));mx.rotate(-PL.face+Math.PI);mx.fillStyle='#e9b949';mx.beginPath();mx.moveTo(0,-H/14);mx.lineTo(H/22,H/22);mx.lineTo(-H/22,H/22);mx.closePath();mx.fill();mx.restore()}

/* --- bucle --- */
const COARSE=matchMedia('(pointer:coarse)').matches;let lastNear=null;const TXT={};function setTxt(id,v){if(TXT[id]!==v){TXT[id]=v;$(id).textContent=v}}
const clock=new THREE.Clock();let mapT=0,monT=0;const tmpV=new THREE.Vector3(),camRay=new THREE.Raycaster();
function step(){const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
 if(!paused){let ix=(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0)+JOY.x,iz=(K.s||K.arrowdown?1:0)-(K.w||K.arrowup?1:0)+JOY.y;const L=Math.hypot(ix,iz);
  if(L>.05){ix/=Math.max(1,L);iz/=Math.max(1,L);const run=K.shift?1.8:1,sp=3.2*run*Math.min(1,L),fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);
   const mvx=(rx*ix-fx*iz),mvz=(rz*ix-fz*iz);let nx=PL.x+mvx*sp*dt,nz=PL.z+mvz*sp*dt;[nx,nz]=collide(nx,nz);PL.x=nx;PL.z=nz;
   const tf=Math.atan2(mvx,mvz);let d=tf-PL.face;d=Math.atan2(Math.sin(d),Math.cos(d));PL.face+=d*Math.min(1,dt*12);PL.walk+=dt*sp*2.6}else PL.walk*=.85;
  PL.vy-=11*dt;PL.y=Math.max(0,PL.y+PL.vy*dt);if(PL.y===0)PL.vy=0;
  const r=roomAt(PL.x,PL.z);enterRoom(r||null);
  ROOMS.forEach(rr=>{const s=rr.state;if(s&&s.on&&!s.done&&CFG.t){s.t-=dt;if(s.t<=0)checkDone(rr,true)}if(rr.reload&&CUR!==rr)loadCase(rr)});
  const cs=CUR&&CUR.state;setTxt('timer',cs&&cs.on&&CFG.t?fmt(cs.t):cs&&cs.done?'✓':CFG.t?'--:--':'∞');$('timer').classList.toggle('low',!!(cs&&cs.on&&CFG.t&&cs.t<30));
  NEAR=findNear();const nt=NEAR?NEAR.t:'';if(nt!==lastNear){lastNear=nt;$('prompt').style.display=nt?'flex':'none';$('ptxt').textContent=nt;$('act').style.display=nt&&COARSE?'block':'none'}}
 if(FP())PL.face=camYaw+Math.PI;DOC.g.position.set(PL.x,PL.y,PL.z);DOC.g.rotation.y=PL.face; const mv=(K.w||K.s||K.a||K.d||K.arrowup||K.arrowdown||K.arrowleft||K.arrowright||Math.abs(JOY.x)+Math.abs(JOY.y)>.05)&&!paused,amp=mv?.55:0;
 DOC.L.ll.rotation.x=Math.sin(PL.walk)*amp;DOC.L.lr.rotation.x=-Math.sin(PL.walk)*amp;DOC.L.al.rotation.x=-Math.sin(PL.walk)*amp*.8;DOC.L.ar.rotation.x=Math.sin(PL.walk)*amp*.8;
 // puertas
 for(const D of DOORS){if(CFG.door){const d=Math.hypot(D.x-PL.x,D.z-PL.z);D.open=d<2.2||(D.open&&d<2.6)}const tgt=D.open?1.75:0;D.a+=(tgt-D.a)*Math.min(1,dt*6);D.piv.rotation.y=D.r.side>0?D.a:-D.a}
 // puntos: pulso
 const pu=1+Math.sin(t*4)*.25;for(const h of HOT){h.rg.scale.setScalar(pu);h.rg.lookAt(CAM.position);h.rg.material.opacity=.5+Math.sin(t*4)*.3}
 // monitores
 monT+=dt;if(monT>.05){monT=0;ROOMS.forEach(r=>{if(r.st&&Math.hypot(r.c-PL.x,r.zc-PL.z)<7)drawMon(r.mon,t)})}
 // cámara: primera persona (ojos del médico) o tercera persona sin atravesar paredes
 if(FP()){CAM.near=.03;CAM.position.set(PL.x,PL.y+1.66+(mv?Math.abs(Math.sin(PL.walk))*.025:0),PL.z);
  const cp=Math.cos(fpPitch);CAM.lookAt(PL.x-Math.sin(camYaw)*cp,CAM.position.y+Math.sin(fpPitch),PL.z-Math.cos(camYaw)*cp);DOC.g.visible=false}
 else{CAM.near=.1;const tg=tmpV.set(PL.x,PL.y+1.55,PL.z);const dir=new THREE.Vector3(Math.sin(camYaw)*Math.cos(camPitch),Math.sin(camPitch),Math.cos(camYaw)*Math.cos(camPitch));let d=camD;
  camRay.set(tg,dir);camRay.far=camD;const hit=camRay.intersectObjects(WALLS,false)[0];if(hit)d=Math.max(.6,hit.distance-.25);
  CAM.position.copy(tg).addScaledVector(dir,d);CAM.lookAt(tg);DOC.g.visible=d>.9}
 CAM.updateProjectionMatrix();handsUpdate(dt,t,mv);$('aim').style.display=FP()&&!paused?'block':'none';
 if(CFG.map){mapT+=dt;if(mapT>.1){mapT=0;drawMini()}}
 R.render(S,CAM);requestAnimationFrame(step)}
ROOMS.forEach(loadCase);$('prog').textContent='0/'+QUEUE.length;xpUI();
$('lbar').style.width='100%';setTimeout(()=>{$('load').style.display='none';$('intro').style.display='grid'},250);
requestAnimationFrame(step);
