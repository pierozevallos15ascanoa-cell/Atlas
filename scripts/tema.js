(function(){
/* Ajustes y tema del atlas (mismo bloque en todas las páginas; lo escribe scripts/poner_tema.py desde scripts/tema.js) */
const D={subs:'es',voz:'0',son:'0',prim:'video',lento:'0',fx:'1',efx:'1',pal:'violeta',fondo:'filamentos',mov:'1',letra:'manrope',tam:'100',caja:'neutro',modo:'oscuro'};
let C;try{C=Object.assign({},D,JSON.parse(localStorage.getItem('atlasCfg')||'{}'))}catch(_){C=Object.assign({},D)}
window.ATLAS_CFG=C;const R=document.documentElement;R.classList.toggle('nofx',C.fx==='0');
/* tipo y tamaño de letra (Ajustes → Personalización): Google Fonts se carga solo si se elige otra letra */
/* combinaciones de letra: [letra del texto, consulta, letra de los títulos, consulta] (títulos decorativos, texto legible) */
const LETRAS={cuaderno:['Quicksand','Quicksand:wght@400;500;600;700','Patrick Hand','Patrick+Hand'],
 kawaii:['Nunito','Nunito:wght@400;600;700;800','Fredoka','Fredoka:wght@400;500;600;700'],
 coquette:['Lato','Lato:wght@400;700','Playfair Display','Playfair+Display:ital,wght@0,500;0,700;1,500'],
 romantica:['Poppins','Poppins:wght@400;500;600','Dancing Script','Dancing+Script:wght@600;700'],
 bujo:['Josefin Sans','Josefin+Sans:wght@400;600;700','Amatic SC','Amatic+SC:wght@700'],
 minimal:['DM Sans','DM+Sans:wght@400;500;700','DM Serif Display','DM+Serif+Display'],
 academia:['Lora','Lora:wght@400;500;700','Cormorant Garamond','Cormorant+Garamond:wght@600;700'],
 suave:['Comfortaa','Comfortaa:wght@400;600;700','Comfortaa',''],
manrope:['Manrope',''],inter:['Inter','Inter:wght@400;500;600;700;800'],nunito:['Nunito','Nunito:wght@400;600;700;800'],lexend:['Lexend','Lexend:wght@400;500;600;700'],atkinson:['Atkinson Hyperlegible','Atkinson+Hyperlegible:wght@400;700'],poppins:['Poppins','Poppins:wght@400;500;600;700'],outfit:['Outfit','Outfit:wght@400;500;600;700'],serif:['Source Serif 4','Source+Serif+4:wght@400;600;700']};
window.ATLAS_LETRAS=LETRAS;
window.atlasLetra=function(k,tam){const L=LETRAS[k]||LETRAS.manrope;let ln=document.getElementById('atlas-letra-l'),st=document.getElementById('atlas-letra');
 const fam=[L[1],L[3]].filter(Boolean);if(fam.length){const href='https://fonts.googleapis.com/css2?'+fam.map(f=>'family='+f).join('&')+'&display=swap';if(!ln){ln=document.createElement('link');ln.id='atlas-letra-l';ln.rel='stylesheet';document.head.appendChild(ln)}if(ln.href!==href)ln.href=href}
 if(!st){st=document.createElement('style');st.id='atlas-letra';document.head.appendChild(st)}
 const z=(+tam||100)/100;st.textContent=(k&&k!=='manrope'?`body,body :not(.lv):not(.lno):not(code):not(pre):not(kbd):not(#boot):not(#boot *){font-family:'${L[0]}',Manrope,system-ui,sans-serif!important}`+(L[2]&&L[2]!==L[0]?`html body :is(h1,h2,h3,.brand b,.logo b,a.logo):not(.q1):not(.q2):not(.q3):not(#boot):not(#boot *):not(#_t1):not(#_t2):not(#_t3){font-family:'${L[2]}','${L[0]}',serif!important;letter-spacing:0!important}`:''):'')+(z!==1&&!NOZ()?`html{zoom:${z}}`:'')};
const NOZ=()=>{const f=(location.pathname.split('/').pop()||'index.html');return /^(index|ecoe|semiologia|signos)\.html$|^$/.test(f)||f==='index.html'};
if(C.letra!=='manrope'||C.tam!=='100')atlasLetra(C.letra,C.tam);
const PAL=window.ATLAS_PAL={
 violeta:{n:'Violeta',a:'#9b7bff',b:'#5ad1ff',bg:'#070912',c:['150,200,255,.7','110,150,255,.6','235,243,255,.8','170,130,255,.55']},
 oceano:{n:'Océano',a:'#4f9dff',b:'#3fe0d0',bg:'#04101a',c:['110,215,255,.7','70,150,255,.6','220,250,255,.8','60,225,205,.55']},
 esmeralda:{n:'Esmeralda',a:'#34d399',b:'#a3e635',bg:'#04110c',c:['120,240,180,.65','60,200,140,.6','225,255,235,.8','170,230,90,.5']},
 atardecer:{n:'Atardecer',a:'#ff8a5c',b:'#ffc65c',bg:'#140a07',c:['255,170,110,.65','255,120,90,.55','255,240,220,.8','255,205,110,.55']},
 rosa:{n:'Rosa',a:'#ff6fb5',b:'#c08bff',bg:'#12060f',c:['255,140,200,.65','230,110,190,.55','255,230,245,.8','190,140,255,.55']},
 carmesi:{n:'Carmesí',a:'#ff5a6e',b:'#ff9f7a',bg:'#130507',c:['255,120,130,.65','230,80,100,.55','255,225,225,.8','255,160,120,.5']},
 grafito:{n:'Grafito',a:'#aab4c3',b:'#7fa7c9',bg:'#08090b',c:['200,210,225,.55','150,165,185,.5','240,244,250,.7','130,170,205,.45']},
 /* pasteles (pedido: "rosado, verde, así, pastel", estética de apuntes ordenados) */
 rosapastel:{n:'Rosa y salvia',g:'pastel',a:'#f4b6cb',b:'#b9d8b0',bg:'#130d11',c:['244,182,203,.6','185,216,176,.55','255,240,245,.75','201,183,232,.45']},
 salvia:{n:'Salvia',g:'pastel',a:'#a9c5a0',b:'#e8d5b5',bg:'#0c110d',c:['169,197,160,.6','220,229,200,.5','245,239,217,.75','214,193,181,.45']},
 lavanda:{n:'Lavanda',g:'pastel',a:'#c3b1ec',b:'#f2c4d8',bg:'#100d17',c:['195,177,236,.6','242,196,216,.5','248,242,255,.75','185,214,229,.45']},
 durazno:{n:'Durazno',g:'pastel',a:'#f6bfa0',b:'#f8dca9',bg:'#140e0b',c:['246,191,160,.6','248,220,169,.55','255,244,232,.75','244,182,203,.45']},
 menta:{n:'Menta',g:'pastel',a:'#9fdcc5',b:'#bcd9f2',bg:'#0a1311',c:['159,220,197,.6','188,217,242,.5','236,255,248,.75','199,225,192,.45']},
 algodon:{n:'Algodón de azúcar',g:'pastel',a:'#ffc2d9',b:'#a9d2ff',bg:'#0f0d17',c:['255,194,217,.6','169,210,255,.55','255,245,250,.75','201,183,232,.45']}};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
const P=PAL[C.pal]||PAL.violeta;
/* tono de los cuadros (Ajustes → Personalización): cuánto del color de la paleta toman los paneles oscuros y sus bordes.
   t = parte del color en el fondo del panel, c = qué color (a, b o mezcla ab), bd = parte del color en los bordes, al = factor de transparencia */
const CAJA=window.ATLAS_CAJA={neutro:{n:'Neutro',d:'sin color (como siempre)',t:0},
 suave:{n:'Matiz suave',d:'un toque del color',t:.10,c:'a',bd:.25},
 marcado:{n:'Matiz marcado',d:'el color se nota más',t:.22,c:'a',bd:.5},
 mezcla:{n:'Dos tonos',d:'mezcla los 2 colores',t:.17,c:'ab',bd:.4},
 segundo:{n:'Segundo tono',d:'usa el color secundario',t:.17,c:'b',bd:.4},
 vidrio:{n:'Vidrio',d:'más transparente',t:.09,c:'a',bd:.3,al:.6}};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
window.atlasCajaCol=function(pal,caja){const p=PAL[pal]||PAL.violeta,k=CAJA[caja]||CAJA.neutro;if(!k.t)return null;const A=rgb(p.a),B=rgb(p.b),c=k.c==='b'?B:k.c==='ab'?A.map((v,i)=>(v+B[i])/2):A;return{c,k}};
const KJ=atlasCajaCol(C.pal,C.caja);
/* el menú de inicio (#boot) conserva sus colores fijos (pedido del usuario) */
const cajaFix=t=>!KJ?t:t.replace(/([^{}]*)\{([^{}]*)\}/g,(m,sel,body)=>/#boot/.test(sel)?m:sel+'{'+cajaT(body)+'}');
const cajaT=t=>t.replace(/rgba\((\d+),\s?(\d+),\s?(\d+),\s?([\d.]+)\)/g,(m,r,g,b,a)=>{r=+r;g=+g;b=+b;a=+a;
  if(r<=24&&g<=24&&b<=34&&r+g+b>0){const x=[r,g,b].map((v,i)=>Math.round(v*(1-KJ.k.t)+KJ.c[i]*KJ.k.t));return`rgba(${x},${KJ.k.al?Math.max(.18,+(a*KJ.k.al).toFixed(2)):a})`}
  if(r===255&&g===255&&b===255&&a<=.2&&KJ.k.bd){const x=KJ.c.map(v=>Math.round(255*(1-KJ.k.bd)+v*KJ.k.bd));return`rgba(${x},${Math.min(.3,+(a*1.25).toFixed(3))})`}
  return m}).replace(/#([0-9a-f]{6})\b/gi,(m,h)=>{const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
  if(r>26||g>26||b>44||r+g+b<24||/^(070912|05060d|05060c)$/i.test(h))return m;
  const T=KJ.k.t*.6,x=[r,g,b].map((v,i)=>Math.round(v*(1-T)+KJ.c[i]*T));return KJ.k.al?`rgba(${x},${Math.max(.45,KJ.k.al+.2)})`:'#'+x.map(v=>v.toString(16).padStart(2,'0')).join('')});
if(P!==PAL.violeta||KJ){if(P!==PAL.violeta){R.style.setProperty('--violet',P.a);R.style.setProperty('--cyan',P.b);R.style.setProperty('--bg',P.bg)}
 const swap=()=>document.querySelectorAll('style:not([data-tema])').forEach(s=>{const t=s.textContent,u=cajaFix(t).replace(/#9b7bff/gi,P.a).replace(/#5ad1ff/gi,P.b).replace(/155,\s?123,\s?255/g,hx(P.a)).replace(/90,\s?209,\s?255/g,hx(P.b)).replace(/#070912/gi,P.bg).replace(/#5b3df0/gi,'color-mix(in srgb,'+P.a+' 72%,#000)').replace(/#3a2a8c/gi,'color-mix(in srgb,'+P.a+' 42%,#000)').replace(/#221a4d/gi,'color-mix(in srgb,'+P.a+' 22%,#000)').replace(/90,\s?60,\s?240/g,hx(P.a)).replace(/#(b48cff|c8a8ff)/gi,'color-mix(in srgb,'+P.a+' 70%,#fff)');if(u!==t){s.textContent=u;s.dataset.tema=1}});
 swap();document.addEventListener('DOMContentLoaded',swap)}

/* modo claro minimalista (Ajustes → Personalización → Estilo): convierte los colores oscuros de las hojas de estilo de la página
   en crema y blanco, y el texto claro en gris oscuro; los acentos se oscurecen un poco para que se lean. La pantalla de carga (#boot)
   conserva sus colores. El fondo animado se cambia por un degradé crema quieto. */
if(C.modo==='claro'){R.classList.add('claro');
 const hsl=(r,g,b)=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]};
 const rgbOf=(h,s,l)=>{const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>Math.round(255*(l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)))));return[f(0),f(8),f(4)]};
 const map=(r,g,b,a)=>{const[h,s,l]=hsl(r,g,b);
  if(r+g+b===0)return[[70,48,30],+(a*.32).toFixed(3)];                       /* sombras negras -> sombra cálida suave */
  if(s<.4||l<.16){
   if(l<.3){const c0=rgbOf(35,.35,Math.min(.995,.952+l*.3));               /* fondos y paneles oscuros -> crema / blanco */
    if(KJ&&l>=.055){const T=Math.min(.46,KJ.k.t*2);return[c0.map((v,i)=>Math.round(v*(1-T)+(255-(255-KJ.c[i])*.6)*T)),KJ.k.al?Math.max(.5,+(a*(KJ.k.al+.15)).toFixed(2)):a]}  /* tono de los cuadros en claro: crema con un toque del color */
    return[c0,a]}
   if(l>.72)return a<.4?[KJ&&KJ.k.bd?[70,50,38].map((v,i)=>Math.round(v*(1-KJ.k.bd*.7)+KJ.c[i]*KJ.k.bd*.7)):[70,50,38],+Math.min(KJ&&KJ.k.bd?.26:.16,a*(KJ&&KJ.k.bd?2.2:1.5)).toFixed(3)]:[rgbOf(h,.12,.11+(1-l)*.9),a]; /* líneas finas / texto claro */
   return[rgbOf(h,Math.min(s,.15),Math.max(.32,1.02-l)),a]}                  /* grises medios */
  if(h>=185&&h<=300)return[rgbOf(40,.62,l>.55?.45:Math.max(.36,Math.min(.5,l))),a];                    /* azules y violetas -> dorado (pedido: elegante) */
  if(l>.55)return[rgbOf(h,Math.min(1,s*1.05),Math.min(l-.16,.44)),a];return[[r,g,b],a]};                     /* acentos: un poco más oscuros */
 const out=(c,a)=>a>=1?'#'+c.map(v=>v.toString(16).padStart(2,'0')).join(''):`rgba(${c.join(',')},${a})`;
 const body=t=>t.replace(/color-scheme:\s*dark/g,'color-scheme:light').replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g,(m,r,g,b,a)=>{const[c,x]=map(+r,+g,+b,a==null?1:+a);return out(c,x)})
  .replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b(?![\w-])/gi,(m,h)=>{if(h.length===3)h=h.split('').map(c=>c+c).join('');const[c,x]=map(parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),1);return out(c,x)});
 /* #boot: la carga queda oscura; el menú de inicio (#boot.menu-on) se copia en claro con más prioridad */
 const bootSel=sel=>sel.split(',').map(x=>x.trim()).filter(Boolean).map(x=>'html.claro '+x.replace(/#boot(?![\w-])(\.menu-on)?/,'#boot.menu-on')).join(',');
 const conv=t=>{let extra='';const u=t.replace(/([^{}]*)\{([^{}]*)\}/g,(m,sel,b)=>{if(/#boot/.test(sel)){if(!/@|from|to|%/.test(sel.trim().slice(0,5))&&!/^\s*(from|to|\d)/.test(sel)){const ds=b.split(';').map(d=>{const c=body(d);return c!==d?c+(/!important/.test(c)?'':'!important'):''}).filter(Boolean);if(ds.length)extra+=bootSel(sel)+'{'+ds.join(';')+'}'}return m}return sel+'{'+body(b)+'}'});return extra?u+'\n'+extra:u};
 const go=()=>document.querySelectorAll('style:not([data-claro])').forEach(st=>{st.dataset.claro=1;const t=st.textContent,u=conv(t);if(u!==t)st.textContent=u});
 const base=document.createElement('style');base.dataset.claro=1;base.textContent='html.claro,html.claro body{background:#f7f2ea!important;color:#2b2630}html.claro{--claro:1}html.claro ::selection{background:rgba(201,93,74,.22)}html.claro img{filter:none}html.claro .glow{background:linear-gradient(140deg,#fbf1dc,#fffaf0)!important;box-shadow:0 8px 24px rgba(150,110,40,.14)!important;border:1px solid rgba(184,137,58,.3)!important}html.claro .glow button[aria-pressed=true]{background:#b8893a!important;color:#fff!important;border-color:#b8893a!important}html.claro.booting body{background:#05060d!important}html.claro.booting:has(#boot.menu-on) body{background:#f7f2ea!important}html.claro b.lgb,html.claro #boot.menu-on #bpl b.lgb,html.claro #boot.menu-on #bpl b.lgb.lgb{background:radial-gradient(closest-side,color-mix(in srgb,var(--lc) 26%,transparent),transparent 78%)!important;box-shadow:none!important;border:0!important}html.claro b.lgb img{filter:drop-shadow(0 0 .6px rgba(50,32,15,.55)) drop-shadow(0 3px 5px rgba(70,48,30,.38)) drop-shadow(0 0 9px color-mix(in srgb,var(--lc) 55%,transparent)) contrast(1.12) saturate(1.2)!important}html.claro b.lgb::after{mix-blend-mode:overlay}html.claro .lgp .lgi img{filter:drop-shadow(0 0 1px rgba(40,26,12,.6)) drop-shadow(0 18px 26px rgba(70,48,30,.34)) drop-shadow(0 0 30px color-mix(in srgb,var(--lc) 60%,transparent)) contrast(1.12) saturate(1.15)!important}html.claro .lgp .lgi:not(.c) img{filter:drop-shadow(0 8px 14px rgba(70,48,30,.28)) contrast(1.08)!important}html.claro .lgp .lgbg{background:radial-gradient(55% 50% at 50% 44%,color-mix(in srgb,var(--lc) 34%,#fffaf2),transparent 72%),radial-gradient(90% 80% at 50% 40%,#fffdf9,#efe6d8)!important}html.claro body.focus .stage{background:#f7f2ea!important}html.claro body.focus .stage::before{background:radial-gradient(70% 60% at 50% 45%,#fffdf9,#f4ece0 60%,#e9dccb)!important}html.claro input[type=checkbox],html.claro input[type=range],html.claro progress{accent-color:#b8893a}';
 document.head.appendChild(base);go();document.addEventListener('DOMContentLoaded',go);addEventListener('load',go);
 new MutationObserver(ms=>{if(ms.some(m=>[...m.addedNodes].some(n=>n.nodeName==='STYLE')))go()}).observe(document.documentElement,{childList:true,subtree:true})}

/* modo clasificatorio en línea (Supabase): URL y clave pública (anon) del proyecto */
window.ATLAS_SB={url:'https://uhjimnxumriuganveqzj.supabase.co',key:'sb_publishable_PGFLu7aFMh_DXwhrrB3JiQ_P_yDH9wj'};
/* un solo XP (pedido: "no tiene sentido que haya 2 clasificaciones"): con sesión iniciada en la Clasificatoria,
   el XP que se ve en todo el sitio es el del servidor. La primera vez se trae el XP del navegador (importar_xp_local,
   hasta 5000) y después cada XP ganado estudiando se manda a sumar (sumar_xp_estudio: 40 por envío, 400 por hora).
   atlas_xp_srv = {xp,u,imp} último XP del servidor; atlas_xp_cola = XP ganado que falta mandar. */
(function(){const SB=window.ATLAS_SB;window.atlasXP=x=>+x||0;if(!SB||!SB.url)return;
 const TK='sb-'+SB.url.split('//')[1].split('.')[0]+'-auth-token',CK='atlas_xp_srv',QK='atlas_xp_cola',SK='atlas_puntos_v1',ST=Storage.prototype.setItem;
 const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(_){return null}},wr=(k,v)=>{try{ST.call(localStorage,k,JSON.stringify(v))}catch(_){}};
 const enClas=/clasificatoria\.html$/.test(location.pathname);
 window.atlasXP=function(local){local=+local||0;const c=rd(CK),s=rd(TK);if(!c||!c.imp||!s||!s.access_token)return local;return c.xp+(+rd(QK)||0)};
 async function token(){let s=rd(TK);if(!s||!s.access_token)return null;
  if(s.expires_at&&s.expires_at*1000<Date.now()+30000){if(enClas)return null;/* allí la renueva supabase-js */
   try{const r=await fetch(SB.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SB.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});
    if(!r.ok)return null;const n=await r.json();if(!n.access_token)return null;s=Object.assign(s,n,{expires_at:n.expires_at||Math.floor(Date.now()/1000)+(n.expires_in||3600)});wr(TK,s)}catch(_){return null}}
  return s.access_token}
 async function rpc(f,a){const t=await token();if(!t)throw new Error('sin sesión');const r=await fetch(SB.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(a||{})});if(!r.ok)throw new Error(await r.text());return r.json()}
 const ui=()=>{try{if(typeof window.xpUI==='function'&&document.getElementById('xp'))window.xpUI()}catch(_){}};
 let busy=false,tm=0;
 async function flush(){if(busy)return;busy=true;try{let q=+rd(QK)||0;
  while(q>0){const n=Math.min(40,q),r=await rpc('sumar_xp_estudio',{p_n:n,p_fuente:(location.pathname.split('/').pop()||'index').replace('.html','')});
   if(r.espera){clearTimeout(tm);tm=setTimeout(flush,2300);break}
   q=r.sumado<n?0:Math.max(0,(+rd(QK)||0)-n);wr(QK,q);const c=rd(CK);if(c){c.xp=r.xp;wr(CK,c)}ui();
   if(q>0)await new Promise(z=>setTimeout(z,2100))}}catch(_){}busy=false}
 /* cada vez que un módulo guarda sus puntos, lo que subió el XP va a la cola */
 Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===SK){try{const c=rd(CK);if(c&&c.imp&&rd(TK)){const a=+(rd(SK)||{}).xp||0,b=+(JSON.parse(v)||{}).xp||0;
   if(b>a){wr(QK,(+rd(QK)||0)+(b-a));clearTimeout(tm);tm=setTimeout(flush,2500)}}}catch(_){}}return ST.apply(this,arguments)};
 async function sync(){if(!rd(TK)){try{localStorage.removeItem(CK);localStorage.removeItem(QK)}catch(_){}return}
  try{let p=await rpc('mi_perfil');if(!p){localStorage.removeItem(CK);return}
   if(!p.xp_importado){const r=await rpc('importar_xp_local',{p_xp:+(rd(SK)||{}).xp||0});p.xp=r.xp;try{localStorage.removeItem(QK)}catch(_){}}
   wr(CK,{xp:p.xp,u:p.usuario,imp:1});ui();await flush()}catch(_){}}
 window.atlasXPSync=sync;
 window.atlasXPSet=function(me){if(me&&me.xp_importado)wr(CK,{xp:me.xp,u:me.usuario,imp:1});else if(!me){try{localStorage.removeItem(CK);localStorage.removeItem(QK)}catch(_){}}};
 if(rd(TK))setTimeout(sync,enClas?4000:1200)})();
