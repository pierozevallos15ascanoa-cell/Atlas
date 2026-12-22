/* ===== Recorrido del fármaco: cuerpo → capilar → célula y receptor (3D) ===== */
const ORGN={corazon:'Corazón',pulmones:'Pulmones',higado:'Hígado',estomago:'Estómago',intestino:'Intestino delgado',colon:'Colon',rinones:'Riñones',vejiga:'Vejiga',vesicula:'Vesícula',bazo:'Bazo',cerebro:'Cerebro',cerebelo:'Cerebelo',laringe:'Laringe y tráquea'};
const OCOL={piel:'#cdbfff',cerebro:'#f2b6c6',cerebelo:'#e9a3b6',corazon:'#e0405a',pulmones:'#e07f93',higado:'#a8463f',estomago:'#e08a64',intestino:'#d98b6a',colon:'#c47d5f',rinones:'#c0505c',vejiga:'#e9c46a',vesicula:'#5fbf6f',bazo:'#8a4466',laringe:'#b9c6dc',arterias:'#ff4a4a'};
const PTN={boca:'Boca',nariz:'Nariz',senos:'Mucosa nasal',estomago:'Estómago',intestino:'Intestino delgado',porta:'Vena porta',higado:'Hígado',corazon:'Corazón',pulmonD:'Pulmón',pulmonI:'Pulmón',cerebro:'Cerebro',rodilla:'Rodilla',muslo:'Músculo y grasa',vejiga:'Vejiga (orina)',rinonD:'Riñón',colon:'Heces',carotida:'Carótida',traquea:'Tráquea',bronquioI:'Bronquios',bronquioD:'Bronquios',vesicula:'Bilis',yugular:'Vena yugular',cava:'Vena cava'};
const STT={admin:'body',abs:'body',first:'body',dist:'body',elim:'body',sangre:'vaso',salida:'vaso',union:'cel',efecto:'cel'};
let recMode=false,RC=null;const recCache={};
function recList(){return TREC[TOPICS[ti].id]||[]}
function jSteps(j){const ord=j.order||['admin','abs','first','sangre','dist','salida','union','efecto','elim'];
 const T={admin:'Administración · vía '+j.via,abs:'Absorción',first:'Primer paso por el hígado',sangre:'Transporte en la sangre',dist:'Distribución: llega a '+j.organL,
  salida:j.barrier==='bhe'?'Cruza la barrera hematoencefálica':j.barrier==='luminal'?'Actúa sin salir del vaso':'Sale del capilar al tejido',union:'Se une a '+j.recL,efecto:'Efecto',elim:'Metabolismo y eliminación'};
 return ord.filter(k=>j.tx[k]).map(k=>({k,st:STT[k],title:T[k],x:j.tx[k],path:j.r[k],hl:(j.hl&&j.hl[k])||(k==='first'?['higado']:k==='dist'?[j.organ]:[])}))}
function ficha(j){const pct=clamp((j.logP+2)/7)*100;
 return `<div class="ficha"><span><b>Vía</b>${j.via}</span><span class="lpw"><b>Liposolubilidad</b>${j.lipo} (logP ${String(j.logP).replace('.',',')})<i class="lp"><s style="left:${pct.toFixed(0)}%"></s></i><em><u>hidrofílico</u><u>lipofílico</u></em></span>
 <span><b>Unión a proteínas</b>${j.union}</span><span><b>Biodisponibilidad</b>${j.F}</span><span><b>Órgano diana</b>${j.organL}</span><span><b>Receptor</b>${j.recL}</span>
 <span><b>Metabolismo</b>${j.met}</span><span><b>Eliminación</b>${j.elimL}</span><span><b>Vida media</b>${j.th}</span><span><b>Cruza la barrera hematoencefálica</b>${j.bhe}</span></div>`}
