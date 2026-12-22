/* ===== 3D real: estructuras del PDB (dominio público) ===== */
const TMOL={receptor:['3SN6'],metabolismo:['2V0M'],farmacocinetica:['2BXD'],farmacodinamica:['8EF6','2PRG'],interacciones:['2V0M'],autonomo:['4EY7','4DAJ'],
 snc:['6HUP','8EF6'],cardio:['1O86','4ZUD','8WE8','8FHO','4AMJ','5MWY'],inflamacion:['3LN1','1M2Z'],antimicro:['3OCN','2XCT','6XG5','1BT5'],endocrino:['6PXV','7VSI','7KI0','1X70','6BAA','2PRG'],drogas:['4XP4'],toxicidad:['4EY7']};
const MOLINFO={
 '3SN6':{n:'Receptor β2 + proteína Gs (animado)',t:'Estructura real del <b>receptor β2-adrenérgico</b> unido a un agonista y a la proteína <b>Gs</b>, dentro de una membrana. La animación muestra los 5 pasos: unión, activación, intercambio GDP→GTP, disociación y formación de AMPc. Puedes girarla, pausarla y verla como átomos.'},
 '2V0M':{n:'CYP3A4 + ketoconazol',t:'El <b>citocromo P450 3A4</b> metaboliza cerca de la mitad de los fármacos. En el centro está el <b>grupo hemo</b> con su hierro, donde ocurre la oxidación (fase I). El <b>ketoconazol</b> (en esta estructura se unen dos moléculas apiladas) llena el bolsillo y su anillo imidazol se acerca al hierro: bloquea la enzima. Por eso es un <b>inhibidor potente</b>: sube el nivel de estatinas, ciclosporina, midazolam y otros fármacos que usan esta vía.'},
 '2BXD':{n:'Albúmina + warfarina',t:'La <b>albúmina</b> es la proteína más abundante del plasma y transporta muchos fármacos ácidos. La <b>warfarina</b> se une en el <b>sitio I</b> (subdominio IIA). Solo la fracción libre (≈ 1 %) actúa: si baja la albúmina (cirrosis, desnutrición) o si otro fármaco la desplaza, aumenta el efecto anticoagulante.'},
 '4EY7':{n:'Acetilcolinesterasa + donepezilo',t:'La <b>acetilcolinesterasa</b> degrada la acetilcolina en milisegundos. Su sitio activo está al fondo de una <b>garganta estrecha</b> recubierta de anillos aromáticos. El <b>donepezilo</b> la ocupa de punta a punta y la bloquea de forma reversible: más ACh en el cerebro (enfermedad de Alzheimer). Los <b>organofosforados</b> se unen en ese mismo sitio, a la serina catalítica, pero de forma irreversible: por eso hace falta pralidoxima.'},
 '6HUP':{n:'Receptor GABA-A + diazepam',t:'Canal de <b>cloro</b> formado por 5 subunidades (2 α1, 2 β3 y 1 γ2) alrededor de un poro central. El <b>GABA</b> se une entre β y α. El <b>diazepam</b> tiene su sitio clásico entre <b>α1 y γ2</b>, en la parte extracelular (el mismo sitio del flumazenil); en esta estructura también aparece en sitios dentro de la membrana. Las benzodiacepinas no abren el canal solas: aumentan el efecto del GABA.'},
 '1O86':{n:'ECA + lisinopril',t:'La <b>enzima convertidora de angiotensina</b> transforma angiotensina I en II y degrada la bradicinina. En su sitio activo hay un ion de <b>zinc</b>. El <b>lisinopril</b> imita al sustrato y se une al zinc: la enzima queda bloqueada. Al no degradarse la bradicinina, aparece la tos seca de los IECA.'},
 '3LN1':{n:'COX-2 + celecoxib',t:'La <b>COX-2</b> funciona como dímero (dos monómeros). Cada uno tiene un canal donde entra el ácido araquidónico y un grupo hemo. El <b>celecoxib</b> entra al canal y su grupo sulfonamida ocupa un <b>bolsillo lateral</b> que en la COX-1 está casi cerrado (allí la COX-1 tiene isoleucina y la COX-2 valina, en la posición 523): por eso es <b>selectivo</b> para la COX-2.'},
 '2PRG':{n:'PPAR-γ + rosiglitazona',t:'<b>PPAR-γ</b> es un <b>receptor nuclear</b>. Cuando un ligando se une a su bolsillo, cambia de forma y recluta un <b>coactivador</b> (en amarillo, un fragmento de SRC-1) que enciende genes del metabolismo de la glucosa y los lípidos: más sensibilidad a la insulina. La <b>rosiglitazona</b> es una tiazolidinediona, de la misma familia que la pioglitazona.'},
 '4XP4':{n:'Transportador de dopamina + cocaína',t:'<b>Transportador de dopamina</b> (de la mosca <i>Drosophila</i>, muy parecido al humano) con 12 hélices que cruzan la membrana. La <b>cocaína</b> se mete en el sitio central, donde se uniría la dopamina, y lo traba abierto hacia afuera: la dopamina no se recapta y se acumula en la sinapsis. Al lado se ven los iones de <b>sodio</b> que el transportador necesita para funcionar.'},
 '4ZUD':{n:'Receptor AT1 + olmesartán',t:'El <b>receptor AT1</b> (7 hélices que cruzan la membrana) es donde la <b>angiotensina II</b> contrae los vasos y libera aldosterona. Los <b>ARA II</b> (losartán, valsartán, olmesartán) ocupan su bolsillo y lo bloquean. Estructura real del receptor humano con olmesartán.'},
 '8WE8':{n:'Canal de Ca²⁺ tipo L + amlodipino',t:'La subunidad <b>α1 del canal Cav1.2</b> tiene 4 dominios que rodean un poro para el Ca²⁺. Las <b>dihidropiridinas</b> (amlodipino, nifedipino) se unen desde la membrana, entre los dominios III y IV, y lo mantienen cerrado: el músculo liso arterial se relaja. Estructura real humana.'},
 '8FHO':{n:'NCC + tiazida',t:'El <b>cotransportador Na⁺-Cl⁻</b> del túbulo distal funciona como dímero. Las <b>tiazidas</b> se meten en su vía de paso de iones desde la orina y lo traban. Estructura real humana con <b>politiazida</b> (misma familia que la hidroclorotiazida).'},
 '4AMJ':{n:'Receptor β1 + carvedilol',t:'Receptor <b>β1-adrenérgico</b> (el del corazón) con <b>carvedilol</b> en el bolsillo donde se uniría la noradrenalina. Estructura real del receptor de pavo, estabilizado; el bolsillo es casi idéntico al humano.'},
 '5MWY':{n:'Receptor mineralocorticoide + eplerenona',t:'Dominio de unión del <b>receptor mineralocorticoide</b>, un receptor nuclear. La <b>eplerenona</b> ocupa el lugar de la aldosterona y evita que el receptor encienda los genes de reabsorción de Na⁺.'},
 '6PXV':{n:'Receptor de insulina + insulina',t:'Parte externa del <b>receptor de insulina</b> (dos cadenas que forman una "T") con <b>insulinas</b> unidas. La unión acerca las partes internas del receptor, que se fosforilan entre sí (tirosina cinasa). Estructura real por criomicroscopía.'},
 '7VSI':{n:'SGLT2 + empagliflozina',t:'<b>SGLT2</b>, el transportador que reabsorbe la glucosa en el túbulo proximal, junto a su proteína acompañante <b>MAP17</b>. La <b>empagliflozina</b> ocupa el sitio de la glucosa y lo traba abierto hacia la orina. Estructura real humana.'},
 '7KI0':{n:'Receptor GLP-1 + semaglutida + Gs',t:'El <b>receptor de GLP-1</b> con la <b>semaglutida</b> (péptido en amarillo) metida entre sus hélices y acoplado por dentro a la proteína <b>Gs</b>. Estructura real.'},
 '1X70':{n:'DPP-4 + sitagliptina',t:'La <b>DPP-4</b> es una enzima (dímero) que corta el GLP-1 en minutos. La <b>sitagliptina</b> ocupa su sitio activo. Estructura real humana.'},
 '6BAA':{n:'Canal KATP + glibenclamida',t:'El <b>canal KATP</b> de la célula β: 4 subunidades <b>Kir6.2</b> forman el poro de K⁺ y 4 <b>SUR1</b> lo regulan (aquí se muestra una). La <b>glibenclamida</b> se une a SUR1 y cierra el canal: la célula se despolariza y libera insulina. Estructura real por criomicroscopía.'},
 '3OCN':{n:'PBP3 + ceftazidima',t:'La <b>proteína fijadora de penicilina 3</b> de Pseudomonas aeruginosa arma los puentes del peptidoglicano cuando la bacteria se divide. La <b>ceftazidima</b> (cefalosporina de 3.ª generación antipseudomónica) queda unida <b>de forma covalente</b> a la serina de su sitio activo: el anillo β-lactámico imita la terminal D-Ala-D-Ala y la enzima queda bloqueada. Estructura real.'},
 '2XCT':{n:'ADN girasa + ciprofloxacino',t:'La <b>ADN girasa</b> de S. aureus corta las dos hebras del ADN (en amarillo) para desenrollarlo. El <b>ciprofloxacino</b> se mete entre las bases justo en el corte y une la enzima al ADN roto, con un ion metálico de puente: la girasa no puede volver a cerrar el corte. Hay 2 moléculas, una en cada corte. Estructura real.'},
 '6XG5':{n:'Dihidrofolato reductasa + trimetoprima',t:'La <b>dihidrofolato reductasa</b> de E. coli usa NADPH para formar tetrahidrofolato, necesario para fabricar las bases del ADN. La <b>trimetoprima</b> ocupa el sitio del folato y se une ~50 000 veces más a la enzima bacteriana que a la humana: por eso es selectiva. Estructura real.'},
 '1BT5':{n:'β-lactamasa TEM-1 + imipenem',t:'La <b>β-lactamasa TEM-1</b> (la más común en E. coli, codificada en plásmidos) destruye penicilinas y cefalosporinas de primeras generaciones. Aquí atrapó al <b>imipenem</b> unido a su serina, pero no logra hidrolizarlo rápido: por eso los carbapenémicos resisten a esta enzima (no a las carbapenemasas). Estructura real.'},
 '1M2Z':{n:'Receptor de glucocorticoides + dexametasona',t:'Dominio de unión del <b>receptor de glucocorticoides</b> (un receptor nuclear) con <b>dexametasona</b> dentro de su bolsillo. Al unirse, el receptor cambia de forma y deja un surco donde se acopla un <b>coactivador</b> (en dorado, un fragmento de TIF2): así enciende genes antiinflamatorios y apaga los de citocinas, COX-2 y fosfolipasa A2. Por eso los corticoides actúan en horas, no en minutos. Estructura real humana.'},
 '4DAJ':{n:'Receptor muscarínico M3 + tiotropio',t:'El <b>receptor muscarínico M3</b> (7 hélices que cruzan la membrana; acoplado a Gq) contrae el músculo liso bronquial y estimula las glándulas. El <b>tiotropio</b>, un antimuscarínico inhalado de acción larga (EPOC, asma), se mete en el bolsillo de la acetilcolina, en la cara extracelular, y se suelta muy lento: una dosis al día. Estructura real (de rata, casi idéntica a la humana; sin la lisozima de fusión).'},
 '8EF6':{n:'Receptor μ + morfina + Gi',t:'<b>Receptor opioide μ</b> (7 hélices que cruzan la membrana) con <b>morfina</b> en su bolsillo y acoplado por su cara interna a la proteína <b>Gi</b> (Gαi, Gβ y Gγ). Es de la misma familia que el receptor β2, pero con Gi: baja el AMPc, abre canales de K⁺ y cierra canales de Ca²⁺. Resultado: menos transmisión del dolor.'}};
