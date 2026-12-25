/* ===== 10. Calculadoras de guardia (orientativas: verifica siempre con la guía y la ficha técnica de tu hospital) ===== */
const GOT=[ // id, nombre, cantidad, volumen (mL), unidad de dosis, dosis de inicio, rango, nota  · cantidad en mg (o U si la unidad lleva U)
 ['nora','Noradrenalina',4,250,'ugkgmin',0.1,'0,05–0,5 µg/kg/min','Vasopresor de primera línea en el shock séptico (meta PAM ≥ 65). Mejor por vía central; por periférica gruesa solo unas horas.'],
 ['adre','Adrenalina',4,250,'ugkgmin',0.05,'0,05–0,5 µg/kg/min','Shock refractario o anafiláctico que no responde a la IM. En el paro va en bolos de 1 mg, no en infusión.'],
 ['dopa','Dopamina',200,250,'ugkgmin',5,'5–20 µg/kg/min','Más arritmias que la noradrenalina: se reserva para bradicardia con hipotensión.'],
 ['dobu','Dobutamina',250,250,'ugkgmin',5,'2–20 µg/kg/min','Inotrópico: shock cardiogénico o bajo gasto. Puede bajar la PA.'],
 ['ntg','Nitroglicerina',50,250,'ugmin',10,'5–200 µg/min','Edema agudo de pulmón hipertensivo, angina. Evitar con PAS < 90 o si tomó sildenafilo; ojo con el infarto del VD.'],
 ['ins','Insulina regular',100,100,'Ukgh',0.1,'0,1 U/kg/h (CAD)','En la CAD: no empezar si K < 3,3. Cuando la glucosa baje de 250 mg/dL, agregar dextrosa al 5 % y bajar a 0,05 U/kg/h.'],
 ['amio','Amiodarona',900,500,'mgmin',1,'1 mg/min × 6 h, luego 0,5 mg/min × 18 h','Tras el bolo de 150 mg en 10 min (FA o TV con pulso). Flebitis por vía periférica.'],
 ['mida','Midazolam',50,50,'mgkgh',0.05,'0,02–0,1 mg/kg/h','Sedación en ventilación mecánica; acumula en insuficiencia renal y hepática.'],
 ['fent','Fentanilo',0.5,50,'ugkgh',1,'0,5–2 µg/kg/h','Analgesia en ventilación mecánica (0,5 mg = 500 µg).'],
 ['otro','Otro fármaco (escribe la mezcla)',100,100,'mgh',1,'—','Pon la cantidad del fármaco, el volumen de la mezcla y la unidad de la dosis.']];
const GU={ugkgmin:['µg/kg/min',(d,w)=>d*w*60/1000],ugmin:['µg/min',d=>d*60/1000],ugkgh:['µg/kg/h',(d,w)=>d*w/1000],mgkgh:['mg/kg/h',(d,w)=>d*w],mgmin:['mg/min',d=>d*60],mgh:['mg/h',d=>d],Ukgh:['U/kg/h',(d,w)=>d*w],Uh:['U/h',d=>d]};
function gotBox(el){let cur=GOT[0];
 el.innerHTML=`<div class="fld"><label>Fármaco<select id="g-f">${GOT.map(g=>`<option value="${g[0]}">${g[1]}</option>`).join('')}</select></label></div><div id="g-c"></div>`;
 const draw=()=>{const g=cur,isU=g[4][0]==='U';calcBox($('g-c'),[['w','Peso (kg)',70],['q',isU?'Cantidad en la mezcla (U)':'Cantidad en la mezcla (mg)',g[2]],['v','Volumen de la mezcla (mL)',g[3]],['u','Unidad de la dosis',g[4],{opts:Object.entries(GU).map(([k,x])=>[k,x[0]])}],['d','Dosis',g[5]]],v=>{
   const c=v.q/v.v,amt=GU[v.u][1](v.d,v.w),mlh=amt/c,uk=v.u[0]==='U';
   if(!(mlh>0))return 'Completa los datos.';
   return LI([`Concentración: ${v.q} ${uk?'U':'mg'} ÷ ${v.v} mL = <b>${uk?f1(c)+' U/mL':(c<1?f1(c*1000)+' µg/mL':f1(c)+' mg/mL')}</b>`,
    `Dosis por hora: <b>${uk?f1(amt)+' U/h':(amt<1?f1(amt*1000)+' µg/h':f1(amt)+' mg/h')}</b>`,
    `Velocidad de la bomba: <b style="font-size:20px;color:var(--gold)">${f1(mlh)} mL/h</b>`,
    `Sin bomba: <b>${f0(mlh)} microgotas/min</b> (microgotero: 60 gotas = 1 mL) o <b>${f0(mlh/3)} gotas/min</b> (macrogotero: 20 gotas = 1 mL)`])+`<p style="font-size:13px;color:var(--mute);margin:6px 0 0">Rango habitual: ${g[6]}. ${g[7]}</p>`})};
 $('g-f').onchange=e=>{cur=GOT.find(g=>g[0]===e.target.value);draw()};draw()}
