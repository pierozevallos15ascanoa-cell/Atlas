let G_hh=null;
/* ===== escena de maniobras ===== */
let G=null,cur=0,posMode=true,playing=true,slow=false;
function g3init(host){const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.82;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1.6,.05,60),ctl=new THREE.OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.maxDistance=7;ctl.minDistance=.5;ctl.maxPolarAngle=Math.PI*.49;
 sc.environment=new THREE.PMREMGenerator(r).fromScene(new THREE.RoomEnvironment(),.04).texture;
 const key=new THREE.DirectionalLight('#fff1e4',1.25);key.position.set(-2.5,4.5,2.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-2.5,right:2.5,top:2.5,bottom:-2.5,near:.5,far:12});key.shadow.bias=-.0005;
 const rim=new THREE.DirectionalLight('#8f7bff',.8);rim.position.set(3,2.5,-3);sc.add(key,rim,new THREE.HemisphereLight('#cfd8ff','#2a1838',.35));
 const fl=new THREE.Mesh(new THREE.CircleGeometry(4,64),new THREE.MeshBasicMaterial({color:'#0d0c1c'}));fl.rotation.x=-Math.PI/2;sc.add(fl);const sh=new THREE.Mesh(new THREE.CircleGeometry(4,64),new THREE.ShadowMaterial({opacity:.45}));sh.rotation.x=-Math.PI/2;sh.position.y=.001;sh.receiveShadow=true;sc.add(sh);
 const ring=new THREE.Mesh(new THREE.RingGeometry(2.6,2.63,96),new THREE.MeshBasicMaterial({color:'#6d4dff',transparent:true,opacity:.5}));ring.rotation.x=-Math.PI/2;ring.position.y=.002;sc.add(ring);
 /* cama */
 const bed=new THREE.Group(),frame=new THREE.MeshStandardMaterial({color:'#9aa6bd',metalness:.6,roughness:.35});
 const mt=new THREE.Mesh(new THREE.BoxGeometry(BED.w,.16,BED.l),new THREE.MeshPhysicalMaterial({color:'#cfd8e8',roughness:.85,sheen:.3,envMapIntensity:.3}));mt.position.y=BED.h-.08;mt.castShadow=mt.receiveShadow=true;bed.add(mt);
 const pl=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.4,6,12),new THREE.MeshPhysicalMaterial({color:'#e8ecf4',roughness:.9,envMapIntensity:.3}));pl.rotation.z=Math.PI/2;pl.scale.set(1,1,1.6);pl.position.set(0,BED.h+.04,-.82);pl.receiveShadow=true;bed.add(pl);
 const bs=new THREE.Mesh(new THREE.BoxGeometry(BED.w+.04,.06,BED.l+.04),frame);bs.position.y=BED.h-.19;bed.add(bs);
 for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,BED.h-.2,10),frame);l.position.set(x*(BED.w/2-.04),(BED.h-.2)/2,z*(BED.l/2-.05));l.castShadow=true;bed.add(l)}
 const hb=new THREE.Mesh(new THREE.BoxGeometry(BED.w,.45,.04),frame);hb.position.set(0,BED.h+.05,-BED.l/2-.02);bed.add(hb);sc.add(bed);
 const stool=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.06,28),new THREE.MeshStandardMaterial({color:'#2f3a55',roughness:.5}));st.position.y=.47;st.castShadow=true;stool.add(st);
 const sl=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.45,12),frame);sl.position.y=.23;stool.add(sl);sc.add(stool);
 const P=mannequin({skin:'#d29a74',top:'#6f9fd6',legs:'#d29a74',joint:'#c9906c',hair:'#3b2a20'}),D=mannequin({skin:'#a8714c',top:'#e8edf5',sleeve:'#e8edf5',legs:'#24427e',shin:true,shoe:'#1d1f27',joint:'#d9dfe9',hair:'#1f1610'});
 /* ojos del paciente */
 P.eyes=[-1,1].map(x=>{const e=ball(.014,new THREE.MeshStandardMaterial({color:'#1a1420',roughness:.3}));e.position.set(x*.036,.115,.095);P.j.head.add(e);return e});
 /* estetoscopio del médico */
 {const sm=new THREE.MeshStandardMaterial({color:'#20232b',roughness:.4});const tube=new THREE.Mesh(new THREE.TorusGeometry(.11,.008,8,32,Math.PI*1.25),sm);tube.position.set(0,.19,.11);tube.rotation.set(.35,0,Math.PI*1.12);D.j.chest.add(tube)}
 sc.add(P.root,D.root);
 const pain=new THREE.Sprite(new THREE.SpriteMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,80,90,1)');g.addColorStop(.4,'rgba(255,60,80,.6)');g.addColorStop(1,'rgba(255,60,80,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),transparent:true,depthTest:false,blending:THREE.AdditiveBlending}));pain.renderOrder=9;sc.add(pain);
 const tool=new THREE.Group();const tl=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,1,8),new THREE.MeshStandardMaterial({color:'#c8ccd6',metalness:.7,roughness:.3}));tl.position.y=.5;tool.add(tl);const tt=ball(.01,new THREE.MeshStandardMaterial({color:'#ff9f5a'}));tool.add(tt);const hh=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.11,20),new THREE.MeshStandardMaterial({color:'#d64545',roughness:.45}));hh.rotation.z=Math.PI/2;hh.position.y=.012;hh.castShadow=true;hh.visible=false;tool.add(hh);G_hh=hh;sc.add(tool);
 const mark=new THREE.Sprite(new THREE.SpriteMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(60,25,25,.95)');g.addColorStop(.55,'rgba(90,40,40,.55)');g.addColorStop(1,'rgba(120,60,60,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),transparent:true,depthWrite:false}));mark.renderOrder=8;mark.visible=false;sc.add(mark);
 G={r,sc,cam,ctl,P,D,bed,stool,pain,tool,mark,painTxt:'',painPt:null,t:0,host:null};
 const A={doc(x,z,yaw,lean,cr){D.root.position.set(x,.98-(cr||0)*1.1,z);D.root.rotation.y=yaw;D.j.spine.rotation.x=lean*.6;D.j.chest.rotation.x=lean*.4;D.j.neck.rotation.x=lean*.5;
   const c=cr||0;for(const s of'RL'){D.j['hip'+s].rotation.x=-c*4;D.j['kn'+s].rotation.x=c*8;D.j['an'+s].rotation.x=-c*4}D.root.updateMatrixWorld(true)},
  hand(s,T,pole){armIK(D,s,T,pole.clone().normalize())},
  pain(pt,txt){G.painPt=pt;G.painTxt=txt||''},
  tool(pt,k){G.toolPt=pt;G.toolK=k||''},
  mark(pt,sz,op){G.markPt=pt;G.markS=sz||.04;G.markO=op==null?1:op},
  eyes(closed){P.eyes.forEach(e=>e.scale.y=closed?.15:1)}};
 G.A=A;G.ro=new ResizeObserver(()=>gsize());return G}
