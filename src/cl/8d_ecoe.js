/* ===== 9. Modo ECOE: presentación y acceso al simulador 3D (ecoe.html) ===== */
function ecoeView(el){const n=PT.best.cl_ecoe_nota,st=PT.best.cl_ecoe||0;
 el.innerHTML=`<div class="pan glass"><div class="kick">Modo ECOE · simulador 3D</div><h2>Dos consultorios, pacientes al azar</h2>
 <p>Eres un médico en un pasillo con 2 consultorios; en cada ECOE los pacientes salen al azar de estos casos (2, 4 o 6 estaciones, en Opciones) y, al terminar una estación, sales y entra el siguiente. Camina con <b>WASD</b> o las <b>flechas</b>, gira la cámara arrastrando el ratón (en celular, joystick y arrastre), abre las puertas con <b>E</b> o con un clic y entra. En cada consultorio hay un paciente: toca los <b>puntos dorados</b> para examinarlo (monitor, ECG, radiografía, auscultación con grabaciones reales…) y luego responde la hoja de la estación, con <b>preguntas cerradas, abiertas y de cálculo</b>. Cada estación tiene su reloj.</p>
 <div class="mgrid" style="margin-top:12px">${ST.map((s,i)=>`<div class="mcard" style="--i:${i};cursor:default"><span class="e">${i+1}</span><span><b>${s.n}</b><small>${s.tema}</small></span></div>`).join('')}</div>
 <p style="margin-top:14px">${n!=null?`Tu mejor nota: <b style="color:var(--gold)">${n}/20</b> ${starStr(st)}`:'Aún no lo has rendido.'}</p>
 <div class="row" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px"><a class="btn" href="ecoe.html" style="text-decoration:none">▶ Entrar al simulador</a></div>
 <p class="esq" style="margin-top:10px;font-size:12.5px;color:var(--mute)">Pacientes ficticios y escenario hecho con código (esquema). Nota: 30 % examen (puntos clave) y 70 % respuestas en cada estación.</p></div>`}
MOD.push({id:'ecoe',ico:'🏥',n:'Modo ECOE (3D)',build:ecoeView});