let mode3d=false,M3=null;const molCache={};
const loadScript=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s)});
let threeP=null;function loadThree(){if(window.THREE&&THREE.OrbitControls)return Promise.resolve();const B='https://cdn.jsdelivr.net/npm/three@0.147.0/';
 return threeP||(threeP=loadScript(B+'build/three.min.js').then(()=>Promise.all([loadScript(B+'examples/js/controls/OrbitControls.js'),loadScript(B+'examples/js/environments/RoomEnvironment.js')])))}
const ELC={O:'#ff4d4d',N:'#4f7dff',S:'#ffd23f',Cl:'#3ddc84',F:'#9be15d',Fe:'#ff8c3a',Zn:'#9aa7c7',Na:'#b38cff',P:'#ff9f1c',Br:'#c0602f',I:'#9b4dca'};
const b64d=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
const lin8=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)};
function m3init(){const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1.7,.05,200),ctl=new THREE.OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.autoRotate=true;ctl.autoRotateSpeed=.7;ctl.enablePan=false;
 const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;
 const dl=new THREE.DirectionalLight('#ffffff',1.1);dl.position.set(3,5,6);scene.add(dl,new THREE.AmbientLight('#8070c0',.35));
 const root=new THREE.Group();scene.add(root);
 const S={r,scene,cam,ctl,root,labels:[],showL:true,showP:true,goal:null,host:null,data:null};
 ctl.addEventListener('start',()=>{S.goal=null});
 const ro=new ResizeObserver(()=>m3size());S.ro=ro;return S}
