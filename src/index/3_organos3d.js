/* ---------- 3D ---------- */
if(!window.THREE){$('loading').textContent='No se pudo cargar el visor 3D.';}
else{
const stage=$('stage');
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio,2));THREE.ColorManagement&&(THREE.ColorManagement.legacyMode=false);renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
stage.prepend(renderer.domElement);$('loading').remove();
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(36,1,.1,100);
camera.position.set(0,.4,9);
const controls=new THREE.OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.enablePan=false;controls.minDistance=4;controls.maxDistance=16;controls.autoRotate=!matchMedia('(prefers-reduced-motion:reduce)').matches;controls.autoRotateSpeed=1.1;

const ANCHORS={"Ventrículo izquierdo": [1.609, -0.309, 0.67], "Ventrículo derecho": [-0.355, -0.446, 1.467], "Aurícula derecha": [-1.618, 0.058, 0.322], "Aurícula izquierda": [0.678, 0.227, -1.516], "Arco aórtico": [-0.172, 2.658, -0.645], "Tronco pulmonar": [0.193, 1.176, 0.994], "Vena cava superior": [-1.376, 2.247, -0.179], "Descendente anterior": [0.908, 0.019, 1.148], "Coronaria derecha": [-0.572, -1.108, -0.06]};
const VS=`varying vec3 vN;varying vec3 vV;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 mv=modelViewMatrix*p;vN=normalize(normalMatrix*n);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`;
const FS=`uniform vec3 c1;uniform vec3 c2;uniform float t;uniform float a;varying vec3 vN;varying vec3 vV;
void main(){float f=pow(1.-abs(dot(vN,vV)),2.);vec3 col=mix(c1,c2,f);float s=.88+.12*sin(gl_FragCoord.y*.7+t*3.);gl_FragColor=vec4(col*(.22+1.5*f)*s,(.10+.9*f)*a);}`;
const uT={value:0};
const holo=(c1,c2,a=1)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{c1:{value:new THREE.Color(c1)},c2:{value:new THREE.Color(c2)},t:uT,a:{value:a}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});

/* corazón real: BodyParts3D (DBCLS), CC BY 4.0 */
const heart=new THREE.Group();heart.position.y=-.45;
const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;
scene.add(new THREE.HemisphereLight('#bcd4ff','#2a0c18',.55));
const key=new THREE.DirectionalLight('#fff4ea',1.6);key.position.set(3,5,6);scene.add(key);
const rim=new THREE.DirectionalLight('#7f9bff',1.3);rim.position.set(-5,2,-4);scene.add(rim);
const rim2=new THREE.DirectionalLight('#c77dff',.8);rim2.position.set(5,-2,-5);scene.add(rim2);
const MAT={
 miocardio:{color:'#86242a',roughness:.46,clearcoat:.5,clearcoatRoughness:.3,sheen:.6,sheenColor:new THREE.Color('#ff6b6b')},
 valvulas:{color:'#ead8c2',roughness:.55},
 papilares:{color:'#9b2830',roughness:.5,clearcoat:.4},
 aorta:{color:'#c7343c',roughness:.35,clearcoat:.8,clearcoatRoughness:.25},
 pulmonar:{color:'#3e6fd0',roughness:.35,clearcoat:.8,clearcoatRoughness:.25},
 cavas:{color:'#2f58b8',roughness:.38,clearcoat:.7},
 venas_pulmonares:{color:'#c24656',roughness:.38,clearcoat:.7},
 coronarias:{color:'#e0383f',roughness:.3,clearcoat:.9,clearcoatRoughness:.2},
 venas_cardiacas:{color:'#3f6ad4',roughness:.3,clearcoat:.9,clearcoatRoughness:.2}};
const realMats={},holoMats={},parts={};
const holoBy={aorta:['#7a1f8f','#ff8be8'],coronarias:['#ff4fb3','#ffd1f3'],pulmonar:['#1d3d9e','#8fe3ff'],cavas:['#1d3d9e','#8fe3ff'],venas_cardiacas:['#1d3d9e','#8fe3ff'],venas_pulmonares:['#7a1f8f','#ff8be8']};
let realStyle=true,inside=false;
function applyMats(){const see=inside||cond;for(const k in parts){const m=parts[k];m.material=realStyle?realMats[k]:holoMats[k];
  if(realStyle&&k==='miocardio'){const tr=see&&!cutMode;m.material.transparent=tr;m.material.opacity=tr?(cond?.14:.22):1;m.material.depthWrite=!tr;m.material.needsUpdate=true}}
  if(realStyle)for(const k in parts){if(k==='miocardio')continue;const M=realMats[k],g=cond&&!cutMode;if(M.transparent!==g){M.transparent=g;M.opacity=g?(k==='valvulas'||k==='papilares'?.3:.14):1;M.depthWrite=!g;M.needsUpdate=true}}
  const clip=cutMode?[cutPlane]:[];for(const M of[...Object.values(realMats),...Object.values(holoMats),...HI.mats]){if(M.clippingPlanes!==clip&&(M.clippingPlanes||[]).length!==clip.length){M.clippingPlanes=clip;M.needsUpdate=true}}
  if(HI.cap)HI.cap.visible=cutMode>0&&realStyle;for(const c of HI.cav)c.visible=inside&&realStyle&&!cutMode&&!cond;if(HI.cond)HI.cond.visible=cond;
  if(act&&act.ready){const sh=ORG[act.id].shell;for(const k in act.parts){const m=act.parts[k];m.material=realStyle?act.real[k]:act.holo[k];
    if(realStyle&&sh.includes(k)){const g0=(ORG[act.id].glass||{})[k];m.material.transparent=inside||!!g0;m.material.opacity=inside?(g0?Math.min(g0,.12):.16):(g0||1);m.material.depthWrite=!(inside||g0);m.material.needsUpdate=true}}}}
