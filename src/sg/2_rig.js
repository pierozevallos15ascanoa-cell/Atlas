/* ===== maniquíes articulados (esquema original hecho con código) ===== */
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
/* K(t,[[t0,v0],[t1,v1],...]) interpola con suavizado; v puede ser número */
function K(t,keys){if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){const [t1,v1]=keys[i],[t0,v0]=keys[i-1];if(t<=t1){const u=sm((t-t0)/(t1-t0||1));return v0+(v1-v0)*u}}return keys[keys.length-1][1]}
function mat(c,o={}){return new THREE.MeshPhysicalMaterial({color:c,roughness:.5,clearcoat:.35,clearcoatRoughness:.4,sheen:.4,sheenColor:new THREE.Color('#ffffff'),envMapIntensity:.3,...o})}
function cap(r,len,m){const g=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.001,len-2*r),6,14),m);g.castShadow=true;return g}
function ball(r,m){const g=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);g.castShadow=true;return g}
/* crea un maniquí; dir: los miembros cuelgan hacia -Y en reposo */
function mannequin(o){const M={j:{}},skin=mat(o.skin),cloth=mat(o.top||o.skin),leg=mat(o.legs||o.skin),joint=mat(o.joint||'#cfd6e4',{roughness:.35});
 const J=(name,parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.order='XYZ';(parent||M.root).add(g);M.j[name]=g;return g};
 M.root=new THREE.Group();M.body=new THREE.Group();M.root.add(M.body);
 const pel=J('pelvis',M.body,0,0,0);{const pm=cap(.13,.3,leg);pm.rotation.z=Math.PI/2;pel.add(pm)}
 const sp=J('spine',pel,0,.06,0);const ab=cap(.12,.26,cloth);ab.position.y=.13;sp.add(ab);
 const ch=J('chest',sp,0,.24,0);const tor=cap(.11,.38,cloth);tor.rotation.z=Math.PI/2;tor.position.y=.17;tor.scale.set(1,1,.85);ch.add(tor);const tor2=cap(.13,.26,cloth);tor2.position.y=.07;tor2.scale.set(1.1,1,.72);ch.add(tor2);
 M.chestMesh=tor2;
 const nk=J('neck',ch,0,.26,0);const nm=cap(.05,.12,skin);nm.position.y=.05;nk.add(nm);
 const hd=J('head',nk,0,.1,0);const sk=ball(.105,skin);sk.position.set(0,.1,.01);sk.scale.set(.92,1.08,1);hd.add(sk);
 const nose=ball(.022,skin);nose.position.set(0,.09,.115);hd.add(nose);M.headMesh=sk;
 if(o.hair){const h=ball(.108,mat(o.hair,{roughness:.8}));h.position.set(0,.13,-.01);h.scale.set(.95,.9,1);hd.add(h)}
 for(const [s,x] of [['R',-1],['L',1]]){
  const sh=J('sh'+s,ch,x*.2,.2,0);sh.add(ball(.055,joint));const ua=cap(.05,.29,o.sleeve?mat(o.sleeve):cloth);ua.position.y=-.145;sh.add(ua);
  const el=J('el'+s,sh,0,-.29,0);el.add(ball(.045,joint));const fa=cap(.042,.26,skin);fa.position.y=-.13;el.add(fa);
  const wr=J('wr'+s,el,0,-.26,0);const hm=cap(.04,.13,skin);hm.position.y=-.06;hm.scale.set(1,1,.55);wr.add(hm);
  const hip=J('hip'+s,pel,x*.1,-.04,0);hip.add(ball(.07,joint));const th=cap(.075,.44,leg);th.position.y=-.22;hip.add(th);
  const kn=J('kn'+s,hip,0,-.44,0);kn.add(ball(.062,joint));const sh2=cap(.058,.42,o.shin?leg:skin);sh2.position.y=-.21;kn.add(sh2);
  const an=J('an'+s,kn,0,-.42,0);an.add(ball(.045,joint));const ft=cap(.045,.2,o.shoe?mat(o.shoe):skin);ft.rotation.x=Math.PI/2;ft.position.set(0,-.04,.06);ft.scale.set(1.15,1,.7);an.add(ft);
  const toe=J('toe'+s,an,0,-.045,.165);const hx=cap(.022,.06,o.shoe?mat(o.shoe):skin);hx.rotation.x=Math.PI/2;hx.position.set(-x*.022,0,.025);toe.add(hx);
  const toes=J('toes'+s,an,x*.02,-.045,.155);for(let k=0;k<4;k++){const t=cap(.014,.045,o.shoe?mat(o.shoe):skin);t.rotation.x=Math.PI/2;t.position.set(x*k*.018,0,.018-k*.006);toes.add(t);t.userData.k=k}
 }
 M.len={ua:.29,fa:.26};M.reset=()=>{for(const k in M.j)M.j[k].rotation.set(0,0,0);M.body.position.set(0,0,0);M.body.rotation.set(0,0,0)};return M}