function m3size(){if(!M3||!M3.host)return;const w=M3.host.clientWidth,h=M3.host.clientHeight;if(!w||!h)return;M3.r.setSize(w,h,false);M3.cam.aspect=w/h;M3.cam.updateProjectionMatrix()}
const PHM=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.38,clearcoat:.55,clearcoatRoughness:.3,envMapIntensity:.8,...o});
function ribbon(ch){const pos=[],nor=[],col=[],idx=[],RING=8,TH=.035;let base=0;
 for(const sg of ch.segs){const n=sg.n,q=sg.raw?sg.pos:b64d(sg.pos,Uint16Array),w=sg.raw?sg.w:b64d(sg.w,Int8Array),h=sg.raw?sg.h:b64d(sg.h,Uint8Array),c=sg.raw?sg.c:b64d(sg.c,Uint8Array);
  const P=[];for(let k=0;k<n;k++)P.push(new THREE.Vector3(...[0,1,2].map(a=>ch.min[a]+q[k*3+a]/65535*(ch.max[a]-ch.min[a]))));
  const T=new THREE.Vector3(),W=new THREE.Vector3(),Bv=new THREE.Vector3(),v=new THREE.Vector3(),nn=new THREE.Vector3();
  for(let k=0;k<n;k++){T.subVectors(P[Math.min(k+1,n-1)],P[Math.max(k-1,0)]).normalize();W.set(w[k*3]/127,w[k*3+1]/127,w[k*3+2]/127);W.addScaledVector(T,-W.dot(T)).normalize();Bv.crossVectors(T,W);
   const a=Math.max(h[k]/255*.25,TH+.004),b=TH,cr=lin8(c[k*3]),cg=lin8(c[k*3+1]),cb=lin8(c[k*3+2]);
   for(let j=0;j<RING;j++){const th=j/RING*Math.PI*2,cs=Math.cos(th),sn=Math.sin(th);v.copy(P[k]).addScaledVector(W,a*cs).addScaledVector(Bv,b*sn);pos.push(v.x,v.y,v.z);
    nn.copy(W).multiplyScalar(cs/a).addScaledVector(Bv,sn/b).normalize();nor.push(nn.x,nn.y,nn.z);col.push(cr,cg,cb)}}
  for(let k=0;k<n-1;k++)for(let j=0;j<RING;j++){const a0=base+k*RING+j,a1=base+k*RING+(j+1)%RING;idx.push(a0,a0+RING,a1,a1,a0+RING,a1+RING)}
  base+=n*RING}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
 return new THREE.Mesh(g,PHM('#ffffff',{vertexColors:true,side:THREE.DoubleSide}))}