/* ---------- utilidades ---------- */
function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.85)');g.addColorStop(.6,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
function mkPoints(n,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
 const p=new THREE.Points(g,new THREE.PointsMaterial({size,map:RC.glow,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));p.frustumCulled=false;return p}
const hsh=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const C3=h=>new THREE.Color(h);
const RM=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.45,clearcoat:.25,clearcoatRoughness:.3,sheen:.3,sheenColor:new THREE.Color('#ffd9d0'),envMapIntensity:.4,...o});
function meshOf(m){const q=b64d(m.pos,Uint16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=m.min[a]+q[i]/65535*(m.max[a]-m.min[a])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(b64d(m.nor,Int8Array),3,true));g.setIndex(new THREE.BufferAttribute(b64d(m.idx,m.i32?Uint32Array:Uint16Array),1));return g}
/* ---------- iniciar ---------- */
function rcInit(){const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.95;
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1.7,.005,300),ctl=new THREE.OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.enablePan=false;
 scene.environment=new THREE.PMREMGenerator(r).fromScene(new THREE.RoomEnvironment(),.04).texture;
 const dl=new THREE.DirectionalLight('#fff1e4',1);dl.position.set(3,5,6);const rim=new THREE.DirectionalLight('#8f7bff',.9);rim.position.set(-4,2,-5);scene.add(dl,rim,new THREE.HemisphereLight('#cfd8ff','#2a1838',.45));
 const S={r,scene,cam,ctl,G:{body:new THREE.Group(),vaso:new THREE.Group(),cel:new THREE.Group()},labels:[],host:null,goal:null,hold:0,t:0,st:0,su:0};
 for(const k in S.G){S.G[k].visible=false;scene.add(S.G[k])}
 ctl.addEventListener('start',()=>{S.hold=1});RC=S;S.glow=glowTex();S.ro=new ResizeObserver(()=>rcSize());return S}
function rcSize(){if(!RC||!RC.host)return;const w=RC.host.clientWidth,h=RC.host.clientHeight;if(!w||!h)return;RC.r.setSize(w,h,false);RC.cam.aspect=w/h;RC.cam.updateProjectionMatrix()}
/* ---------- escala 1: el cuerpo ---------- */
function rcBody(d){const S=RC,g=S.G.body;S.bodyD=d;S.org={};S.pts={};for(const k in d.pts)S.pts[k]=new THREE.Vector3(...d.pts[k]);
 for(const m of d.meshes){const geo=meshOf(m);let mat;
  if(m.name==='piel')mat=new THREE.MeshPhysicalMaterial({color:OCOL.piel,transparent:true,opacity:.1,roughness:.4,depthWrite:false,side:THREE.FrontSide,envMapIntensity:.6});
  else mat=RM(OCOL[m.name]||'#ccc',{transparent:true,opacity:.8,depthWrite:m.name!=='pulmones',emissive:'#000'});
  const me=new THREE.Mesh(geo,mat);me.renderOrder=m.name==='piel'?5:m.name==='pulmones'?3:1;S.org[m.name]=me;g.add(me)}
 S.route=new THREE.Group();g.add(S.route);S.seg=null;S.bp=mkPoints(90,.022);g.add(S.bp)}
function curveOf(keys){return new THREE.CatmullRomCurve3(keys.map(k=>RC.pts[k].clone()),false,'centripetal',.5)}
function rcRoute(j){const S=RC;S.route.clear();
 jSteps(j).filter(s=>s.st==='body'&&s.path).forEach(s=>{const c=curveOf(s.path);S.route.add(new THREE.Mesh(new THREE.TubeGeometry(c,80,.0035,6,false),new THREE.MeshBasicMaterial({color:'#e9b949',transparent:true,opacity:.16,depthWrite:false})))})}
function rcBodyStep(j,s){const S=RC;if(S.segM){S.G.body.remove(S.segM);S.segM.geometry.dispose()}
 const c=curveOf(s.path);S.curve=c;S.segM=new THREE.Mesh(new THREE.TubeGeometry(c,120,.006,8,false),new THREE.MeshBasicMaterial({color:'#ffd66b',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));S.G.body.add(S.segM);
 for(const k in S.org){const m=S.org[k];if(k==='piel')continue;const on=s.hl.includes(k);m.material.emissive.set(on?'#e9b949':'#000');m.material.emissiveIntensity=on?.2:0;m.material.opacity=on?.95:(k==='pulmones'?.22:k==='arterias'?.5:.6);m.material.depthWrite=on||k!=='pulmones'}
 const box=new THREE.Box3();c.getPoints(40).forEach(p=>box.expandByPoint(p));const ctr=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3()).length();
 const dist=Math.max(sz*1.9,.85);S.goal={t:ctr,p:ctr.clone().add(new THREE.Vector3(.42,.16,1).normalize().multiplyScalar(dist))};
 const L=[];const a=s.path[0],b=s.path[s.path.length-1];if(PTN[a])L.push([PTN[a],S.pts[a],'#bfeeff','pt']);if(PTN[b]&&b!==a)L.push([PTN[b],S.pts[b],'#e9b949','pt']);
 s.hl.forEach(o=>{if(S.org[o]&&ORGN[o]){const bb=new THREE.Box3().setFromObject(S.org[o]);const p=bb.getCenter(new THREE.Vector3());if(!L.some(l=>l[1].distanceTo(p)<.06))L.push([ORGN[o],p,'#f6dfa4','org'])}});
 setLabels(L)}