function hidBox(el){calcBox(el,[['w','Peso (kg)',18],['pl','Pérdidas extra (mL/día)',0]],v=>{const w=v.w;if(!(w>0))return 'Pon el peso.';
 const d=w<=10?100*w:w<=20?1000+50*(w-10):1500+20*(w-20),h=w<=10?4*w:w<=20?40+2*(w-10):60+(w-20),tot=d+(v.pl||0);
 return LI([`Mantenimiento (Holliday-Segar, regla 100–50–20): <b>${f0(d)} mL/día</b>`,`Regla 4–2–1: <b>${f0(h)} mL/h</b>`,v.pl?`Con las pérdidas extra: <b>${f0(tot)} mL/día ≈ ${f0(tot/24)} mL/h</b>`:'',
  w>=50?`En el adulto se usa también 25–30 mL/kg/día: <b>${f0(25*w)}–${f0(30*w)} mL/día</b> (tope habitual ≈ 2 400 mL/día).`:'',
  'Niños: solución <b>isotónica</b> (NaCl 0,9 % o Ringer con dextrosa) para evitar la hiponatremia.'])})}
function naBox(el){calcBox(el,[['na','Sodio (mEq/L)',118],['glu','Glucosa (mg/dL)',100],['w','Peso (kg)',60],['act','Agua corporal total','0.5',{opts:[['0.6','Varón joven (60 %)'],['0.5','Mujer joven o varón mayor (50 %)'],['0.45','Mujer mayor (45 %)'],['0.6','Niño (60 %)']]}],['sol','Solución que vas a usar','513',{opts:[['513','NaCl 3 % (513 mEq/L)'],['154','NaCl 0,9 % (154)'],['130','Ringer lactato (130, K 4)'],['77','NaCl 0,45 % (77)'],['0','Dextrosa 5 % o agua (0)']]}],['meta','Cambio que buscas en 24 h (mEq/L)',8]],v=>{
  const nc=v.na+1.6*(v.glu-100)/100,nc2=v.na+2.4*(v.glu-100)/100,act=v.w*(+v.act),k=+v.sol===130?4:0,ch=(+v.sol+k-v.na)/(act+1),o=[];
  if(v.glu>100)o.push(`Sodio corregido por la glucosa: <b>${f1(nc)}</b> (factor 1,6) a <b>${f1(nc2)} mEq/L</b> (factor 2,4). Si sale normal, es una seudohiponatremia por hiperglucemia.`);
  o.push(`Agua corporal total = ${v.w} × ${v.act} = <b>${f1(act)} L</b>`);
  o.push(`Adrogué-Madias: 1 L de esa solución cambia el sodio en <b>${ch>0?'+':''}${f1(ch)} mEq/L</b>`);
  if(Math.abs(ch)>0.05&&v.meta){const L=Math.abs(v.meta/ch);if(Math.sign(ch)===(v.na<135?1:v.na>145?-1:Math.sign(ch)))o.push(`Para cambiar ${v.meta} mEq/L necesitas ≈ <b>${f1(L)} L en 24 h</b> (≈ ${f0(L*1000/24)} mL/h), además de las pérdidas.`);else o.push('<span class="bad">Esa solución mueve el sodio en sentido contrario al que necesitas.</span>')}
  if(v.na>145)o.push(`Déficit de agua libre = ACT × (Na ÷ 140 − 1) = <b>${f1(act*(v.na/140-1))} L</b>. Bajar como máximo 10–12 mEq/L en 24 h.`);
  if(v.na<135)o.push(`Hiponatremia ${v.na<125?'<b>grave</b>':v.na<130?'moderada':'leve'}. Si hay síntomas graves (convulsión, coma): bolo de <b>NaCl 3 % 100–150 mL en 10–20 min</b> (hasta 3 veces) para subir 4–6 mEq/L. Tope de corrección: <b>8–10 mEq/L en 24 h</b> en la crónica (riesgo de mielinólisis pontina).`);
  return LI(o)})}
