<script>
const $=id=>document.getElementById(id);
/* ===== utilidades de dibujo (SVG en texto) ===== */
const R=v=>Math.round(v*10)/10;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const T=(x,y,s,o={})=>`<text x="${R(x)}" y="${R(y)}" font-size="${o.fs||14}" fill="${o.c||'#e6e1f7'}" text-anchor="${o.a||'middle'}" font-weight="${o.w||500}"${o.op!=null?` opacity="${o.op}"`:''}${o.f?` filter="url(#gl)"`:''}>${s}</text>`;
const C=(x,y,r,f,o={})=>`<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="${f}"${o.s?` stroke="${o.s}" stroke-width="${o.sw||1.5}"`:''}${o.op!=null?` opacity="${o.op}"`:''}${o.f?' filter="url(#gl)"':''}/>`;
const L=(x1,y1,x2,y2,s,o={})=>`<line x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}" stroke="${s}" stroke-width="${o.w||2}" stroke-linecap="round"${o.d?` stroke-dasharray="${o.d}"`:''}${o.op!=null?` opacity="${o.op}"`:''}${o.m?' marker-end="url(#ar)"':''}/>`;
const P=(d,f,s,o={})=>`<path d="${d}" fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${o.w||2}" stroke-linecap="round" stroke-linejoin="round"`:''}${o.d?` stroke-dasharray="${o.d}"`:''}${o.op!=null?` opacity="${o.op}"`:''}${o.m?' marker-end="url(#ar)"':''}${o.f?' filter="url(#gl)"':''}/>`;
const RR=(x,y,w,h,r,f,o={})=>`<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${r}" fill="${f}"${o.s?` stroke="${o.s}" stroke-width="${o.sw||1.5}"`:''}${o.op!=null?` opacity="${o.op}"`:''}${o.f?' filter="url(#gl)"':''}/>`;
/* etiqueta con caja */
const TAG=(x,y,s,c='#e9b949',o={})=>{const w=s.length*(o.fs||13)*.56+16;return `<g opacity="${o.op??1}">${RR(x-w/2,y-13,w,24,12,'rgba(10,10,24,.85)',{s:c,sw:1.2})}${T(x,y+4.5,s,{fs:o.fs||13,c:o.tc||'#fff'})}</g>`};
const lerp=(a,b,u)=>a+(b-a)*u,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
const ptOn=(pts,u)=>{u=clamp(u);const n=pts.length-1,f=u*n,i=Math.min(n-1,f|0),r=f-i;return [lerp(pts[i][0],pts[i+1][0],r),lerp(pts[i][1],pts[i+1][1],r)]};
/* bicapa lipídica: cabezas y colas */
function MEM(x1,x2,y,o={}){const sp=o.sp||13,th=o.th||34;let s='';
 s+=RR(x1,y-th/2,x2-x1,th,th/2,'url(#gMem)',{op:.55});
 for(let x=x1+sp/2;x<x2;x+=sp){if(o.gap&&o.gap.some(g=>x>g[0]&&x<g[1]))continue;
  s+=L(x,y-th/2+5,x-1,y-3,'rgba(220,200,255,.35)',{w:1.2})+L(x,y+th/2-5,x+1,y+3,'rgba(220,200,255,.35)',{w:1.2});
  s+=C(x,y-th/2+4,4.6,'#c8b4ff',{op:.95})+C(x,y+th/2-4,4.6,'#c8b4ff',{op:.95})}
 return s}
/* molécula de fármaco (hexágono con brillo) */
const HEX=(x,y,r,f='#e9b949',o={})=>{let d='';for(let i=0;i<6;i++){const a=Math.PI/3*i+Math.PI/6;d+=(i?'L':'M')+R(x+r*Math.cos(a))+' '+R(y+r*Math.sin(a))}return P(d+'Z',f,o.s||'#fff6d0',{w:1.2,f:o.f!==false,op:o.op})};
const DEFS=`<defs>
<filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="gl2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
<linearGradient id="gMem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b5cff"/><stop offset=".5" stop-color="#2a1f5c"/><stop offset="1" stop-color="#7b5cff"/></linearGradient>
<radialGradient id="gCell" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#3b2f78"/><stop offset="1" stop-color="#15112e"/></radialGradient>
<radialGradient id="gHep" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#6b3b46"/><stop offset="1" stop-color="#2a1420"/></radialGradient>
<radialGradient id="gNeu" cx=".45" cy=".3" r=".85"><stop offset="0" stop-color="#2f5a8a"/><stop offset="1" stop-color="#101e36"/></radialGradient>
<linearGradient id="gRec" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2bb5e6"/><stop offset="1" stop-color="#6ce0ff"/></linearGradient>
<linearGradient id="gRec2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a77bff"/><stop offset="1" stop-color="#d4b8ff"/></linearGradient>
<linearGradient id="gBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f63"/><stop offset="1" stop-color="#161936"/></linearGradient>
<marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#cfc6ff"/></marker>
</defs>`;
/* ejes de gráfico */
function AXES(x,y,w,h,xl,yl,o={}){let s=RR(x,y,w,h,10,'rgba(255,255,255,.02)',{s:'rgba(255,255,255,.08)',sw:1});
 for(let i=1;i<4;i++)s+=L(x,y+h*i/4,x+w,y+h*i/4,'rgba(255,255,255,.05)',{w:1});
 s+=L(x,y+h,x+w,y+h,'#8f8aa8',{w:1.5})+L(x,y,x,y+h,'#8f8aa8',{w:1.5});
 s+=T(x+w/2,y+h+30,xl,{fs:13,c:'#a9a4c0'})+`<text x="${x-34}" y="${y+h/2}" font-size="13" fill="#a9a4c0" text-anchor="middle" transform="rotate(-90 ${x-34} ${y+h/2})">${yl}</text>`;return s}
const curve=(f,x0,x1,n,X,Y)=>{let d='';for(let i=0;i<=n;i++){const v=lerp(x0,x1,i/n);d+=(i?'L':'M')+R(X(v))+' '+R(Y(f(v)))}return d};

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