function rcBodyFrame(j,s,u,t){const S=RC,n=90,P=S.bp.geometry.attributes.position.array,Cc=S.bp.geometry.attributes.color.array,gold=C3('#ffd66b'),met=C3('#b48cff'),v=new THREE.Vector3();
 const Fv=j.Fv??1,metF=j.metF??.5;
 for(let i=0;i<n;i++){const sp=((t*.11+i/n)%1);S.curve.getPointAt(sp,v);const jit=.012;v.x+=(hsh(i)-.5)*jit;v.y+=(hsh(i+7)-.5)*jit;v.z+=(hsh(i+3)-.5)*jit;
  P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;let col=gold;
  if(s.k==='first'&&sp>.82&&hsh(i+11)>Fv)col=met;if(s.k==='elim'&&hsh(i+5)<metF)col=met;
  const f=Math.min(1,sp*8,(1-sp)*8)*.95+.05;Cc[i*3]=col.r*f;Cc[i*3+1]=col.g*f;Cc[i*3+2]=col.b*f}
 S.bp.geometry.attributes.position.needsUpdate=true;S.bp.geometry.attributes.color.needsUpdate=true;
 for(const k of s.hl){const m=S.org[k];if(m)m.material.emissiveIntensity=.14+.1*Math.sin(t*4)}}
/* ---------- escala 2: el capilar ---------- */
function rcVasoBuild(){const S=RC,g=S.G.vaso,R=.55;g.clear();const V={R};S.V=V;
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(R,R,7,64,1,true),new THREE.MeshPhysicalMaterial({color:'#ff9fb0',transparent:true,opacity:.2,roughness:.3,side:THREE.DoubleSide,depthWrite:false}));wall.rotation.z=Math.PI/2;g.add(wall);V.wall=wall;
 V.rings=[];for(let x=-3;x<=3;x+=1.2){const t=new THREE.Mesh(new THREE.TorusGeometry(R,.014,8,64),new THREE.MeshBasicMaterial({color:'#ffc2cf',transparent:true,opacity:.5}));t.rotation.y=Math.PI/2;t.position.x=x;g.add(t);V.rings.push(t)}
 V.pores=new THREE.Group();for(let i=0;i<26;i++){const a=hsh(i)*6.28,x=-3+hsh(i+9)*6,t=new THREE.Mesh(new THREE.TorusGeometry(.055,.012,6,16),new THREE.MeshBasicMaterial({color:'#7fdcff'}));
  t.position.set(x,Math.cos(a)*R,Math.sin(a)*R);t.lookAt(x,0,0);t.userData={a,x};V.pores.add(t)}g.add(V.pores);
 const lat=new THREE.LatheGeometry([[0,.06],[.12,.075],[.2,.06],[.24,0],[.2,-.06],[.12,-.075],[0,-.06]].map(p=>new THREE.Vector2(p[0],p[1])),24);
 V.rbc=new THREE.InstancedMesh(lat,RM('#c41530',{roughness:.5,sheenColor:new THREE.Color('#ff6070')}),14);V.rbcS=[];for(let i=0;i<14;i++)V.rbcS.push({x:-3.5+hsh(i)*7,r:hsh(i+2)*.25,a:hsh(i+4)*6.28,rx:hsh(i+6)*3,sp:.5+hsh(i+8)*.2});g.add(V.rbc);
 V.alb=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.06,1),RM('#3f8fe0',{roughness:.5}),30);V.albS=[];for(let i=0;i<30;i++)V.albS.push({x:-3.5+hsh(i+20)*7,r:hsh(i+21)*.4,a:hsh(i+22)*6.28,sp:.45+hsh(i+23)*.25});g.add(V.alb);
 V.cells=new THREE.Group();for(let i=0;i<7;i++){const a=i/7*6.28+.3,x=-2.6+i*.85,c=new THREE.Mesh(new THREE.SphereGeometry(.55,24,16),new THREE.MeshPhysicalMaterial({color:'#9b7bff',transparent:true,opacity:.14,roughness:.3,depthWrite:false}));
  c.position.set(x,Math.cos(a)*1.45,Math.sin(a)*1.45);const nu=new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),RM('#7b5cff',{transparent:true,opacity:.55}));c.add(nu);V.cells.add(c)}g.add(V.cells);
 V.astro=new THREE.Group();for(let i=0;i<9;i++){const a=hsh(i+40)*6.28,x=-3+i*.75,f=new THREE.Mesh(new THREE.SphereGeometry(.22,16,10),RM('#3fbf7f',{transparent:true,opacity:.6}));f.scale.set(1,.35,1);
  f.position.set(x,Math.cos(a)*(R+.08),Math.sin(a)*(R+.08));f.lookAt(x,0,0);f.rotateX(Math.PI/2);V.astro.add(f)}g.add(V.astro);
 V.drug=mkPoints(60,.2);V.drug.material.blending=THREE.NormalBlending;g.add(V.drug);V.efx=mkPoints(1,.01);V.ds=[];for(let i=0;i<60;i++)V.ds.push({alb:i%30,x:-3.5+hsh(i+50)*7,r:hsh(i+51)*.35,a:hsh(i+52)*6.28,sp:.45+hsh(i+53)*.25,out:0,pore:i%26})}