/* IK de 2 huesos para el brazo: lleva la muñeca al punto T (mundo) con el codo hacia "pole" */
let _q,_q2,_down;
function armIK(M,s,T,pole){if(!_q){_q=new THREE.Quaternion();_q2=new THREE.Quaternion();_down=V3(0,-1,0)}const sh=M.j['sh'+s],el=M.j['el'+s];sh.parent.updateMatrixWorld(true);
 const S=sh.getWorldPosition(new THREE.Vector3()),a=M.len.ua,b=M.len.fa;let d=S.distanceTo(T);const dir=T.clone().sub(S).normalize();d=Math.min(d,(a+b)*.999);
 const cosA=(a*a+d*d-b*b)/(2*a*d),sinA=Math.sqrt(Math.max(0,1-cosA*cosA));const n=pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
 const E=S.clone().add(dir.clone().multiplyScalar(a*cosA)).add(n.multiplyScalar(a*sinA));
 sh.parent.getWorldQuaternion(_q);_q2.setFromUnitVectors(_down,E.clone().sub(S).normalize());sh.quaternion.copy(_q.invert().multiply(_q2));sh.updateMatrixWorld(true);
 const Tc=S.clone().add(dir.multiplyScalar(d));el.parent.getWorldQuaternion(_q);_q2.setFromUnitVectors(_down,Tc.sub(E).normalize());el.quaternion.copy(_q.invert().multiply(_q2));el.updateMatrixWorld(true);
 M.j['wr'+s].rotation.set(0,0,0)}
/* posturas del paciente: lugar del cuerpo en el mundo */
const BED={w:.9,l:2.0,h:.76};
function posture(P,kind){P.reset();for(const k in P.j){const o=P.j[k];if(o.userData.p0)o.position.copy(o.userData.p0)}const b=P.root;b.rotation.set(0,0,0);
 if(kind==='supino'){b.position.set(0,BED.h+.12,.05);b.rotation.x=-Math.PI/2;for(const s of'RL'){P.j['sh'+s].rotation.z=(s==='R'?-1:1)*.14}}
 if(kind==='sentado'){b.position.set(0,.6,0);for(const s of'RL'){P.j['hip'+s].rotation.x=-Math.PI/2;P.j['kn'+s].rotation.x=Math.PI/2;P.j['sh'+s].rotation.set(-.15,0,(s==='R'?-1:1)*.15);P.j['el'+s].rotation.x=-.6}}
 if(kind==='pie'){b.position.set(0,.98,0);for(const s of'RL'){P.j['sh'+s].rotation.z=(s==='R'?-1:1)*.08}}
 P.chestMesh.scale.set(1.1,1,.72);P.j.toesR.children.forEach(c=>c.rotation.y=0);P.root.updateMatrixWorld(true)}
const wp=(M,j)=>M.j[j].getWorldPosition(new THREE.Vector3());
/* punto del cuerpo del paciente en coordenadas de su pelvis (x der−/izq+, y arriba, z adelante) */
const onBody=(P,x,y,z)=>P.j.pelvis.localToWorld(V3(x,y,z));