/* ligas: Hierro IV … Diamante I y Challenger (emblemas en img/rango_*.webp); atlasLiga(xp) y atlasLigaChip(xp) */
const LCOL=['#a7b0bb','#e08a50','#d7e0ea','#f2c14e','#7fd8ea','#3fd17f','#b08bff','#ffc84d'];
const LG=[['hierro','Hierro',100],['bronce','Bronce',150],['plata','Plata',250],['oro','Oro',400],['platino','Platino',600],['esmeralda','Esmeralda',900],['diamante','Diamante',1300]],ROM=['IV','III','II','I'];
window.ATLAS_LIGAS=LG.map(t=>t[1]).concat('Challenger');
window.atlasLiga=function(xp){xp=+xp||0;let b=0;for(let i=0;i<LG.length;i++){const [k,n,sz]=LG[i];for(let d=0;d<4;d++){if(xp<b+sz)return{i,k,n,d,col:LCOL[i],imgS:'img/rango_'+k+'_s.webp',div:ROM[d],idx:i*4+d,label:n+' '+ROM[d],pct:(xp-b)/sz,falta:b+sz-xp,img:'img/rango_'+k+'.webp',sig:d<3?n+' '+ROM[d+1]:(LG[i+1]?LG[i+1][1]+' IV':'Challenger')};b+=sz}}
 return{i:7,k:'challenger',n:'Challenger',d:4,col:LCOL[7],imgS:'img/rango_challenger_s.webp',div:'',idx:28,label:'Challenger',pct:1,falta:0,img:'img/rango_challenger.webp',sig:'',pts:xp-b}};
