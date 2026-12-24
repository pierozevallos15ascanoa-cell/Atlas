let G_hh=null;
/* ===== escena de maniobras ===== */
let G=null,cur=0,posMode=true,playing=true,slow=!!(window.ATLAS_CFG&&ATLAS_CFG.lento==='1');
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
 G.pm=[];P.root.traverse(o=>{if(o.isMesh&&o.geometry.parameters&&!P.eyes.includes(o))G.pm.push(o)});G.reach=V3(0,0,0);G.leanAdd=0;G.crAdd=0;G.req=null;
 for(const sd of'RL'){const hm=D.j['wr'+sd].children.find(c=>c.isMesh);hm.userData.s0=hm.scale.clone();hm.userData.p0=hm.position.clone();D['hand'+sd]=hm}
 const A={doc(x,z,yaw,lean,cr){lean+=G.leanAdd;cr=(cr||0)+G.crAdd;D.root.position.set(x+G.reach.x,.98-(cr||0)*1.1,z+G.reach.z);D.root.rotation.y=yaw;D.j.spine.rotation.x=lean*.6;D.j.chest.rotation.x=lean*.4;D.j.neck.rotation.x=lean*.5;
   const c=cr||0;for(const s of'RL'){D.j['hip'+s].rotation.x=-c*4;D.j['kn'+s].rotation.x=c*8;D.j['an'+s].rotation.x=-c*4}D.root.updateMatrixWorld(true)},
  hand(s,T,pole){armIK(D,s,T,pole.clone().normalize())},
  /* apoya la mano en la piel: T = punto aproximado; la palma queda tangente a la piel más cercana.
     o.press = cuánto se hunde (m), o.hd = hacia dónde apuntan los dedos, o.fist = puño (golpea con el borde), o.off = separación extra */
  touch(s,T,pole,o={}){const [q,n]=skinAt(T);const S=D.j['sh'+s].getWorldPosition(V3(0,0,0));const hm=D['hand'+s];
   let hd=o.hd?o.hd.clone():q.clone().sub(S);hd.sub(n.clone().multiplyScalar(hd.dot(n)));if(hd.lengthSq()<1e-6)hd=V3(0,-1,0).cross(n);hd.normalize();
   const press=o.press||0,off=o.off||0;let W,yA,zA;
   if(o.tip){yA=n.clone();zA=hd.clone().cross(yA).normalize();W=q.clone().add(n.clone().multiplyScalar(.122+off-press))}
   else if(o.fist){hm.scale.set(1.25,.6,1.15);hm.position.set(0,-.036,0);yA=n.clone();zA=hd.clone().cross(yA).normalize();W=q.clone().add(n.clone().multiplyScalar(.078+off-press))}
   else{yA=hd.clone().negate();zA=n.clone();const C=q.clone().add(n.clone().multiplyScalar(.022+off-press));W=C.add(hd.clone().multiplyScalar(-.062))}
   armIK(D,s,W,pole.clone().normalize());if(G.req)G.req.push([S,W.clone()]);G.lastTouch=[q.clone(),n.clone(),W.clone(),S.distanceTo(W)];
   const xA=yA.clone().cross(zA).normalize();zA=xA.clone().cross(yA).normalize();const m=new THREE.Matrix4().makeBasis(xA,yA,zA),qw=new THREE.Quaternion().setFromRotationMatrix(m),wr=D.j['wr'+s];wr.parent.updateMatrixWorld(true);const qp=wr.parent.getWorldQuaternion(new THREE.Quaternion());wr.quaternion.copy(qp.invert().multiply(qw));wr.updateMatrixWorld(true);
   return q},
  pain(pt,txt){G.painPt=pt;G.painTxt=txt||''},
  tool(pt,k){G.toolPt=pt;G.toolK=k||''},
  cuff(j,inf){if(!G.cuff){G.cuff=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24,1,true),new THREE.MeshStandardMaterial({color:'#20283c',roughness:.8,side:THREE.DoubleSide}));G.sc.add(G.cuff)}
   const a=j.localToWorld(V3(0,-.08,0)),b=j.localToWorld(V3(0,-.22,0)),r=.07+.016*(inf||0);G.cuff.position.copy(a).lerp(b,.5);G.cuff.quaternion.setFromUnitVectors(V3(0,1,0),b.clone().sub(a).normalize());G.cuff.scale.set(r,a.distanceTo(b),r);G.cuffOn=true},
  mark(pt,sz,op){G.markPt=pt;G.markS=sz||.04;G.markO=op==null?1:op},
  eyes(closed){P.eyes.forEach(e=>e.scale.y=closed?.15:1)}};
 G.A=A;G.ro=new ResizeObserver(()=>gsize());return G}