const GEO={},SPH=()=>GEO.sph||(GEO.sph=new THREE.SphereGeometry(1,18,12)),CYL=()=>GEO.cyl||(GEO.cyl=new THREE.CylinderGeometry(1,1,1,10,1));
function sticks(set,cC,r,bondC){const g=new THREE.Group(),byEl={};set.el.forEach((e,i)=>(byEl[e]||(byEl[e]=[])).push(i));const m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3();
 for(const e in byEl){const ion=['Zn','Na','Fe','Mg','Ca'].includes(e)&&!set.bonds.some(([a,b])=>byEl[e].includes(a)||byEl[e].includes(b)),rad=ion?.16:e==='C'?r:r*1.1;
  const im=new THREE.InstancedMesh(SPH(),PHM(e==='C'?cC:ELC[e]||'#d0d0d0',{roughness:.3,emissive:ion?ELC[e]||'#888':'#000',emissiveIntensity:ion?.25:0}),byEl[e].length);
  byEl[e].forEach((i,k)=>{m.compose(p.set(...set.pos[i]),q.identity(),s.setScalar(rad));im.setMatrixAt(k,m)});g.add(im)}
 if(set.bonds.length){const im=new THREE.InstancedMesh(CYL(),PHM(bondC,{roughness:.35}),set.bonds.length),a=new THREE.Vector3(),b=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),d=new THREE.Vector3();
  set.bonds.forEach(([i,j],k)=>{a.set(...set.pos[i]);b.set(...set.pos[j]);d.subVectors(b,a);q.setFromUnitVectors(up,d.clone().normalize());m.compose(p.addVectors(a,b).multiplyScalar(.5),q,s.set(r*.42,d.length(),r*.42));im.setMatrixAt(k,m)});g.add(im)}
 return g}
const cen=pts=>{const v=new THREE.Vector3();pts.forEach(p=>v.x+=p[0]/pts.length);pts.forEach(p=>{v.y+=p[1]/pts.length;v.z+=p[2]/pts.length});return v};
function m3show(d){const S=M3;S.root.traverse(o=>{if(o.isMesh&&o.geometry!==S.sph&&o.geometry!==S.cyl)o.geometry.dispose()});S.root.clear();S.labels=[];S.data=d;
 S.ribs=[];const seen=new Set();for(const ch of d.chains){const rb=ribbon(ch);S.ribs.push(rb);S.root.add(rb);if(!seen.has(ch.name)){seen.add(ch.name);S.labels.push([ch.name,new THREE.Vector3(...ch.anchor),ch.col,'ch'])}}
 const lg=sticks(d.lig,'#e9b949',.075,'#f6e7b0');S.root.add(lg);S.lig=lg;
 const cp=d.lig.copies||(d.lig.pos.length?[[d.lig.name,cen(d.lig.pos).toArray()]]:[['',[0,0,0]]]);S.ligC=new THREE.Vector3(...cp[0][1]);
 const merged=[];cp.forEach(([n,p])=>{const v=new THREE.Vector3(...p),m=merged.find(g=>g[0]===n&&g[1].distanceTo(v)<1.1);if(m)m[1].lerp(v,.5);else merged.push([n,v])});
 merged.forEach(([n,v])=>{if(n)S.labels.push([n,v,'#e9b949','lig'])});
 for(const c of d.cof){S.root.add(sticks(c,'#ff8fc7',.06,'#ffd0ea'));S.labels.push([c.name,cen(c.pos),'#ff8fc7','cof'])}
 const pk=sticks(d.pocket,'#bdb7cf',.042,'#d9d4e6');S.root.add(pk);S.pk=pk;pk.visible=S.showP;
 d.pocket.res.forEach(([n,p])=>S.labels.push([n,new THREE.Vector3(...p),'#bdb7cf','res']));
 let R=0;const c0=new THREE.Vector3();for(const ch of d.chains)for(let a=0;a<3;a++)R=Math.max(R,Math.abs(ch.min[a]),Math.abs(ch.max[a]));S.R=R;
 S.ctl.target.set(0,0,0);S.cam.position.set(0,R*.12,R*3.3+.6);S.ctl.minDistance=.8;S.ctl.maxDistance=R*5;S.goal=null;
 $('m3tags').innerHTML=S.labels.map((l,i)=>`<span class="m3tag ${l[3]}" style="--c:${l[2]}">${l[0]}</span>`).join('');S.tagEls=[...$('m3tags').children];
 const ld=$('m3load');if(ld)ld.remove()}