window.ATLAS_LIGA_MIN=(()=>{const o=[];let b=0;for(const t of LG){o.push(b);b+=t[2]*4}o.push(b);return o})();
window.atlasLigaChip=function(xp){xp=atlasXP(xp);const L=atlasLiga(xp);atlasLigaCheck(L);atlasLogrosCheck();return`<b class="lgb dv${L.d}" style="--lc:${L.col};--im:url(${L.imgS})" title="${L.label}"><img src="${L.imgS}" alt="${L.n}" width="46" height="46"></b><span><small>${L.label}</small><em><i style="width:${(L.pct*100).toFixed(1)}%"></i></em></span><strong>${xp} XP</strong>`};
let lastIdx=null;
window.atlasLigaCheck=function(L){let prev=null;try{prev=localStorage.getItem('atlas_liga')}catch(_){}
 if(prev===null||+prev>L.idx){try{localStorage.setItem('atlas_liga',L.idx)}catch(_){}return}
 if(L.idx>+prev&&lastIdx!==L.idx){lastIdx=L.idx;try{localStorage.setItem('atlas_liga',L.idx)}catch(_){}setTimeout(()=>ligaUp(L,+prev),400)}};
function ligaUp(L,prev){atlasLigaPanel({from:prev,to:L.idx,tier:Math.floor(prev/4)!==L.i})}
/* panel de ligas: emblema grande al centro, los vecinos a los lados; se recorre con flechas, deslizando o con el teclado */
const LFR=['Todo médico empezó aquí.','La constancia ya se nota.','Tus bases ya son sólidas.','Dominas lo esencial.','Ya piensas como clínico.','Pocos llegan hasta aquí.','Precisión de especialista.','La cima del atlas.'];
function slot(i){if(i>=28)return{i:7,k:'challenger',n:'Challenger',div:'',min:ATLAS_LIGA_MIN[7],sz:0};const t=Math.floor(i/4),d=i%4;return{i:t,k:LG[t][0],n:LG[t][1],div:ROM[d],min:ATLAS_LIGA_MIN[t]+LG[t][2]*d,sz:LG[t][2]}}
window.atlasLigaPanel=function(o){o=o||{};if(document.querySelector('.lgp'))return;let P={xp:0};try{P=Object.assign(P,JSON.parse(localStorage.getItem('atlas_puntos_v1')||'{}'))}catch(_){}P.xp=atlasXP(P.xp);
 const xp=+P.xp||0,me=atlasLiga(xp).idx,N=29;let cur=o.from!=null?o.from:me;
 const d=document.createElement('div');d.className='lgp';d.setAttribute('role','dialog');d.setAttribute('aria-label','Ligas');
 let tr='';for(let i=0;i<N;i++){const S=slot(i);tr+=`<div class="lgi dv${i>=28?4:i%4}" data-i="${i}" style="--lc:${LCOL[S.i]}"><i class="lgr"></i><img src="img/rango_${S.k}.webp" alt="" draggable="false">${S.div?`<span class="lgd">${S.div}</span>`:''}</div>`}
 d.innerHTML=`<div class="lgbg"><i class="r1"></i><i class="r2"></i><i class="r3"></i><i class="bm"></i></div><canvas class="lgcv"></canvas><i class="lgray"></i><i class="lgray r2"></i><i class="lgsw"></i><i class="lgsw s2"></i><i class="lgsw s3"></i><i class="lgfl"></i>
 <button class="lgx" aria-label="Cerrar">✕</button><div class="lghd"><small id="lgk">${o.to!=null?'Subiendo…':'Ligas del atlas'}</small></div>
 <div class="lgtr">${tr}</div><button class="lga l" aria-label="Anterior">‹</button><button class="lga r" aria-label="Siguiente">›</button>
 <div class="lgft"><div class="lgn" id="lgn"></div><p id="lgf"></p><div class="lgxp"><div class="lgbar"><i id="lgb"></i></div><span id="lgs"></span></div>
 <div class="lgbt"><button class="lgme" id="lgme">Ver mi liga</button><a class="lgme lgcl" href="clasificatoria.html">🏆 Clasificatoria</a><button class="lgok">Continuar</button></div></div>`;
 document.body.appendChild(d);const items=[...d.querySelectorAll('.lgi')];
 function draw(){const S=slot(cur),col=LCOL[S.i];d.style.setProperty('--lc',col);pcol=col;
  items.forEach((el,i)=>{const k=i-cur,a=Math.abs(k);el.style.transform=`translate(-50%,-50%) translateX(${k===0?0:Math.sign(k)*(a===1?min(31,34):min(31,34)+(a-1)*13)}vw) scale(${k===0?1:a===1?.5:.34})`;
   el.style.opacity=a>3?0:k===0?1:a===1?.75:.35;el.classList.toggle('lock',i>me);el.classList.toggle('c',k===0);el.style.zIndex=10-a;el.style.pointerEvents=a>2?'none':'auto'});
  $('lgn').innerHTML=`${S.n}${S.div?' '+S.div:''}`;
  $('lgf').innerHTML=o.to!=null&&cur===o.from&&!d.classList.contains('born')?`<b class="ok">Subiendo…</b> · ${LFR[S.i]}`:cur===me?`<b class="ok">Tu liga actual</b> · ${LFR[S.i]}`:cur<me?`<b class="ok">✓ Superada</b> · ${LFR[S.i]}`:`<b class="lk">🔒 Desde ${S.min.toLocaleString('es')} XP</b> · te faltan ${(S.min-xp).toLocaleString('es')} XP`;
  let pct,txt;if(cur<me){pct=1;txt='Completada'}else if(cur>me){pct=0;txt=`${xp.toLocaleString('es')} / ${S.min.toLocaleString('es')} XP`}else if(S.sz){pct=(xp-S.min)/S.sz;txt=`${(xp-S.min).toLocaleString('es')} / ${S.sz} XP · total ${xp.toLocaleString('es')} XP`}else{pct=1;txt=`${xp.toLocaleString('es')} XP · +${(xp-S.min).toLocaleString('es')} sobre el umbral`}
  $('lgb').style.width=(pct*100).toFixed(1)+'%';$('lgs').textContent=txt;$('lgme').style.visibility=cur===me?'hidden':'visible';
  d.querySelector('.lga.l').disabled=cur===0;d.querySelector('.lga.r').disabled=cur===N-1}
 function min(a,b){return innerWidth<640?b:a}
 function $(id){return d.querySelector('#'+id)}
 const go=i=>{cur=Math.max(0,Math.min(N-1,i));draw()};
 d.querySelector('.lga.l').onclick=()=>go(cur-1);d.querySelector('.lga.r').onclick=()=>go(cur+1);$('lgme').onclick=()=>go(me);
 items.forEach((el,i)=>el.onclick=()=>go(i));
 const close=()=>{d.classList.remove('on');removeEventListener('keydown',kd);setTimeout(()=>d.remove(),450)};
 d.querySelector('.lgx').onclick=close;d.querySelector('.lgok').onclick=close;
 const kd=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowLeft')go(cur-1);else if(e.key==='ArrowRight')go(cur+1)};addEventListener('keydown',kd);
 let sx=null;d.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;sx=e.clientX});d.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>40)go(cur+(dx<0?1:-1))});
 let pcol=LCOL[slot(cur).i];const FX=partic(d,()=>pcol,()=>cur>=28?4:cur%4);
 draw();requestAnimationFrame(()=>d.classList.add('on'));
 if(o.to!=null){const act=navigator.userActivation?navigator.userActivation.hasBeenActive:false;
  if(act||C.efx==='0')transformar(o.to);else{const tp=document.createElement('button');tp.className='lgtap';tp.innerHTML=`<b>${matchMedia('(pointer:coarse)').matches?'Toca':'Haz clic'} para subir</b><small>Tu medalla está lista para cambiar</small>`;d.appendChild(tp);
   const st=e=>{if(e&&e.target.closest&&e.target.closest('.lgx,.lgok,.lgcl'))return;d.removeEventListener('pointerdown',st,true);removeEventListener('keydown',sk);try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(_){}tp.classList.add('out');setTimeout(()=>tp.remove(),400);transformar(o.to)},
    sk=e=>{if(e.key==='Enter'||e.key===' ')st()};d.addEventListener('pointerdown',st,true);addEventListener('keydown',sk)}}
 /* ascenso: la medalla se carga de luz, destello y aparece la nueva en el mismo lugar (sin deslizar) */
 function transformar(to){const few=document.documentElement.classList.contains('nofx'),dv=!o.tier,col2=LCOL[slot(to).i],ti=slot(to).i,lv=dv?0:ti>=7?3:ti>=6?2:ti>=4?1:0,dia=!dv&&ti===6,
   T1=dv?250:few?300:900,T2=few?(dv?600:1000):(dv?1550:3700),W=dia?'#d6b8ff':'#ffffff';
  d.classList.add('lv'+lv,dv?'dvup':'tierup','ti'+ti);
  setTimeout(()=>{d.classList.add('chg');FX.pull(true)},T1);setTimeout(()=>atlasSfx(dv?'div':'liga',lv),Math.max(0,T2-(dv?410:1410)));
  setTimeout(()=>{FX.pull(false);d.classList.remove('chg');d.style.setProperty('--lc2',col2);d.classList.add('flash');
   window.__lgFlash=performance.now();
   setTimeout(()=>{d.classList.add('nt');cur=Math.max(0,Math.min(N-1,to));draw();void d.offsetWidth;d.classList.remove('nt');d.classList.add('born');
    if(dv){FX.burst(.45);FX.twinkle(1.2,4)}
    else{FX.burst(1.15+lv*.45,lv>=2?W:null);FX.twinkle(2+lv,10+lv*8,lv===3?'#ffe9a8':dia?'#cfa8ff':null);setTimeout(()=>FX.burst(.5,lv>=2?W:null),480)}
    if(lv>=2){setTimeout(()=>FX.burst(.7,W),450);setTimeout(()=>FX.burst(.55,dia?'#9b5cff':null),950)}
    if(dia){FX.shards(28,['#b98cff','#8f5cff','#e2ccff','#a070ff']);setTimeout(()=>FX.shards(16,['#c9a2ff','#7d4dff','#f0e4ff']),900)}
    if(lv===3){setTimeout(()=>FX.burst(.8,'#fff3c4'),1500);FX.rain(5.5,'#ffd56a')}
    $('lgk').textContent=dv?'¡Subiste de división!':'¡Nueva liga!';$('lgk').classList.add('pop')},dv?90:160);
   setTimeout(()=>d.classList.remove('flash'),dv?1000:1700);setTimeout(()=>d.classList.remove('born','dvup','tierup','ti'+ti),dv?2200:4600+lv*900)},T2)}
};
/* partículas del color de la liga alrededor del emblema central */
function partic(d,getCol,getDv){const cv=d.querySelector('.lgcv'),cx=cv.getContext('2d'),SP={};let W,H,dpr,P=[],E=[],pulling=false,t0=performance.now();
 const few=document.documentElement.classList.contains('nofx');
 function size(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr}size();addEventListener('resize',size);
 function star(c){const k='*'+c;if(SP[k])return SP[k];const s=document.createElement('canvas');s.width=s.height=96;const g=s.getContext('2d');g.translate(48,48);g.globalCompositeOperation='lighter';
  for(const r of [0,Math.PI/2]){g.save();g.rotate(r);const L=g.createLinearGradient(-48,0,48,0);L.addColorStop(0,c+'00');L.addColorStop(.5,'#fff');L.addColorStop(1,c+'00');g.fillStyle=L;g.beginPath();g.ellipse(0,0,48,3.2,0,0,6.283);g.fill();g.restore()}
  const R=g.createRadialGradient(0,0,0,0,0,18);R.addColorStop(0,'#fff');R.addColorStop(.4,c+'aa');R.addColorStop(1,c+'00');g.fillStyle=R;g.fillRect(-18,-18,36,36);return SP[k]=s}
 function gem(c){const k='g'+c;if(SP[k])return SP[k];const s=document.createElement('canvas');s.width=48;s.height=72;const g=s.getContext('2d');
  g.shadowColor=c;g.shadowBlur=10;const L=g.createLinearGradient(8,6,40,66);L.addColorStop(0,'#fff');L.addColorStop(.35,c);L.addColorStop(1,'#3a1670');g.fillStyle=L;
  g.beginPath();g.moveTo(24,6);g.lineTo(40,30);g.lineTo(24,66);g.lineTo(8,30);g.closePath();g.fill();g.shadowBlur=0;
  g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.2;g.beginPath();g.moveTo(8,30);g.lineTo(40,30);g.moveTo(24,6);g.lineTo(18,30);g.lineTo(24,66);g.moveTo(24,6);g.lineTo(30,30);g.lineTo(24,66);g.stroke();return SP[k]=s}
 function sprite(c){if(SP[c])return SP[c];const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'#fff');r.addColorStop(.18,c);r.addColorStop(.45,c+'66');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,64,64);return SP[c]=s}
 const geo=()=>{const er=Math.min(.44*H,.6*W)/2;return{x:W/2,y:H*.76*.58,r:er}};
 function spawn(kind){const G=geo(),a=Math.random()*Math.PI*2;
  if(kind===0)return{k:0,x:G.x+(Math.random()-.5)*G.r*2.2,y:G.y+G.r*(.4+Math.random()*.7),vy:-(18+Math.random()*45),sw:Math.random()*6.28,s:2+Math.random()*5,life:0,max:2.5+Math.random()*3,w:Math.random()<.25};
  return{k:1,a,rr:G.r*(1.02+Math.random()*.35),sp:(.15+Math.random()*.35)*(Math.random()<.5?-1:1),tilt:.35+Math.random()*.25,s:1.5+Math.random()*3.5,life:0,max:4+Math.random()*5,ph:Math.random()*6.28,w:Math.random()<.2}}
 const N=few?24:innerWidth<640?60:80;for(let i=0;i<N;i++){const p=spawn(i%3===0?1:0);p.life=Math.random()*p.max;P.push(p)}
 function fr(now){if(!d.isConnected){removeEventListener('resize',size);return}if(document.hidden){t0=now;requestAnimationFrame(fr);return}const dt=Math.min(.05,(now-t0)/1000);t0=now;const G=geo(),c=getCol(),sp=sprite(c),sw=sprite('#ffffff');
  cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);cx.globalCompositeOperation='lighter';
  const lim=P.length*(.5+.125*(getDv?getDv():3));for(let i=0;i<P.length;i++){if(i>=lim)continue;let p=P[i];p.life+=dt;if(p.life>p.max){P[i]=p=spawn(p.k)}
   const f=Math.sin(Math.PI*p.life/p.max);let x,y,sz=p.s;
   if(p.k===0){p.y+=p.vy*dt;p.sw+=dt*1.6;x=p.x+Math.sin(p.sw)*10;y=p.y}
   else{p.a+=p.sp*dt;x=G.x+Math.cos(p.a)*p.rr;y=G.y+Math.sin(p.a)*p.rr*p.tilt+Math.sin(now/900+p.ph)*6;sz*=1+.3*Math.sin(now/300+p.ph)}
   cx.globalAlpha=Math.max(0,f);const z=sz*(innerWidth<640?7.5:6.5);cx.drawImage(p.w?sw:sp,x-z/2,y-z/2,z,z)}
  if(pulling&&E.length<(few?40:140))for(let j=0;j<(few?1:3);j++){const a=Math.random()*6.283,r0=G.r*(1.5+Math.random()*1.1);E.push({k:2,a,r:r0,v:G.r*(.9+Math.random()*.8),s:1.5+Math.random()*3,w:Math.random()<.35,life:0,max:9})}
  for(let i=E.length-1;i>=0;i--){const e=E[i];e.life+=dt;let x,y,al;
   if(e.k===2){e.r-=e.v*dt*(1+(G.r*1.6-e.r)/G.r);e.a+=dt*.8;x=G.x+Math.cos(e.a)*e.r;y=G.y+Math.sin(e.a)*e.r;al=Math.min(1,e.life*3);if(e.r<G.r*.12){E.splice(i,1);continue}}
   else if(e.k===4){if(e.life<0)continue;e.y+=e.vy*dt;e.sw+=dt*2;x=e.x+Math.sin(e.sw)*14;y=e.y;al=Math.min(1,e.life*2)*(1-e.life/e.max);if(e.life>e.max||y>H+20){E.splice(i,1);continue}}
   else if(e.k===6){e.vx*=1-dt*.9;e.vy=e.vy*(1-dt*.9)+38*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.rot+=e.vr*dt;al=Math.min(1,e.life*4)*(1-e.life/e.max);if(e.life>e.max){E.splice(i,1);continue}
    cx.globalAlpha=Math.max(0,al);const z=e.s*(innerWidth<640?1.1:1);cx.save();cx.globalCompositeOperation='source-over';cx.translate(e.x,e.y);cx.rotate(e.rot);cx.scale(1,.75+.25*Math.cos(e.life*3+e.rot));cx.drawImage(gem(e.c),-z/3,-z/2,z*2/3,z);cx.restore();continue}
   else if(e.k===5){if(e.life<0)continue;x=e.x;y=e.y;al=Math.sin(Math.PI*e.life/e.max);if(e.life>e.max){E.splice(i,1);continue}
    cx.globalAlpha=al;const z=e.s*(.6+.6*al)*(innerWidth<640?1.1:1);cx.save();cx.translate(x,y);cx.rotate(e.rot+e.life*.8);cx.drawImage(star(e.c||c),-z/2,-z/2,z,z);cx.restore();continue}
   else{e.vx*=1-dt*1.6;e.vy=e.vy*(1-dt*1.6)+20*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;x=e.x;y=e.y;al=1-e.life/e.max;if(al<=0){E.splice(i,1);continue}}
   cx.globalAlpha=al;const z=e.s*(innerWidth<640?7.5:6.5);cx.drawImage(e.w?sw:(e.c?sprite(e.c):sp),x-z/2,y-z/2,z,z)}
  cx.globalAlpha=1;cx.globalCompositeOperation='source-over';requestAnimationFrame(fr)}
 requestAnimationFrame(fr);
 return{pull(v){pulling=v;if(!v)E=E.filter(e=>e.k!==2)},
  burst(m,c2){m=m||1;const G=geo(),n=Math.round((few?30:innerWidth<640?90:130)*m);for(let i=0;i<n;i++){const a=Math.random()*6.283,v=(.35+Math.random()*.9)*G.r*3.2*Math.min(1.6,.8+m*.25);E.push({k:3,x:G.x+Math.cos(a)*G.r*.3,y:G.y+Math.sin(a)*G.r*.3,vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:1.5+Math.random()*4,w:Math.random()<.45,c:c2&&Math.random()<.4?c2:null,life:0,max:.9+Math.random()*1.6})}},
  rain(dur,c2){const n=few?40:innerWidth<640?110:180;for(let i=0;i<n;i++)E.push({k:4,x:Math.random()*W,y:-20-Math.random()*H*.6,vy:70+Math.random()*120,sw:Math.random()*6.28,s:1+Math.random()*2.6,w:Math.random()<.3,c:c2,life:-Math.random()*dur*.5,max:dur})},
  shards(n,cols){const G=geo();n=few?Math.ceil(n/3):n;for(let i=0;i<n;i++){const a=Math.random()*6.283,v=(.6+Math.random()*.9)*G.r*2.7;E.push({k:6,x:G.x+Math.cos(a)*G.r*.25,y:G.y+Math.sin(a)*G.r*.25,vx:Math.cos(a)*v,vy:Math.sin(a)*v-G.r*.3,rot:Math.random()*6,vr:(Math.random()-.5)*5,s:44+Math.random()*40,c:cols[i%cols.length],life:0,max:2.2+Math.random()*1.8})}},
  twinkle(dur,n,c2){const G=geo();n=few?Math.ceil(n/3):n;for(let i=0;i<n;i++){const a=Math.random()*6.283,r=G.r*(.25+Math.random()*1.5);E.push({k:5,x:G.x+Math.cos(a)*r,y:G.y+Math.sin(a)*r*.9,s:40+Math.random()*80,rot:Math.random(),c:c2,life:-Math.random()*dur,max:.5+Math.random()*.7})}}}}