function kBox(el){calcBox(el,[['k','Potasio (mEq/L)',2.8],['via','Vía','p',{opts:[['p','Periférica'],['c','Central con monitor']]}],['ecg','¿Cambios en el ECG o debilidad?','0',{opts:[['0','No'],['1','Sí (U, ST bajo, arritmias, parálisis)']]}]],v=>{const o=[];
  if(v.k>=3.5)return 'Potasio normal o alto. Si está > 5,5 mEq/L revisa la misión de hiperpotasemia.';
  const g=v.k<2.5||v.ecg==='1'?'grave':v.k<3?'moderada':'leve',def=(3.5-v.k)*200;
  o.push(`Hipopotasemia <b>${g}</b>. Déficit muy aproximado: <b>${f0(def)} mEq</b> (≈ 200 mEq por cada 1 mEq/L debajo de 3,5; varía mucho). Se repone en días, no de una vez.`);
  o.push(g==='leve'?'Vía oral: <b>40–80 mEq/día</b> repartidos (cloruro de potasio).':`Vía EV: velocidad máxima <b>${v.via==='p'?'10 mEq/h':'20 mEq/h (40 solo en emergencia, con monitor)'}</b>; concentración por vía periférica ≤ <b>40 mEq/L</b> (duele y da flebitis).`);
  o.push(`Ejemplo: 20 mEq de KCl en 100 mL de NaCl 0,9 % a pasar en <b>${v.via==='p'?'2 horas':'1 hora'}</b>. <b>Nunca</b> KCl en bolo ni en dextrosa (la insulina que se libera lo mete a la célula).`);
  o.push('Mide y repón el <b>magnesio</b>: si está bajo, el potasio no sube. Controla K cada 4–6 h en la reposición EV.');
  return LI(o)})}
const PED=[ // nombre, mg/kg por dosis [min,max], frecuencia, máx por dosis (mg), máx diario, suspensión [mg, mL] o null, nota
 ['Paracetamol',[10,15],'cada 6 h',1000,'75 mg/kg/día (≤ 4 g)',[120,5],'Fiebre y dolor.'],
 ['Ibuprofeno',[5,10],'cada 6–8 h',400,'40 mg/kg/día',[100,5],'Desde los 6 meses; no en deshidratación ni en dengue.'],
 ['Amoxicilina (dosis alta)',[40,45],'cada 12 h',1000,'90 mg/kg/día',[250,5],'Neumonía, otitis media aguda (80–90 mg/kg/día en 2 tomas).'],
 ['Amoxicilina (dosis habitual)',[15,17],'cada 8 h',500,'50 mg/kg/día',[250,5],'Faringitis estreptocócica (o 50 mg/kg/día en 1–2 tomas por 10 días).'],
 ['Azitromicina',[10,10],'1 vez al día × 3 días',500,'500 mg/día',[200,5],'Neumonía atípica, tos ferina (esquema de 5 días: 10 mg/kg el día 1 y 5 mg/kg días 2–5).'],
 ['Ceftriaxona',[50,50],'1 vez al día (100 mg/kg/día en meningitis, en 1–2 dosis)',2000,'4 g/día',null,'EV o IM. No con calcio EV en recién nacidos.'],
 ['Salbutamol nebulizado',[0.15,0.15],'cada 20 min × 3 en la crisis',5,'—',null,'Mínimo 2,5 mg por nebulización. Con inhalador y espaciador: 4–10 puffs.'],
 ['Prednisolona / prednisona',[1,2],'1 vez al día × 3–5 días',40,'40–60 mg/día',[15,5],'Crisis asmática.'],
 ['Dexametasona (crup)',[0.15,0.6],'dosis única',12,'—',null,'0,15 mg/kg en el crup leve; 0,6 mg/kg en el moderado a grave. VO, IM o EV.'],
 ['Ondansetrón',[0.15,0.15],'dosis única',8,'—',null,'Vómitos en gastroenteritis (≥ 6 meses) para que tolere el suero oral.'],
 ['Sales de rehidratación (Plan B)',[75,75],'en 4 horas',null,'—',null,'mL/kg, no mg: deshidratación con algún signo (OMS).']];