function rcVasoStep(j,s){const S=RC,V=S.V,bhe=j.barrier==='bhe',fen=j.barrier==='fenestrado'||j.barrier==='continuo'&&false;
 V.astro.visible=bhe;V.pores.visible=j.barrier==='fenestrado';V.rings.forEach(r=>{r.material.color.set(bhe?'#7fffd4':'#ffc2cf');r.material.opacity=bhe?.9:.45});
 V.cells.visible=s.k==='salida'&&j.barrier!=='luminal';V.bound=j.unionF;V.lipo=j.logP>1;V.mode=s.k;V.barrier=j.barrier;
 V.ds.forEach((d,i)=>{d.bound=hsh(i+60)<j.unionF&&!(i<3&&j.unionF>.9);d.out=0});
 S.goal={t:new THREE.Vector3(0,0,0),p:new THREE.Vector3(1.3,1.1,3.4)};
 const L=[['Glóbulo rojo',null,'#ff8fa0','rbc'],['Albúmina',null,'#7fc8ff','alb'],['Fármaco libre',null,'#ffd66b','free'],['Pared del capilar (endotelio)',new THREE.Vector3(.2,V.R+.05,-.2),'#ffc2cf','x']];
 if(j.unionF>.3)L.push(['Fármaco unido a la albúmina',null,'#ffd66b','bound']);
 if(bhe)L.push(['Uniones estrechas + pies de astrocitos (barrera)',new THREE.Vector3(.6,-V.R-.12,0),'#7fffd4','x']);
 if(j.barrier==='fenestrado')L.push(['Poros del endotelio',null,'#7fdcff','pore']);
 if(s.k==='salida'&&j.barrier!=='luminal')L.push([j.cellL,V.cells.children[3].position.clone().add(new THREE.Vector3(0,.62,0)),'#cdb8ff','x']);
 if(j.barrier==='luminal'&&s.k==='salida')L.push([j.recL+' en la superficie del endotelio',new THREE.Vector3(.4,V.R+.02,.1),'#e9b949','x']);
 setLabels(L)}
function rcVasoFrame(j,s,u,t,dt){const S=RC,V=S.V,m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(1,1,1),p=new THREE.Vector3(),e=new THREE.Euler();
 const wrap=x=>x>3.5?x-7:x;
 V.rbcS.forEach((b,i)=>{b.x=wrap(b.x+dt*b.sp);p.set(b.x,Math.cos(b.a)*b.r,Math.sin(b.a)*b.r);q.setFromEuler(e.set(b.rx+t*.3,0,Math.PI/2+.3*Math.sin(t+i)));m.compose(p,q,sc);V.rbc.setMatrixAt(i,m)});V.rbc.instanceMatrix.needsUpdate=true;
 const AP=[];V.albS.forEach((b,i)=>{b.x=wrap(b.x+dt*b.sp);p.set(b.x,Math.cos(b.a+t*.2)*b.r,Math.sin(b.a+t*.2)*b.r);AP.push(p.clone());m.compose(p,q.identity(),sc);V.alb.setMatrixAt(i,m)});V.alb.instanceMatrix.needsUpdate=true;
 const P=V.drug.geometry.attributes.position.array,C=V.drug.geometry.attributes.color.array,gold=C3('#ffd66b'),pale=C3('#e9c070');
 V.ds.forEach((d,i)=>{let x,y,z;
  if(d.bound){const a=AP[d.alb];x=a.x+.07;y=a.y+.05;z=a.z}
  else{d.x=wrap(d.x+dt*d.sp);const ang=d.a+t*.3;let r=d.r;
   if(V.mode==='salida'){d.out=Math.min(1,d.out+dt*.22*(.6+hsh(i)));const o=ease(d.out);
    if(V.barrier==='luminal'){r=lerp(d.r,V.R-.05,o)}
    else if(V.lipo){r=lerp(d.r,V.R+.75,o)}
    else if(V.barrier==='bhe'){r=d.r+(V.R-.06-d.r)*Math.abs(Math.sin(o*Math.PI*1.5))}
    else{const pr=V.pores.children[d.pore].userData;const tx=pr.x,ta=pr.a;d.x=lerp(d.x,tx,Math.min(1,o*1.4));r=lerp(d.r,V.R+.7,Math.max(0,o*1.6-.6));x=d.x;y=Math.cos(lerp(ang,ta,o))*r;z=Math.sin(lerp(ang,ta,o))*r;}
   }
   if(x===undefined){x=d.x;y=Math.cos(ang)*r;z=Math.sin(ang)*r}}
  P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;const c=d.bound?pale:gold,f=d.bound?.55:1;C[i*3]=c.r*f;C[i*3+1]=c.g*f;C[i*3+2]=c.b*f});
 V.drug.geometry.attributes.position.needsUpdate=true;V.drug.geometry.attributes.color.needsUpdate=true;
 /* rótulos que siguen a los objetos */
 const free=V.ds.findIndex(d=>!d.bound),bnd=V.ds.findIndex(d=>d.bound);
 S.labels.forEach(l=>{if(l[3]==='rbc'){const b=V.rbcS[2];l[1]=new THREE.Vector3(b.x,Math.cos(b.a)*b.r+.12,Math.sin(b.a)*b.r)}
  if(l[3]==='alb'){l[1]=AP[5].clone().add(new THREE.Vector3(0,.1,0))}
  if(l[3]==='free'&&free>=0)l[1]=new THREE.Vector3(P[free*3],P[free*3+1]+.08,P[free*3+2]);
  if(l[3]==='bound'&&bnd>=0)l[1]=new THREE.Vector3(P[bnd*3],P[bnd*3+1]-.1,P[bnd*3+2]);
  if(l[3]==='pore')l[1]=V.pores.children[4].position.clone().add(new THREE.Vector3(0,.08,0))})}