/* efectos de sonido (WebAudio, sin archivos): se apagan en Ajustes → «Efectos de sonido» */
let AC=null;
/* sintetiza un efecto en cualquier contexto de audio (también OfflineAudioContext para las vistas previas) */
function sfxTo(X,dest,k,t,lv){lv=lv||0;const out=X.createGain();out.gain.value=k==='liga'||k==='div'?.32:.2;out.connect(dest);
 const rv=X.createConvolver(),L=Math.floor(X.sampleRate*(k==='liga'||k==='div'?3.2:2.2)),ir=X.createBuffer(2,L,X.sampleRate);for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let n=0;n<L;n++)b[n]=(Math.random()*2-1)*Math.pow(1-n/L,3)}
 rv.buffer=ir;const wet=X.createGain();wet.gain.value=k==='ok'||k==='mal'?.08:k==='liga'||k==='div'?.39:.15;rv.connect(wet);wet.connect(out);
 const send=(g,pn)=>{let n=g;if(pn&&X.createStereoPanner){const p=X.createStereoPanner();p.pan.value=pn;g.connect(p);n=p}n.connect(out);n.connect(rv)};
 const tone=(type,f0,f1,st,dur,vol,att,pn)=>{const o=X.createOscillator(),g=X.createGain();o.type=type;o.frequency.setValueAtTime(f0,st);if(f1)o.frequency.exponentialRampToValueAtTime(f1,st+dur);
  g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(vol,st+(att||.012));g.gain.exponentialRampToValueAtTime(.0008,st+dur);o.connect(g);send(g,pn);o.start(st);o.stop(st+dur+.05);return o};
 const noise=(st,dur,vol,f0,f1,q)=>{const b=X.createBuffer(1,Math.floor(X.sampleRate*dur),X.sampleRate),d=b.getChannelData(0);for(let n=0;n<d.length;n++)d[n]=Math.random()*2-1;
  const s=X.createBufferSource(),fl=X.createBiquadFilter(),g=X.createGain();s.buffer=b;fl.type='lowpass';fl.Q.value=q||.7;fl.frequency.setValueAtTime(f0,st);fl.frequency.exponentialRampToValueAtTime(f1,st+dur);
  g.gain.setValueAtTime(vol,st);g.gain.exponentialRampToValueAtTime(.0008,st+dur);s.connect(fl);fl.connect(g);send(g);s.start(st)};
 if(k==='carga'){const D=2.8;  // se carga de energía: zumbido que sube y chispas cada vez más rápidas
  [0,7].forEach(dt=>{const o=X.createOscillator(),fl=X.createBiquadFilter(),g=X.createGain();o.type='sawtooth';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(440,t+D);o.detune.value=dt;
   fl.type='lowpass';fl.Q.value=6;fl.frequency.setValueAtTime(250,t);fl.frequency.exponentialRampToValueAtTime(5200,t+D);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+D*.85);g.gain.linearRampToValueAtTime(0,t+D+.05);
   o.connect(fl);fl.connect(g);send(g);o.start(t);o.stop(t+D+.1)});
  let u=0;while(u<D){const f=900+u/D*2600+Math.random()*300;tone('sine',f,0,t+u,.18,.06+u/D*.1,.004);u+=.22*(1-u/D*.82)}
  return}
 if(k==='impacto'){tone('sine',150,38,t,1.3,1,.005);tone('triangle',90,30,t,.9,.5,.005);noise(t,1.1,.9,6000,180,.5);noise(t+.02,2.2,.25,12000,2500,.3);return}
 if(k==='div'){  // subir de división (misma medalla): solo las 2 últimas notas de la melodía, con un brillito
  [[1864.66,0,-.2],[1975.53,.41,.2]].forEach(([f,d,pn],i)=>{tone('sine',f,0,t+d,i?1.8:1.4,.6,.006,pn);tone('sine',f*2,0,t+d,.7,.1,.006,pn);tone('sine',f*3,0,t+d+.03,.3,.04,.003,-pn)});
  [2959.96,2489.02,3322.44,2217.46].forEach((f,i)=>tone('sine',f,0,t+.55+i*.12,.45,.05,.003,i%2?.5:-.5));return}
 if(k==='liga'){  // melodía que compuso Piero en el piano (campana 1,4 s, eco 0,39 | F6 G6 G#6 A#6 B6), adornada; más adornos cuanto más alta la liga (lv 0–3)
  const M=[[1396.91,0],[1567.98,.31],[1661.22,.64],[1864.66,1],[1975.53,1.41]],E=t+1.41;
  // fondo: colchón suave en Si que se abre mientras sube la melodía
  [[246.94,0],[369.99,4],[493.88,-4]].forEach(([f,dt])=>{const o=X.createOscillator(),fl=X.createBiquadFilter(),g=X.createGain();o.type='triangle';o.frequency.value=f;o.detune.value=dt;
   fl.type='lowpass';fl.frequency.setValueAtTime(300,t);fl.frequency.exponentialRampToValueAtTime(2400,E);fl.frequency.exponentialRampToValueAtTime(500,E+3);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05+lv*.012,E);g.gain.exponentialRampToValueAtTime(.0008,E+3+lv*.5);o.connect(fl);fl.connect(g);send(g);o.start(t);o.stop(E+3.6+lv*.5)});
  // aire que sube hasta la última nota
  {const b=X.createBuffer(1,Math.floor(X.sampleRate*1.4),X.sampleRate),d=b.getChannelData(0);for(let n=0;n<d.length;n++)d[n]=Math.random()*2-1;
   const sN=X.createBufferSource(),fl=X.createBiquadFilter(),g=X.createGain();sN.buffer=b;fl.type='bandpass';fl.Q.value=1.2;fl.frequency.setValueAtTime(1200,t);fl.frequency.exponentialRampToValueAtTime(9000,E);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05+lv*.015,E-.02);g.gain.linearRampToValueAtTime(0,E+.08);sN.connect(fl);fl.connect(g);send(g);sN.start(t)}
  // la melodía: campana con un brillo de cristal encima, de izquierda a derecha
  M.forEach(([f,d],i)=>{const pn=-.5+i*.25,last=i===4,du=last?2.6+lv*.4:1.4;
   tone('sine',f,0,t+d,du,.7,.006,pn);tone('sine',f*2,0,t+d,du*.55,.12,.006,pn);
   tone('sine',f*3,0,t+d+.03,.35,.05,.003,-pn);tone('sine',f*4.02,0,t+d+.06,.22,.03,.002,pn*.6)});
  // en el destello: acorde de Si mayor que se abre como arpa
  [987.77,1244.51,1479.98,2217.46,2959.96].forEach((f,i)=>{const st=E+.02+i*.045,pn=(i%2?.35:-.35);tone('sine',f,0,st,2.2+lv*.3,.22,.01,pn);tone('sine',f*2,0,st,.9,.04,.01,-pn)});
  if(lv>=1)tone('sine',123.47,0,E,2.4+lv*.5,.28,.02);   // nota grave cálida
  // lluvia de brillitos (pentatónica de Si) que cae después del destello
  const P=[2959.96,2489.02,2217.46,1975.53,1661.22,1479.98,3322.44,3951.07],nG=[6,10,16,26][lv],sp=[.9,1.2,1.6,2.3][lv];
  for(let i=0;i<nG;i++){const st=E+.15+i/nG*sp+Math.random()*.05,f=P[Math.floor(Math.random()*P.length)]*(lv===3&&Math.random()<.3?2:1);tone('sine',f,0,st,.5,.07*(1-i/nG*.6),.003,Math.random()*1.6-.8)}
  if(lv>=2){[[1975.53,0],[2489.02,.12],[2959.96,.24],[3951.07,.36]].forEach(([f,d])=>tone('sine',f,0,E+.5+d,1.6,.12,.006,(d-.18)*3))}   // arpegio que sube
  if(lv===3){[987.77,1479.98,1975.53,2959.96,3951.07].forEach((f,i)=>tone('sine',f,0,E+1.3+i*.07,2.8,.13,.02,(i-2)*.3))}   // segundo acorde que se queda en el aire
  return}
 const N={logro:[880,1318.5],ok:[987.77],mal:[220]}[k]||[880];
 N.forEach((f,i)=>{const st=t+i*.09;tone(k==='mal'?'triangle':'sine',f,0,st,.55,1/(1+i*.15));tone('sine',f*2.005,0,st,.4,.18)})}