function pedBox(el){el.innerHTML=`<div class="fld"><label>Medicamento<select id="p-f">${PED.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join('')}</select></label></div><div id="p-c"></div>`;
 const draw=()=>{const p=PED[+$('p-f').value],sro=/Sales/.test(p[0]);calcBox($('p-c'),[['w','Peso (kg)',14],...(p[5]?[['sc','Suspensión: mg por cada 5 mL',p[5][0]]]:[])],v=>{if(!(v.w>0))return 'Pon el peso.';
   let a=p[1][0]*v.w,b=p[1][1]*v.w;if(sro)return LI([`Volumen: <b>${f0(a)} mL en 4 horas</b> (≈ ${f0(a/4)} mL por hora, a cucharaditas o con jeringa).`,p[6]]);
   const cap=p[3]&&b>p[3];if(p[3]){a=Math.min(a,p[3]);b=Math.min(b,p[3])}
   const mg=a===b?`${f1(a)} mg`:`${f1(a)}–${f1(b)} mg`,ml=p[5]&&v.sc?(a===b?`${f1(a/v.sc*5)} mL`:`${f1(a/v.sc*5)}–${f1(b/v.sc*5)} mL`):'';
   return LI([`Dosis: <b style="font-size:19px;color:var(--gold)">${mg}</b> ${p[2]}${cap?' <span class="bad">(se llegó a la dosis máxima del adulto)</span>':''}`,ml?`Con suspensión de ${v.sc} mg/5 mL: <b>${ml}</b> por toma`:'',`Máximo: ${p[4]}`,p[6]])})};
 $('p-f').onchange=draw;draw()}
function scBox(el){calcBox(el,[['w','Peso (kg)',70],['h','Talla (cm)',170]],v=>{if(!(v.w>0&&v.h>0))return 'Completa peso y talla.';const sc=Math.sqrt(v.w*v.h/3600),imc=v.w/((v.h/100)**2);
 return LI([`Superficie corporal (Mosteller) = √(peso × talla ÷ 3600) = <b>${(Math.round(sc*100)/100).toLocaleString('es-PE')} m²</b>`,`IMC = <b>${f1(imc)} kg/m²</b> → ${imc<18.5?'bajo peso':imc<25?'normal':imc<30?'sobrepeso':'obesidad'}`,
  `Peso ideal (Devine): varón ${f1(50+0.91*(v.h-152.4))} kg · mujer ${f1(45.5+0.91*(v.h-152.4))} kg (para dosificar algunos fármacos y el volumen corriente)`])})}