/* ---------- escala 3: la célula y el receptor real ---------- */
function rcCelBuild(j,d){const S=RC,g=S.G.cel;g.traverse(o=>{if(o.isMesh&&o.geometry!==GEO.sph&&o.geometry!==GEO.cyl)o.geometry.dispose()});g.clear();const Cc={d};S.Cc=Cc;
 Cc.ribs=d.chains.map(ch=>{const rb=ribbon(ch);rb.userData.ch=ch;g.add(rb);return rb});
 let R=0;for(const ch of d.chains)for(let a=0;a<3;a++)R=Math.max(R,Math.abs(ch.min[a]),Math.abs(ch.max[a]));R=Math.max(R,4);Cc.R=R;Cc.cut=Math.max(.8,R*.25);
 const lig=sticks(d.lig,'#e9b949',.085,'#f6e7b0');Cc.lig=lig;g.add(lig);
 Cc.pocket=new THREE.Vector3(...((d.lig.copies&&d.lig.copies[0][1])||[0,0,0]));
 /* membranas según el lugar */
 const memAt=(y,rad,label)=>{rad=Math.max(rad,5.5);const heads=[],tails=[];const foot=[];Cc.ribs.forEach(rb=>{const pa=rb.geometry.attributes.position;for(let i=0;i<pa.count;i+=7){const yy=pa.getY(i);if(Math.abs(yy-y)<2.2)foot.push([pa.getX(i),pa.getZ(i)])}});
  for(let x=-rad;x<=rad;x+=.85)for(let z=-rad;z<=rad;z+=.85){const px=x+(hsh(x*13+z)-.5)*.3,pz=z+(hsh(z*7-x)-.5)*.3;if(px*px+pz*pz>rad*rad||pz>Cc.cut)continue;if(foot.some(([fx,fz])=>(fx-px)**2+(fz-pz)**2<.7))continue;heads.push([px,pz])}
  const n=heads.length*2,hm=new THREE.InstancedMesh(SPH(),RM('#f2a65a',{roughness:.5}),n),tm=new THREE.InstancedMesh(CYL(),RM('#cdbb98',{roughness:.6}),n);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),k={i:0};
  heads.forEach(([x,z])=>{for(const sg of[1,-1]){m.compose(new THREE.Vector3(x,y+sg*1.95,z),q,new THREE.Vector3(.36,.36,.36));hm.setMatrixAt(k.i,m);m.compose(new THREE.Vector3(x,y+sg*1.05,z),q,new THREE.Vector3(.09,1.5,.09));tm.setMatrixAt(k.i,m);k.i++}});
  hm.count=tm.count=k.i;g.add(hm,tm);return [label,new THREE.Vector3(rad*.45,y+2.6,-rad*.3),'#f2a65a','x']};
 const L=[];const seen=new Set();d.chains.forEach(ch=>{if(!seen.has(ch.name)){seen.add(ch.name);L.push([ch.name,new THREE.Vector3(...ch.anchor),ch.col,'ch'])}});
 L.push([d.lig.name,Cc.pocket.clone(),'#e9b949','lig']);d.cof.forEach(c=>L.push([c.name,cen(c.pos),'#ff8fc7','cof']));
 const minY=Math.min(...d.chains.map(c=>c.min[1])),maxY=Math.max(...d.chains.map(c=>c.max[1]));Cc.minY=minY;Cc.maxY=maxY;
 const cx=j.ctx;Cc.top=maxY+4;
 if(cx==='membrana'){L.push(memAt(d.memY??0,R*1.05,j.memL||'Membrana celular'));L.push(['Afuera de la célula',new THREE.Vector3(-R*.9,(d.memY??0)+4.2,0),'#a9a4c0','x']);L.push(['Adentro (citoplasma)',new THREE.Vector3(-R*.9,(d.memY??0)-4.2,0),'#a9a4c0','x'])}
 if(cx==='re'||cx==='endotelio'||cx==='superficie')L.push(memAt(d.memY??(minY-2.1),R*1.15,j.memL||(cx==='re'?'Membrana del retículo endoplásmico (esquema)':cx==='superficie'?'Membrana de la célula (esquema)':'Membrana del endotelio (esquema)')));
 if(cx==='sinapsis'){L.push(memAt(maxY+2.6,R*1.1,'Neurona presináptica'));L.push(memAt(minY-2.6,R*1.1,'Neurona postsináptica'));L.push(['Hendidura sináptica',new THREE.Vector3(-R*.8,0,0),'#a9a4c0','x'])}
 if(cx==='bacteria'){L.push(memAt(maxY+2.6,R*1.1,'Membrana interna de la bacteria (esquema)'));L.push(memAt(maxY+9,R*1.1,'Membrana externa con porinas (esquema)'));L.push(['Periplasma y peptidoglicano',new THREE.Vector3(-R*.8,maxY+5.8,0),'#a9a4c0','x'],['Citoplasma bacteriano',new THREE.Vector3(-R*.8,maxY-1,0),'#a9a4c0','x']);Cc.top=maxY+13}
 if(cx==='nucleo'){const env=new THREE.Mesh(new THREE.SphereGeometry(R*1.45,48,32),new THREE.MeshPhysicalMaterial({color:'#9b7bff',transparent:true,opacity:.1,side:THREE.DoubleSide,depthWrite:false}));g.add(env);
  const dna=new THREE.Group();for(const ph of[0,Math.PI]){const pts=[];for(let k=0;k<=120;k++){const x=-R*1.1+k/120*R*2.2,a=k/120*Math.PI*8+ph;pts.push(new THREE.Vector3(x,minY-.9+Math.cos(a)*.45,Math.sin(a)*.45))}
   dna.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),200,.1,8),PHM(ph?'#5ad1ff':'#9b7bff',{emissive:'#000'})))}g.add(dna);Cc.dna=dna;
  L.push(['Núcleo',new THREE.Vector3(R*1.05,R*1.05,0),'#cdb8ff','x'],['ADN',new THREE.Vector3(R*.9,minY-.9,.5),'#5ad1ff','x']);L.push(memAt(R*1.45+4.5,R*1.4,'Membrana celular'));Cc.top=R*1.45+9}
 /* trayectoria del fármaco hasta su bolsillo */
 const out=Cc.pocket.clone().normalize();if(out.length()<.1)out.set(0,0,1);
 const startY=cx==='re'||cx==='endotelio'?0:Cc.top;const start=cx==='re'?Cc.pocket.clone().add(new THREE.Vector3(0,3,R*1.2)):new THREE.Vector3(Cc.pocket.x*.4,startY,Cc.pocket.z*.4+R*.3);
 Cc.path=new THREE.CatmullRomCurve3([start,Cc.pocket.clone().add(out.clone().multiplyScalar(R*.55)).setY(Math.max(Cc.pocket.y+1.5,Math.min(start.y,Cc.pocket.y+R*.6))),Cc.pocket.clone()],false,'centripetal');
 Cc.L=L;Cc.efx=mkPoints(70,.5);g.add(Cc.efx);Cc.efxS=[...Array(70)].map((_,i)=>({a:hsh(i)*6.28,r:hsh(i+1),h:hsh(i+2),t0:hsh(i+3)}))}
