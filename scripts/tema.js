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

/* ligas: Hierro IV … Diamante I y Challenger (emblemas en img/rango_*.webp); atlasLiga(xp) y atlasLigaChip(xp) */
const LG=[['hierro','Hierro',100],['bronce','Bronce',150],['plata','Plata',250],['oro','Oro',400],['platino','Platino',600],['esmeralda','Esmeralda',900],['diamante','Diamante',1300]],ROM=['IV','III','II','I'];
window.ATLAS_LIGAS=LG.map(t=>t[1]).concat('Challenger');
window.atlasLiga=function(xp){xp=+xp||0;let b=0;for(let i=0;i<LG.length;i++){const [k,n,sz]=LG[i];for(let d=0;d<4;d++){if(xp<b+sz)return{i,k,n,div:ROM[d],idx:i*4+d,label:n+' '+ROM[d],pct:(xp-b)/sz,falta:b+sz-xp,img:'img/rango_'+k+'.webp',sig:d<3?n+' '+ROM[d+1]:(LG[i+1]?LG[i+1][1]+' IV':'Challenger')};b+=sz}}
 return{i:7,k:'challenger',n:'Challenger',div:'',idx:28,label:'Challenger',pct:1,falta:0,img:'img/rango_challenger.webp',sig:'',pts:xp-b}};
window.ATLAS_LIGA_MIN=(()=>{const o=[];let b=0;for(const t of LG){o.push(b);b+=t[2]*4}o.push(b);return o})();
window.atlasLigaChip=function(xp){const L=atlasLiga(xp);atlasLigaCheck(L);return`<b class="lgb" title="${L.label}"><img src="${L.img}" alt="${L.n}"></b><span><small>${L.label}</small><em><i style="width:${(L.pct*100).toFixed(1)}%"></i></em></span><strong>${xp} XP</strong>`};
let lastIdx=null;
window.atlasLigaCheck=function(L){let prev=null;try{prev=localStorage.getItem('atlas_liga')}catch(_){}
 if(prev===null||+prev>L.idx){try{localStorage.setItem('atlas_liga',L.idx)}catch(_){}return}
 if(L.idx>+prev&&lastIdx!==L.idx){lastIdx=L.idx;try{localStorage.setItem('atlas_liga',L.idx)}catch(_){}setTimeout(()=>ligaUp(L,+prev),400)}};
function ligaUp(L,prev){const tier=Math.floor(prev/4)!==L.i,d=document.createElement('div');d.className='lgup';
 d.innerHTML=`<div class="lgc"><small>${tier?'¡Nueva liga!':'¡Subiste de división!'}</small><img src="${L.img}" alt=""><b>${L.label}</b><button>Continuar</button></div>`;
 document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));const close=()=>{d.classList.remove('on');setTimeout(()=>d.remove(),400)};d.querySelector('button').onclick=close;d.onclick=e=>{if(e.target===d)close()}}