const ribA=a=>{(M3.ribs||[]).forEach(r=>{r.material.transparent=a<1;r.material.opacity=a;r.material.depthWrite=a>=1;r.material.needsUpdate=true})};
function m3focus(){const S=M3;if(!S||!S.ligC)return;S.goal={t:S.ligC.clone(),d:2.6};ribA(.38);S.ctl.autoRotate=false;const b=$('ctl').querySelector('[data-m="rot"]');if(b)b.setAttribute('aria-pressed',false)}
function m3reset(){const S=M3;if(!S)return;ribA(1);S.goal={t:new THREE.Vector3(),d:S.R*3.3+.6}}
function m3loop(){if(!mode3d||!M3||!M3.host)return;requestAnimationFrame(m3loop);const S=M3;
 if(S.goal){S.ctl.target.lerp(S.goal.t,.08);const off=S.cam.position.clone().sub(S.ctl.target),dd=off.length();off.setLength(dd+(S.goal.d-dd)*.08);S.cam.position.copy(S.ctl.target).add(off);if(Math.abs(dd-S.goal.d)<.02&&S.ctl.target.distanceTo(S.goal.t)<.01)S.goal=null}
 S.ctl.update();if(S.lig){const k=1+.06*Math.sin(performance.now()/350);S.lig.children.forEach(o=>{if(o.material)o.material.emissive?.set('#e9b949'),o.material.emissiveIntensity=.12+.1*Math.sin(performance.now()/350)})}
 S.r.render(S.scene,S.cam);
 if(S.tagEls){const w=S.host.clientWidth,h=S.host.clientHeight,v=new THREE.Vector3(),dist=S.cam.position.distanceTo(S.ctl.target);
  S.labels.forEach((l,i)=>{const el=S.tagEls[i];if(!el)return;const show=S.showL&&(l[3]!=='res'||(S.showP&&dist<4.5))&&(l[3]!=='ch'||dist>2.2);v.copy(l[1]).project(S.cam);
   if(!show||v.z>1){el.style.opacity=0;return}el.style.opacity=l[3]==='res'?.85:1;el.style.transform=`translate(${(v.x*.5+.5)*w}px,${(-v.y*.5+.5)*h}px) translate(-50%,${l[3]==='cof'?'-160%':l[3]==='lig'?'40%':'-50%'})`})}}
function molList(){return TMOL[TOPICS[ti].id]||[]}
function modeChips(){const m=molList().length,r=recList().length;if(!m&&!r)return '';const cur=recMode&&r?'rec':mode3d&&m?'3d':'esq';
 return `<button class="chip gold" data-mode="esq" aria-pressed="${cur==='esq'}">✏️ Esquema</button>`+(m?`<button class="chip gold" data-mode="3d" aria-pressed="${cur==='3d'}">🧬 3D real</button>`:'')+(r?`<button class="chip gold" data-mode="rec" aria-pressed="${cur==='rec'}">🚀 Recorrido</button>`:'')+`<span class="vsep"></span>`}