const b64=(s,T)=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new T(b.buffer)};
fetch('corazon.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(data=>{
  for(const m of data.meshes){const q=b64(m.pos,Uint16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=m.min[a]+q[i]/65535*(m.max[a]-m.min[a])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(b64(m.nor,Int8Array),3,true));g.setIndex(new THREE.BufferAttribute(b64(m.idx,Uint16Array),1));g.computeBoundingSphere();
    const k=MAT[m.name]?m.name:'miocardio';realMats[k]=new THREE.MeshPhysicalMaterial({envMapIntensity:.55,...MAT[k],side:THREE.DoubleSide});const h=holoBy[k]||['#3b2aa8','#9fd8ff'];holoMats[k]=holo(h[0],h[1]);
    const mesh=new THREE.Mesh(g,realMats[k]);mesh.name=k;parts[k]=mesh;heart.add(mesh)}
  applyMats();$('loading2')?.remove();loadInterior()})
 .catch(()=>{const l=$('loading2');if(l)l.textContent='No se pudo cargar el corazón 3D.'});
const heartTags=Object.entries(ANCHORS).map(([n,v])=>({n,v:new THREE.Vector3(...v)}));

/* interior del corazón (corazon_interior.json): cavidades reales, planos de corte y
   sistema de conducción (esquema calculado sobre el tabique y el endocardio reales) */
let cutMode=0,cond=false;const cutPlane=new THREE.Plane(),cutLocal=new THREE.Plane();
const HI={ready:false,mats:[],cav:[],cap:null,cond:null,inTags:[],condTags:[],spark:[],cm:{}};
function loadInterior(){
  fetch('corazon_interior.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
    const CAV={cav_vi:'#d8343c',cav_ai:'#d8343c',cav_vd:'#3a63d6',cav_ad:'#3a63d6'};
    for(const m of d.meshes){const q=b64(m.pos,Uint16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=m.min[a]+q[i]/65535*(m.max[a]-m.min[a])}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(b64(m.nor,Int8Array),3,true));g.setIndex(new THREE.BufferAttribute(b64(m.idx,Uint16Array),1));
      const mat=new THREE.MeshPhysicalMaterial({color:CAV[m.name],roughness:.3,clearcoat:.6,transparent:true,opacity:.42,depthWrite:false,envMapIntensity:.6});HI.mats.push(mat);
      const mesh=new THREE.Mesh(g,mat);mesh.renderOrder=1;mesh.visible=false;HI.cav.push(mesh);heart.add(mesh)}
    /* tapa del corte: las caras internas del miocardio cortado se ven como músculo seccionado */
    if(parts.miocardio){const cm=new THREE.MeshStandardMaterial({color:'#b4544c',roughness:.75,side:THREE.BackSide,emissive:'#3a0d0d',emissiveIntensity:.6});HI.mats.push(cm);HI.cap=new THREE.Mesh(parts.miocardio.geometry,cm);HI.cap.visible=false;heart.add(HI.cap)}
    HI.planes=d.planes;HI.axes=d.axes;
    /* sistema de conducción (esquema) */
    const G=new THREE.Group();G.visible=false;HI.cond=G;heart.add(G);
    const CM={sa:'#ffd36b',av:'#ffc15a',his:'#ffb347',rama_der:'#ff9f45',rama_izq:'#ff9f45',purkinje:'#ffcf7a'};
    for(const k in CM){HI.cm[k]=new THREE.MeshPhysicalMaterial({color:CM[k],emissive:'#ff8a1f',emissiveIntensity:.55,roughness:.35,clearcoat:.7});HI.mats.push(HI.cm[k])}
        /* tubo con grosor variable: f(u) da el radio relativo a lo largo del trayecto */
    const tube=(c,r,f,seg,rad)=>{const g=new THREE.TubeGeometry(c,seg,r,rad,false),pa=g.attributes.position,ctr=new THREE.Vector3(),v=new THREE.Vector3();
      for(let i=0;i<=seg;i++){c.getPointAt(i/seg,ctr);const k=f(i/seg);for(let j=0;j<=rad;j++){const ix=i*(rad+1)+j;v.fromBufferAttribute(pa,ix).sub(ctr).multiplyScalar(k).add(ctr);pa.setXYZ(ix,v.x,v.y,v.z)}}
      g.computeVertexNormals();return g};
    const spindle=u=>Math.max(.12,Math.pow(Math.sin(Math.PI*u),.6)),out=u=>Math.max(.3,1-.7*u)*Math.min(1,.4+u*6);
    for(const nd of d.conduccion.nodes){const c=new THREE.CatmullRomCurve3(nd.pts.map(p=>new THREE.Vector3(...p)),false,'centripetal');G.add(new THREE.Mesh(tube(c,nd.r,spindle,64,28),HI.cm[nd.k]))}
    HI.paths=[];for(const ph of d.conduccion.paths){const c=new THREE.CatmullRomCurve3(ph.pts.map(p=>new THREE.Vector3(...p)),false,'centripetal');
      const pk=ph.k==='purkinje';G.add(new THREE.Mesh(tube(c,ph.r,pk?(u=>Math.max(.25,1-.75*u)):out,Math.max(20,ph.pts.length*(pk?6:12)),pk?8:16),HI.cm[ph.k]));
      if(!pk){const s=new THREE.Mesh(new THREE.SphereGeometry(ph.r*.9,20,14),HI.cm[ph.k]);s.position.copy(c.getPoint(0));G.add(s)}
      HI.paths.push({c,t:ph.t,k:ph.k});
      if(ph.k!=='purkinje'){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:bokeh,color:'#fff1c2',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.setScalar(.22);sp.visible=false;G.add(sp);HI.spark.push({sp,c,t:ph.t})}}
    const T=o=>Object.entries(o).map(([n,v])=>({n,v:new THREE.Vector3(...v)}));HI.inTags=T(d.anchors_in);HI.condTags=T(d.anchors_cond);
    HI.ready=true;applyMats();if(!act&&view==='sistemas')setScene()}).catch(e=>console.error(e))}