window.atlasSfx=function(k,lv){if(C.efx==='0')return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();sfxTo(AC,AC.destination,k,AC.currentTime+.02,lv)}catch(_){}};
window.atlasSfxTo=sfxTo;
/* distractores de largo parecido al correcto (para que la alternativa más larga no delate la respuesta) */
window.atlasParecidos=function(ok,pool,n=3,txt=x=>x){const L=x=>String(txt(x)).replace(/<[^>]+>/g,'').length,l=L(ok),sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
 /* el correcto queda en un puesto de largo al azar: a veces el más largo, a veces el más corto */
 const c=sh([...new Set(pool)].filter(x=>x!==ok&&txt(x)!==txt(ok))),may=c.filter(x=>L(x)>l&&L(x)<=l*1.6+4),men=c.filter(x=>L(x)<l&&L(x)>=l/1.6-4),k=Math.random()*(n+1)|0,out=[...may.slice(0,k),...men.slice(0,n-k)];
 if(out.length<n){const rest=c.filter(x=>!out.includes(x)).sort((a,b)=>Math.abs(L(a)-l)-Math.abs(L(b)-l));out.push(...rest.slice(0,n-out.length))}return out};
/* días de estudio (para las rachas) */
const hoy=(()=>{const z=new Date();return z.getFullYear()+'-'+String(z.getMonth()+1).padStart(2,'0')+'-'+String(z.getDate()).padStart(2,'0')})();
try{let ds=JSON.parse(localStorage.getItem('atlas_dias')||'[]');if(!ds.includes(hoy)){ds.push(hoy);ds=ds.slice(-400);localStorage.setItem('atlas_dias',JSON.stringify(ds))}}catch(_){}
function racha(){let ds;try{ds=JSON.parse(localStorage.getItem('atlas_dias')||'[]')}catch(_){ds=[]}const S=new Set(ds);let n=0,best=0,run=0;const d=new Date();
 for(;;){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(S.has(k)){n++;d.setDate(d.getDate()-1)}else break}
 const ord=[...S].sort();let prev=null;for(const k of ord){const t=Date.parse(k);run=prev!==null&&t-prev<=90000000?run+1:1;best=Math.max(best,run);prev=t}return{actual:n,mejor:best,total:S.size}}
/* logros: se calculan con lo que ya guarda cada módulo (atlas_puntos_v1, atlas-seen, atlas_dias) */
const cnt=(B,pre,min)=>Object.keys(B).filter(k=>k.startsWith(pre)&&(+B[k]||0)>=(min||1)).length;
const PRE=['fis_','fisv_','fisx_','farm_','cl_','sig_','inf_','hc_','sem_'];
const LOG=[
 ['bata','Primera bata','Gana tus primeros 10 XP.',(P)=>[P.xp,10]],
 ['xp1k','Mil puntos','Llega a 1 000 XP.',(P)=>[P.xp,1000]],
 ['xp5k','Cinco mil','Llega a 5 000 XP.',(P)=>[P.xp,5000]],
 ['oro','Medalla de oro','Llega a la liga Oro.',(P)=>[P.xp,2000]],
 ['diamante','Brillo de diamante','Llega a la liga Diamante.',(P)=>[P.xp,9600]],
 ['cima','La cima','Llega a Challenger.',(P)=>[P.xp,14800]],
 ['r3','Constante','Estudia 3 días seguidos.',(P,X)=>[X.r.mejor,3]],
 ['r7','Semana completa','Estudia 7 días seguidos.',(P,X)=>[X.r.mejor,7]],
 ['r30','Hábito de hierro','Estudia 30 días seguidos.',(P,X)=>[X.r.mejor,30]],
 ['d50','Cincuenta días','Estudia en 50 días distintos.',(P,X)=>[X.r.total,50]],
 ['mis5','Primeras misiones','Completa el reto de 5 misiones de Fisiopatología.',(P)=>[cnt(P.best,'fis_'),5]],
 ['mis25','Fisiopatólogo','Completa el reto de 25 misiones.',(P)=>[cnt(P.best,'fis_'),25]],
 ['mis64','Todas las misiones','Completa el reto de las 64 misiones.',(P)=>[cnt(P.best,'fis_'),64]],
 ['perf10','Diagnóstico perfecto','Saca 3 estrellas en 10 misiones.',(P)=>[cnt(P.best,'fis_',3),10]],
 ['examen','Examen impecable','Saca 100 % en un examen rápido.',(P)=>[cnt(P.best,'fisx_',100),1]],
 ['farm8','Farmacólogo','Aprueba 8 temas de Farmacología con 2 estrellas o más.',(P)=>[cnt(P.best,'farm_',2),8]],
 ['farm16','Maestro de fármacos','Saca 3 estrellas en 16 temas de Farmacología.',(P)=>[cnt(P.best,'farm_',3),16]],
 ['pase','Listo para el pase','Completa 7 retos de Clínica.',(P)=>[cnt(P.best,'cl_'),7]],
 ['ojo','Ojo clínico','Saca 3 estrellas en el reto de signos.',(P)=>[+P.best.sig_reto||0,3]],
 ['inf','Infectólogo','Completa el reto de las 15 infecciones.',(P)=>[cnt(P.best,'inf_'),15]],
 ['hc','Historia completa','Completa los 5 casos de historia clínica.',(P)=>[cnt(P.best,'hc_'),5]],
 ['rx','Ojo radiológico','Domina 10 vistas de Imágenes (80 % o más).',(P)=>[Object.keys(P.best).filter(k=>!PRE.some(p=>k.startsWith(p))&&k.includes('_')&&+P.best[k]>=.8&&+P.best[k]<=1).length,10]],
 ['anat','Explorador 3D','Abre 20 temas de anatomía 3D.',(P,X)=>[X.seen,20]]];
window.atlasLogros=function(){let P={xp:0,best:{}},seen=0;try{P=Object.assign(P,JSON.parse(localStorage.getItem('atlas_puntos_v1')||'{}'));P.best=P.best||{};seen=JSON.parse(localStorage.getItem('atlas-seen')||'[]').length}catch(_){}
 const X={r:racha(),seen};let got={};try{got=JSON.parse(localStorage.getItem('atlas_logros')||'{}')}catch(_){}
 return LOG.map(([id,n,dsc,f])=>{const [v,m]=f(P,X);return{id,n,d:dsc,v:Math.min(v||0,m),m,ok:(v||0)>=m,fecha:got[id]||null}})};