function bindMode(){$('views').querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{const md=b.dataset.mode;mode3d=md==='3d';recMode=md==='rec';if(!mode3d)stop3D();if(!recMode)stopRec();buildScene()})}
function stop3D(){if(M3&&M3.host){M3.ro.unobserve(M3.host);M3.host=null}}
function build3D(){const ids=molList(),id=ctx.mol&&ids.includes(ctx.mol)?ctx.mol:ids[0];ctx.mol=id;const info=MOLINFO[id];
 $('views').innerHTML=modeChips()+(ids.length>1?ids.map(m=>`<button class="chip" data-mol="${m}" aria-pressed="${m===id}">${MOLINFO[m].n}</button>`).join(''):'');bindMode();
 $('views').querySelectorAll('[data-mol]').forEach(b=>b.onclick=()=>{ctx.mol=b.dataset.mol;build3D()});
 $('steps').innerHTML='';$('b-play').hidden=true;$('b-slow').hidden=true;
 $('cap').innerHTML=info.t+`<div class="m3ref" id="m3ref"></div>`;
 if(id==='3SN6'){stop3D();$('ctl').hidden=true;$('ctl').innerHTML='';
  $('sc').innerHTML=`<div class="m3 tall"><iframe src="index.html?embed=1#farmacologia" title="Receptor β2 y proteína Gs en 3D" loading="lazy" allow="fullscreen"></iframe></div>`;
  $('m3ref').textContent='Estructura: PDB 3SN6 (Rasmussen et al., Nature 2011), dominio público. Membrana y adenilato ciclasa: esquema.';return}
 $('sc').innerHTML=`<div class="m3" id="m3"><div class="m3tags" id="m3tags"></div><div class="m3load" id="m3load">Cargando estructura 3D…</div></div><span class="tag">estructura real · PDB ${id}</span>`;
 $('ctl').hidden=false;$('ctl').innerHTML=`<button class="chip gold" data-m="focus">🎯 Acercar al fármaco</button><button class="chip" data-m="all">Ver completa</button><button class="chip" data-m="rot" aria-pressed="true">Girar</button><button class="chip" data-m="lab" aria-pressed="${!M3||M3.showL}">Rótulos</button><button class="chip" data-m="pk" aria-pressed="${!M3||M3.showP}">Bolsillo de unión</button><label class="chip" title="Abre un archivo .pdb (o .pdb.gz / .ent.gz) de tu equipo; no se sube a ningún lado">📂 Abrir .pdb<input type="file" id="pdbfile" accept=".pdb,.ent,.gz,.txt" hidden></label>`;
 $('pdbfile').onchange=e=>{const f=e.target.files[0];if(f)openPDB(f)};
 $('ctl').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{if(!M3)return;const k=b.dataset.m;
  if(k==='focus')m3focus();else if(k==='all')m3reset();
  else if(k==='rot'){M3.ctl.autoRotate=!M3.ctl.autoRotate;b.setAttribute('aria-pressed',M3.ctl.autoRotate)}
  else if(k==='lab'){M3.showL=!M3.showL;b.setAttribute('aria-pressed',M3.showL)}
  else if(k==='pk'){M3.showP=!M3.showP;b.setAttribute('aria-pressed',M3.showP);if(M3.pk)M3.pk.visible=M3.showP}});
 const host=$('m3');
 Promise.all([loadThree(),molCache[id]||(molCache[id]=fetch('mol/'+id+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}))]).then(([,d])=>{
  if(!mode3d||ctx.mol!==id||!document.body.contains(host))return;if(!M3)M3=m3init();
  M3.host=host;host.insertBefore(M3.r.domElement,host.firstChild);M3.ro.observe(host);m3size();M3.ctl.autoRotate=true;m3show(d);
  $('m3ref').textContent=`Estructura: ${d.ref} · dominio público (CC0). Cintas: la cadena de la proteína; en dorado, el fármaco; en gris, los aminoácidos del bolsillo.`;m3loop()})
 .catch(()=>{const l=$('m3load');if(l)l.textContent='No se pudo cargar el visor 3D. Revisa tu conexión.';delete molCache[id]})}