const GQ=[
 {q:'Noradrenalina 4 mg en 250 mL, paciente de 80 kg, dosis 0,1 µg/kg/min. ¿Velocidad de la bomba?',o:['30 mL/h','3 mL/h','12 mL/h','48 mL/h'],x:'Concentración 16 µg/mL. 0,1 × 80 × 60 = 480 µg/h ÷ 16 = 30 mL/h.'},
 {q:'Insulina 100 U en 100 mL para una CAD en un paciente de 60 kg. ¿A cuánto empiezas la bomba?',o:['6 mL/h (0,1 U/kg/h)','60 mL/h','0,6 mL/h','12 mL/h'],x:'1 U/mL × 0,1 U/kg/h × 60 kg = 6 U/h = 6 mL/h, si el K es ≥ 3,3.'},
 {q:'Niño de 25 kg. ¿Líquidos de mantenimiento por hora (4-2-1)?',o:['65 mL/h','100 mL/h','25 mL/h','40 mL/h'],x:'40 (primeros 10 kg) + 20 (siguientes 10) + 5 (5 kg más) = 65 mL/h.'},
 {q:'¿Cuál es el tope de corrección del sodio en una hiponatremia crónica?',o:['8–10 mEq/L en 24 h','20 mEq/L en 24 h','Subir hasta 140 lo antes posible','2 mEq/L en 24 h'],x:'Corregir más rápido puede causar mielinólisis pontina (síndrome de desmielinización osmótica).'},
 {q:'¿Velocidad máxima de potasio EV por una vía periférica?',o:['10 mEq/h','40 mEq/h','En bolo de 20 mEq','60 mEq/h'],x:'Por vena periférica ≤ 10 mEq/h y ≤ 40 mEq/L; más rápido solo por vía central con monitor.'},
 {q:'Paracetamol en un niño de 16 kg a 15 mg/kg. Jarabe de 120 mg/5 mL. ¿Cuánto le das?',o:['10 mL','5 mL','2,5 mL','16 mL'],x:'15 × 16 = 240 mg; 240 ÷ 120 × 5 = 10 mL cada 6 h.'},
 {q:'Si la hipopotasemia no corrige pese a reponer potasio, ¿qué revisas?',o:['El magnesio','La glucosa','El calcio','La TSH'],x:'La hipomagnesemia hace que el riñón siga perdiendo potasio.'},
 {q:'1 L de NaCl 3 % en una mujer de 60 kg (ACT 30 L) con Na 118. ¿Cuánto sube el sodio, aproximadamente?',o:['≈ 13 mEq/L','≈ 1 mEq/L','≈ 30 mEq/L','≈ 5 mEq/L'],x:'(513 − 118) ÷ (30 + 1) ≈ 12,7 mEq/L. Por eso se usan bolos pequeños o goteos lentos.'},
 {q:'¿Qué se hace en la CAD cuando la glucosa baja de 250 mg/dL?',o:['Agregar dextrosa al 5 % y seguir con insulina','Suspender la insulina','Dar bicarbonato','Pasar a insulina subcutánea de inmediato'],x:'La insulina se mantiene hasta cerrar el anión gap; la dextrosa evita la hipoglucemia.'},
 {q:'Macrogotero (20 gotas = 1 mL) y quieres pasar 120 mL/h. ¿Cuántas gotas por minuto?',o:['40 gotas/min','120 gotas/min','20 gotas/min','6 gotas/min'],x:'mL/h ÷ 3 = gotas/min con macrogotero; con microgotero, gotas/min = mL/h.'}];