function gsize(){if(!G||!G.host)return;const w=G.host.clientWidth,h=G.host.clientHeight;if(!w||!h)return;G.r.setSize(w,h,false);G.cam.aspect=w/h;G.cam.updateProjectionMatrix()}
function setSign(i){cur=i;const s=SIG[i];G.t=0;const tg=V3(...s.cam[1]),f=G.cam.aspect<1.2?1.75:1.35;G.ctl.target.copy(tg);G.cam.position.copy(V3(...s.cam[0]).sub(tg).multiplyScalar(f).add(tg));
 G.bed.visible=s.pos0==='supino';G.stool.visible=s.pos0==='sentado';renderSide()}
function frameSign(dt){const s=SIG[cur],P=G.P,D=G.D;if(playing)G.t+=dt*(slow?.55:1);if(G.t>s.dur+1.2)G.t=0;const t=Math.min(G.t,s.dur);
 posture(P,s.pos0);P.eyes.forEach(e=>e.scale.y=1);D.reset();D.root.updateMatrixWorld(true);G.toolPt=null;G.painPt=null;G.markPt=null;
 s.f(t,posMode,P,D,G.A);
 if(G.markPt&&G.markO>.02){G.mark.visible=true;G.mark.position.copy(G.markPt);G.mark.scale.set(G.markS,G.markS,G.markS);G.mark.material.opacity=G.markO}else G.mark.visible=false;
 /* martillo/objeto romo desde la mano derecha */
 if(G.toolPt){G.tool.visible=true;G_hh.visible=G.toolK==='martillo';G.tool.children[0].material.color.set(G.toolK==='martillo'?'#3a3f4d':'#c8ccd6');const w=D.j.wrR.localToWorld(V3(0,-.08,0)),d=G.toolPt.clone().sub(w);G.tool.position.copy(G.toolPt);G.tool.children[0].scale.y=d.length();G.tool.quaternion.setFromUnitVectors(V3(0,1,0),d.clone().negate().normalize())}else G.tool.visible=false;
 if(G.painPt){G.pain.visible=true;G.pain.position.copy(G.painPt);const k=.22+.06*Math.sin(performance.now()/120);G.pain.scale.set(k,k,k)}else G.pain.visible=false;
 /* paso actual */
 let si=0;s.st.forEach((x,i)=>{if(t>=x[0])si=i});const cap=$('gcap');const h=`<span class="st">Paso ${si+1} de ${s.st.length}</span>${s.st[si][1]}`;if(cap.innerHTML!==h)cap.innerHTML=h;
 $('gbar').style.width=(t/s.dur*100).toFixed(1)+'%';
 const pl=$('gpain');if(G.painPt){const v=G.painPt.clone().project(G.cam);pl.hidden=false;pl.textContent=window.RETO?'⚡ ¡Positivo!':'⚡ '+G.painTxt;pl.style.transform=`translate(${(v.x*.5+.5)*G.host.clientWidth}px,${(-v.y*.5+.5)*G.host.clientHeight}px) translate(-50%,-150%)`}else pl.hidden=true}
function gloop(){if(!G||!G.host)return;requestAnimationFrame(gloop);const now=performance.now(),dt=Math.min(.1,(now-(G.last||now))/1000);G.last=now;G.ctl.update();frameSign(dt);G.r.render(G.sc,G.cam)}