/* distancia con signo (m) de un punto del mundo a la piel del paciente (cápsulas y esferas) */
let _inv,_lp,_sc,_tq,_tp;
function skinD(w){if(!_inv){_inv=new THREE.Matrix4();_lp=new THREE.Vector3();_sc=new THREE.Vector3();_tq=new THREE.Quaternion();_tp=new THREE.Vector3()}let best=1e9;for(const m of G.pm){_inv.copy(m.matrixWorld).invert();_lp.copy(w).applyMatrix4(_inv);m.matrixWorld.decompose(_tp,_tq,_sc);const g=m.geometry.parameters;let d;
 if(g.length!==undefined){const h=g.length/2,y=Math.max(-h,Math.min(h,_lp.y));d=Math.hypot(_lp.x*_sc.x,(_lp.y-y)*_sc.y,_lp.z*_sc.z)-g.radius*Math.min(_sc.x,_sc.z)}else d=Math.hypot(_lp.x*_sc.x,_lp.y*_sc.y,_lp.z*_sc.z)-g.radius*Math.min(_sc.x,_sc.y,_sc.z);if(d<best)best=d}return best}
/* punto de piel más cercano y su normal hacia afuera */
function skinAt(T){G.P.root.updateMatrixWorld(true);const q=T.clone(),e=.004,n=V3(0,0,0);for(let i=0;i<6;i++){const d=skinD(q);n.set(skinD(V3(q.x+e,q.y,q.z))-skinD(V3(q.x-e,q.y,q.z)),skinD(V3(q.x,q.y+e,q.z))-skinD(V3(q.x,q.y-e,q.z)),skinD(V3(q.x,q.y,q.z+e))-skinD(V3(q.x,q.y,q.z-e))).normalize();q.sub(n.clone().multiplyScalar(d));if(Math.abs(d)<.001)break}return [q,n]}
/* acerca al médico (y lo inclina) lo justo para que llegue con los brazos; se calcula una vez por signo */
function fitReach(s){G.reach.set(0,0,0);G.leanAdd=0;G.crAdd=0;if(s.fit===false)return;const P=G.P,D=G.D,R=(G.D.len.ua+G.D.len.fa)*.94;
 for(let it=0;it<16;it++){let worst=0;const acc=V3(0,0,0);let nAcc=0;
  for(const pos of[true,false])for(let t=0;t<=s.dur;t+=.25){G.req=[];posture(P,s.pos0);D.reset();resetHands();D.root.updateMatrixWorld(true);s.f(t,pos,P,D,G.A);
   for(const [S,W] of G.req){const v=W.clone().sub(S),ex=v.length()-R;if(ex>0){worst=Math.max(worst,ex);const h=V3(v.x,0,v.z);if(h.lengthSq()>1e-6){acc.add(h.normalize().multiplyScalar(ex));nAcc++}}}}
  G.req=null;if(worst<.006)break;
  const cur=D.root.position.clone(),nx=cur.clone().add(acc.multiplyScalar(nAcc?1/nAcc:0).clampLength(0,.12));
  /* no meterse en la cama ni en el paciente: se recorta el paso en el borde */
  if(s.pos0==='supino'){const ex=BED.w/2+.1,ez=BED.l/2+.12+.05;if(Math.abs(nx.x)<ex&&Math.abs(nx.z-.05)<ez){if(Math.abs(cur.x)>=ex-.001)nx.x=Math.sign(cur.x)*ex;else nx.z=.05+Math.sign(cur.z-.05)*ez}}
  else{const c=V3(P.root.position.x,0,P.root.position.z),v=V3(nx.x,0,nx.z).sub(c);if(v.length()<.4){v.setLength(.4);nx.x=c.x+v.x;nx.z=c.z+v.z}}
  const moved=V3(nx.x-cur.x,0,nx.z-cur.z);G.reach.add(moved);if(moved.length()<.02){if(G.leanAdd<.3||G.crAdd>=.1)G.leanAdd=Math.min(.6,G.leanAdd+.06);else G.crAdd=Math.min(.1,G.crAdd+.025)}}
 G.req=null}