/* ===== abrir cualquier archivo .pdb del equipo (se lee en el navegador, no se sube) ===== */
const PDB_SKIP=new Set(['HOH','WAT','DOD','SO4','PO4','GOL','EDO','PEG','PG4','PGE','1PE','ACT','ACE','DMS','MPD','TRS','EPE','MES','BME','FMT','IOD','CL','NA','K','MG','CA','ZN','MN','NI','CO','CU','CD','BR','NO3','SCN','NH4','IPA','EOH','MOH','BOG','OLC','CLR','NAG','NDG','BMA','MAN','FUC','GAL','GLC','BGC','SIA','UNX','UNL','LMT','PLM']);
const PDB_COL=['#7ab8ff','#ff9f6b','#9be38d','#d39bff','#ffd36b','#6be0d0','#ff7fa8','#b3c0ff','#e8b07a','#8fd1ff'];
async function readPDBFile(f){if(/\.gz$/i.test(f.name)&&'DecompressionStream' in window){return await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text()}return await f.text()}
function parsePDB(txt,fname){const A=[],H={},title=[];let model=false;
 for(const L of txt.split(/\r?\n/)){const r=L.slice(0,6);
  if(r==='ENDMDL')break;if(r==='TITLE ')title.push(L.slice(10,80).trim());
  else if(r==='HELIX '){const c=L[19],a=+L.slice(21,25),b=+L.slice(33,37);for(let k=a;k<=b;k++)H[c+k]='H'}
  else if(r==='SHEET '){const c=L[21],a=+L.slice(22,26),b=+L.slice(33,37);for(let k=a;k<=b;k++)if(!H[c+k])H[c+k]='E'}
  else if(r==='ATOM  '||r==='HETATM'){if(L[16]!==' '&&L[16]!=='A')continue;const nm=L.slice(12,16).trim();let el=(L.slice(76,78).trim()||nm.replace(/[0-9]/g,'')[0]||'C');el=el[0].toUpperCase()+el.slice(1).toLowerCase();if(el==='H'||el==='D')continue;
   A.push({het:r==='HETATM',nm,res:L.slice(17,20).trim(),ch:L[21],rn:+L.slice(22,26),ic:L[26],el,x:+L.slice(30,38),y:+L.slice(38,46),z:+L.slice(46,54)})}}
 if(!A.length)throw new Error('vacío');
 const prot=A.filter(a=>!a.het),src=prot.length?prot:A;let cx=0,cy=0,cz=0;src.forEach(a=>{cx+=a.x;cy+=a.y;cz+=a.z});cx/=src.length;cy/=src.length;cz/=src.length;
 const tf=a=>[(a.x-cx)*.1,(a.y-cy)*.1,(a.z-cz)*.1];
 /* cadenas: Cα suavizados (Catmull-Rom), ancho según hélice / hoja / asa, como en las estructuras del sitio */
 const byCh={};for(const a of prot){if(a.ic!==' ')continue;const R=(byCh[a.ch]||(byCh[a.ch]={}));(R[a.rn]||(R[a.rn]={}))[a.nm]=tf(a)}
 const V=p=>new THREE.Vector3(...p),chains=[];let ci=0;
 for(const ch of Object.keys(byCh)){const res=Object.keys(byCh[ch]).map(Number).sort((a,b)=>a-b).filter(rn=>byCh[ch][rn].CA);if(res.length<4)continue;
  const col=PDB_COL[ci++%PDB_COL.length],base=new THREE.Color(col),segs=[];let cur=[];
  const flush=()=>{if(cur.length>=4)segs.push(cur);cur=[]};
  res.forEach(rn=>{if(cur.length&&V(byCh[ch][rn].CA).distanceTo(V(byCh[ch][cur[cur.length-1]].CA))>.42)flush();cur.push(rn)});flush();if(!segs.length)continue;
  const out=[];let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(const sg of segs){const m=sg.length,ca=sg.map(rn=>V(byCh[ch][rn].CA)),ss=sg.map(rn=>H[ch+rn]||'C'),W=[];
   for(let i=0;i<m;i++){const T=ca[Math.min(i+1,m-1)].clone().sub(ca[Math.max(i-1,0)]).normalize();let w;
    if(ss[i]==='H'){const a=ca[i].clone().sub(ca[Math.max(i-1,0)]),b=ca[Math.min(i+1,m-1)].clone().sub(ca[i]);w=new THREE.Vector3().crossVectors(T,a.sub(b))}
    else{const o=byCh[ch][sg[i]].O;w=o?V(o).sub(ca[i]):new THREE.Vector3().crossVectors(T,new THREE.Vector3(0,1,0))}
    w.addScaledVector(T,-w.dot(T));if(w.length()<1e-6)w.crossVectors(T,new THREE.Vector3(0,0,1));w.normalize();if(i&&w.dot(W[i-1])<0)w.negate();W.push(w)}
   const curve=new THREE.CatmullRomCurve3(ca,false,'catmullrom',.5),N=(m-1)*5+1,P=curve.getPoints(N-1),pos=new Uint16Array(N*3),wa=new Int8Array(N*3),ha=new Uint8Array(N),cc=new Uint8Array(N*3);
   const hwOf=s=>s==='H'?.14:s==='E'?.12:.04,shOf=s=>s==='H'?1.12:s==='E'?1:.78;
   const pts=[];for(let k=0;k<N;k++){const u=k/(N-1)*(m-1),i=Math.min(Math.floor(u),m-2),f=u-i;
    const w=W[i].clone().lerp(W[i+1],f),T=P[Math.min(k+1,N-1)].clone().sub(P[Math.max(k-1,0)]).normalize();w.addScaledVector(T,-w.dot(T)).normalize();
    let hw=hwOf(ss[i])*(1-f)+hwOf(ss[i+1])*f;if(ss[i]==='E'&&ss[i+1]!=='E'){hw=f<.15?.2:.2*(1-f)+.04*f}
    const sh=shOf(ss[i])*(1-f)+shOf(ss[i+1])*f;pts.push([P[k],w,hw,sh]);for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],P[k].getComponent(a));hi[a]=Math.max(hi[a],P[k].getComponent(a))}}
   out.push(pts)}
  const encS=out.map(pts=>{const n=pts.length,pos=new Uint16Array(n*3),w=new Int8Array(n*3),h=new Uint8Array(n),c=new Uint8Array(n*3);
   pts.forEach(([p,ww,hw,sh],k)=>{for(let a=0;a<3;a++){pos[k*3+a]=Math.round((p.getComponent(a)-lo[a])/Math.max(hi[a]-lo[a],1e-6)*65535);w[k*3+a]=Math.round(ww.getComponent(a)*127)}
    h[k]=Math.min(255,Math.round(hw/.25*255));c[k*3]=Math.min(255,base.r*255*sh);c[k*3+1]=Math.min(255,base.g*255*sh);c[k*3+2]=Math.min(255,base.b*255*sh)});return {raw:true,n,pos,w,h,c}});
  const all=out.flat().map(x=>x[0]),cm=all.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/all.length);
  chains.push({ch,name:'Cadena '+ch,col,min:lo,max:hi,segs:encS,anchor:cm.toArray()})}
 /* ligandos: el grupo HETATM más grande que no sea agua, ion ni aditivo; los siguientes, como cofactores */
 const G={};for(const a of A){if(!a.het||PDB_SKIP.has(a.res))continue;(G[a.ch+':'+a.rn+':'+a.res]||(G[a.ch+':'+a.rn+':'+a.res]=[])).push(a)}
 const groups=Object.entries(G).filter(([,g])=>g.length>=5).sort((a,b)=>b[1].length-a[1].length);
 const small=(L,name)=>{const pos=L.map(tf),el=L.map(a=>a.el),bonds=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const d=Math.hypot(pos[i][0]-pos[j][0],pos[i][1]-pos[j][1],pos[i][2]-pos[j][2]);if(d<(['S','Cl','Br'].includes(el[i])||['S','Cl','Br'].includes(el[j])?.2:.19)&&d>.05)bonds.push([i,j])}return {name,pos,el,bonds}};
 const lig=groups.length?small(groups[0][1],groups[0][1][0].res):{name:'',pos:[],el:[],bonds:[]};
 const cof=groups.slice(1).filter(([k])=>k.split(':')[2]!==(groups[0]&&groups[0][1][0].res)).slice(0,3).map(([,g])=>small(g,g[0].res));
 /* bolsillo: cadenas laterales a menos de 4,5 Å del ligando */
 let pocket={name:'',pos:[],el:[],bonds:[],res:[]};
 if(lig.pos.length){const LP=lig.pos,near={};for(const a of prot){const p=tf(a);if(LP.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<.45))near[a.ch+a.rn]=1}
  const L=prot.filter(a=>near[a.ch+a.rn]&&!['N','C','O'].includes(a.nm)),pk=small(L,'');pk.bonds=pk.bonds.filter(([i,j])=>L[i].ch+L[i].rn===L[j].ch+L[j].rn);
  const seen={};pk.res=[];L.forEach((a,i)=>{if(a.nm==='CA'&&!seen[a.ch+a.rn]){seen[a.ch+a.rn]=1;pk.res.push([a.res[0]+a.res.slice(1).toLowerCase()+a.rn,pk.pos[i]])}});pocket=pk}
 if(!chains.length&&!lig.pos.length)throw new Error('sin cadenas');
 return {id:fname,name:fname,ref:(title.join(' ').replace(/\s+/g,' ').slice(0,140)||fname),chains,lig,cof,pocket}}
