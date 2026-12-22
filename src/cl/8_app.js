/* ===== app: pestañas y rutas (#<módulo>/<subvista>) ===== */
let CUR=null;
function tabsUI(){$('tabs').innerHTML=MOD.map(m=>`<button role="tab" data-m="${m.id}" aria-selected="${m.id===CUR}">${m.ico} ${m.n}</button>`).join('');
 $('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>openMod(b.dataset.m));const a=$('tabs').querySelector('[aria-selected=true]');if(a&&a.scrollIntoView&&innerWidth<700)a.scrollIntoView({inline:'center',block:'nearest'})}
function openMod(id,sub){const m=MOD.find(x=>x.id===id)||MOD[0];CUR=m.id;tabsUI();setHash(m.id+(sub?'/'+sub:''));const v=$('view');v.innerHTML='';v.style.animation='none';void v.offsetWidth;v.style.animation='rise .35s both';m.build(v,sub);if(!sub)scrollTo({top:0})}
xpUI();
{const [a,b]=decodeURIComponent(location.hash.slice(1)).split('/');openMod(a||'pleuro',b)}