const st=document.createElement('style');st.dataset.tema=1;st.textContent=`.xp b.lgb,#bpl b.lgb{background:none!important;box-shadow:none!important;border:0!important;width:46px!important;height:46px!important;border-radius:0!important;margin:-6px -2px -6px 0;padding:0}
b.lgb img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}
.lgup{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;background:rgba(4,5,12,.0);backdrop-filter:blur(0);transition:.4s}
.lgup.on{background:rgba(4,5,12,.78);backdrop-filter:blur(6px)}
.lgup .lgc{display:grid;justify-items:center;gap:10px;text-align:center;transform:scale(.6);opacity:0;transition:transform .6s cubic-bezier(.2,1.4,.4,1),opacity .4s}
.lgup.on .lgc{transform:none;opacity:1}
.lgup small{font:700 13px Manrope,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#f6dfa4}
.lgup img{width:min(260px,60vw);filter:drop-shadow(0 0 30px rgba(255,220,140,.45));animation:lgf 3s ease-in-out infinite}
@keyframes lgf{50%{transform:translateY(-8px)}}
.lgup b{font:800 30px Manrope,system-ui,sans-serif;color:#fff}
.lgup button{margin-top:6px;border:0;border-radius:999px;padding:11px 26px;font:700 15px Manrope,system-ui,sans-serif;background:linear-gradient(135deg,#ffe08a,#e9b949);color:#2a1a00;cursor:pointer}`;
document.head.appendChild(st);
document.addEventListener('DOMContentLoaded',()=>{const g=document.getElementById('cfgb'),h=g&&g.closest('header');if(h){h.appendChild(g)}});
/* fondo: atlasFondo(canvas[, opciones]) dibuja el fondo elegido; devuelve una función que lo detiene */
window.atlasFondo=function(cv,o){o=o||{};const pal=PAL[o.pal||C.pal]||PAL.violeta,mode=o.fondo||C.fondo,
 mov=(o.mov||C.mov)==='1'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&['filamentos','estrellas','aurora','sakura','adn'].includes(mode),
 x=cv.getContext('2d'),k=o.w?1:1.12,bgc=hx(pal.bg);let W,H,Q=[],t0=0,run=true;
 const cols=pal.c.map(c=>'rgba('+c+')');
 const ang=(a,b,t)=>Math.sin(a*.0019+t*.00008)*1.9+Math.cos(b*.0024-t*.00006)*1.7+Math.sin((a-b)*.0009)*1.3-.6;
 function sp(p){p.x=Math.random()*W;p.y=Math.random()*H;p.l=60+Math.random()*220;p.c=cols[Math.random()*cols.length|0];p.r=Math.random();p.ph=Math.random()*7;p.s=.2+Math.random()*.8;return p}
 /* sakura: foto de fondo (img/fondo_sakura.jpg) y pétalos dibujados con código */
 const IMG={sakura:'img/fondo_sakura.jpg',adn:'img/fondo_adn.jpg'},SPR=[];let tl=0,pet=[];
 function mkPetal(sz,blur){const pad=Math.ceil(blur*3+2),w=Math.ceil(sz*.8)+pad*2,h=Math.ceil(sz)+pad*2,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  if(blur)g.filter='blur('+blur+'px)';g.translate(w/2,h/2);const a=sz*.4,b=sz*.5;g.beginPath();g.moveTo(0,b);g.bezierCurveTo(-a*1.25,b*.35,-a*1.05,-b*.85,-a*.22,-b);g.lineTo(0,-b*.78);g.lineTo(a*.22,-b);g.bezierCurveTo(a*1.05,-b*.85,a*1.25,b*.35,0,b);g.closePath();
  const gr=g.createRadialGradient(0,b*.55,0,0,0,b*1.2);gr.addColorStop(0,'#e58aa6');gr.addColorStop(.35,'#f6b9cb');gr.addColorStop(1,'#fde6ee');g.fillStyle=gr;g.fill();return c}
 function petals(){if(!SPR.length){for(const [z,bl] of [[9,0],[14,0],[20,.6],[30,1.5],[56,5]])SPR.push(mkPetal(z,bl))}
  if(mode==='adn'){bubbles();return}const n=Math.round((o.w?14:W<1000?26:46));pet=Array.from({length:n},()=>np({},true))}
 /* adn: burbujas que suben, chispas que titilan y una red de puntos de luz */
 const BSP=[];let bub=[],spk=[],net=[];
 function mkBub(r,blur){const pad=Math.ceil(blur*3+2),w=Math.ceil(r*2)+pad*2,c=document.createElement('canvas');c.width=c.height=w;const g=c.getContext('2d');if(blur)g.filter='blur('+blur+'px)';const m=w/2;
  let gr=g.createRadialGradient(m,m,r*.55,m,m,r);gr.addColorStop(0,'rgba(90,200,255,0.03)');gr.addColorStop(.82,'rgba(110,215,255,.28)');gr.addColorStop(1,'rgba(160,235,255,.55)');g.fillStyle=gr;g.beginPath();g.arc(m,m,r,0,7);g.fill();
  gr=g.createRadialGradient(m-r*.38,m-r*.4,0,m-r*.38,m-r*.4,r*.45);gr.addColorStop(0,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(m-r*.38,m-r*.4,r*.45,0,7);g.fill();return c}
 function bubbles(){const sc=H/1080,z=o.w?.5:1;if(!BSP.length)for(const [r,bl] of [[5,0],[9,0],[14,.5],[22,1.2],[40,4]])BSP.push(mkBub(r,bl));
  const nb=o.w?8:W<1000?12:20;bub=Array.from({length:nb},()=>nbub({},true));
  spk=Array.from({length:o.w?14:W<1000?30:55},()=>({x:Math.random()*W,y:Math.random()*H,r:(.6+Math.random()*1.6)*sc*z,ph:Math.random()*7,f:.6+Math.random()*1.6,vx:(Math.random()-.5)*6*sc,vy:-(2+Math.random()*6)*sc}));
  net=Array.from({length:o.w?10:W<1000?16:28},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*10*sc,vy:(Math.random()-.5)*10*sc}))}
 function nbub(p,first){const sc=H/1080,k2=Math.random()<.4?0:Math.random()<.5?1:Math.random()<.6?2:Math.random()<.75?3:4;p.s=BSP[k2];p.x=Math.random()*W;p.y=first?Math.random()*H:H+p.s.height;p.vy=-(6+k2*4+Math.random()*8)*sc*(o.w?.6:1);p.sw=6+Math.random()*16;p.f=.2+Math.random()*.5;p.ph=Math.random()*7;p.z=(o.w?.5:1)*sc;p.al=k2===4?.5:.85;return p}
 function drawAdn(t){const dt=tl?Math.min(.05,(t-tl)/1000):0;tl=t;x.clearRect(0,0,W,H);const L=Math.min(W,H)*.22;
  x.lineWidth=1;for(const p of net){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1}
  for(let i=0;i<net.length;i++)for(let j=i+1;j<net.length;j++){const a=net[i],b=net[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<L){x.strokeStyle='rgba(110,210,255,'+(.16*(1-d/L)).toFixed(3)+')';x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}}
  x.fillStyle='rgba(150,230,255,.5)';for(const p of net){x.beginPath();x.arc(p.x,p.y,1.4,0,7);x.fill()}
  x.globalCompositeOperation='lighter';for(const p of spk){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y<-5){p.y=H+5;p.x=Math.random()*W}const al=Math.pow(Math.abs(Math.sin(t*.001*p.f+p.ph)),3);x.fillStyle='rgba(170,235,255,'+(al*.9).toFixed(2)+')';x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}
  x.globalCompositeOperation='source-over';
  for(const p of bub){p.y+=p.vy*dt;p.x+=Math.cos(t*.001*p.f+p.ph)*p.sw*dt;const s=p.s;x.globalAlpha=p.al;x.drawImage(s,p.x-s.width*p.z/2,p.y-s.height*p.z/2,s.width*p.z,s.height*p.z);if(p.y<-s.height)nbub(p,false)}x.globalAlpha=1}
 function np(p,first){const r=Math.random(),k2=r<.38?0:r<.7?1:r<.88?2:r<.96?3:4,sc=H/1080;p.s=SPR[k2];p.k=k2;p.x=Math.random()*W*1.1-W*.05;p.y=first?Math.random()*H:-p.s.height;
  p.vy=(14+k2*9+Math.random()*10)*sc*(o.w?.6:1);p.vx=(6+Math.random()*10)*sc;p.sw=10+Math.random()*24;p.f=.3+Math.random()*.6;p.ph=Math.random()*7;p.rot=Math.random()*7;p.vr=(Math.random()-.5)*.9;p.fl=Math.random()*7;p.vf=.6+Math.random()*1.4;p.al=k2===4?.55:.92;p.z=(o.w?.45:1)*(H<700&&!o.w?.8:1);return p}
 function drawPet(t){const dt=tl?Math.min(.05,(t-tl)/1000):0;tl=t;x.clearRect(0,0,W,H);
  for(const p of pet){p.y+=p.vy*dt;p.x+=(p.vx+Math.cos(t*.001*p.f+p.ph)*p.sw)*dt;p.rot+=p.vr*dt;p.fl+=p.vf*dt;
   const s=p.s,sx=Math.cos(p.fl);x.save();x.globalAlpha=p.al;x.translate(p.x,p.y);x.rotate(p.rot);x.scale((Math.abs(sx)*.85+.15)*p.z,p.z);x.drawImage(s,-s.width/2,-s.height/2);x.restore();
   if(p.y>H+s.height||p.x>W+s.width)np(p,false)}}
 function base(){if(IMG[mode]){x.clearRect(0,0,W,H);return}if(mode==='degradado'||mode==='aurora'){const g=x.createLinearGradient(0,0,W*.3,H);g.addColorStop(0,'rgba('+hx(pal.a)+',.11)');g.addColorStop(.55,pal.bg);g.addColorStop(1,'rgba('+hx(pal.b)+',.08)');x.fillStyle=pal.bg;x.fillRect(0,0,W,H);x.fillStyle=g;x.fillRect(0,0,W,H)}else{x.fillStyle=pal.bg;x.fillRect(0,0,W,H)}}
 function sz(){W=cv.width=Math.round((o.w||innerWidth)*k);H=cv.height=Math.round((o.h||innerHeight)*k);
  const n=mode==='estrellas'?Math.round(W*H/2600):(W<900?160:320)*(o.w?.4:1);Q=Array.from({length:n},()=>sp({}));if(IMG[mode]){cv.style.background='linear-gradient(rgba(6,6,16,.38),rgba(6,6,16,.5)),url('+IMG[mode]+') 62% 50%/cover';petals()}else cv.style.background='';base();
  if(!mov){if(mode==='filamentos')for(let i=0;i<170;i++)step(i*16);else step(0)}}
 function step(t){
  if(mode==='filamentos'){x.globalCompositeOperation='source-over';x.fillStyle='rgba('+bgc+',.05)';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';const B={};
   for(const p of Q){const a=ang(p.x,p.y,t),nx=p.x+Math.cos(a)*1.7,ny=p.y+Math.sin(a)*1.7;(B[p.c]||(B[p.c]=[])).push(p.x,p.y,nx,ny);p.x=nx;p.y=ny;if(--p.l<0||p.x<0||p.y<0||p.x>W||p.y>H)sp(p)}
   x.lineWidth=.7;for(const c in B){const L=B[c];x.strokeStyle=c;x.beginPath();for(let i=0;i<L.length;i+=4){x.moveTo(L[i],L[i+1]);x.lineTo(L[i+2],L[i+3])}x.stroke()}x.globalCompositeOperation='source-over'}
  else if(mode==='estrellas'){base();for(const p of Q){const al=.25+.75*Math.abs(Math.sin(t*.0012*p.s+p.ph));x.fillStyle=p.c.replace(/[\d.]+\)$/,(al*.9).toFixed(2)+')');x.beginPath();x.arc(p.x,p.y,.5+p.r*1.3,0,7);x.fill();if(mov){p.y-=.05*p.s;if(p.y<0)p.y=H}}}
  else if(mode==='aurora'){base();x.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const cx=W*(.5+.42*Math.sin(t*.00011*(i+1)+i*1.7)),cy=H*(.45+.35*Math.cos(t*.00009*(i+2)+i)),r=Math.max(W,H)*(.38+.1*Math.sin(t*.0002+i));const g=x.createRadialGradient(cx,cy,0,cx,cy,r),c=i%2?hx(pal.b):hx(pal.a);g.addColorStop(0,'rgba('+c+',.075)');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(0,0,W,H)}x.globalCompositeOperation='source-over'}
  else if(mode==='adn')drawAdn(t);
  else if(IMG[mode])drawPet(t);
  else base()}
 function loop(t){if(!run)return;if(!document.hidden&&!(document.body&&document.body.classList.contains('focus'))&&t-t0>(mode==='aurora'?40:12)){t0=t;step(t)}requestAnimationFrame(loop)}
 sz();if(mov)requestAnimationFrame(loop);
 if(!o.w){let tm;addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(sz,200)})}
 return ()=>{run=false}};
})();