function setCutPlane(){if(!HI.ready||!cutMode)return;const P=cutMode===1?HI.planes.cuatro:HI.planes.corto,n=new THREE.Vector3(...P.n),u=+$('cutpos').value/100;
  const off=cutMode===1?(u-.5)*1.6:u*HI.axes.len*.85;cutLocal.setFromNormalAndCoplanarPoint(n,new THREE.Vector3(...P.p).addScaledVector(n,off))}
function heartTagList(){if(cond&&!cutMode)return HI.condTags;let l=heartTags;if((inside&&realStyle)||cutMode)l=l.concat(HI.inTags);if(cond)l=l.concat(HI.condTags);return l}

/* otros sistemas: BodyParts3D (DBCLS), se cargan al elegirlos. Ver scripts/extraer_sistemas.py */
const BP4='Modelo anatómico: BodyParts3D, © DBCLS, CC BY 4.0';
const ORG={
 renal:{file:'rinon.json',shell:['rinones'],note:BP4,scale:1.15},
 resp:{file:'pulmones.json',shell:['lobulo_superior_derecho','lobulo_medio','lobulo_inferior_derecho','lobulo_superior_izquierdo','lobulo_inferior_izquierdo'],scale:.8,y:0,note:'Modelo anatómico: BodyParts3D 4.0 (CC BY 4.0); pulmones de BodyParts3D 3.0 (CC BY-SA 2.1 JP); © DBCLS'},
 neuro:{file:'encefalo.json',shell:['sustancia_blanca','frontal','parietal','temporal','occipital','insula_cingulo','cerebelo'],rotY:-Math.PI/2,note:BP4},
 endo:{file:'endocrino.json',shell:[],minD:1.2,note:BP4+'. En gris: órganos de referencia.'},
 dig:{file:'digestivo.json',shell:['higado','estomago'],note:BP4},
 cpulm:{file:'circulacion_pulmonar.json',shell:[],scale:.85,y:.1,note:'BodyParts3D 4.0 (CC BY 4.0) y 3.0 para los pulmones (CC BY-SA 2.1 JP), © DBCLS. En gris: referencia.'},
 cereb:{file:'cerebelo.json',rotY:Math.PI*.6,scale:1.25,occTol:.25,shell:['vermis','lobulo_anterior','lobulo_posterior','amigdalas','floculos'],minD:1.5,note:'Cerebelo: BodyParts3D 3.0 (CC BY-SA 2.1 JP); tronco, ventrículo y arterias: BodyParts3D 4.0 (CC BY 4.0), © DBCLS. Lóbulos, pedúnculos y núcleos: esquema.'},
 medula:{file:'medula.json',shell:[],minD:.5,glass:{dura:.2,vertebras:.22},note:'Vértebras, tronco y arterias vertebrales: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Médula, meninges y nervios: esquema trazado por el conducto vertebral real.'},
 mcorte:{file:'medula_corte.json',rotX:1.42,scale:3.4,x:-.69,y:1.61,z:-3.82,shell:['vertebra'],minD:.5,glass:{vertebra:.28,duramadre:.55,piamadre:.5,lcr:.14,aracnoides:.45,manga_dural:.55,ligamento_dentado:.75},note:'Vértebra C6: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Médula, meninges, raíces y vasos: esquema.'},
 mcorte_t:{file:'medula_corte_t.json',rotX:1.42,scale:4.6,x:-.4,y:-1.33,z:-7.62,shell:['vertebra'],minD:.5,glass:{vertebra:.28,duramadre:.55,piamadre:.5,lcr:.14,aracnoides:.45,manga_dural:.55,ligamento_dentado:.75},note:'Vértebra T6: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Médula, meninges, raíces, tronco simpático y vasos: esquema.'},
 mcorte_l:{file:'medula_corte_l.json',rotX:1.42,scale:4.0,x:-.38,y:-1.07,z:-5.66,shell:['vertebra'],minD:.5,glass:{vertebra:.28,duramadre:.55,piamadre:.5,lcr:.14,aracnoides:.45,manga_dural:.55,ligamento_dentado:.75},note:'Vértebra T12: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Médula, meninges, raíces y vasos: esquema.'},
 arterias:{file:'arterias.json',shell:[],scale:1.45,y:.5,minD:1,note:BP4+'. En gris: esqueleto de referencia.'},
 venas:{file:'venas.json',shell:[],scale:1.45,y:.5,minD:1,note:BP4+'. En gris: esqueleto de referencia.'},
 mi:{file:'miembro_inferior.json',shell:[],scale:1.45,y:.5,minD:1,glass:{huesos:.3},note:BP4+'. Miembro inferior derecho; huesos translúcidos.'},
 rvasc:{file:'rinon_vasos.json',shell:[],scale:.85,x:.35,minD:1,glass:{rinon:.32,suprarrenal:.6},note:BP4+'. Riñón izquierdo en vidrio.'},
 rcorte:{file:'rinon_corte.json',shell:[],matte:['capsula','corteza','seno','piramides','calices','orina'],scale:1.05,minD:1,occTol:.15,note:'Contorno, mitad posterior, vasos renales y uréter: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Corteza, pirámides, cálices y vasos intrarrenales: esquema.'},
 tiroides:{file:'tiroides.json',shell:['tiroides'],scale:1.05,minD:1,occTol:.15,glass:{yugulares:.45},note:'Laringe, tráquea, esófago y vasos: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Tiroides, paratiroides y nervio recurrente: esquema (BodyParts3D no trae la glándula).'},
 bronq:{file:'bronquios.json',shell:[],scale:.95,y:.1,minD:1,note:'BodyParts3D 4.0 (CC BY 4.0) y 3.0 para los pulmones (CC BY-SA 2.1 JP), © DBCLS. En gris: pulmones de referencia.'},
 laringe:{file:'laringe.json',shell:['cartilagos','membranas','musculos','epiglotis'],scale:1.1,minD:1,note:BP4},
 hipofisis:{file:'hipofisis.json',shell:[],scale:.7,rotY:-Math.PI*.4,minD:1,occTol:.3,glass:{tercer_ventriculo:.55,hipotalamo:.75},note:BP4},
 higado:{file:'higado.json',shell:['cou1','cou2','cou3','cou4','cou5','cou6','cou7','cou8'],scale:1.05,minD:1,note:BP4},
 pancreas:{file:'pancreas_duodeno.json',shell:['pancreas','duodeno'],scale:1.1,minD:1,note:BP4+'. En gris: estómago de referencia.'},
 inf:{file:'bacteria.json',shell:['capsula','membrana_externa'],scale:1.55,y:.1,minD:1,occTol:.2,glass:{capsula:.28},note:'Esquema original hecho con código (no es un modelo de microscopía): bacilo gramnegativo tipo E. coli en corte, grosor de las capas exagerado.'},
 loc:{file:'esqueleto.json',shell:[],scale:1.45,y:.5,minD:1,note:BP4},
 musculos:{file:'musculos.json',shell:[],scale:1.45,y:.5,minD:1,note:BP4+'. En gris: esqueleto de referencia.'},
 hombro:{file:'hombro.json',shell:['deltoides'],scale:1.05,minD:1,note:BP4+'. Hombro derecho.'},
 rodilla:{file:'rodilla.json',shell:['cuadriceps','isquiotibiales','sartorio','cintilla_iliotibial','gastrocnemio','soleo','compartimento_anterior'],scale:1.1,y:.25,rotY:-.5,minD:1,note:BP4+'. Miembro inferior izquierdo.'},
 repro:{file:'reproductor.json',shell:[],scale:.5,y:-.05,x:.25,minD:1,note:BP4+'. En gris: pelvis y fémures de referencia.'},
 vaso_capas:{file:'vaso_capas.json',shell:['a_adventicia','v_adventicia'],matte:['a_intima','a_lei','a_media','a_lee','a_adventicia','v_intima','v_media','v_adventicia'],scale:1.1,rotX:.22,y:.35,minD:.4,occTol:.2,note:'Pared vascular: esquema hecho con código (proporciones de los libros de histología).'},
 piel_capas:{file:'piel_capas.json',shell:['estrato_corneo','epidermis','dermis_papilar','dermis_reticular','hipodermis'],glass:{dermis_papilar:.42,dermis_reticular:.32,hipodermis:.34},matte:['estrato_corneo','epidermis','dermis_papilar','dermis_reticular','hipodermis','fascia'],scale:1,rotX:.38,y:.2,minD:.4,occTol:.2,note:'Piel en capas: esquema hecho con código (proporciones de los libros de histología).'},
 estomago_capas:{file:'estomago_capas.json',shell:['mucosa','submucosa'],glass:{mucosa:.5,submucosa:.35},matte:['mucosa','muscular_mucosa','submucosa','m_oblicua','m_circular','m_longitudinal','serosa'],scale:.74,rotX:.38,y:.42,minD:.4,occTol:.2,note:'Pared gástrica: esquema hecho con código (proporciones de los libros de histología).'},
 utero_capas:{file:'utero_capas.json',shell:['perimetrio','ligamento_ancho'],glass:{ligamento_ancho:.4,vejiga:.25,recto:.3},matte:['perimetrio','miometrio','endometrio_basal','endometrio_funcional','cavidad'],scale:.95,rotX:-.55,y:.1,x:.35,minD:.4,occTol:.2,note:'Útero en capas y ligamentos: esquema. Pelvis, vejiga y recto: BodyParts3D, © DBCLS, CC BY 4.0.'},
 repro_f:{file:'reproductor_f.json',shell:['utero','vagina'],glass:{vagina:.55},scale:.62,y:-.02,x:.35,minD:1,occTol:.2,note:'Útero, trompas, ovarios, vagina, ligamentos y arterias uterinas: esquema. Pelvis, vejiga, recto e ilíacas: BodyParts3D, © DBCLS, CC BY 4.0.'},
 plexo:{file:'plexo_braquial.json',shell:[],scale:1.1,x:.15,minD:1,occTol:.15,glass:{huesos:.35,vertebras:.4,escalenos:.35},note:'Nervios: esquema trazado sobre la anatomía real. Huesos, escalenos y arterias: BodyParts3D 4.0, © DBCLS, CC BY 4.0 (no trae nervios periféricos).'},
 nervios_msup:{file:'nervios_msup.json',shell:[],scale:1.3,y:.3,x:.2,minD:1,occTol:.15,glass:{huesos:.3,vertebras:.35,escalenos:.35,retinaculo:.5},note:'Nervios: esquema trazado sobre la anatomía real. Huesos y arterias: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Brazo derecho.'},
 plexo_ls:{file:'plexo_lumbosacro.json',shell:[],scale:1.05,x:.15,minD:1,occTol:.15,glass:{huesos:.3,vertebras:.35,musculos:.3},note:'Nervios: esquema trazado sobre la anatomía real. Huesos, psoas, piriforme y arterias: BodyParts3D 4.0, © DBCLS, CC BY 4.0.'},
 nervios_mi:{file:'nervios_mi.json',shell:[],scale:1.35,y:.25,x:.2,minD:1,occTol:.15,glass:{huesos:.3,vertebras:.35,musculos:.3},note:'Nervios: esquema trazado sobre la anatomía real. Huesos y arterias: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Pierna derecha.'},
 vias:{file:'vias.json',shell:[],rotY:-.32,scale:1.6,y:.5,glass:{giro_precentral:.42,giro_poscentral:.42,capsula_interna:.4,talamo:.55,tronco:.26,cerebelo:.2,medula:.24},minD:.3,occTol:.2,note:'Corteza, cápsula interna, tálamo, tronco y cerebelo: BodyParts3D 4.0, © DBCLS, CC BY 4.0. Médula y vías nerviosas: esquema.'},
 pares:{file:'pares_craneales.json',shell:[],glass:{cerebelo:.25,base_craneo:.55,cara:.3,ojos:.5,ecm:.35,lengua:.6},scale:1.05,rotX:.5,x:.2,y:.05,minD:1,occTol:.12,note:'Nervios: esquema trazado sobre la anatomía real; óptico, ramas del oculomotor, troclear y oftálmico son reales. Tronco, cerebelo, huesos, ojos, lengua, músculos y carótidas: BodyParts3D 4.0, © DBCLS, CC BY 4.0.'},
 ojo:{file:'ojo.json',shell:['esclera'],glass:{esclera:.35,cornea:.4,vitreo:.25},scale:.8,y:.1,minD:1,occTol:.15,note:BP4+'. Ojo y órbita derechos; en gris: huesos de la órbita.'},
 craneo:{file:'craneo.json',shell:[],scale:1,minD:1,note:BP4},
 columna:{file:'columna.json',shell:[],scale:1.45,y:.3,minD:1,note:BP4+'. En gris: primeras y últimas costillas.'},
 mano:{file:'mano.json',shell:['tenar','hipotenar','interoseos','flexores'],scale:1.05,minD:1,occTol:.15,note:BP4+'. Mano derecha, vista palmar.'},
 pie:{file:'pie.json',shell:['plantares','tendones'],scale:1.45,minD:1,occTol:.15,note:BP4+'. Pie izquierdo.'},
 boca:{file:'boca.json',shell:['lengua','encias'],glass:{encias:.55},scale:.82,minD:1,occTol:.15,note:BP4+'. En gris: maxilares, palatinos y mandíbula.'},
 diafragma:{file:'diafragma.json',shell:['intercostales_ext','intercostales_int'],scale:1.05,minD:1,occTol:.15,note:BP4+'. En gris: costillas, esternón y columna.'},
 bazo_timo:{file:'bazo_timo.json',shell:[],scale:1,minD:1,occTol:.15,glass:{estomago:.45},note:BP4+'. En gris: costillas y esternón.'},
 aorta:{file:'aorta.json',shell:[],scale:1.5,y:.35,minD:2.5,note:BP4+'. En gris: corazón, riñones y vía aérea de referencia.'}};