function resetHands(){for(const s of'RL'){const h=G.D['hand'+s];h.scale.copy(h.userData.s0);h.position.copy(h.userData.p0)}}
function gsize(){if(!G||!G.host)return;const w=G.host.clientWidth,h=G.host.clientHeight;if(!w||!h)return;G.r.setSize(w,h,false);G.cam.aspect=w/h;G.cam.updateProjectionMatrix()}
function setSign(i){cur=i;const s=SIG[i];G.t=0;const tg=V3(...s.cam[1]).add(V3(0,s.pos0==='supino'?BED.h-.62:0,0)),f=G.cam.aspect<1.2?1.75:1.35;G.ctl.target.copy(tg);G.cam.position.copy(V3(...s.cam[0]).add(V3(0,s.pos0==='supino'?BED.h-.62:0,0)).sub(tg).multiplyScalar(f).add(tg));
 fitReach(s);vidUI(s);G.bed.visible=s.pos0==='supino';G.stool.visible=s.pos0==='sentado';renderSide()}
function frameSign(dt){const s=SIG[cur],P=G.P,D=G.D;if(playing)G.t+=dt*(slow?.55:1);if(G.t>s.dur+1.2)G.t=0;const t=Math.min(G.t,s.dur);
 posture(P,s.pos0);P.eyes.forEach(e=>e.scale.y=1);D.reset();resetHands();D.root.updateMatrixWorld(true);G.toolPt=null;G.painPt=null;G.markPt=null;G.cuffOn=false;
 s.f(t,posMode,P,D,G.A);
 if(G.cuff)G.cuff.visible=G.cuffOn;
 if(G.markPt&&G.markO>.02){G.mark.visible=true;G.mark.position.copy(G.markPt);G.mark.scale.set(G.markS,G.markS,G.markS);G.mark.material.opacity=G.markO}else G.mark.visible=false;
 /* martillo/objeto romo desde la mano derecha */
 if(G.toolPt){G.tool.visible=true;G_hh.visible=G.toolK==='martillo';G.tool.children[0].material.color.set(G.toolK==='martillo'?'#3a3f4d':'#c8ccd6');const w=D.j.wrR.localToWorld(V3(0,-.08,0)),d=G.toolPt.clone().sub(w);G.tool.position.copy(G.toolPt);G.tool.children[0].scale.y=d.length();G.tool.quaternion.setFromUnitVectors(V3(0,1,0),d.clone().negate().normalize())}else G.tool.visible=false;
 if(G.painPt){G.pain.visible=true;G.pain.position.copy(G.painPt);const k=.22+.06*Math.sin(performance.now()/120);G.pain.scale.set(k,k,k)}else G.pain.visible=false;
 /* paso actual */
 let si=0;s.st.forEach((x,i)=>{if(t>=x[0])si=i});const cap=$('gcap');const h=`<span class="st">Paso ${si+1} de ${s.st.length}</span>${s.st[si][1]}`;if(cap.innerHTML!==h)cap.innerHTML=h;
 $('gbar').style.width=(t/s.dur*100).toFixed(1)+'%';
 const pl=$('gpain');if(G.painPt){const v=G.painPt.clone().project(G.cam);pl.hidden=false;pl.textContent=window.RETO?'⚡ ¡Positivo!':'⚡ '+G.painTxt;pl.style.transform=`translate(${(v.x*.5+.5)*G.host.clientWidth}px,${(-v.y*.5+.5)*G.host.clientHeight}px) translate(-50%,-150%)`}else pl.hidden=true}
function gloop(){if(!G||!G.host)return;requestAnimationFrame(gloop);const now=performance.now(),dt=Math.min(.1,(now-(G.last||now))/1000);G.last=now;G.ctl.update();frameSign(dt);G.r.render(G.sc,G.cam)}

