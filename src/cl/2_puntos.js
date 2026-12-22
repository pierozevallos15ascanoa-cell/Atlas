/* ===== puntos y niveles (compartidos con Semiología e Imágenes) ===== */
const SK='atlas_puntos_v1';let PT={xp:0,best:{},estudio:0,sesiones:0};
try{const o=localStorage.getItem(SK);if(o)Object.assign(PT,JSON.parse(o))}catch(_){}
function save(){try{localStorage.setItem(SK,JSON.stringify(PT))}catch(_){}}
const RANGOS=['Estudiante','Interno','Residente R1','Residente R2','Residente R3','Especialista','Jefe de servicio','Maestro clínico'];
function lvl(xp){let n=1,need=100,base=0;while(xp>=base+need){base+=need;n++;need=100+50*(n-1)}return{n,base,need,rango:RANGOS[Math.min(n-1,RANGOS.length-1)]}}
function xpUI(){const L=lvl(PT.xp);$('xp').innerHTML=`<b>Nv ${L.n}</b><span><small>${L.rango}</small><em><i style="width:${((PT.xp-L.base)/L.need*100).toFixed(1)}%"></i></em></span><strong>${PT.xp} XP</strong>`}
function award(n,el){if(!n)return;const before=lvl(PT.xp).n;PT.xp+=n;save();xpUI();
 const r=el?el.getBoundingClientRect():{left:innerWidth/2-10,top:innerHeight/2,width:20};
 const f=document.createElement('div');f.className='plus';f.textContent='+'+n;f.style.left=(r.left+r.width/2)+'px';f.style.top=r.top+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),1150);
 const x=$('xp');x.classList.remove('pop');void x.offsetWidth;x.classList.add('pop');
 const L=lvl(PT.xp);if(L.n>before)setTimeout(()=>toast(`¡Subiste a nivel ${L.n}! · ${L.rango}`),300)}
function toast(t){const d=$('toast');d.textContent=t;d.hidden=false;d.style.animation='none';void d.offsetWidth;d.style.animation='';clearTimeout(d._t);d._t=setTimeout(()=>d.hidden=true,2800)}
const stars=p=>p>=.9?3:p>=.7?2:p>=.4?1:0,starStr=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