function rcCelStep(j,s){const S=RC,Cc=S.Cc;if(!Cc)return;const L=Cc.L.slice();
 if(s.k==='efecto'&&j.efx)L.push([j.efx.n,j.efx.where==='poro'?new THREE.Vector3(0,(Cc.d.memY??0)-4.6,0):j.efx.where==='abajo'?new THREE.Vector3(Cc.R*.5,Cc.minY-1,0):new THREE.Vector3(Cc.R*.6,Cc.maxY+1.2,0),j.efx.c,'x']);
 setLabels(L);const R=Cc.R;
 S.goal=s.k==='union'?{t:Cc.pocket.clone().multiplyScalar(.6),p:Cc.pocket.clone().multiplyScalar(.6).add(new THREE.Vector3(R*.5,R*.45,R*2.3+2))}:{t:new THREE.Vector3(0,j.ctx==='nucleo'||j.ctx==='bacteria'?R*.6:0,0),p:new THREE.Vector3(R*.7,R*.6,R*3.1+4)};
 Cc.ribs.forEach(rb=>{rb.material.emissive=C3('#000');rb.material.emissiveIntensity=0})}
function rcCelFrame(j,s,u,t){const S=RC,Cc=S.Cc;if(!Cc)return;const tt=s.k==='union'?ease(clamp(u*1.35)):1;
 const p=Cc.path.getPointAt(tt);Cc.lig.position.copy(p).sub(Cc.pocket);Cc.lig.rotation.set((1-tt)*2.2,(1-tt)*3.1,(1-tt)*1.3);
 Cc.lig.children.forEach(o=>{if(o.material&&o.material.emissive){o.material.emissive.set('#e9b949');o.material.emissiveIntensity=.15+.12*Math.sin(t*5)}});
 const on=s.k==='efecto'||(s.k==='union'&&tt>=1);
 Cc.ribs.forEach(rb=>{const gl=on&&(!j.glow||j.glow.includes(rb.userData.ch.ch));rb.material.emissive.set(gl?'#e9b949':'#000');rb.material.emissiveIntensity=gl?.12+.1*Math.sin(t*3):0});
 if(Cc.dna&&s.k==='efecto')Cc.dna.children.forEach(m=>{m.material.emissive.set('#5ad1ff');m.material.emissiveIntensity=.3+.25*Math.sin(t*4)});
 const P=Cc.efx.geometry.attributes.position.array,C=Cc.efx.geometry.attributes.color.array,col=C3(j.efx?j.efx.c:'#fff'),show=s.k==='efecto'&&j.efx,my=Cc.d.memY??0,R=Cc.R;
 Cc.efxS.forEach((e,i)=>{let x=0,y=0,z=0,f=0;if(show){const age=(u*1.6-e.t0*.8);f=age>0?1:0;
   if(j.efx.where==='poro'){const k=((t*.35+e.h)%1);x=Math.cos(e.a)*.5*e.r;z=Math.sin(e.a)*.5*e.r;y=lerp(my+5,my-5,k);f*=Math.min(1,k*6,(1-k)*6)}
   else if(j.efx.where==='abajo'){x=(e.r-.5)*R*1.6;z=(e.h-.5)*R*1.2;y=Cc.minY-1.2+Math.sin(t+e.a)*.4}
   else{x=(e.r-.5)*R*1.8;z=(e.h-.5)*R*1.4;y=Cc.maxY+.6+e.t0*2.2+Math.sin(t*1.3+e.a)*.3}}
  P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;C[i*3]=col.r*f;C[i*3+1]=col.g*f;C[i*3+2]=col.b*f});
 Cc.efx.geometry.attributes.position.needsUpdate=true;Cc.efx.geometry.attributes.color.needsUpdate=true}