/* video real primero (si existe) y los maniquíes en la esquina; tocar la esquina intercambia */
function vidUI(s,k){const g=$('g3'),v=$('gvid'),old=$('gyt');if(old)old.remove();ytSubs(null);v.hidden=false;$('gvsel').innerHTML='';
 if(!s.vid){g.classList.remove('hv','v3d');v.pause();v.removeAttribute('src');v.dataset.src='';v.load();return}
 const L=[].concat(s.vid);k=k|0;const o=L[k];
 if(L.length>1){$('gvsel').innerHTML=L.map((_,n)=>`<button aria-pressed="${n===k}">Video ${n+1}</button>`).join('');$('gvsel').querySelectorAll('button').forEach((b,n)=>b.onclick=e=>{e.stopPropagation();const w=g.classList.contains('v3d');vidUI(s,n);if(w)pipSwap()})}
 if(o.yt){/* video de YouTube con licencia Creative Commons: se incrusta con el reproductor oficial (no se descarga) */
  v.pause();v.hidden=true;const f=document.createElement('iframe');f.id='gyt';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.title='Video real';
  const a=o.ini|0,b=o.fin?'&end='+o.fin:'';const C=window.ATLAS_CFG||{},es=(C.subs||'es')==='es'&&typeof YTSUB!=='undefined'&&YTSUB[o.yt];
  const cc=(C.subs==='no'||es)?'&cc_load_policy=0':'&cc_load_policy=1&cc_lang_pref='+(C.subs||'es');
  f.src='https://www.youtube-nocookie.com/embed/'+o.yt+'?autoplay=1&mute='+(C.son==='1'?0:1)+'&loop=1&playlist='+o.yt+'&start='+a+b+'&rel=0&modestbranding=1&playsinline=1'+cc+'&hl=es'+(es?'&enablejsapi=1&origin='+encodeURIComponent(location.origin):'');
  $('gvbox').insertBefore(f,$('gvcred'));ytSubs(f,es);vozSet(!!es&&C.voz==='1')}
 else{v.muted=!(window.ATLAS_CFG&&ATLAS_CFG.son==='1');if(v.dataset.src!==o.src){v.dataset.src=o.src;v.onerror=()=>{g.classList.remove('hv','v3d');requestAnimationFrame(gsize)};v.src=o.src;if(o.poster)v.poster=o.poster}v.currentTime=0;v.play().catch(()=>{})}
 $('gvcred').innerHTML='🎥 Video real · '+o.cred+(o.yt&&(((window.ATLAS_CFG||{}).subs||'es')==='es')&&typeof YTSUB!=='undefined'&&YTSUB[o.yt]?' · subtítulos en español':'');g.classList.add('hv');g.classList.remove('v3d','pipoff');if(window.ATLAS_CFG&&ATLAS_CFG.prim==='3d'){g.classList.add('v3d')}pipLbl();requestAnimationFrame(gsize)}
/* subtítulos propios en español sobre el reproductor de YouTube: se lee el tiempo con la API de mensajes del reproductor */
const YTS={i:-1,voz:false,hab:false,cola:null,esper:false,f:null,L:null,acc:null,t:0,d:0,at:0,play:false,raf:0,lis:0};
function ytSubs(f,L){const el=$('gysub'),nb=$('gynar');try{speechSynthesis.cancel()}catch(e){}YTS.hab=false;YTS.cola=null;YTS.esper=false;YTS.i=-1;if(nb)nb.hidden=!(f&&L&&'speechSynthesis' in window);clearInterval(YTS.lis);cancelAnimationFrame(YTS.raf);YTS.f=f;YTS.L=L||null;YTS.d=0;YTS.t=0;YTS.play=false;if(el){el.hidden=true;el.textContent=''}
 if(!f||!L)return;let n=0;YTS.acc=[];L.reduce((s,x)=>{s+=Math.max(12,x.length);YTS.acc.push(s);return s},0);
 const hi=()=>{try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:'gyt',channel:'widget'}),'*')}catch(e){}if(++n>20)clearInterval(YTS.lis)};
 f.addEventListener('load',()=>{hi();YTS.lis=setInterval(hi,700)});
 const tick=()=>{YTS.raf=requestAnimationFrame(tick);const el=$('gysub');if(!el||!YTS.d)return;const t=YTS.t+(YTS.play?(performance.now()-YTS.at)/1000:0);
  const tot=YTS.acc[YTS.acc.length-1],x=Math.max(0,Math.min(.9999,t/YTS.d))*tot;let i=YTS.acc.findIndex(v=>v>x);if(i<0)i=YTS.L.length-1;const tx=YTS.L[i];
  if(el.textContent!==tx)el.textContent=tx;el.hidden=!tx;if(i!==YTS.i&&YTS.play){const prev=YTS.i;YTS.i=i;if(YTS.voz)narrar(i,prev)}};tick()}