const OMAT={g_motor:'#ff8f80',g_sens:'#86b4ff',talamo:'#e2a9cf',
 nv_i:'#7fe0c0',nv_vi:'#ff9a4d',nv_vii:'#ff7eb6',nv_viii:'#5ad1ff',nv_ix:'#b9a2ff',nv_x:'#ff5a5a',nv_xi:'#d9a86b',nv_xii:'#a6e35a',
 esclera:'#f2efe8',cornea:'#bfe6ff',iris:'#6b8fd6',cristalino:'#f4e7a8',vitreo:'#a9dcef',retina:'#e0766f',m_recto:'#c4525a',m_oblicuo:'#e0865a',m_elevador:'#d9a441',
 nv_optico:'#f2d36b',nv_iii:'#7cc47a',nv_iv:'#5aa8ff',nv_v1:'#c27df0',lagrimal:'#7fd3c7',tarso:'#e6c8b0',
 h_frontal:'#e8c9a0',h_parietal:'#9fc3e8',h_temporal:'#a6d6a0',h_occipital:'#e3cf8f',h_esfenoides:'#d79ad0',h_etmoides:'#f2b48a',h_cigoma:'#8fd3c7',h_maxilar:'#e7a2a2',h_cara:'#c9b8e8',h_mandibula:'#e8d6b0',h_hioides:'#f2d36b',diente:'#fbf8ef',
 v_cerv:'#8fd3c7',v_tor:'#e8d6b0',v_lum:'#e3b98f',v_sacro:'#d79a8a',
 h_carpo:'#f2c46b',h_metacarpo:'#e8d6b0',h_falange:'#f0e6d0',m_tenar:'#c95a4e',m_hipotenar:'#b5546e',m_interoseo:'#d0736a',
 h_tarso:'#f2c46b',h_metatarso:'#e8d6b0',m_plantar:'#c95a4e',m_tendon:'#d58a72',
 d_incisivo:'#fbf8ef',d_canino:'#f6e7b8',d_premolar:'#e9f2fb',d_molar:'#f1dfe9',encia:'#e48a93',lengua:'#d9707a',m_lengua:'#b04a63',m_paladar:'#e0865a',
 m_diafragma:'#c4525a',m_ic_ext:'#d0736a',m_ic_int:'#a8465a',m_escaleno:'#e0865a',vermis:'#e07b9a',lob_ant:'#f1d27b',lob_post:'#e09a63',amigdala:'#9fd39a',floculo:'#7fb3e8',pedunculo:'#f0e2c8',nucleo_cb:'#c9554f',
 medula:'#efe3cf',dura:'#d9c6a5',dura_corte:'#d9c6a5',raiz_ant:'#ff9a6b',raiz_post:'#7fc8ff',nervio:'#f2d36b',ganglio:'#e7b35a',
 sust_gris:'#8c5a6e',blanca_post:'#e6ecf4',blanca_post2:'#dde4ee',blanca_lat:'#f1e9db',blanca_ant:'#f6efe3',ependimo:'#4f9dff',pia:'#f0a6b8',lcr:'#5ad1ff',aracnoides:'#d6dde8',grasa:'#f2cf6b',
 corazon:'#86242a',porta:'#7b4bb5',vena_sup:'#6fa8ff',hueso:'#e8dcc4',rinon:'#8f3a35',suprarrenal:'#d9a441',arteria:'#c7343c',vena:'#2f58b8',ureter:'#e3c49a',vejiga:'#d79a8a',
 pulmon:'#e8a3a8',via_aerea:'#eadcc6',bronquio:'#f2d6ae',cartilago:'#cfe1ea',arteria_pulmonar:'#3e6fd0',vena_pulmonar:'#c24656',
 blanca:'#ebe4d8',frontal:'#e39a96',parietal:'#8fb6e3',temporal:'#9fd39a',occipital:'#e3cf8f',limbico:'#c79be0',cerebelo:'#e0a873',tronco:'#b4a2de',nucleos:'#6cc8dc',ventriculo:'#4f9dff',
 hipofisis:'#f2a65a',hipotalamo:'#c79be0',pineal:'#8fd3c7',timo:'#e7b3c0',pancreas:'#e8c27a',conducto:'#7fd3ff',gonada:'#d7c2e8',
 bseg1:'#ff6b6b',bseg2:'#ffa94d',bseg3:'#ffd43b',bseg4:'#69db7c',bseg5:'#38d9a9',bseg6:'#4dabf7',bseg7:'#748ffc',bseg8:'#b197fc',bseg9:'#f783ac',bseg10:'#e599f7',
 cou1:'#c9a227',cou2:'#e36b5d',cou3:'#f0a35e',cou4:'#e8d36a',cou5:'#7cc47a',cou6:'#4fb3a6',cou7:'#5f8fd6',cou8:'#9a7ad6',
 capsula:'#e6d3bd',corteza:'#c0574c',piramide:'#6a1f30',estria:'#8f4256',caliz:'#efe9e0',orina:'#5fb3d9',
 tiroides:'#b5483f',paratiroides:'#e0a43a',
 capsula_b:'#9fd8c8',membrana_ext:'#e8c06a',peptidoglicano:'#c7a3e8',membrana_int:'#f08a7a',porina:'#ffd58a',pbp:'#ff5fa2',adn:'#6fc3ff',girasa:'#ffef6a',plasmido:'#7cf0b0',ribosoma:'#b36a4f',flagelo:'#d9dbe6',motor:'#8f95a8',fimbria:'#cfe8d9',
 hueso_craneo:'#efe4cf',hueso_columna:'#e6d2a8',disco:'#7fc8e8',hueso_torax:'#efdcc0',hueso_msup:'#e9d9bf',hueso_pelvis:'#dcc39a',hueso_minf:'#e4d3b6',tendon:'#efe6d2',
 m_cuello:'#c96b6b',m_pecho:'#c44b55',m_abdomen:'#d77a5f',m_espalda:'#b04a63',m_hombro:'#d0605e',m_brazo:'#c2524f',m_antebrazo:'#d58a72',m_gluteo:'#a8465a',m_muslo:'#c95a4e',m_isquio:'#b5546e',m_pierna:'#d0736a',
 m_supra:'#f2b84b',m_infra:'#5fb3d9',m_redmen:'#7cc47a',m_subesc:'#b88be6',m_redmay:'#e07b9a',m_biceps:'#c95a4e',m_triceps:'#a8465a',m_coraco:'#d58a72',
 m_cuadri:'#c95a4e',m_sartorio:'#f2b84b',m_gemelo:'#b5546e',m_soleo:'#d0736a',m_popliteo:'#7cc47a',m_tibant:'#c2524f',
 testiculo:'#e8c0b0',epididimo:'#d79a6f',deferente:'#f2d36b',vesicula_sem:'#b5d68a',prostata:'#c97b5a',cavernoso:'#c96b7a',esponjoso:'#e3a0a8',
 utero:'#d98a86',endometrio:'#b0405a',serosa:'#f1c7bd',miometrio:'#c7615f',endo_basal:'#8e2546',endo_func:'#e07a92',cavidad:'#9a3a52',lig_ancho:'#e8d9cf',intima:'#f6e3dc',elastica:'#f2d36b',media:'#c4505a',media_v:'#b0607a',adventicia:'#e9d2b4',hematie:'#c0262e',corneo:'#efe0c8',epidermis:'#e6b896',dermis_p:'#f0b8b0',dermis_r:'#e8a49c',hipodermis:'#f3dc9a',fascia:'#d8d0e0',pelo:'#3a2a20',foliculo:'#c79a7c',sebacea:'#f2e27a',m_erector:'#c4505a',sudoripara:'#8fd0e0',corpusculo:'#d9c2ef',adiposo:'#f7e6a8',mucosa:'#e88a94',m_mucosa:'#b54a5a',submucosa:'#f3d9c6',m_obl:'#c75a5e',m_circ:'#b04652',m_long:'#d06a68',serosa_g:'#f1d3c8',gland_g:'#f6c2c8',parietal:'#ff9fb0',lig_susp:'#c9b3e6',lig_cardinal:'#e2c27a',lig_us:'#9fd0c4',lig_pc:'#9fc0e6',vagina:'#e6a3a6',trompa:'#eaa58f',ovario:'#efd6c4',
 nv_raiz:'#f2d36b',nv_div:'#f6e3a0',nv_lat:'#5fd18a',nv_post:'#ff9a4d',nv_med:'#5aa8ff',nv_mediano:'#c27df0',nv_axilar:'#ffc06b',nv_otro:'#e9e2b0',nv_frenico:'#7fe0d0',
 epiglotis:'#f0d58c',ligamento:'#d9e3ea',cuerda:'#ffffff',musculo:'#b8545a',
 esofago:'#d98c8c',estomago:'#e2978c',intestino:'#e7b08f',colon:'#c9997a',higado:'#7c302b',vesicula:'#4f9e5d',biliar:'#9acd5a',bazo:'#7b3b5c'};