function guardiaView(el,sub){sub=sub||'goteo';el.innerHTML=`<div class="sub" id="gsub"></div><div id="gbody"></div>`;
 subnav($('gsub'),[['goteo','💉 Goteos e infusiones'],['ped','🧒 Dosis pediátricas por peso'],['liq','💧 Líquidos de mantenimiento'],['na','🧂 Sodio'],['k','🍌 Potasio'],['sc','📏 Superficie corporal e IMC'],['reto','🎮 Reto de cálculos']],sub,k=>{setHash('guardia/'+k);guardiaView(el,k)});
 const B=$('gbody'),aviso='<p style="font-size:13px;color:var(--mute);margin:10px 0 0">Valores orientativos para estudiar. En la guardia, confirma con la guía, la ficha técnica y tu equipo.</p>';
 const P=(k,t,intro,fn)=>{B.innerHTML=`<div class="g2"><div class="pan glass"><div class="kick">Calculadora de guardia</div><h2>${t}</h2><div id="gc"></div>${aviso}</div><div class="pan glass"><div class="kick">Cómo se razona</div>${intro}</div></div>`;fn($('gc'))};
 if(sub==='goteo')P('goteo','Goteos e infusiones','<p>Todo sale de una regla de tres:</p>'+ul(['<b>Concentración</b> = cantidad del fármaco ÷ volumen de la mezcla.','<b>Dosis por hora</b>: si está en µg/kg/min, multiplica por el peso y por 60.','<b>mL/h</b> = dosis por hora ÷ concentración.','<b>Gotas</b>: microgotero 60 gotas/mL (gotas/min = mL/h); macrogotero 20 gotas/mL (gotas/min = mL/h ÷ 3).'])+'<p>Antes de conectar: rotula la mezcla, usa bomba para vasoactivos e insulina y doble verificación con enfermería.</p>',gotBox);
 if(sub==='ped')P('ped','Dosis pediátricas por peso','<p>En pediatría todo va por <b>kg de peso real</b> y nunca se pasa la dosis máxima del adulto.</p>'+ul(['Pesa al niño: no lo calcules a ojo.','Convierte mg a mL con la concentración del frasco que tienes (hay varias).','Usa jeringa dosificadora, no cucharas de cocina.','Revisa alergias y la función renal antes de antibióticos.']),pedBox);
 if(sub==='liq')P('liq','Líquidos de mantenimiento','<p>La regla de <b>Holliday-Segar</b> estima el agua que se pierde en un día normal:</p>'+ul(['Primeros 10 kg: 100 mL/kg/día (4 mL/kg/h).','Siguientes 10 kg: 50 mL/kg/día (2 mL/kg/h).','Cada kg sobre 20: 20 mL/kg/día (1 mL/kg/h).'])+'<p>Es solo el mantenimiento: se suman el déficit (deshidratación) y las pérdidas que continúan (diarrea, fiebre, drenajes).</p>',hidBox);
 if(sub==='na')P('na','Sodio: corrección y fórmula de Adrogué-Madias','<p><b>Primero</b> confirma que la hiponatremia es real (corrige por glucosa) y mira el volumen del paciente y la osmolaridad.</p>'+ul(['<b>ACT</b> = peso × 0,6 (varón), 0,5 (mujer o varón mayor), 0,45 (mujer mayor).','<b>Cambio por 1 L</b> = (Na de la solución + K de la solución − Na del paciente) ÷ (ACT + 1).','<b>Velocidad</b>: hiponatremia crónica ≤ 8–10 mEq/L en 24 h; hipernatremia ≤ 10–12 mEq/L en 24 h.','Mide el sodio cada 4–6 horas mientras corriges.']),naBox);
 if(sub==='k')P('k','Reposición de potasio','<p>El potasio es sobre todo intracelular: un sodio bajo en sangre es poca agua de más, pero un potasio bajo es un gran déficit.</p>'+ul(['<b>Oral</b> si es leve y tolera la vía oral (es más seguro).','<b>EV</b> si es grave, hay cambios en el ECG o no tolera la vía oral.','Corrige el magnesio.','En la CAD: K < 3,3 → primero potasio, después insulina.']),kBox);
 if(sub==='sc')P('sc','Superficie corporal, IMC y peso ideal','<p>La <b>superficie corporal</b> se usa para quimioterapia y algunos fármacos; el <b>peso ideal</b> para el volumen corriente del ventilador (6–8 mL/kg) y fármacos que no se reparten en la grasa.</p>',scBox);
 if(sub==='reto')quiz(B,GQ,'cl_guardia','Reto de cálculos de guardia',8,()=>guardiaView(el,'goteo'))}
MOD.push({id:'guardia',ico:'🧮',n:'Calculadoras de guardia',build:guardiaView});