/* narración: voz del navegador que lee la traducción; si la frase anterior sigue, el video espera */
function ytCmd(func,args){try{YTS.f&&YTS.f.contentWindow.postMessage(JSON.stringify({event:'command',func,args:args||[]}),'*')}catch(e){}}
function vozEs(){const vs=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang));const nat=v=>/natural|online|google|neural/i.test(v.name);
 return vs.find(v=>nat(v)&&/419|MX|US|PE|CO|AR/i.test(v.lang))||vs.find(v=>nat(v))||vs.find(v=>/419|MX|US|PE|CO|AR/i.test(v.lang))||vs[0]}
function narrar(i,prev){if(!('speechSynthesis' in window))return;const tx=(YTS.L[i]||'').replace(/\[[^\]]*\]/g,'').trim();
 if(prev!=null&&i<prev){speechSynthesis.cancel();YTS.hab=false}
 if(YTS.hab){YTS.cola=i;ytCmd('pauseVideo');YTS.esper=true;return}
 if(!tx)return;const u=new SpeechSynthesisUtterance(tx),v=vozEs();if(v)u.voice=v;u.lang=v?v.lang:'es-419';u.rate=1.05;
 YTS.hab=true;u.onend=u.onerror=()=>{YTS.hab=false;if(YTS.esper){YTS.esper=false;ytCmd('playVideo')}if(YTS.cola!=null){const k=YTS.cola;YTS.cola=null;narrar(k)}};
 speechSynthesis.speak(u)}
function vozSet(on){YTS.voz=on;const b=$('gynar');if(b){b.setAttribute('aria-pressed',on);b.innerHTML=on?'🔊 Voz en español':'🔈 Escuchar en español'}
 if(on){ytCmd('mute');YTS.i=-1}else{try{speechSynthesis.cancel()}catch(e){}YTS.hab=false;YTS.cola=null;if(YTS.esper){YTS.esper=false;ytCmd('playVideo')}}}
window.addEventListener('message',e=>{if(!YTS.f||e.source!==YTS.f.contentWindow)return;let d;try{d=typeof e.data==='string'?JSON.parse(e.data):e.data}catch(_){return}
 if(!d||!d.info)return;if(YTS.lis){clearInterval(YTS.lis);YTS.lis=0;if(YTS.voz)ytCmd('mute')}const i=d.info;if(i.duration)YTS.d=i.duration;if(typeof i.currentTime==='number'){YTS.t=i.currentTime;YTS.at=performance.now()}if(typeof i.playerState==='number')YTS.play=i.playerState===1});
document.addEventListener('click',e=>{if(e.target.closest('#gynar')){e.stopPropagation();const on=!YTS.voz;vozSet(on);try{const c=JSON.parse(localStorage.getItem('atlasCfg')||'{}');c.voz=on?'1':'0';localStorage.setItem('atlasCfg',JSON.stringify(c));if(window.ATLAS_CFG)ATLAS_CFG.voz=c.voz}catch(_){}}},true);
function pipLbl(){const w=$('g3').classList.contains('v3d');$('gpipl').textContent=w?'Video real':'Maniquíes 3D';$('gpipon').textContent=w?'▣ Ver video real':'▣ Ver maniquíes 3D'}
function pipClose(on){const g=$('g3'),v=$('gvid');g.classList.toggle('pipoff',!on);if(g.classList.contains('v3d')&&!v.hidden){on?v.play().catch(()=>{}):v.pause()}requestAnimationFrame(gsize)}
function pipSwap(){const g=$('g3'),v=$('gvid');g.classList.remove('pipoff');g.classList.toggle('v3d');pipLbl();if(!v.hidden)v.play().catch(()=>{});requestAnimationFrame(gsize)}
