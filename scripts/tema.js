(function(){
/* Ajustes y tema del atlas (mismo bloque en todas las páginas; lo escribe scripts/poner_tema.py desde scripts/tema.js) */
const D={subs:'es',son:'0',prim:'video',lento:'0',fx:'1',pal:'violeta',fondo:'filamentos',mov:'1'};
let C;try{C=Object.assign({},D,JSON.parse(localStorage.getItem('atlasCfg')||'{}'))}catch(_){C=Object.assign({},D)}
window.ATLAS_CFG=C;const R=document.documentElement;R.classList.toggle('nofx',C.fx==='0');
const PAL=window.ATLAS_PAL={
 violeta:{n:'Violeta',a:'#9b7bff',b:'#5ad1ff',bg:'#070912',c:['150,200,255,.7','110,150,255,.6','235,243,255,.8','170,130,255,.55']},
 oceano:{n:'Océano',a:'#4f9dff',b:'#3fe0d0',bg:'#04101a',c:['110,215,255,.7','70,150,255,.6','220,250,255,.8','60,225,205,.55']},
 esmeralda:{n:'Esmeralda',a:'#34d399',b:'#a3e635',bg:'#04110c',c:['120,240,180,.65','60,200,140,.6','225,255,235,.8','170,230,90,.5']},
 atardecer:{n:'Atardecer',a:'#ff8a5c',b:'#ffc65c',bg:'#140a07',c:['255,170,110,.65','255,120,90,.55','255,240,220,.8','255,205,110,.55']},
 rosa:{n:'Rosa',a:'#ff6fb5',b:'#c08bff',bg:'#12060f',c:['255,140,200,.65','230,110,190,.55','255,230,245,.8','190,140,255,.55']},
 carmesi:{n:'Carmesí',a:'#ff5a6e',b:'#ff9f7a',bg:'#130507',c:['255,120,130,.65','230,80,100,.55','255,225,225,.8','255,160,120,.5']},
 grafito:{n:'Grafito',a:'#aab4c3',b:'#7fa7c9',bg:'#08090b',c:['200,210,225,.55','150,165,185,.5','240,244,250,.7','130,170,205,.45']}};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
const P=PAL[C.pal]||PAL.violeta;
if(P!==PAL.violeta){R.style.setProperty('--violet',P.a);R.style.setProperty('--cyan',P.b);R.style.setProperty('--bg',P.bg);
 const swap=()=>document.querySelectorAll('style:not([data-tema])').forEach(s=>{const t=s.textContent,u=t.replace(/#9b7bff/gi,P.a).replace(/#5ad1ff/gi,P.b).replace(/155,\s?123,\s?255/g,hx(P.a)).replace(/90,\s?209,\s?255/g,hx(P.b)).replace(/#070912/gi,P.bg).replace(/#5b3df0/gi,'color-mix(in srgb,'+P.a+' 72%,#000)').replace(/#3a2a8c/gi,'color-mix(in srgb,'+P.a+' 42%,#000)').replace(/#221a4d/gi,'color-mix(in srgb,'+P.a+' 22%,#000)').replace(/90,\s?60,\s?240/g,hx(P.a)).replace(/#(b48cff|c8a8ff)/gi,'color-mix(in srgb,'+P.a+' 70%,#fff)');if(u!==t){s.textContent=u;s.dataset.tema=1}});
 swap();document.addEventListener('DOMContentLoaded',swap)}
/* fondo: atlasFondo(canvas[, opciones]) dibuja el fondo elegido; devuelve una función que lo detiene */
window.atlasFondo=function(cv,o){o=o||{};const pal=PAL[o.pal||C.pal]||PAL.violeta,mode=o.fondo||C.fondo,
 mov=(o.mov||C.mov)==='1'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&['filamentos','estrellas','aurora'].includes(mode),
 x=cv.getContext('2d'),k=o.w?1:1.12,bgc=hx(pal.bg);let W,H,Q=[],t0=0,run=true;
 const cols=pal.c.map(c=>'rgba('+c+')');
 const ang=(a,b,t)=>Math.sin(a*.0019+t*.00008)*1.9+Math.cos(b*.0024-t*.00006)*1.7+Math.sin((a-b)*.0009)*1.3-.6;
 function sp(p){p.x=Math.random()*W;p.y=Math.random()*H;p.l=60+Math.random()*220;p.c=cols[Math.random()*cols.length|0];p.r=Math.random();p.ph=Math.random()*7;p.s=.2+Math.random()*.8;return p}
 function base(){if(mode==='degradado'||mode==='aurora'){const g=x.createLinearGradient(0,0,W*.3,H);g.addColorStop(0,'rgba('+hx(pal.a)+',.11)');g.addColorStop(.55,pal.bg);g.addColorStop(1,'rgba('+hx(pal.b)+',.08)');x.fillStyle=pal.bg;x.fillRect(0,0,W,H);x.fillStyle=g;x.fillRect(0,0,W,H)}else{x.fillStyle=pal.bg;x.fillRect(0,0,W,H)}}
 function sz(){W=cv.width=Math.round((o.w||innerWidth)*k);H=cv.height=Math.round((o.h||innerHeight)*k);
  const n=mode==='estrellas'?Math.round(W*H/2600):(W<900?160:320)*(o.w?.4:1);Q=Array.from({length:n},()=>sp({}));base();
  if(!mov){if(mode==='filamentos')for(let i=0;i<170;i++)step(i*16);else step(0)}}
 function step(t){
  if(mode==='filamentos'){x.globalCompositeOperation='source-over';x.fillStyle='rgba('+bgc+',.05)';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';const B={};
   for(const p of Q){const a=ang(p.x,p.y,t),nx=p.x+Math.cos(a)*1.7,ny=p.y+Math.sin(a)*1.7;(B[p.c]||(B[p.c]=[])).push(p.x,p.y,nx,ny);p.x=nx;p.y=ny;if(--p.l<0||p.x<0||p.y<0||p.x>W||p.y>H)sp(p)}
   x.lineWidth=.7;for(const c in B){const L=B[c];x.strokeStyle=c;x.beginPath();for(let i=0;i<L.length;i+=4){x.moveTo(L[i],L[i+1]);x.lineTo(L[i+2],L[i+3])}x.stroke()}x.globalCompositeOperation='source-over'}
  else if(mode==='estrellas'){base();for(const p of Q){const al=.25+.75*Math.abs(Math.sin(t*.0012*p.s+p.ph));x.fillStyle=p.c.replace(/[\d.]+\)$/,(al*.9).toFixed(2)+')');x.beginPath();x.arc(p.x,p.y,.5+p.r*1.3,0,7);x.fill();if(mov){p.y-=.05*p.s;if(p.y<0)p.y=H}}}
  else if(mode==='aurora'){base();x.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const cx=W*(.5+.42*Math.sin(t*.00011*(i+1)+i*1.7)),cy=H*(.45+.35*Math.cos(t*.00009*(i+2)+i)),r=Math.max(W,H)*(.38+.1*Math.sin(t*.0002+i));const g=x.createRadialGradient(cx,cy,0,cx,cy,r),c=i%2?hx(pal.b):hx(pal.a);g.addColorStop(0,'rgba('+c+',.075)');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(0,0,W,H)}x.globalCompositeOperation='source-over'}
  else base()}
 function loop(t){if(!run)return;if(!document.hidden&&!(document.body&&document.body.classList.contains('focus'))&&t-t0>(mode==='aurora'?40:15)){t0=t;step(t)}requestAnimationFrame(loop)}
 sz();if(mov)requestAnimationFrame(loop);
 if(!o.w){let tm;addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(sz,200)})}
 return ()=>{run=false}};
})();