/* ---------- rótulos ---------- */
function setLabels(L){RC.labels=L;const h=$('rctags');if(!h)return;h.innerHTML=L.map(l=>`<span class="m3tag ${l[3]==='lig'?'lig':''}" style="--c:${l[2]}">${l[0]}</span>`).join('');RC.tagEls=[...h.children]}
function rcTags(){const S=RC;if(!S.tagEls)return;const w=S.host.clientWidth,h=S.host.clientHeight,v=new THREE.Vector3(),grp=S.G[S.cur];
 S.labels.forEach((l,i)=>{const el=S.tagEls[i];if(!el)return;if(!l[1]){el.style.opacity=0;return}v.copy(l[1]);v.project(S.cam);if(v.z>1||!S.showL){el.style.opacity=0;return}
  el.style.opacity=1;el.style.transform=`translate(${(v.x*.5+.5)*w}px,${(-v.y*.5+.5)*h}px) translate(-50%,-50%)`})}
/* ---------- control de pasos ---------- */
function rcGo(k){const S=RC,j=S.j,s=S.steps[k];S.k=k;S.u=0;S.ts=0;S.hold=0;S.cur=s.st;for(const g in S.G)S.G[g].visible=g===s.st;
 if(s.st==='body')rcBodyStep(j,s);else if(s.st==='vaso')rcVasoStep(j,s);else rcCelStep(j,s);
 $('steps').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',i===k));
 $('rccap').innerHTML=`<span class="st">Paso ${k+1} de ${S.steps.length} · ${s.title}</span>${s.x}`;
 const fade=$('rcfade');if(fade){fade.classList.remove('on');void fade.offsetWidth;fade.classList.add('on')}
 if(S.prevSt!==s.st){const g=S.goal;S.cam.position.copy(g.p);S.ctl.target.copy(g.t)}S.prevSt=s.st}