window.atlasLogrosCheck=function(){let got,first=false;try{const r=localStorage.getItem('atlas_logros');first=r===null;got=JSON.parse(r||'{}')}catch(_){return}
 const L=atlasLogros(),nuevos=L.filter(l=>l.ok&&!got[l.id]);if(!nuevos.length&&!first)return;
 nuevos.forEach(l=>got[l.id]=hoy);try{localStorage.setItem('atlas_logros',JSON.stringify(got))}catch(_){}
 if(first)return;nuevos.slice(0,3).forEach((l,i)=>setTimeout(()=>logroToast(l),600+i*2600))};
function logroToast(l){atlasSfx('logro');const t=document.createElement('div');t.className='lgtoast';t.innerHTML=`<i>🏅</i><div><small>Logro desbloqueado</small><b>${l.n}</b><span>${l.d}</span></div>`;
 document.body.appendChild(t);requestAnimationFrame(()=>t.classList.add('on'));t.onclick=()=>location.href='ajustes.html?de='+encodeURIComponent(location.pathname.split('/').pop()+location.hash)+'#progreso';setTimeout(()=>{t.classList.remove('on');setTimeout(()=>t.remove(),500)},4200)}
document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{try{atlasLogrosCheck()}catch(_){}},1500));
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#xp,#bpl');if(t&&window.atlasLigaPanel){e.preventDefault();atlasLigaPanel()}});
const st=document.createElement('style');st.dataset.tema=1;st.textContent=`.xp,#bpl{cursor:pointer}.xp:hover,#bpl:hover{filter:brightness(1.12)}
.lgp{position:fixed;inset:0;z-index:9500;overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;font-family:Manrope,system-ui,sans-serif;color:#fff;background:#05060c;opacity:0;transition:opacity .45s}
.lgp.on{opacity:1}
.lgbg{position:absolute;inset:0;background:radial-gradient(60% 55% at 50% 44%,color-mix(in srgb,var(--lc) 30%,transparent),transparent 70%),linear-gradient(180deg,#05060c,color-mix(in srgb,var(--lc) 10%,#05060c) 55%,#05060c);transition:background .6s}
.lgbg i{position:absolute;left:50%;top:44%;border-radius:50%;translate:-50% -50%;border:1px solid color-mix(in srgb,var(--lc) 45%,transparent)}
.lgbg .r1{width:min(62vh,72vw);height:min(62vh,72vw);border-style:dashed;animation:lgr 60s linear infinite}
.lgbg .r2{width:min(78vh,90vw);height:min(78vh,90vw);opacity:.45;border-width:2px;border-color:transparent color-mix(in srgb,var(--lc) 60%,transparent);animation:lgr 24s linear infinite reverse}
.lgbg .r3{width:min(46vh,54vw);height:min(46vh,54vw);opacity:.35;box-shadow:0 0 90px color-mix(in srgb,var(--lc) 45%,transparent) inset}
.lgbg .bm{top:0;height:100%;width:2px;border:0;border-radius:0;translate:-50% 0;background:linear-gradient(transparent,color-mix(in srgb,var(--lc) 60%,transparent) 44%,transparent);opacity:.5}
@keyframes lgr{to{rotate:360deg}}
.lgcv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
.lgtr{z-index:2}
.lgx{position:absolute;top:14px;right:16px;z-index:30;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;font-size:17px;cursor:pointer}
.lghd{position:absolute;top:22px;left:0;right:0;text-align:center;z-index:20}
.lghd small{font-weight:800;font-size:13px;letter-spacing:.32em;text-transform:uppercase;color:var(--lc)}
.lgtr{position:absolute;left:0;right:0;top:0;height:76%}
.lgi{position:absolute;left:50%;top:58%;width:min(44vh,60vw);aspect-ratio:1;transition:transform .55s cubic-bezier(.2,.9,.25,1.05),opacity .45s,filter .45s;cursor:pointer}
.lgi img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 14px 30px rgba(0,0,0,.7));pointer-events:none}
.lgi.c img{filter:drop-shadow(0 0 34px color-mix(in srgb,var(--lc) 55%,transparent)) drop-shadow(0 14px 30px rgba(0,0,0,.7));animation:lgf 3.4s ease-in-out infinite}
.lgi.lock:not(.c){filter:grayscale(.9) brightness(.55)}
.lgi.lock.c{filter:saturate(.75) brightness(.85)}
.lgd{position:absolute;left:50%;bottom:-2%;translate:-50% 0;min-width:46px;padding:4px 12px;border-radius:8px;font-weight:800;font-size:clamp(14px,2.4vh,20px);letter-spacing:.08em;text-align:center;background:linear-gradient(#20212c,#0b0c13);border:1px solid color-mix(in srgb,var(--lc) 70%,#fff 0%);color:var(--lc);box-shadow:0 0 16px color-mix(in srgb,var(--lc) 40%,transparent)}
@keyframes lgf{50%{transform:translateY(-8px)}}
.lga{position:absolute;top:44%;z-index:25;width:48px;height:48px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.4);color:#fff;font-size:28px;line-height:1;cursor:pointer}
.lga.l{left:12px}.lga.r{right:12px}.lga:disabled{opacity:.2;cursor:default}
.lgft{position:absolute;left:0;right:0;bottom:0;padding:0 18px max(20px,env(safe-area-inset-bottom));display:grid;justify-items:center;gap:8px;text-align:center;z-index:20}
.lgn{min-width:min(420px,86vw);padding:8px 26px;font-weight:800;font-size:clamp(24px,4.2vh,34px);letter-spacing:.06em;text-transform:uppercase;background:linear-gradient(90deg,transparent,rgba(0,0,0,.75) 18%,rgba(0,0,0,.75) 82%,transparent);border-top:1px solid color-mix(in srgb,var(--lc) 50%,transparent);border-bottom:1px solid color-mix(in srgb,var(--lc) 50%,transparent)}
.lgft p{margin:0;font-size:14.5px;color:rgba(255,255,255,.75)}.lgft p .ok{color:var(--lc)}.lgft p .lk{color:#ffd27a}
.lgxp{display:flex;align-items:center;gap:12px;width:min(520px,90vw)}.lgxp span{font-size:12.5px;color:rgba(255,255,255,.7);white-space:nowrap}
.lgbar{flex:1;height:9px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden}.lgbar i{display:block;height:100%;width:0;background:linear-gradient(90deg,color-mix(in srgb,var(--lc) 70%,#fff 0%),#fff8);transition:width .6s}
.lgbt{display:flex;gap:10px;margin-top:4px;flex-wrap:wrap;justify-content:center}.lgbt a,.lgbt button{border-radius:999px;padding:11px 24px;font:700 14.5px Manrope,system-ui,sans-serif;cursor:pointer}
.lgcl{text-decoration:none;display:inline-flex;align-items:center}
.lgme{border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.3);color:#fff}.lgok{border:0;background:linear-gradient(135deg,#ffe08a,#e9b949);color:#2a1a00}
.lgp.nt .lgi{transition:none!important}
.lgray,.lgsw,.lgfl{position:absolute;pointer-events:none;opacity:0}
.lgray{left:50%;top:44%;width:min(120vh,150vw);aspect-ratio:1;translate:-50% -50%;z-index:1;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--lc2,var(--lc)) 55%,transparent) 0deg 3deg,transparent 3deg 15deg);-webkit-mask:radial-gradient(closest-side,#000 8%,transparent 70%);mask:radial-gradient(closest-side,#000 8%,transparent 70%)}
.lgsw{left:50%;top:44%;width:min(44vh,60vw);aspect-ratio:1;translate:-50% -50%;z-index:3;border-radius:50%;border:3px solid #fff;box-shadow:0 0 30px var(--lc2,var(--lc)),inset 0 0 30px var(--lc2,var(--lc))}
.lgfl{inset:0;z-index:15;background:radial-gradient(circle at 50% 44%,#fff 0,color-mix(in srgb,var(--lc2,var(--lc)) 80%,#fff) 14%,color-mix(in srgb,var(--lc2,var(--lc)) 35%,transparent) 38%,transparent 70%)}
.lgp.chg .lgi.c img{animation:lgcharge 2.8s ease-in forwards}
.lgp.dvup.chg .lgi.c img{animation-duration:1.3s}
.lgp.dvup.chg .lgi.c{animation:none!important}
.lgp.dvup.flash .lgfl{animation-duration:.9s;scale:.6}
.lgp.dvup.flash .lgsw{animation-duration:.9s}
.lgp.dvup.born .lgray{animation:none}
.lgp.dvup.born .lgi.c img{animation-duration:1.1s}
.lgp.tierup.born #lgn{text-shadow:0 0 18px var(--lc),0 0 40px var(--lc)}
.lgp.tierup.flash .lgsw.s2{animation:lgwave 1.6s cubic-bezier(.1,.7,.3,1) .35s}
.lgp.ti6.born .lgray.r2{background:repeating-conic-gradient(from 7deg,rgba(214,184,255,.7) 0deg 1.5deg,transparent 1.5deg 22deg)}
.lgp.ti6.born .lgray{filter:saturate(1.4)}
.lgp.ti6.flash .lgsw.s3{animation:lgwave 1.9s cubic-bezier(.1,.7,.3,1) .65s;border-color:#cfa8ff}
.lgp.lv2.chg .lgi.c,.lgp.lv3.chg .lgi.c{animation:lgshake .07s linear 22 1.25s}
.lgp.chg .lgi.c{animation:lgshake .08s linear 12 1.85s}
@keyframes lgcharge{0%{filter:drop-shadow(0 0 34px color-mix(in srgb,var(--lc) 55%,transparent)) brightness(1)}100%{filter:drop-shadow(0 0 60px #fff) drop-shadow(0 0 90px var(--lc)) brightness(2.6) saturate(.6)}}
@keyframes lgshake{25%{margin-left:2px}75%{margin-left:-2px}}
.lgp.flash .lgfl{animation:lgflash 1.6s ease-out}
.lgp.flash .lgsw{animation:lgwave 1.4s cubic-bezier(.1,.7,.3,1) .1s}
.lgp.born .lgray{animation:lgrays 4s ease-out}
.lgray.r2{background:repeating-conic-gradient(from 7deg,rgba(255,255,255,.55) 0deg 1.5deg,transparent 1.5deg 22deg)}
.lgp.lv1.born .lgray{animation-duration:4.6s}
.lgp.lv2.born .lgray,.lgp.lv3.born .lgray{animation:lgrays 5.5s ease-out}
.lgp.lv2.born .lgray.r2,.lgp.lv3.born .lgray.r2{animation:lgrays2 5s ease-out}
.lgp.lv3.born .lgray{animation-duration:6.5s;width:min(150vh,190vw)}
@keyframes lgrays2{0%{opacity:0;rotate:0deg}15%{opacity:.85}100%{opacity:0;rotate:-55deg}}
.lgp.lv2.flash .lgsw.s2,.lgp.lv3.flash .lgsw.s2{animation:lgwave 1.6s cubic-bezier(.1,.7,.3,1) .35s}
.lgp.lv3.flash .lgsw.s3{animation:lgwave 1.9s cubic-bezier(.1,.7,.3,1) .65s;border-color:#ffe39a}
.lgp.lv2.flash .lgfl,.lgp.lv3.flash .lgfl{animation:lgflash2 2s ease-out}
@keyframes lgflash2{0%{opacity:0}10%{opacity:1}25%{opacity:.75}35%{opacity:1}100%{opacity:0}}
.lgp.lv2.born .lgi.c img,.lgp.lv3.born .lgi.c img{animation:lgborn2 2.6s cubic-bezier(.2,.9,.3,1)}
@keyframes lgborn2{0%{filter:brightness(5) blur(4px) drop-shadow(0 0 120px #fff);transform:scale(1.08)}35%{filter:brightness(2) blur(0) drop-shadow(0 0 90px var(--lc)) drop-shadow(0 0 40px #fff)}70%{filter:brightness(1.25) drop-shadow(0 0 70px var(--lc))}100%{filter:drop-shadow(0 0 34px color-mix(in srgb,var(--lc) 55%,transparent)) drop-shadow(0 14px 30px rgba(0,0,0,.7));transform:none}}
.lgp.lv3 .lgi.c img{filter:drop-shadow(0 0 50px color-mix(in srgb,var(--lc) 75%,transparent)) drop-shadow(0 0 18px #fff6) drop-shadow(0 14px 30px rgba(0,0,0,.7))}
.lgp.born .lgi.c img{animation:lgborn 1.9s cubic-bezier(.2,.9,.3,1)}
.lgp.born .lgi.c .lgd{animation:lgbadge .8s .9s cubic-bezier(.2,1.6,.4,1) backwards}
.lgp.born #lgn{animation:lgname 1.1s .5s ease-out backwards}
.lgtap{position:absolute;left:50%;top:44%;translate:-50% -50%;z-index:16;display:grid;gap:4px;justify-items:center;padding:16px 30px;border-radius:999px;border:1px solid color-mix(in srgb,var(--lc) 70%,#fff 0%);background:rgba(8,9,16,.78);color:#fff;font-family:Manrope,system-ui,sans-serif;cursor:pointer;box-shadow:0 0 40px color-mix(in srgb,var(--lc) 45%,transparent);animation:lgtap 1.6s ease-in-out infinite;transition:opacity .35s,scale .35s}
.lgtap b{font-size:20px;letter-spacing:.06em}.lgtap small{font-size:12.5px;color:rgba(255,255,255,.7)}.lgtap.out{opacity:0;scale:1.3}
@keyframes lgtap{50%{box-shadow:0 0 70px color-mix(in srgb,var(--lc) 70%,transparent);scale:1.04}}
@keyframes lgflash{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
@keyframes lgwave{0%{opacity:1;transform:scale(.5)}100%{opacity:0;transform:scale(2.8);border-width:1px}}
@keyframes lgrays{0%{opacity:0;rotate:0deg}15%{opacity:.9}100%{opacity:0;rotate:40deg}}
@keyframes lgborn{0%{filter:brightness(4) blur(3px) drop-shadow(0 0 80px #fff);transform:scale(1.05)}45%{filter:brightness(1.7) blur(0) drop-shadow(0 0 60px var(--lc))}100%{filter:drop-shadow(0 0 34px color-mix(in srgb,var(--lc) 55%,transparent)) drop-shadow(0 14px 30px rgba(0,0,0,.7));transform:none}}
@keyframes lgbadge{0%{transform:scale(0)}100%{transform:none}}
@keyframes lgname{0%{opacity:0;letter-spacing:.4em}100%{opacity:1}}
#lgk.pop{animation:lgk .6s cubic-bezier(.2,1.6,.4,1)}@keyframes lgk{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}
@media(max-height:560px){.lgft{gap:4px}.lgn{padding:4px 20px}.lgi{top:55%;width:min(40vh,60vw)}}
.lgtoast{position:fixed;left:50%;top:16px;z-index:9600;display:flex;align-items:center;gap:12px;padding:12px 18px 12px 14px;border-radius:16px;background:rgba(14,15,26,.96);border:1px solid rgba(233,185,73,.55);box-shadow:0 10px 40px rgba(0,0,0,.5),0 0 24px rgba(233,185,73,.25);color:#fff;font-family:Manrope,system-ui,sans-serif;transform:translate(-50%,-140%);transition:transform .5s cubic-bezier(.2,1.3,.4,1);cursor:pointer;max-width:92vw}
.lgtoast.on{transform:translate(-50%,0)}.lgtoast>i{font-style:normal;font-size:30px}.lgtoast small{display:block;color:#f6dfa4;font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:800}.lgtoast b{display:block;font-size:16px}.lgtoast span{font-size:12.5px;color:rgba(255,255,255,.7)}
b.lgb{position:relative}b.lgb::before{content:"";position:absolute;inset:-3px;border-radius:50%;pointer-events:none}
b.lgb.dv1 img{filter:drop-shadow(0 0 4px color-mix(in srgb,var(--lc) 70%,transparent)) drop-shadow(0 2px 5px rgba(0,0,0,.6))}
b.lgb.dv2 img,b.lgb.dv3 img,b.lgb.dv4 img{filter:drop-shadow(0 0 7px var(--lc)) drop-shadow(0 2px 5px rgba(0,0,0,.6))}
b.lgb.dv2::before{border:1.5px solid color-mix(in srgb,var(--lc) 55%,transparent)}
b.lgb.dv3::before,b.lgb.dv4::before{background:conic-gradient(from 0deg,transparent,var(--lc),transparent 40%,var(--lc),transparent 75%);-webkit-mask:radial-gradient(closest-side,transparent 84%,#000 86%,#000 100%,transparent);mask:radial-gradient(closest-side,transparent 84%,#000 86%,#000 100%,transparent);animation:lgr 4s linear infinite}
.lgi .lgr{position:absolute;inset:4%;border-radius:50%;pointer-events:none;z-index:-1;opacity:0;transition:opacity .4s}
.lgi.dv1 .lgr{opacity:.7;background:radial-gradient(closest-side,color-mix(in srgb,var(--lc) 30%,transparent),transparent 75%)}
.lgi.dv2 .lgr{opacity:1;background:radial-gradient(closest-side,color-mix(in srgb,var(--lc) 32%,transparent),transparent 72%);box-shadow:0 0 0 2px color-mix(in srgb,var(--lc) 45%,transparent) inset}
.lgi.dv3 .lgr,.lgi.dv4 .lgr{opacity:1;background:radial-gradient(closest-side,color-mix(in srgb,var(--lc) 38%,transparent),transparent 72%)}
.lgi.dv3 .lgr::after,.lgi.dv4 .lgr::after{content:"";position:absolute;inset:-3%;border-radius:50%;background:conic-gradient(from 0deg,transparent,var(--lc),transparent 30%,transparent 50%,var(--lc),transparent 80%);-webkit-mask:radial-gradient(closest-side,transparent 92%,#000 93.5%,#000 99%,transparent);mask:radial-gradient(closest-side,transparent 92%,#000 93.5%,#000 99%,transparent);animation:lgr 6s linear infinite}
.lgi.dv4 .lgr::after{animation-duration:3.5s;inset:-7%}
.lgi.lock .lgr{opacity:.25}
.xp b.lgb,#bpl b.lgb{background:none!important;box-shadow:none!important;border:0!important;width:46px!important;height:46px!important;border-radius:0!important;margin:-6px -2px -6px 0;padding:0}
b.lgb img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6)) contrast(1.06) saturate(1.12)}
/* brillo que recorre la medalla (solo sobre la medalla: máscara con su propia imagen) */
b.lgb{isolation:isolate}
b.lgb::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.75) 49%,rgba(255,255,255,.15) 54%,transparent 62%);background-size:260% 100%;background-repeat:no-repeat;-webkit-mask:var(--im) center/contain no-repeat;mask:var(--im) center/contain no-repeat;mix-blend-mode:soft-light;animation:lgshine 5.5s ease-in-out infinite}
@keyframes lgshine{0%,55%{background-position:170% 0}100%{background-position:-70% 0}}
@media (prefers-reduced-motion:reduce){b.lgb::after{animation:none;opacity:0}}
`;
document.head.appendChild(st);
document.addEventListener('DOMContentLoaded',()=>{const g=document.getElementById('cfgb'),h=g&&g.closest('header');if(h){h.appendChild(g)}});
/* fondo: atlasFondo(canvas[, opciones]) dibuja el fondo elegido; devuelve una función que lo detiene */
window.atlasFondo=function(cv,o){o=o||{};const pal=PAL[o.pal||C.pal]||PAL.violeta,mode=o.fondo||C.fondo,
 mov=(o.mov||C.mov)==='1'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&['filamentos','estrellas','aurora','sakura','adn','latido','celulas','neuronas'].includes(mode),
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
 /* latido: trazo de ECG que recorre la pantalla como un monitor */
 let ecgY=[],ecgX=0,ecgAc=0,ecgPh=0;const ecgF=ph=>{let y=Math.exp(-(((ph-.16)/.022)**2))*.12;y+=Math.exp(-(((ph-.25)/.007)**2))-Math.exp(-(((ph-.28)/.009)**2))*.32-Math.exp(-(((ph-.235)/.006)**2))*.12;y+=Math.exp(-(((ph-.47)/.045)**2))*.24;return y};
 function ecgInit(){ecgY=[];for(let i=0;i<=W;i+=2)ecgY.push(ecgF((i/(W*.28))%1));ecgX=0}
 function drawLat(t){base();const A=hx(pal.a),B=hx(pal.b),mid=H*.62,amp=H*.16,n=ecgY.length;
  x.strokeStyle='rgba('+B+',.05)';x.lineWidth=1;const gs=Math.max(24,H/22);x.beginPath();for(let i=0;i<W;i+=gs){x.moveTo(i,0);x.lineTo(i,H)}for(let j=0;j<H;j+=gs){x.moveTo(0,j);x.lineTo(W,j)}x.stroke();
  if(mov){const dt=tl?Math.min(.05,(t-tl)/1000):0;tl=t;const sps=W/4.5/2;ecgAc+=dt*sps;while(ecgAc>=1){ecgAc--;ecgX=(ecgX+1)%n;ecgPh=(ecgPh+1/(sps*.85))%1;ecgY[ecgX]=ecgF(ecgPh)}}
  const gap=Math.round(n*.06);for(const [lw,al] of [[6,.07],[3,.16],[1.4,.85]]){x.lineWidth=lw;x.beginPath();let pen=false;
   for(let i=0;i<n;i++){const d=(i-ecgX+n)%n;if(mov&&d>0&&d<gap){pen=false;continue}const fade=mov?Math.min(1,((ecgX-i+n)%n)/(n*.9)):1;const py=mid-ecgY[i]*amp;if(!pen){x.moveTo(i*2,py);pen=true}else x.lineTo(i*2,py)}
   x.strokeStyle='rgba('+A+','+al+')';x.stroke()}
  if(mov){const hx2=ecgX*2,hy=mid-ecgY[ecgX]*amp,g=x.createRadialGradient(hx2,hy,0,hx2,hy,26);g.addColorStop(0,'rgba('+A+',.6)');g.addColorStop(1,'rgba('+A+',0)');x.fillStyle=g;x.fillRect(hx2-26,hy-26,52,52)}}
 /* celulas: glóbulos rojos y algunas células blancas que flotan con profundidad */
 const CSP={};let cel=[];
 function mkCel(r,blur,white){const pad=Math.ceil(blur*3+2),w=Math.ceil(r*2)+pad*2,c=document.createElement('canvas');c.width=c.height=w;const g=c.getContext('2d');if(blur)g.filter='blur('+blur+'px)';const m=w/2;
  if(white){let gr=g.createRadialGradient(m,m,0,m,m,r);gr.addColorStop(0,'rgba(235,225,255,.55)');gr.addColorStop(.7,'rgba(200,190,240,.32)');gr.addColorStop(1,'rgba(200,190,240,0)');g.fillStyle=gr;g.beginPath();g.arc(m,m,r,0,7);g.fill();g.fillStyle='rgba(150,110,220,.45)';for(const [a,b] of [[-.3,-.2],[.25,-.1],[0,.28]]){g.beginPath();g.arc(m+a*r,m+b*r,r*.26,0,7);g.fill()}return c}
  let gr=g.createRadialGradient(m,m,r*.15,m,m,r);gr.addColorStop(0,'rgba(120,20,40,.55)');gr.addColorStop(.45,'rgba(170,35,55,.5)');gr.addColorStop(.8,'rgba(215,70,85,.75)');gr.addColorStop(1,'rgba(215,70,85,0)');g.fillStyle=gr;g.beginPath();g.arc(m,m,r,0,7);g.fill();
  gr=g.createRadialGradient(m-r*.35,m-r*.4,0,m-r*.35,m-r*.4,r*.5);gr.addColorStop(0,'rgba(255,200,205,.35)');gr.addColorStop(1,'rgba(255,200,205,0)');g.fillStyle=gr;g.fillRect(0,0,w,w);return c}
 function celInit(){const sc=o.w?Math.max(.4,H/380):Math.max(.7,H/1080);if(!CSP.r)CSP.r=[[10,0],[16,0],[24,.6],[36,1.4],[70,6]].map(([r,b])=>mkCel(r,b)),CSP.w=[[14,0],[26,1],[50,5]].map(([r,b])=>mkCel(r,b,1));
  cel=Array.from({length:o.w?16:W<1000?24:40},()=>{const wb=Math.random()<.12,arr=wb?CSP.w:CSP.r,k2=Math.random()*arr.length|0;return{s:arr[k2],k:k2,x:Math.random()*W,y:Math.random()*H,vx:(8+k2*7+Math.random()*6)*sc*(o.w?.5:1),f:.2+Math.random()*.4,ph:Math.random()*7,rot:Math.random()*7,vr:(Math.random()-.5)*.4,sq:.55+Math.random()*.45,z:sc}})}
 function drawCel(t){const dt=tl?Math.min(.05,(t-tl)/1000):0;tl=t;base();const A=hx(pal.a),g=x.createRadialGradient(W*.5,H*.5,0,W*.5,H*.5,Math.max(W,H)*.7);g.addColorStop(0,'rgba(150,30,50,.10)');g.addColorStop(1,'rgba('+A+',0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(const p of cel){p.x+=p.vx*dt;p.y+=Math.sin(t*.001*p.f+p.ph)*6*dt;p.rot+=p.vr*dt;const s=p.s;if(p.x>W+s.width)p.x=-s.width,p.y=Math.random()*H;
   x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.scale(p.z,p.z*p.sq);x.drawImage(s,-s.width/2,-s.height/2);x.restore()}}
 /* neuronas: red de neuronas con impulsos que viajan por los axones */
 let nn=[],ne=[],imp=[];
 function neuInit(){const cnt=o.w?12:W<1000?22:40;nn=Array.from({length:cnt},()=>({x:Math.random()*W,y:Math.random()*H,r:2+Math.random()*3,g:0}));ne=[];
  nn.forEach((a,i)=>{const d=nn.map((b,j)=>[Math.hypot(a.x-b.x,a.y-b.y),j]).filter(e=>e[1]!==i).sort((p,q)=>p[0]-q[0]).slice(0,3);d.forEach(([dd,j])=>{if(!ne.some(e=>(e.a===j&&e.b===i)))ne.push({a:i,b:j,c:{x:(a.x+nn[j].x)/2+(Math.random()-.5)*dd*.35,y:(a.y+nn[j].y)/2+(Math.random()-.5)*dd*.35}})})});imp=[]}
 function qp(e,u){const a=nn[e.a],b=nn[e.b],v=1-u;return[v*v*a.x+2*v*u*e.c.x+u*u*b.x,v*v*a.y+2*v*u*e.c.y+u*u*b.y]}
 function drawNeu(t){const dt=tl?Math.min(.05,(t-tl)/1000):0;tl=t;base();const A=hx(pal.a),B=hx(pal.b);
  x.lineWidth=1;x.strokeStyle='rgba('+B+',.13)';x.beginPath();for(const e of ne){const a=nn[e.a],b=nn[e.b];x.moveTo(a.x,a.y);x.quadraticCurveTo(e.c.x,e.c.y,b.x,b.y)}x.stroke();
  if(mov&&Math.random()<dt*(o.w?1.5:4)&&ne.length){const e=ne[Math.random()*ne.length|0];imp.push({e,u:0,d:Math.random()<.5,v:.35+Math.random()*.4})}
  x.globalCompositeOperation='lighter';for(let i=imp.length-1;i>=0;i--){const p=imp[i];p.u+=p.v*dt;if(p.u>=1){nn[p.d?p.e.a:p.e.b].g=1;imp.splice(i,1);continue}const u=p.d?1-p.u:p.u;
   for(let k=0;k<5;k++){const uu=Math.max(0,Math.min(1,u+(p.d?k:-k)*.018)),[px,py]=qp(p.e,uu);x.fillStyle='rgba('+A+','+(.55-k*.1).toFixed(2)+')';x.beginPath();x.arc(px,py,2.2-k*.3,0,7);x.fill()}}
  for(const n of nn){n.g=Math.max(0,n.g-dt*.8);const r=n.r*(1+n.g*1.5),g=x.createRadialGradient(n.x,n.y,0,n.x,n.y,r*5);g.addColorStop(0,'rgba('+A+','+(.35+n.g*.5).toFixed(2)+')');g.addColorStop(1,'rgba('+A+',0)');x.fillStyle=g;x.fillRect(n.x-r*5,n.y-r*5,r*10,r*10);x.fillStyle='rgba(235,240,255,'+(.55+n.g*.4).toFixed(2)+')';x.beginPath();x.arc(n.x,n.y,r*.6,0,7);x.fill()}
  x.globalCompositeOperation='source-over'}
 function base(){if(IMG[mode]){x.clearRect(0,0,W,H);return}if(mode==='degradado'||mode==='aurora'){const g=x.createLinearGradient(0,0,W*.3,H);g.addColorStop(0,'rgba('+hx(pal.a)+',.11)');g.addColorStop(.55,pal.bg);g.addColorStop(1,'rgba('+hx(pal.b)+',.08)');x.fillStyle=pal.bg;x.fillRect(0,0,W,H);x.fillStyle=g;x.fillRect(0,0,W,H)}else{x.fillStyle=pal.bg;x.fillRect(0,0,W,H)}}
 function sz(){W=cv.width=Math.round((o.w||innerWidth)*k);H=cv.height=Math.round((o.h||innerHeight)*k);
  const n=mode==='estrellas'?Math.round(W*H/2600):(W<900?160:320)*(o.w?.4:1);Q=Array.from({length:n},()=>sp({}));if(IMG[mode]){cv.style.background='linear-gradient(rgba(6,6,16,.38),rgba(6,6,16,.5)),url('+IMG[mode]+') 62% 50%/cover';petals()}else cv.style.background='';base();if(mode==='latido')ecgInit();if(mode==='celulas')celInit();if(mode==='neuronas')neuInit();
  if(!mov){if(mode==='filamentos')for(let i=0;i<170;i++)step(i*16);else step(0)}}
 function step(t){
  if(mode==='filamentos'){x.globalCompositeOperation='source-over';x.fillStyle='rgba('+bgc+',.05)';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';const B={};
   for(const p of Q){const a=ang(p.x,p.y,t),nx=p.x+Math.cos(a)*1.7,ny=p.y+Math.sin(a)*1.7;(B[p.c]||(B[p.c]=[])).push(p.x,p.y,nx,ny);p.x=nx;p.y=ny;if(--p.l<0||p.x<0||p.y<0||p.x>W||p.y>H)sp(p)}
   x.lineWidth=.7;for(const c in B){const L=B[c];x.strokeStyle=c;x.beginPath();for(let i=0;i<L.length;i+=4){x.moveTo(L[i],L[i+1]);x.lineTo(L[i+2],L[i+3])}x.stroke()}x.globalCompositeOperation='source-over'}
  else if(mode==='estrellas'){base();for(const p of Q){const al=.25+.75*Math.abs(Math.sin(t*.0012*p.s+p.ph));x.fillStyle=p.c.replace(/[\d.]+\)$/,(al*.9).toFixed(2)+')');x.beginPath();x.arc(p.x,p.y,.5+p.r*1.3,0,7);x.fill();if(mov){p.y-=.05*p.s;if(p.y<0)p.y=H}}}
  else if(mode==='aurora'){base();x.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const cx=W*(.5+.42*Math.sin(t*.00011*(i+1)+i*1.7)),cy=H*(.45+.35*Math.cos(t*.00009*(i+2)+i)),r=Math.max(W,H)*(.38+.1*Math.sin(t*.0002+i));const g=x.createRadialGradient(cx,cy,0,cx,cy,r),c=i%2?hx(pal.b):hx(pal.a);g.addColorStop(0,'rgba('+c+',.075)');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(0,0,W,H)}x.globalCompositeOperation='source-over'}
  else if(mode==='adn')drawAdn(t);
  else if(mode==='latido')drawLat(t);
  else if(mode==='celulas')drawCel(t);
  else if(mode==='neuronas')drawNeu(t);
  else if(IMG[mode])drawPet(t);
  else base()}
 function loop(t){if(!run)return;if(!document.hidden&&!(document.body&&document.body.classList.contains('focus'))&&t-t0>(mode==='aurora'?40:12)){t0=t;step(t)}requestAnimationFrame(loop)}
 sz();if(mov)requestAnimationFrame(loop);
 if(!o.w){let tm;addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(sz,200)})}
 return ()=>{run=false}};
{const F0=window.atlasFondo;window.atlasFondo=function(cv,o){o=o||{};if(o.claro===false||(o.claro!==true&&(C.modo!=='claro'||o.fondo||o.pal)))return F0(cv,o);
 const cx=cv.getContext('2d');const sz=()=>{const W=cv.clientWidth||innerWidth,H=cv.clientHeight||innerHeight;cv.width=W;cv.height=H;const g=cx.createRadialGradient(W*.5,H*.38,0,W*.5,H*.5,Math.max(W,H)*.75);g.addColorStop(0,'#fffdf9');g.addColorStop(.55,'#f7f1e8');g.addColorStop(1,'#ece3d6');cx.fillStyle=g;cx.fillRect(0,0,W,H)};
 sz();if(!o.w)addEventListener('resize',sz);return ()=>{}}}