async function openPDB(f){const l=$('m3ref');ctx.mol='archivo';let fresh=false;
 try{const txt=await readPDBFile(f);await loadThree();const host=$('m3');if(!host)return;
  if(!M3)M3=m3init();if(M3.host!==host){M3.host=host;host.insertBefore(M3.r.domElement,host.firstChild);M3.ro.observe(host);m3size();fresh=true}
  const d=parsePDB(txt,f.name);m3show(d);const tg=$('sc').querySelector('.tag');if(tg)tg.textContent='tu archivo · '+f.name;if(!d.chains.length){M3.R=1;M3.cam.position.set(0,.2,4)}M3.ctl.autoRotate=true;if(fresh)m3loop();
  l.textContent=`Archivo abierto: ${f.name}${d.ref&&d.ref!==f.name?' · '+d.ref:''}. Se lee solo en tu navegador, no se sube. ${d.lig.pos.length?'En dorado, el ligando más grande ('+d.lig.name+')'+(d.cof.length?'; en rosa, otros ligandos':'')+'; en gris, los aminoácidos a menos de 4,5 Å.':'No se encontró un ligando.'}`}
 catch(e){if(l)l.textContent='No se pudo leer el archivo: debe ser un .pdb (formato PDB de texto) o un .pdb.gz.'}}