function rcLoop(){if(!recMode||!RC||!RC.host)return;requestAnimationFrame(rcLoop);const S=RC,now=performance.now(),dt=Math.min(.1,(now-(S.last||now))/1000);S.last=now;
 if(!S.ready){S.r.render(S.scene,S.cam);return}
 const s=S.steps[S.k];if(playing){S.t+=dt;S.ts+=dt;const dur=(s.st==='body'?10:12)*(slow?1.6:1);S.u=clamp(S.ts/dur);if(S.ts>=dur+.8)rcGo((S.k+1)%S.steps.length)}
 if(S.goal&&!S.hold){S.ctl.target.lerp(S.goal.t,.045);S.cam.position.lerp(S.goal.p,.045)}
 S.ctl.update();
 if(s.st==='body')rcBodyFrame(S.j,s,S.u,S.t);else if(s.st==='vaso')rcVasoFrame(S.j,s,S.u,S.t,playing?dt:0);else rcCelFrame(S.j,s,S.u,S.t);
 S.r.render(S.scene,S.cam);rcTags()}
function stopRec(){if(RC&&RC.host){RC.ro.unobserve(RC.host);RC.host=null}}
function buildRec(){const ids=recList(),id=ctx.rec&&ids.includes(ctx.rec)?ctx.rec:ids[0];ctx.rec=id;const j=JRN[id];
 $('views').innerHTML=modeChips()+(ids.length>1?ids.map(m=>`<button class="chip" data-rec="${m}" aria-pressed="${m===id}">${JRN[m].n}</button>`).join(''):'');bindMode();
 $('views').querySelectorAll('[data-rec]').forEach(b=>b.onclick=()=>{ctx.rec=b.dataset.rec;buildRec()});
 $('sc').innerHTML=`<div class="m3 rec" id="rch"><div class="m3tags" id="rctags"></div><div class="rcfade" id="rcfade"></div><div class="m3load" id="rcload">Cargando el recorrido 3D…</div></div><span class="tag">anatomía y proteínas reales · rutas: esquema</span>`;
 $('ctl').hidden=false;$('ctl').innerHTML=`<button class="chip" data-r="lab" aria-pressed="true">Rótulos</button><button class="chip" data-r="view">Volver a la vista guiada</button><span class="rcnote">Arrastra para girar · pellizca para acercar</span>`;
 const steps=jSteps(j);$('steps').innerHTML=steps.map((s,i)=>`<button data-k="${i}" title="${esc(s.title)}">${i+1}</button>`).join('');$('b-play').hidden=false;$('b-slow').hidden=false;
 $('cap').innerHTML=`<div id="rccap"></div>${ficha(j)}`;
 const host=$('rch'),molId=j.mol;
 Promise.all([loadThree(),recCache.body||(recCache.body=fetch('recorrido.json').then(r=>{if(!r.ok)throw 0;return r.json()})),molCache[molId]||(molCache[molId]=fetch('mol/'+molId+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}))]).then(([,body,md])=>{
  if(!recMode||ctx.rec!==id||!document.body.contains(host))return;
  if(!RC){rcInit();rcBody(body);rcVasoBuild()}
  RC.host=host;host.insertBefore(RC.r.domElement,host.firstChild);RC.ro.observe(host);rcSize();RC.showL=true;
  RC.j=j;RC.steps=steps;rcRoute(j);rcCelBuild(j,md);RC.ready=true;RC.prevSt=null;
  $('steps').querySelectorAll('button').forEach(b=>b.onclick=()=>rcGo(+b.dataset.k));
  $('ctl').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{if(b.dataset.r==='lab'){RC.showL=!RC.showL;b.setAttribute('aria-pressed',RC.showL)}else RC.hold=0});
  const ld=$('rcload');if(ld)ld.remove();rcGo(0);rcLoop()})
 .catch(e=>{console.error(e);const l=$('rcload');if(l)l.textContent='No se pudo cargar el recorrido 3D. Revisa tu conexión.';delete recCache.body;delete molCache[molId]})}