/* App instalable (manifest + sw.js): guarda en el equipo lo que se abre y baja solo lo que cambió */
(function(){try{if(/[?&]embed=/.test(location.search))return;const h=document.head,add=(t,a)=>{const e=document.createElement(t);for(const k in a)e.setAttribute(k,a[k]);h.appendChild(e)};
 if(!document.querySelector('link[rel=manifest]')){add('link',{rel:'manifest',href:'manifest.json'});add('meta',{name:'theme-color',content:'#070912'});add('link',{rel:'apple-touch-icon',href:'img/app/icono-180.png'});if(!document.querySelector('link[rel=icon]'))add('link',{rel:'icon',type:'image/png',href:'img/app/favicon.png'})}
 let dp=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;dispatchEvent(new Event('atlas-instalable'))});
 window.atlasPuedeInstalar=()=>!!dp;window.atlasInstalar=async()=>{if(!dp)return false;dp.prompt();const r=await dp.userChoice;dp=null;return r.outcome==='accepted'};
 if('serviceWorker' in navigator&&location.protocol!=='file:'){navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.atlas!=='actualizado'||document.getElementById('atlasupd'))return;
   const t=document.createElement('div');t.id='atlasupd';t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;background:#14121f;color:#f6dfa4;border:1px solid #e9b94999;border-radius:999px;padding:9px 12px 9px 16px;font:600 13.5px Manrope,system-ui,sans-serif;box-shadow:0 8px 30px #0008;display:flex;gap:10px;align-items:center';
   t.innerHTML='Hay contenido nuevo en el Atlas<button style="background:#e9b949;color:#1d1400;border:0;border-radius:999px;padding:6px 12px;font:700 13px Manrope,system-ui,sans-serif;cursor:pointer">Actualizar</button><button aria-label="Cerrar" style="background:none;border:0;color:#cbbf9a;font-size:16px;cursor:pointer">✕</button>';
   const bs=t.querySelectorAll('button');bs[0].onclick=()=>location.reload();bs[1].onclick=()=>t.remove();document.body.appendChild(t);setTimeout(()=>t.remove(),15000)})}
}catch(_){}})();
})();