const OHOLO={corazon:['#3b2aa8','#9fd8ff'],porta:['#5b2a9e','#d2a8ff'],vena_sup:['#1d3d9e','#8fe3ff'],arteria:['#7a1f8f','#ff8be8'],vena_pulmonar:['#7a1f8f','#ff8be8'],vena:['#1d3d9e','#8fe3ff'],arteria_pulmonar:['#1d3d9e','#8fe3ff']};
const org={};let act=null;const rc=new THREE.Raycaster(),occ=[];
const ldOrg=document.createElement('div');ldOrg.className='loading';ldOrg.style.pointerEvents='none';ldOrg.hidden=true;stage.append(ldOrg);
function getOrg(id){
  if(org[id])return org[id];
  const o=ORG[id],g=new THREE.Group();g.position.set(o.x||0,o.y??.25,o.z||0);g.scale.setScalar(o.scale||1);if(o.rotY)g.rotation.y=o.rotY;if(o.rotX)g.rotation.x=o.rotX;g.visible=false;scene.add(g);
  const r=org[id]={id,g,parts:{},real:{},holo:{},tags:[],ready:false,err:false};
  fetch(o.file).then(x=>{if(!x.ok)throw 0;return x.json()}).then(d=>{
    for(const m of d.meshes){const q=b64(m.pos,Uint16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=m.min[a]+q[i]/65535*(m.max[a]-m.min[a])}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setAttribute('normal',new THREE.BufferAttribute(b64(m.nor,Int8Array),3,true));geo.setIndex(new THREE.BufferAttribute(b64(m.idx,m.i32?Uint32Array:Uint16Array),1));geo.computeBoundingSphere();
      const ctx=m.mat==='contexto',gl=o.glass&&o.glass[m.name];
      r.real[m.name]=ctx?new THREE.MeshPhysicalMaterial({color:'#9aa6c4',roughness:.6,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide})
        :gl?new THREE.MeshPhysicalMaterial({color:OMAT[m.mat]||'#d8c7b5',roughness:.5,clearcoat:.4,transparent:true,opacity:gl,depthWrite:false,side:THREE.DoubleSide})
        :(o.matte||[]).includes(m.name)?new THREE.MeshStandardMaterial({color:OMAT[m.mat]||'#d8c7b5',roughness:.85,metalness:0,envMapIntensity:.35,side:THREE.DoubleSide})
        :new THREE.MeshPhysicalMaterial({color:OMAT[m.mat]||'#d8c7b5',roughness:.42,clearcoat:.5,clearcoatRoughness:.3,sheen:.3,sheenColor:new THREE.Color('#ffd9d0'),envMapIntensity:.55,side:THREE.DoubleSide});
      const h=OHOLO[m.mat]||['#3b2aa8','#9fd8ff'];r.holo[m.name]=holo(h[0],h[1],ctx?.3:1);
      const mesh=new THREE.Mesh(geo,r.real[m.name]);mesh.name=m.name;if(ctx||gl)mesh.renderOrder=2;r.parts[m.name]=mesh;g.add(mesh)}
    r.x=d.vias||null;r.tags=Object.entries(d.anchors||{}).map(([n,v])=>({n,v:new THREE.Vector3(...v)}));r.ready=true;
    if(act===r){applyMats();setScene()}})
   .catch(()=>{r.err=true;if(act===r){ldOrg.hidden=false;ldOrg.textContent='No se pudo cargar el modelo 3D.'}});
  return r}

