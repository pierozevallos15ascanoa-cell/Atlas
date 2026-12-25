-- Todo junto: esquema + preguntas + multijugador + xp_unico + preguntas con imagen (repartidas en sus materias). Pegar entero en SQL Editor y tocar Run.

-- ===== esquema.sql =====
-- Atlas clínico · modo clasificatorio en línea (Supabase / PostgreSQL)
-- Correr UNA vez en Supabase → SQL Editor → New query → pegar todo → Run.
-- Luego correr supabase/preguntas.sql (el banco de preguntas).
-- Seguro de volver a correr: usa "if not exists" y "create or replace".
--
-- Idea: el XP de la clasificación solo lo da el servidor. El navegador nunca recibe
-- la respuesta correcta antes de contestar, y el servidor mide el tiempo de cada
-- respuesta. No hay límite diario de XP. Las respuestas demasiado rápidas no dan XP
-- y quedan anotadas en "banderas" para revisarlas (no se bloquea a nadie).

create extension if not exists pgcrypto;

-- ── Perfiles (públicos: cualquiera puede ver nombre, liga y estadísticas) ─────────
create table if not exists public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  usuario text not null unique check (usuario ~ '^[A-Za-z0-9_.ÁÉÍÓÚáéíóúÑñÜü-]{3,20}$'),
  universidad text check (char_length(universidad) <= 60),
  xp integer not null default 0,
  respondidas integer not null default 0,
  aciertos integer not null default 0,
  partidas integer not null default 0,
  racha_max integer not null default 0,
  logros integer not null default 0,
  creado timestamptz not null default now(),
  activo timestamptz not null default now()
);
create unique index if not exists perfiles_usuario_ci on public.perfiles (lower(usuario));
create index if not exists perfiles_xp on public.perfiles (xp desc);
alter table public.perfiles enable row level security;
drop policy if exists "perfiles visibles" on public.perfiles;
create policy "perfiles visibles" on public.perfiles for select using (true);
-- Sin políticas de insert/update/delete: todo cambio pasa por las funciones de abajo.

-- ── Banco de preguntas (nadie lo lee directamente: la respuesta queda oculta) ──────
create table if not exists public.preguntas (
  id text primary key,
  modulo text not null,           -- fisio | farma | infec
  tema text,
  enunciado text not null,
  opciones jsonb not null,        -- ["…","…",…]
  correcta integer not null,      -- índice en "opciones"
  explicacion text
);
alter table public.preguntas enable row level security;

-- ── Partidas de 10 preguntas ─────────────────────────────────────────────────────
create table if not exists public.partidas (
  id uuid primary key default gen_random_uuid(),
  jugador uuid not null references public.perfiles on delete cascade,
  modulo text,
  preguntas text[] not null,
  ordenes jsonb not null,           -- orden barajado de las opciones de cada pregunta
  servida timestamptz,              -- cuándo se mostró la pregunta actual
  idx integer not null default 0,
  aciertos integer not null default 0,
  racha integer not null default 0,
  xp integer not null default 0,
  creada timestamptz not null default now(),
  terminada boolean not null default false
);
create index if not exists partidas_jugador on public.partidas (jugador, creada desc);
alter table public.partidas enable row level security;

create table if not exists public.respuestas (
  id bigserial primary key,
  jugador uuid not null,
  partida uuid not null,
  pregunta text not null,
  ok boolean not null,
  ms integer not null,
  xp integer not null,
  creada timestamptz not null default now()
);
create index if not exists respuestas_jugador on public.respuestas (jugador, creada desc);
alter table public.respuestas enable row level security;

create table if not exists public.banderas (
  id bigserial primary key,
  jugador uuid not null,
  motivo text not null,
  detalle jsonb,
  creada timestamptz not null default now()
);
alter table public.banderas enable row level security;

-- ── Funciones (security definer: son la única puerta de entrada) ────────────────
create or replace function public.crear_perfil(p_usuario text, p_universidad text default null)
returns public.perfiles language plpgsql security definer set search_path = public as $$
declare r public.perfiles;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  p_usuario := btrim(p_usuario);
  if p_usuario !~ '^[A-Za-z0-9_.ÁÉÍÓÚáéíóúÑñÜü-]{3,20}$' then
    raise exception 'El nombre debe tener de 3 a 20 letras, números, punto, guion o guion bajo';
  end if;
  if exists (select 1 from perfiles where lower(usuario) = lower(p_usuario) and id <> auth.uid()) then
    raise exception 'Ese nombre ya está en uso';
  end if;
  insert into perfiles (id, usuario, universidad) values (auth.uid(), p_usuario, nullif(btrim(p_universidad), ''))
  on conflict (id) do update set usuario = excluded.usuario, universidad = excluded.universidad
  returning * into r;
  return r;
end $$;

create or replace function public.mi_perfil()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when p.id is null then null else
    to_jsonb(p) || jsonb_build_object('puesto', (select count(*) + 1 from perfiles q where q.xp > p.xp)) end
  from (select auth.uid() as u) x left join perfiles p on p.id = x.u;
$$;

create or replace function public.anotar_logros(p_n integer)
returns void language sql security definer set search_path = public as $$
  update perfiles set logros = greatest(0, least(p_n, 100)) where id = auth.uid();
$$;

create or replace function public.nueva_partida(p_modulo text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_ids text[]; v_ord jsonb := '[]'::jsonb; v_id text; v_n int; v_p uuid; v_rec int;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if not exists (select 1 from perfiles where id = auth.uid()) then raise exception 'Crea tu perfil primero'; end if;
  -- se cierran las partidas abiertas
  update partidas set terminada = true where jugador = auth.uid() and not terminada;
  -- evitar repetir lo que el jugador vio en las últimas 3 partidas, si alcanza
  select array_agg(id) into v_ids from (
    select id from preguntas
    where (p_modulo is null or modulo = p_modulo)
      and id <> all (coalesce((select array_agg(x) from (select unnest(preguntas) x from partidas
                     where jugador = auth.uid() order by creada desc limit 30) s), '{}'))
    order by random() * (case when p_modulo is null and modulo = 'img' then 3 else 1 end) limit 10) t;
  if coalesce(array_length(v_ids, 1), 0) < 10 then
    select array_agg(id) into v_ids from (select id from preguntas
      where (p_modulo is null or modulo = p_modulo) order by random() * (case when p_modulo is null and modulo = 'img' then 3 else 1 end) limit 10) t;
  end if;
  if v_ids is null then raise exception 'No hay preguntas para ese módulo'; end if;
  foreach v_id in array v_ids loop
    select jsonb_array_length(opciones) into v_n from preguntas where id = v_id;
    v_ord := v_ord || jsonb_build_array((select jsonb_agg(i order by random()) from generate_series(0, v_n - 1) i));
  end loop;
  insert into partidas (jugador, modulo, preguntas, ordenes) values (auth.uid(), p_modulo, v_ids, v_ord) returning id into v_p;
  update perfiles set partidas = partidas + 1, activo = now() where id = auth.uid();
  -- bandera: demasiadas partidas en una hora (no bloquea)
  select count(*) into v_rec from partidas where jugador = auth.uid() and creada > now() - interval '1 hour';
  if v_rec > 40 then insert into banderas (jugador, motivo, detalle) values (auth.uid(), 'muchas_partidas', jsonb_build_object('por_hora', v_rec)); end if;
  return jsonb_build_object('partida', v_p, 'total', array_length(v_ids, 1));
end $$;

-- Devuelve la pregunta actual (sin la respuesta) y empieza a contar el tiempo
create or replace function public.pregunta_actual(p_partida uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g partidas; q preguntas; v_ord jsonb;
begin
  select * into g from partidas where id = p_partida and jugador = auth.uid();
  if g.id is null then raise exception 'Partida no encontrada'; end if;
  if g.terminada or g.idx >= array_length(g.preguntas, 1) then
    return jsonb_build_object('fin', true, 'aciertos', g.aciertos, 'xp', g.xp, 'total', array_length(g.preguntas, 1));
  end if;
  select * into q from preguntas where id = g.preguntas[g.idx + 1];
  v_ord := g.ordenes -> g.idx;
  if g.servida is null then update partidas set servida = now() where id = g.id; end if;
  return jsonb_build_object('n', g.idx + 1, 'total', array_length(g.preguntas, 1), 'tema', q.tema, 'modulo', q.modulo,
    'enunciado', q.enunciado,
    'opciones', (select jsonb_agg(q.opciones -> (o::int) order by k) from jsonb_array_elements_text(v_ord) with ordinality e(o, k)),
    'racha', g.racha, 'aciertos', g.aciertos, 'xp', g.xp);
end $$;

-- Califica en el servidor. Mínimo humano: 2,5 s desde que se mostró la pregunta.
create or replace function public.responder(p_partida uuid, p_opcion integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g partidas; q preguntas; v_ord jsonb; v_ms int; v_ok boolean; v_xp int := 0; v_buena int; v_rapidas int; v_fin boolean;
begin
  select * into g from partidas where id = p_partida and jugador = auth.uid() for update;
  if g.id is null then raise exception 'Partida no encontrada'; end if;
  if g.terminada or g.idx >= array_length(g.preguntas, 1) then raise exception 'La partida ya terminó'; end if;
  if g.servida is null then raise exception 'Primero pide la pregunta'; end if;
  select * into q from preguntas where id = g.preguntas[g.idx + 1];
  v_ord := g.ordenes -> g.idx;
  if p_opcion < 0 or p_opcion >= jsonb_array_length(v_ord) then raise exception 'Opción no válida'; end if;
  v_ms := (extract(epoch from (clock_timestamp() - g.servida)) * 1000)::int;
  v_ok := (v_ord ->> p_opcion)::int = q.correcta;
  select (k - 1)::int into v_buena from jsonb_array_elements_text(v_ord) with ordinality e(o, k) where o::int = q.correcta;
  if v_ms < 2500 then
    -- demasiado rápida para leerla: no da XP y queda anotada
    insert into banderas (jugador, motivo, detalle) values (auth.uid(), 'respuesta_rapida', jsonb_build_object('ms', v_ms, 'pregunta', q.id));
  elsif v_ok then
    v_xp := 10 + 2 * least(g.racha, 5);
  end if;
  v_fin := g.idx + 1 >= array_length(g.preguntas, 1);
  update partidas set idx = idx + 1, servida = null, terminada = v_fin,
    aciertos = aciertos + v_ok::int, racha = case when v_ok then racha + 1 else 0 end, xp = xp + v_xp
    where id = g.id;
  if v_fin and g.aciertos + v_ok::int = array_length(g.preguntas, 1) then
    v_xp := v_xp + 20;  -- partida perfecta
    update partidas set xp = xp + 20 where id = g.id;
  end if;
  update perfiles set xp = xp + v_xp, respondidas = respondidas + 1, aciertos = aciertos + v_ok::int,
    racha_max = greatest(racha_max, case when v_ok then g.racha + 1 else 0 end), activo = now()
    where id = auth.uid();
  insert into respuestas (jugador, partida, pregunta, ok, ms, xp) values (auth.uid(), g.id, q.id, v_ok, v_ms, v_xp);
  -- bandera: muchas respuestas casi perfectas y muy rápidas en la última hora
  select count(*) into v_rapidas from respuestas where jugador = auth.uid() and creada > now() - interval '1 hour' and ms < 4000 and ok;
  if v_rapidas = 60 then insert into banderas (jugador, motivo, detalle) values (auth.uid(), 'ritmo_inusual', jsonb_build_object('rapidas_por_hora', v_rapidas)); end if;
  return jsonb_build_object('ok', v_ok, 'correcta', v_buena, 'explicacion', q.explicacion, 'xp_ganado', v_xp,
    'ms', v_ms, 'lenta', v_ms >= 2500, 'fin', v_fin,
    'xp_total', (select xp from perfiles where id = auth.uid()),
    'racha', case when v_ok then g.racha + 1 else 0 end);
end $$;

-- Tabla de clasificación (pública)
create or replace function public.clasificacion(p_limite integer default 100, p_buscar text default null)
returns table (puesto bigint, usuario text, universidad text, xp integer, respondidas integer, aciertos integer, racha_max integer, logros integer, yo boolean)
language sql stable security definer set search_path = public as $$
  select * from (
    select rank() over (order by p.xp desc) as puesto, p.usuario, p.universidad, p.xp, p.respondidas, p.aciertos, p.racha_max, p.logros, p.id = auth.uid() as yo
    from perfiles p) t
  where p_buscar is null or t.usuario ilike '%' || p_buscar || '%'
  order by t.puesto, t.usuario limit least(greatest(p_limite, 1), 500);
$$;

-- Permisos: los visitantes pueden ver la tabla; lo demás exige sesión
revoke all on function public.crear_perfil(text, text), public.mi_perfil(), public.anotar_logros(integer),
  public.nueva_partida(text), public.pregunta_actual(uuid), public.responder(uuid, integer) from anon, public;
grant execute on function public.crear_perfil(text, text), public.mi_perfil(), public.anotar_logros(integer),
  public.nueva_partida(text), public.pregunta_actual(uuid), public.responder(uuid, integer) to authenticated;
grant execute on function public.clasificacion(integer, text) to anon, authenticated;


-- ===== preguntas.sql =====
-- Banco del modo clasificatorio (generado por scripts/construir_preguntas.js; no editar a mano)
-- 326 preguntas. Se puede volver a correr: reemplaza las que ya existen.
insert into public.preguntas (id,modulo,tema,enunciado,opciones,correcta,explicacion) values
('fis_afe_0','fisio','Anemia ferropénica','¿Qué examen baja primero en la deficiencia de hierro?','["Ferritina","Hemoglobina","VCM","Reticulocitos"]'::jsonb,0,'Los depósitos se vacían antes de que aparezca la anemia.'),
('fis_afe_1','fisio','Anemia ferropénica','¿Qué índices tiene la anemia ferropénica?','["VCM bajo, HCM baja y ADE alto","VCM alto con ADE normal","VCM normal y reticulocitos altos","VCM alto con neutrófilos hipersegmentados"]'::jsonb,0,'Microcítica e hipocrómica con anisocitosis.'),
('fis_afe_2','fisio','Anemia ferropénica','¿Qué bebida mejora la absorción del sulfato ferroso?','["Jugo de naranja","Leche de vaca","Té filtrante","Café pasado"]'::jsonb,0,'La vitamina C mantiene el hierro en forma ferrosa, que se absorbe mejor.'),
('fis_ameg_0','fisio','Anemia megaloblástica (B12 y folato)','¿Qué hallazgo del frotis es típico de la anemia megaloblástica?','["Neutrófilos hipersegmentados","Eritrocitos en forma de lápiz","Esferocitos sin palidez central","Esquistocitos fragmentados"]'::jsonb,0,'Seis o más lóbulos en el núcleo del neutrófilo.'),
('fis_ameg_1','fisio','Anemia megaloblástica (B12 y folato)','¿Qué distingue la falta de B12 de la falta de folato?','["Clínica neurológica y metilmalónico alto","Neuropatía periférica y homocisteína normal","Microcitosis y ácido metilmalónico normal","Glositis y ferritina baja sin neuropatía"]'::jsonb,0,'Por eso se mide la B12 antes de dar folato.'),
('fis_ameg_2','fisio','Anemia megaloblástica (B12 y folato)','¿Qué antidiabético se asocia a déficit de B12 con el uso prolongado?','["Metformina","Insulina","Empagliflozina","Sitagliptina"]'::jsonb,0,'Se recomienda medir B12 periódicamente en usuarios crónicos.'),
('fis_lla_0','fisio','Leucemias agudas','¿Qué porcentaje de blastos en la médula define una leucemia aguda?','["≥ 20 %","≥ 5 %","≥ 50 %","≥ 90 %"]'::jsonb,0,'Según la OMS (algunos subtipos con alteraciones específicas, menos).'),
('fis_lla_1','fisio','Leucemias agudas','¿Cuál es el cáncer más frecuente en niños?','["Leucemia linfoblástica aguda","Leucemia mieloide aguda","Tumores del sistema nervioso","Neuroblastoma"]'::jsonb,0,'Pico entre los 2 y 5 años.'),
('fis_lla_2','fisio','Leucemias agudas','¿Qué complicación hay que prevenir al iniciar la quimioterapia?','["Síndrome de lisis tumoral","Hipercalcemia por el tumor","Hipoglucemia grave de rebote","Insuficiencia suprarrenal aguda"]'::jsonb,0,'Hidratación, alopurinol o rasburicasa y control de electrolitos.'),
('fis_hta_0','fisio','Hipertensión arterial','La presión arterial depende principalmente de:','["Gasto cardiaco × resistencia periférica","Frecuencia cardiaca × volumen venoso","Viscosidad × longitud de los vasos","Volemia × distensibilidad venosa"]'::jsonb,0,'PA = GC × RVP; la HTA crónica se mantiene sobre todo por una resistencia periférica alta.'),
('fis_hta_1','fisio','Hipertensión arterial','¿Qué hormona contrae las arteriolas y libera aldosterona?','["Péptido natriurético","Angiotensina II","Bradicinina","Óxido nítrico"]'::jsonb,1,'La angiotensina II, producida por la ECA, es el eje del SRAA y el blanco de IECA y ARA II.'),
('fis_hta_2','fisio','Hipertensión arterial','El 4.º ruido en un hipertenso se explica por:','["Insuficiencia mitral","Ventrículo rígido","Pericarditis aguda","Anemia crónica"]'::jsonb,1,'La aurícula se contrae contra un ventrículo izquierdo hipertrófico y poco distensible.'),
('fis_ic_0','fisio','Insuficiencia cardiaca','¿Qué fármaco NO reduce la mortalidad en la IC con FE reducida?','["Furosemida","Espironolactona","Bisoprolol","Dapagliflozina"]'::jsonb,0,'El diurético de asa mejora los síntomas de congestión, pero no cambia la supervivencia.'),
('fis_ic_1','fisio','Insuficiencia cardiaca','La ortopnea se debe a:','["Más retorno venoso al acostarse","Hipoxia cerebral durante el sueño","Broncoespasmo por reflujo nocturno","Anemia con bajo gasto cardiaco"]'::jsonb,0,'En decúbito vuelve más sangre al pulmón y aumenta la congestión.'),
('fis_ic_2','fisio','Insuficiencia cardiaca','¿Qué examen es clave para medir la fracción de eyección?','["Radiografía de tórax","Electrocardiograma","Ecocardiograma","Troponina sérica"]'::jsonb,2,'El ecocardiograma mide la fracción de eyección y define el tipo de IC.'),
('fis_isq_0','fisio','Cardiopatía isquémica','¿Qué evento convierte una placa estable en un síndrome coronario agudo?','["Calcificación progresiva de la placa","Rotura de la placa y trombosis","Vasodilatación coronaria excesiva","Bradicardia sinusal sostenida"]'::jsonb,1,'La rotura expone el núcleo trombogénico y se forma el trombo.'),
('fis_isq_1','fisio','Cardiopatía isquémica','El primer examen ante dolor torácico sospechoso es:','["Troponina ultrasensible seriada","Ecocardiograma transtorácico","ECG en menos de 10 minutos","Radiografía de tórax portátil"]'::jsonb,2,'El ECG detecta la elevación del ST, que exige reperfusión inmediata.'),
('fis_isq_2','fisio','Cardiopatía isquémica','¿Por qué el dolor se irradia al brazo izquierdo?','["Compresión del plexo braquial por el tórax","Dolor referido por segmentos compartidos","Isquemia de la arteria braquial izquierda","Espasmo reflejo de los músculos pectorales"]'::jsonb,1,'Las aferencias cardiacas entran a los mismos segmentos que las del brazo.'),
('fis_arr_0','fisio','Arritmias (fibrilación auricular)','En el ECG de la fibrilación auricular se observa:','["Ondas F en dientes de sierra","Ausencia de P y RR irregular","PR largo con QRS normal","QRS ancho y RR regular"]'::jsonb,1,'No hay P; hay ondas f y la respuesta ventricular es irregular.'),
('fis_arr_1','fisio','Arritmias (fibrilación auricular)','¿Dónde se forman los trombos en la FA?','["Ventrículo derecho","Orejuela izquierda","Vena cava inferior","Raíz aórtica"]'::jsonb,1,'La estasis en la orejuela izquierda favorece el trombo.'),
('fis_arr_2','fisio','Arritmias (fibrilación auricular)','¿Qué escala estima el riesgo de ACV en FA?','["HAS-BLED","CHA₂DS₂-VASc","Wells para TEP","CURB-65"]'::jsonb,1,'CHA₂DS₂-VASc decide la anticoagulación.'),
('fis_tvp_0','fisio','Trombosis venosa profunda y TEP','¿Cuáles son los 3 elementos de la tríada de Virchow?','["Estasis, daño endotelial e hipercoagulabilidad","Fiebre, dolor y edema de la extremidad","Hipoxemia, hipercapnia y acidosis","Taquicardia, hipotensión y yugulares altas"]'::jsonb,0,'Los tres favorecen que se forme un coágulo.'),
('fis_tvp_1','fisio','Trombosis venosa profunda y TEP','¿Para qué sirve un dímero D normal?','["Descartar trombosis si la sospecha es baja","Confirmar el TEP en cualquier paciente","Medir la gravedad del TEP ya confirmado","Decidir si conviene la trombólisis"]'::jsonb,0,'Es muy sensible pero poco específico.'),
('fis_tvp_2','fisio','Trombosis venosa profunda y TEP','¿Qué estudio confirma una TVP de la pierna?','["Ecografía con compresión","Radiografía de la pierna","Dímero D cuantitativo","Flebografía con contraste"]'::jsonb,0,'La vena trombosada no se colapsa al apretarla con el transductor.'),
('fis_valv_0','fisio','Valvulopatías (estenosis aórtica e insuficiencia mitral)','¿Cuál es la tríada de síntomas de la estenosis aórtica grave?','["Angina, síncope y disnea","Fiebre, soplo y esplenomegalia","Palpitaciones, temblor y adelgazamiento","Edema, ascitis y hepatomegalia"]'::jsonb,0,'Al aparecer, hay que reemplazar la válvula.'),
('fis_valv_1','fisio','Valvulopatías (estenosis aórtica e insuficiencia mitral)','¿A dónde se irradia el soplo de la insuficiencia mitral?','["A la axila","Al cuello","A la espalda","Al epigastrio"]'::jsonb,0,'El de la estenosis aórtica va a las carótidas.'),
('fis_valv_2','fisio','Valvulopatías (estenosis aórtica e insuficiencia mitral)','¿Qué anticoagulante se usa en la fibrilación auricular con estenosis mitral reumática?','["Warfarina","Rivaroxabán","Apixabán","Dabigatrán"]'::jsonb,0,'Los ACOD no están indicados en la estenosis mitral moderada-grave ni en válvulas mecánicas.'),
('fis_dlp_0','fisio','Dislipidemia','¿Qué enzima inhiben las estatinas?','["Lipoproteína lipasa","HMG-CoA reductasa","PCSK9","ECA"]'::jsonb,1,'Bloquean la síntesis de colesterol y aumentan los receptores de LDL.'),
('fis_dlp_1','fisio','Dislipidemia','Los xantomas tendinosos sugieren:','["Hipertrigliceridemia aislada","Hipercolesterolemia familiar","Hipotiroidismo primario","Diabetes descompensada"]'::jsonb,1,'Son típicos del LDL muy alto de origen genético.'),
('fis_dlp_2','fisio','Dislipidemia','¿Qué célula forma las células espumosas?','["Neutrófilo","Macrófago","Plaqueta","Linfocito B"]'::jsonb,1,'El macrófago fagocita LDL oxidado.'),
('fis_erc_0','fisio','Enfermedad renal crónica','¿Cuáles son las 2 causas principales de ERC?','["Litiasis e infección urinaria","Diabetes e hipertensión","Lupus y vasculitis","AINE y contraste yodado"]'::jsonb,1,'Juntas explican la mayoría de los casos.'),
('fis_erc_1','fisio','Enfermedad renal crónica','La anemia de la ERC se debe sobre todo a:','["Sangrado digestivo","Déficit de eritropoyetina","Déficit de vitamina B12","Hemólisis urémica"]'::jsonb,1,'El riñón produce la eritropoyetina.'),
('fis_erc_2','fisio','Enfermedad renal crónica','¿Qué fármacos frenan la progresión de la ERC?','["AINE en dosis bajas","IECA/ARA II e iSGLT2","Diuréticos de asa","Calcioantagonistas"]'::jsonb,1,'Reducen la hiperfiltración y la proteinuria.'),
('fis_lra_0','fisio','Lesión renal aguda','Una FENa menor de 1 % sugiere:','["Necrosis tubular","Lesión prerrenal","Obstrucción","Nefritis intersticial"]'::jsonb,1,'El túbulo sano retiene sodio ávidamente en la hipoperfusión.'),
('fis_lra_1','fisio','Lesión renal aguda','Los cilindros granulosos "café" sugieren:','["Azoemia prerrenal","Necrosis tubular aguda","Glomerulonefritis aguda","Nefritis intersticial"]'::jsonb,1,'Son restos de células tubulares necróticas.'),
('fis_lra_2','fisio','Lesión renal aguda','¿Qué examen descarta la causa posrenal?','["Creatinina sérica","Ecografía renal","Urocultivo","Biopsia renal"]'::jsonb,1,'Busca hidronefrosis.'),
('fis_hk_0','fisio','Hiperpotasemia','¿Cuál es el primer cambio del ECG en la hiperpotasemia?','["Ondas T picudas","Onda U prominente","QT prolongado","Elevación del ST"]'::jsonb,0,'Luego se alarga el PR y se ensancha el QRS.'),
('fis_hk_1','fisio','Hiperpotasemia','¿Para qué sirve el gluconato de calcio en la hiperpotasemia?','["Estabiliza la membrana del miocardio","Mete el potasio dentro de las células","Elimina el potasio por la orina","Corrige la acidosis metabólica"]'::jsonb,0,'Por eso se acompaña de insulina con dextrosa.'),
('fis_hk_2','fisio','Hiperpotasemia','¿Qué antihipertensivo puede causar hiperpotasemia?','["Enalapril","Amlodipino","Hidroclorotiazida","Furosemida"]'::jsonb,0,'Bajan la aldosterona; también los ARA II y la espironolactona.'),
('fis_itu_0','fisio','Infección urinaria','El germen más frecuente de ITU es:','["Klebsiella","E. coli","Proteus","Enterococo"]'::jsonb,1,'E. coli uropatógena causa la mayoría.'),
('fis_itu_1','fisio','Infección urinaria','La fiebre con dolor lumbar sugiere:','["Cistitis aguda","Uretritis","Pielonefritis","Prostatitis aguda"]'::jsonb,2,'Fiebre y Giordano positivo indican infección alta.'),
('fis_itu_2','fisio','Infección urinaria','¿En quién se trata la bacteriuria asintomática?','["Anciano con sonda","Embarazada","Diabético","Mujer joven sana"]'::jsonb,1,'En el embarazo se asocia a pielonefritis y parto prematuro.'),
('fis_glom_0','fisio','Síndrome nefrítico y nefrótico','Un niño tiene orina oscura, edema palpebral e hipertensión 2 semanas después de una faringitis. ¿Qué esperas encontrar?','["C3 bajo y cilindros hemáticos","Proteinuria de 10 g sin hematuria","Cilindros leucocitarios y nitritos","Glucosuria con C3 normal"]'::jsonb,0,'Glomerulonefritis postestreptocócica: síndrome nefrítico con complemento bajo.'),
('fis_glom_1','fisio','Síndrome nefrítico y nefrótico','¿Por qué hay hiperlipidemia en el síndrome nefrótico?','["Dieta rica en grasas saturadas","Más síntesis hepática de lipoproteínas","Efecto de la hipertensión arterial","Efecto secundario de los diuréticos"]'::jsonb,1,'La baja presión oncótica estimula la síntesis hepática.'),
('fis_glom_2','fisio','Síndrome nefrítico y nefrótico','¿Qué fármaco baja la proteinuria además de la presión?','["Amlodipino","IECA o ARA II","Hidralazina","Furosemida"]'::jsonb,1,'Dilatan la arteriola eferente y bajan la presión dentro del glomérulo.'),
('fis_lit_0','fisio','Litiasis renal','El cálculo más frecuente es de:','["Ácido úrico puro","Oxalato de calcio","Fosfato amónico magnésico","Cistina"]'::jsonb,1,'Representa la mayoría.'),
('fis_lit_1','fisio','Litiasis renal','El estándar para el diagnóstico es:','["Radiografía simple","TC sin contraste","Urografía","Gammagrafía"]'::jsonb,1,'Detecta casi todos los cálculos y su tamaño.'),
('fis_lit_2','fisio','Litiasis renal','¿Qué fármaco facilita la expulsión del cálculo?','["Furosemida","Tamsulosina","Espironolactona","Omeprazol"]'::jsonb,1,'Relaja el músculo liso del uréter distal.'),
('fis_asma_0','fisio','Asma','La obstrucción del asma es típicamente:','["Fija e irreversible","Variable y reversible","Solo inspiratoria","De tipo restrictivo"]'::jsonb,1,'Mejora con broncodilatador, a diferencia de la EPOC.'),
('fis_asma_1','fisio','Asma','¿Qué célula domina la inflamación del asma alérgica?','["Neutrófilo","Eosinófilo","Linfocito B","Macrófago"]'::jsonb,1,'Reclutado por IL-5 en la respuesta Th2.'),
('fis_asma_2','fisio','Asma','Un "tórax silencioso" en crisis indica:','["Mejoría de la crisis","Crisis muy grave","Neumotórax asociado","Fin del broncoespasmo"]'::jsonb,1,'Casi no hay flujo de aire: riesgo de paro respiratorio.'),
('fis_epoc_0','fisio','EPOC','La EPOC se confirma con:','["Radiografía de tórax frontal","Espirometría posbroncodilatador","Gasometría arterial en reposo","TC de tórax de alta resolución"]'::jsonb,1,'La espirometría define la obstrucción persistente.'),
('fis_epoc_1','fisio','EPOC','¿Qué intervención frena la progresión de la EPOC?','["Corticoide inhalado","Dejar de fumar","Antibióticos","Teofilina"]'::jsonb,1,'Es la única que cambia la caída del FEV₁.'),
('fis_epoc_2','fisio','EPOC','El enfisema se produce por:','["Exceso de antiproteasas en el alvéolo","Exceso de elastasa sobre la α1-AT","Infiltrado bronquial de eosinófilos","Hipersecreción de moco bronquial"]'::jsonb,1,'La elastasa destruye las paredes alveolares.'),
('fis_nac_0','fisio','Neumonía adquirida en la comunidad','El germen más frecuente de NAC es:','["Staphylococcus aureus","Streptococcus pneumoniae","Pseudomonas aeruginosa","Klebsiella pneumoniae"]'::jsonb,1,'El neumococo sigue siendo la causa principal.'),
('fis_nac_1','fisio','Neumonía adquirida en la comunidad','La matidez con aumento de frémito sugiere:','["Derrame pleural","Consolidación","Neumotórax","Enfisema"]'::jsonb,1,'El derrame da matidez pero con frémito disminuido.'),
('fis_nac_2','fisio','Neumonía adquirida en la comunidad','¿Qué escala decide dónde tratar la neumonía?','["Glasgow","CURB-65","Wells","Child-Pugh"]'::jsonb,1,'Estima la mortalidad.'),
('fis_ntx_0','fisio','Neumotórax','¿Hacia dónde se desvía la tráquea en un neumotórax a tensión?','["Hacia el lado sano","Hacia el lado afectado","No se desvía","Hacia la carina"]'::jsonb,0,'La presión del aire empuja el mediastino al lado contrario.'),
('fis_ntx_1','fisio','Neumotórax','¿Qué hallazgo a la percusión esperas en el lado del neumotórax?','["Hipersonoridad","Matidez","Submatidez","Sonoridad normal"]'::jsonb,0,'Hay aire en lugar de pulmón aireado normal.'),
('fis_ntx_2','fisio','Neumotórax','¿Qué es lo primero en un neumotórax a tensión con hipotensión?','["Descompresión con aguja","Radiografía de tórax portátil","Ecografía pulmonar primero","Gasometría arterial urgente"]'::jsonb,0,'Es un diagnóstico clínico y una emergencia.'),
('fis_tbc_0','fisio','Tuberculosis','¿Qué estructura del bacilo impide la fusión fagolisosomal?','["Cápsula de polisacáridos","Pared con ácido micólico","Flagelo polar móvil","Pili de adherencia tipo IV"]'::jsonb,1,'Los lípidos de la pared lo protegen dentro del macrófago.'),
('fis_tbc_1','fisio','Tuberculosis','La lesión típica de la reactivación está en:','["Bases","Vértices","Língula","Hilios"]'::jsonb,1,'Los vértices están más oxigenados.'),
('fis_tbc_2','fisio','Tuberculosis','¿Qué antituberculoso da neuritis óptica?','["Isoniacida","Rifampicina","Etambutol","Pirazinamida"]'::jsonb,2,'Controla la agudeza visual y los colores.'),
('fis_acv_0','fisio','Accidente cerebrovascular','El primer examen de imagen en un ACV agudo es:','["RM con difusión","TC sin contraste","Angiografía","Eco carotídeo"]'::jsonb,1,'Descarta la hemorragia antes de trombolisar.'),
('fis_acv_1','fisio','Accidente cerebrovascular','La zona que se puede salvar se llama:','["Núcleo del infarto","Penumbra isquémica","Gliosis reactiva","Edema citotóxico"]'::jsonb,1,'Es tejido isquémico pero vivo.'),
('fis_acv_2','fisio','Accidente cerebrovascular','¿Hasta cuántas horas se puede trombolisar con alteplasa IV?','["1 h","4,5 h","12 h","24 h"]'::jsonb,1,'Ventana clásica de 4,5 horas desde el inicio.'),
('fis_epi_0','fisio','Epilepsia','Una crisis de más de 5 minutos se considera:','["Crisis focal simple","Estado epiléptico","Síncope convulsivo","Crisis psicógena"]'::jsonb,1,'Requiere benzodiacepina inmediata.'),
('fis_epi_1','fisio','Epilepsia','¿Qué antiepiléptico es teratógeno y se evita en mujeres jóvenes?','["Levetiracetam","Valproato","Lamotrigina","Lacosamida"]'::jsonb,1,'Defectos del tubo neural y alteraciones del neurodesarrollo.'),
('fis_epi_2','fisio','Epilepsia','Una causa frecuente de epilepsia en el Perú es:','["Neurocisticercosis","Esclerosis múltiple","Alzheimer","Migraña"]'::jsonb,0,'Taenia solium en zonas con mala higiene.'),
('fis_park_0','fisio','Enfermedad de Parkinson','¿Qué neuronas se pierden en el Parkinson?','["Colinérgicas del núcleo basal","Dopaminérgicas de la sustancia negra","Serotoninérgicas de los núcleos del rafe","Noradrenérgicas del locus coeruleus"]'::jsonb,1,'Neuronas de la pars compacta.'),
('fis_park_1','fisio','Enfermedad de Parkinson','El temblor del Parkinson es:','["De intención","De reposo","Postural","Aleteo"]'::jsonb,1,'Disminuye con el movimiento voluntario.'),
('fis_park_2','fisio','Enfermedad de Parkinson','¿Para qué se combina carbidopa con levodopa?','["Aumenta la dopamina periférica","Evita la conversión periférica","Actúa como agonista dopaminérgico","Bloquea la COMT periférica"]'::jsonb,1,'Inhibe la dopa-descarboxilasa periférica.'),
('fis_alz_0','fisio','Enfermedad de Alzheimer','¿Qué neurotransmisor se pierde primero y es la base del tratamiento con donepezilo?','["Acetilcolina","Dopamina","Serotonina","Glutamato"]'::jsonb,0,'El donepezilo inhibe la acetilcolinesterasa y deja más acetilcolina en la sinapsis.'),
('fis_alz_1','fisio','Enfermedad de Alzheimer','¿Qué examen de laboratorio es obligatorio en un paciente con deterioro de la memoria?','["TSH y vitamina B12","Troponina y CPK","Amilasa y lipasa","Procalcitonina y PCR"]'::jsonb,0,'Hipotiroidismo y déficit de B12 son causas reversibles de deterioro cognitivo.'),
('fis_alz_2','fisio','Enfermedad de Alzheimer','¿Qué estructura se atrofia primero en el Alzheimer?','["Hipocampo","Cerebelo","Ganglios basales","Tronco encefálico"]'::jsonb,0,'Por eso falla primero la memoria reciente.'),
('fis_mig_0','fisio','Migraña','La base del aura migrañosa es:','["Hemorragia subaracnoidea pequeña","Depresión cortical propagada","Vasoespasmo carotídeo difuso","Hipoglucemia nocturna repetida"]'::jsonb,1,'Onda lenta de despolarización cortical.'),
('fis_mig_1','fisio','Migraña','¿Qué neuropéptido es clave en la migraña?','["Sustancia P","CGRP","Histamina","Oxitocina"]'::jsonb,1,'Blanco de los nuevos anticuerpos y gepantes.'),
('fis_mig_2','fisio','Migraña','Los triptanes están contraindicados en:','["Asma bronquial","Cardiopatía isquémica","Glaucoma crónico","Diabetes tipo 2"]'::jsonb,1,'Pueden producir vasoconstricción coronaria.'),
('fis_dm2_0','fisio','Diabetes mellitus tipo 2','Según el consenso ADA/EASD 2026, en un diabético con insuficiencia cardiaca se recomienda desde el inicio:','["Sulfonilurea","iSGLT2","Metformina","Pioglitazona"]'::jsonb,1,'Los iSGLT2 reducen hospitalizaciones por IC, con o sin metformina.'),
('fis_dm2_1','fisio','Diabetes mellitus tipo 2','La poliuria de la diabetes se debe a:','["Déficit de ADH","Diuresis osmótica","Hipercalcemia","Nefropatía diabética"]'::jsonb,1,'La glucosa en el túbulo arrastra agua.'),
('fis_dm2_2','fisio','Diabetes mellitus tipo 2','¿Qué valor de HbA1c diagnostica diabetes?','["≥ 5,7 %","≥ 6,5 %","≥ 7 %","≥ 8 %"]'::jsonb,1,'5,7–6,4 % es prediabetes.'),
('fis_cad_0','fisio','Cetoacidosis diabética','¿Por qué se mide el potasio antes de iniciar la insulina?','["La insulina mete el K⁺ en las células","La insulina eleva el potasio sérico","El potasio inactiva la insulina","El potasio alto contraindica sueros"]'::jsonb,0,'Si K &lt; 3,3 se repone primero.'),
('fis_cad_1','fisio','Cetoacidosis diabética','¿Qué tipo de respiración es típica de la cetoacidosis?','["Kussmaul","Cheyne-Stokes","Biot","Apnéustica"]'::jsonb,0,'Compensación respiratoria de la acidosis metabólica.'),
('fis_cad_2','fisio','Cetoacidosis diabética','¿Qué fármaco antidiabético puede causar cetoacidosis con glucosa casi normal?','["iSGLT2","Metformina","Sitagliptina","Glargina"]'::jsonb,0,'Por eso se suspenden en enfermedad aguda o antes de una cirugía.'),
('fis_dm1_0','fisio','Diabetes mellitus tipo 1','¿Qué causa la diabetes tipo 1?','["Resistencia periférica a la insulina","Destrucción autoinmune de células β","Exceso de secreción de glucagón","Obesidad central con hígado graso"]'::jsonb,1,'Linfocitos T destruyen los islotes.'),
('fis_dm1_1','fisio','Diabetes mellitus tipo 1','La respiración de Kussmaul compensa:','["Alcalosis metabólica","Acidosis metabólica","Hipoxemia","Hipercapnia"]'::jsonb,1,'Elimina CO₂ para subir el pH.'),
('fis_dm1_2','fisio','Diabetes mellitus tipo 1','En la cetoacidosis, antes de la insulina hay que verificar:','["Sodio","Potasio","Calcio","Magnesio"]'::jsonb,1,'La insulina baja el potasio y puede causar arritmias.'),
('fis_supr_0','fisio','Cushing e insuficiencia suprarrenal','¿Cuál es la causa más frecuente de síndrome de Cushing?','["Los corticoides que toma el paciente","Un adenoma suprarrenal funcionante","Un cáncer de pulmón con ACTH ectópica","Un adenoma hipofisario productor de ACTH"]'::jsonb,0,'Por eso lo primero es preguntar por corticoides de cualquier vía.'),
('fis_supr_1','fisio','Cushing e insuficiencia suprarrenal','¿Por qué hay hiperpigmentación en la enfermedad de Addison?','["La ACTH alta estimula los melanocitos","La falta de aldosterona oscurece la piel","La hiponatremia altera los melanocitos","El exceso de cortisol pigmenta la piel"]'::jsonb,0,'La ACTH y la MSH salen del mismo precursor (POMC).'),
('fis_supr_2','fisio','Cushing e insuficiencia suprarrenal','¿Qué se da primero en una crisis suprarrenal?','["Hidrocortisona IV y suero salino","Esperar el resultado del cortisol","Fludrocortisona oral como única terapia","Dexametasona oral en dosis altas"]'::jsonb,0,'Es una emergencia que mata por shock.'),
('fis_hipo_0','fisio','Hipotiroidismo','La causa más frecuente de hipotiroidismo con yodo suficiente es:','["Enfermedad de Graves","Tiroiditis de Hashimoto","Adenoma tóxico tiroideo","Tiroiditis posparto"]'::jsonb,1,'Tiroiditis autoinmune.'),
('fis_hipo_1','fisio','Hipotiroidismo','En el hipotiroidismo primario la TSH está:','["Baja","Alta","Normal","Indetectable"]'::jsonb,1,'Por falta de retroalimentación negativa.'),
('fis_hipo_2','fisio','Hipotiroidismo','La levotiroxina se toma:','["Con la comida","En ayunas","Con calcio","En la noche con leche"]'::jsonb,1,'Para una absorción óptima.'),
('fis_hiper_0','fisio','Hipertiroidismo','La causa más frecuente de hipertiroidismo es:','["Adenoma tóxico","Enfermedad de Graves","Tiroiditis subaguda","Exceso de yodo"]'::jsonb,1,'Anticuerpos estimulantes del receptor de TSH.'),
('fis_hiper_1','fisio','Hipertiroidismo','¿Qué antitiroideo se prefiere en el 1.er trimestre del embarazo?','["Metimazol","Propiltiouracilo","Yodo radiactivo","Carbimazol"]'::jsonb,1,'El metimazol se asocia a malformaciones en ese período.'),
('fis_hiper_2','fisio','Hipertiroidismo','Un efecto adverso grave de los antitiroideos es:','["Hipoglucemia","Agranulocitosis","Hiperpotasemia","Ototoxicidad"]'::jsonb,1,'Fiebre o faringitis obligan a un hemograma.'),
('fis_eap_0','fisio','Enfermedad ácido-péptica','¿Por qué los AINE producen úlceras?','["Aumentan la secreción de gastrina","Bajan las prostaglandinas","Activan la ureasa de H. pylori","Aumentan el moco gástrico"]'::jsonb,1,'Inhiben la COX-1 de la mucosa.'),
('fis_eap_1','fisio','Enfermedad ácido-péptica','El dolor que mejora con la comida sugiere úlcera:','["Gástrica","Duodenal","Esofágica","Colónica"]'::jsonb,1,'La comida neutraliza el ácido en el duodeno.'),
('fis_eap_2','fisio','Enfermedad ácido-péptica','¿Qué enzima bloquea el omeprazol?','["Anhidrasa carbónica","Bomba H⁺/K⁺ ATPasa","Pepsina","Gastrina"]'::jsonb,1,'Es el paso final de la secreción ácida.'),
('fis_hp_0','fisio','Infección por Helicobacter pylori','¿Qué enzima permite a H. pylori sobrevivir al ácido?','["Catalasa","Ureasa","Coagulasa","Lipasa"]'::jsonb,1,'Produce amoníaco que neutraliza el ácido.'),
('fis_hp_1','fisio','Infección por Helicobacter pylori','H. pylori es un factor de riesgo de:','["Cáncer de colon","Cáncer gástrico y linfoma MALT","Carcinoma escamoso de esófago","Hepatocarcinoma"]'::jsonb,1,'Por la cascada de Correa.'),
('fis_hp_2','fisio','Infección por Helicobacter pylori','¿Qué prueba NO sirve para confirmar la erradicación?','["Test de aliento","Antígeno en heces","Serología","Biopsia"]'::jsonb,2,'Los anticuerpos persisten meses.'),
('fis_hep_0','fisio','Hepatitis viral','¿Qué marcador indica infección actual por hepatitis B?','["Anti-HBs","HBsAg","Anti-HBc IgG sola","Anti-HAV"]'::jsonb,1,'El antígeno de superficie indica infección.'),
('fis_hep_1','fisio','Hepatitis viral','¿Qué hepatitis se transmite por vía fecal-oral?','["B","C","A","D"]'::jsonb,2,'También la E.'),
('fis_hep_2','fisio','Hepatitis viral','¿Quién destruye los hepatocitos infectados?','["El virus de forma directa","Los linfocitos T citotóxicos","Los anticuerpos anti-HBs","Los neutrófilos activados"]'::jsonb,1,'El daño es inmunomediado.'),
('fis_hda_0','fisio','Hemorragia digestiva alta','¿Qué es la melena?','["Heces negras por sangre digerida","Sangre roja fresca por el recto","Vómito con sangre roja","Heces blancas por colestasis"]'::jsonb,0,'Indica sangrado alto (o del intestino delgado o colon derecho lento).'),
('fis_hda_1','fisio','Hemorragia digestiva alta','¿Qué tres medidas se dan en la hemorragia por várices esofágicas?','["Vasoactivo, ceftriaxona y ligadura","Omeprazol, sucralfato y dieta blanda","Heparina, aspirina y reposo","Transfusión, vitamina K y observación"]'::jsonb,0,'Vasoactivo + antibiótico profiláctico + endoscopía.'),
('fis_hda_2','fisio','Hemorragia digestiva alta','¿Con qué cifra de hemoglobina se transfunde en general?','["&lt; 7 g/dL","&lt; 10 g/dL","&lt; 12 g/dL","&lt; 5 g/dL"]'::jsonb,0,'La transfusión restrictiva reduce el resangrado y la mortalidad.'),
('fis_cir_0','fisio','Cirrosis hepática','¿Qué célula produce la fibrosis hepática?','["Célula de Kupffer","Célula estrellada","Hepatocito","Colangiocito"]'::jsonb,1,'Se transforma en miofibroblasto.'),
('fis_cir_1','fisio','Cirrosis hepática','La encefalopatía hepática se trata con:','["Furosemida","Lactulosa","Omeprazol","Propranolol"]'::jsonb,1,'Reduce la absorción de amoníaco.'),
('fis_cir_2','fisio','Cirrosis hepática','¿Qué escala mide la gravedad de la cirrosis?','["CURB-65","Child-Pugh","Ranson","Glasgow-Blatchford"]'::jsonb,1,'También el MELD.'),
('fis_apen_0','fisio','Apendicitis aguda','¿Por qué el dolor de la apendicitis empieza en el ombligo?','["El apéndice está detrás del ombligo","La distensión estimula fibras de T10","Hay una hernia umbilical asociada","Se activa el reflejo gastrocólico"]'::jsonb,1,'El dolor visceral se refiere al dermatoma de la inervación (T10).'),
('fis_apen_1','fisio','Apendicitis aguda','El signo de Rovsing es:','["Dolor en FID al presionar la FII","Dolor al soltar bruscamente la presión","Dolor en FID al extender la cadera","Dolor al rotar la cadera hacia adentro"]'::jsonb,0,'El gas desplazado distiende el ciego inflamado.'),
('fis_apen_2','fisio','Apendicitis aguda','¿Cuál es el estudio de imagen de elección en una niña con sospecha de apendicitis?','["TC con contraste","Ecografía","Radiografía simple","RM con gadolinio"]'::jsonb,1,'Sin radiación; la TC queda para la duda en adultos.'),
('fis_cole_0','fisio','Colecistitis aguda','¿Qué diferencia al cólico biliar de la colecistitis aguda?','["Dura menos de 6 h, sin fiebre","Produce ictericia desde el inicio","No responde a los analgésicos","Se acompaña de Murphy positivo"]'::jsonb,0,'En la colecistitis el cálculo queda impactado y la vesícula se inflama.'),
('fis_cole_1','fisio','Colecistitis aguda','El signo de Murphy consiste en:','["Dolor al soltar la presión en la FID","Detención de la inspiración en el HCD","Dolor lumbar al golpear con el puño","Equimosis en los flancos del abdomen"]'::jsonb,1,'La vesícula inflamada baja con el diafragma y choca con los dedos.'),
('fis_cole_2','fisio','Colecistitis aguda','¿Cuál es el estudio inicial de elección?','["TC sin contraste","Ecografía abdominal","Radiografía simple","Colangiorresonancia"]'::jsonb,1,'Barata, rápida y muy sensible para cálculos.'),
('fis_pan_0','fisio','Pancreatitis aguda','¿Qué enzima se activa primero dentro del páncreas e inicia la autodigestión?','["Lipasa","Amilasa","Tripsina","Elastasa"]'::jsonb,2,'La tripsina activa a las demás proenzimas.'),
('fis_pan_1','fisio','Pancreatitis aguda','¿Cuál es la causa más frecuente de pancreatitis aguda?','["Alcohol","Cálculos biliares","Hipertrigliceridemia","Fármacos"]'::jsonb,1,'Los cálculos que obstruyen la ampolla; el alcohol es la segunda.'),
('fis_pan_2','fisio','Pancreatitis aguda','¿Qué es lo primero y más importante del tratamiento?','["Antibiótico profiláctico","Hidratación intravenosa","Cirugía urgente","Ayuno absoluto prolongado"]'::jsonb,1,'La hipovolemia por tercer espacio es lo que lleva a la falla de órganos.'),
('fis_vih_0','fisio','Infección por VIH','¿A qué molécula de la célula se une la gp120 del VIH?','["CD4","CD8","HLA-B27","Receptor de LDL"]'::jsonb,0,'Con el correceptor CCR5 o CXCR4.'),
('fis_vih_1','fisio','Infección por VIH','¿Con qué cifra de CD4 se define sida?','["&lt; 200 /µL","&lt; 500 /µL","&lt; 1000 /µL","&lt; 50 /µL"]'::jsonb,0,'O con una enfermedad definitoria (Pneumocystis, toxoplasmosis, sarcoma de Kaposi…).'),
('fis_vih_2','fisio','Infección por VIH','¿Qué profilaxis se da con CD4 &lt; 200?','["Cotrimoxazol","Fluconazol","Aciclovir","Azitromicina"]'::jsonb,0,'Previene la neumonía por Pneumocystis y la toxoplasmosis.'),
('fis_mal_0','fisio','Malaria (paludismo)','¿Por qué se agrega primaquina en la malaria por P. vivax?','["Eliminar los hipnozoítos hepáticos","Bajar la fiebre de forma rápida","Actuar en la sangre donde falla la cloroquina","Prevenir la anemia hemolítica"]'::jsonb,0,'La cloroquina actúa en la sangre; la primaquina en las formas hepáticas latentes.'),
('fis_mal_1','fisio','Malaria (paludismo)','¿Qué especie causa la malaria grave con compromiso cerebral?','["P. falciparum","P. vivax","P. malariae","P. ovale"]'::jsonb,0,'Sus glóbulos parasitados se adhieren al endotelio y tapan la microcirculación.'),
('fis_mal_2','fisio','Malaria (paludismo)','¿Qué examen hay que pedir antes de dar primaquina?','["Actividad de G6PD","Función tiroidea","Electrocardiograma","Perfil lipídico"]'::jsonb,0,'En el déficit de G6PD la primaquina causa hemólisis.'),
('fis_sep_0','fisio','Sepsis y shock séptico','Según Sepsis-3, la sepsis se define por:','["Fiebre con leucocitosis marcada","Disfunción orgánica por infección","Hemocultivo positivo con fiebre","Dos o más criterios de SIRS"]'::jsonb,1,'Aumento de SOFA ≥ 2.'),
('fis_sep_1','fisio','Sepsis y shock séptico','El vasopresor de primera elección es:','["Dopamina","Noradrenalina","Adrenalina","Dobutamina"]'::jsonb,1,'Recomendado por la Campaña Sobreviviendo a la Sepsis.'),
('fis_sep_2','fisio','Sepsis y shock séptico','¿Cuándo debe iniciarse el antibiótico?','["Tras el cultivo positivo","En la primera hora","A las 6 horas","Tras la imagen"]'::jsonb,1,'Lo antes posible.'),
('fis_piel_0','fisio','Infecciones de piel (celulitis)','La erisipela se diferencia de la celulitis por:','["Bordes netos y elevados","Compromiso más profundo","Ausencia de fiebre","Origen viral"]'::jsonb,0,'Es superficial con bordes definidos.'),
('fis_piel_1','fisio','Infecciones de piel (celulitis)','El tratamiento principal de un absceso es:','["Antibiótico solo","Drenaje","Corticoide","Antifúngico"]'::jsonb,1,'El antibiótico es complementario.'),
('fis_piel_2','fisio','Infecciones de piel (celulitis)','¿Qué signo sugiere fascitis necrosante?','["Prurito intenso en la zona","Dolor desproporcionado","Bordes netos y elevados","Descamación superficial"]'::jsonb,1,'Junto con crepitación y ampollas violáceas.'),
('fis_men_0','fisio','Meningitis bacteriana','¿Cuál es el LCR típico de la meningitis bacteriana?','["Claro, linfocitos, glucosa normal","Turbio, neutrófilos, glucosa baja","Xantocrómico, sin células","Claro, eosinófilos, glucosa normal"]'::jsonb,1,'La bacteria consume glucosa y atrae neutrófilos.'),
('fis_men_1','fisio','Meningitis bacteriana','Las petequias en un paciente con fiebre y rigidez de nuca sugieren:','["Neumococo","Meningococo","Listeria","Enterovirus"]'::jsonb,1,'La meningococcemia da púrpura y puede llevar al shock.'),
('fis_men_2','fisio','Meningitis bacteriana','¿Cuándo se da la dexametasona?','["A los 3 días del antibiótico","Con la primera dosis del antibiótico","Solo si aparecen convulsiones","Al confirmar el cultivo del LCR"]'::jsonb,1,'Reduce la inflamación que causan las bacterias al morir.'),
('fis_den_0','fisio','Dengue','¿Qué analgésico se usa en el dengue?','["Ibuprofeno","Aspirina","Paracetamol","Diclofenaco IM"]'::jsonb,2,'Los AINE y la aspirina aumentan el riesgo de sangrado.'),
('fis_den_1','fisio','Dengue','En los primeros días de fiebre, ¿qué prueba confirma el dengue?','["IgG específica","Antígeno NS1","Gota gruesa","Hemocultivo"]'::jsonb,1,'La IgM aparece después del 5.º día.'),
('fis_den_2','fisio','Dengue','¿Qué indica un hematocrito que sube con plaquetas que bajan?','["Mejoría clínica","Fuga de plasma","Anemia aguda","Deshidratación leve"]'::jsonb,1,'Es un signo de alarma: hay que hospitalizar.'),
('fis_ar_0','fisio','Artritis reumatoide','¿Qué articulaciones respeta típicamente la artritis reumatoide?','["Interfalángicas distales","Metacarpofalángicas","Muñecas","Interfalángicas proximales"]'::jsonb,0,'Las IFD se afectan en la artrosis (nódulos de Heberden) y en la artritis psoriásica.'),
('fis_ar_1','fisio','Artritis reumatoide','¿Qué estudio debes pedir antes de iniciar un anti-TNF?','["PPD o IGRA","Densitometría","Ácido úrico","Electromiografía"]'::jsonb,0,'El TNF mantiene los granulomas: sin él, la TB latente se reactiva.'),
('fis_ar_2','fisio','Artritis reumatoide','¿Cuál es el fármaco ancla de la artritis reumatoide?','["Metotrexato","Prednisona en dosis alta","Ibuprofeno","Alopurinol"]'::jsonb,0,'FAME de primera línea, con ácido fólico.'),
('fis_gota_0','fisio','Gota','¿Qué cristales se ven en la gota?','["Agujas con birrefringencia negativa","Romboides con birrefringencia positiva","Cristales de colesterol","Oxalato de calcio"]'::jsonb,0,'Los romboides positivos son de pirofosfato de calcio (pseudogota).'),
('fis_gota_1','fisio','Gota','En un ataque agudo de gota, el ácido úrico en sangre puede estar:','["Normal","Siempre muy alto","Indetectable","Siempre bajo"]'::jsonb,0,'Por eso no descarta el diagnóstico; se repite después.'),
('fis_gota_2','fisio','Gota','¿Qué fármaco baja el ácido úrico inhibiendo la xantina oxidasa?','["Alopurinol","Colchicina","Indometacina","Hidroclorotiazida"]'::jsonb,0,'La colchicina solo controla la inflamación; las tiazidas suben el úrico.'),
('fis_les_0','fisio','Lupus eritematoso sistémico','¿Qué anticuerpo es el mejor para descartar lupus cuando es negativo?','["ANA","Anti-Smith","Anti-CCP","Factor reumatoide"]'::jsonb,0,'Es muy sensible: casi todos los pacientes lo tienen positivo.'),
('fis_les_1','fisio','Lupus eritematoso sistémico','¿Qué fármaco se indica a casi todos los pacientes con lupus?','["Hidroxicloroquina","Metotrexato","Micofenolato","Ciclofosfamida"]'::jsonb,0,'Reduce brotes, daño y mortalidad; vigilar la retina.'),
('fis_les_2','fisio','Lupus eritematoso sistémico','En un brote lúpico con nefritis, el complemento C3 suele estar:','["Bajo","Alto","Normal siempre","Indetectable por técnica"]'::jsonb,0,'Se consume por los complejos inmunes.'),
('fis_op_0','fisio','Osteoporosis','¿Qué T-score define osteoporosis en la densitometría?','["≤ −2,5","Entre −1 y −2,5","≥ +1","≤ −1"]'::jsonb,0,'Entre −1 y −2,5 es osteopenia.'),
('fis_op_1','fisio','Osteoporosis','¿Cómo se toma el alendronato?','["En ayunas, con agua y sin acostarse","Con la leche, después del desayuno","Por la noche, antes de acostarse","Junto con el calcio y un antiácido"]'::jsonb,0,'Se absorbe muy poco y puede ulcerar el esófago.'),
('fis_op_2','fisio','Osteoporosis','¿Qué fármaco es la causa secundaria más frecuente de osteoporosis?','["Corticoides","Metformina","Estatinas","Amlodipino"]'::jsonb,0,'Inhiben a los osteoblastos y la absorción de calcio.'),
('fis_pti_0','fisio','Trombocitopenia inmune (PTI)','¿Qué tipo de sangrado es típico de la PTI?','["Petequias y sangrado de mucosas","Hemartrosis espontáneas","Hematomas musculares profundos","Sangrado tardío tras cirugía"]'::jsonb,0,'Es un defecto de la hemostasia primaria (plaquetas); las hemartrosis son de la hemofilia.'),
('fis_pti_1','fisio','Trombocitopenia inmune (PTI)','¿Cómo están el TP y el TTPa en la PTI?','["Normales","Ambos prolongados","Solo el TTPa prolongado","Solo el TP prolongado"]'::jsonb,0,'Los factores de la coagulación están normales.'),
('fis_pti_2','fisio','Trombocitopenia inmune (PTI)','¿Qué tratamiento sube más rápido las plaquetas en una PTI con sangrado grave?','["Inmunoglobulina IV","Rituximab IV","Eltrombopag oral","Esplenectomía"]'::jsonb,0,'Bloquea los receptores Fc de los macrófagos del bazo; se da con corticoide.'),
('fis_hemof_0','fisio','Hemofilia','¿Qué prueba de coagulación se prolonga en la hemofilia?','["TTPa","TP/INR","Tiempo de sangría","Recuento de plaquetas"]'::jsonb,0,'Factores VIII y IX pertenecen a la vía intrínseca.'),
('fis_hemof_1','fisio','Hemofilia','¿Cuál es el sangrado característico de la hemofilia grave?','["Hemartrosis espontánea","Petequias en el tronco","Epistaxis aislada","Púrpura palpable"]'::jsonb,0,'Los sangrados profundos (articulación, músculo) son típicos de los defectos de la coagulación.'),
('fis_hemof_2','fisio','Hemofilia','¿Por qué afecta casi solo a varones?','["Recesiva ligada al X","Autosómica dominante","Efecto androgénico","Mutación mitocondrial"]'::jsonb,0,'Las mujeres con un X sano suelen ser portadoras.'),
('fis_preec_0','fisio','Preeclampsia','¿Qué fármaco previene las convulsiones en la preeclampsia severa?','["Sulfato de magnesio","Fenitoína endovenosa","Diazepam endovenoso","Labetalol endovenoso"]'::jsonb,0,'Es superior a los anticonvulsivantes clásicos para prevenir y tratar la eclampsia.'),
('fis_preec_1','fisio','Preeclampsia','¿Qué antihipertensivo está contraindicado en el embarazo?','["Enalapril","Labetalol","Nifedipino","Metildopa"]'::jsonb,0,'IECA y ARA II dañan el riñón fetal (oligohidramnios, malformaciones).'),
('fis_preec_2','fisio','Preeclampsia','Embarazada de 34 semanas con PA 150/95, plaquetas 80 000, AST 250 y LDH alta. ¿Qué tiene?','["Síndrome HELLP","Preeclampsia sin severidad","Hipertensión gestacional","Colestasis del embarazo"]'::jsonb,0,'Hemólisis, enzimas hepáticas elevadas y plaquetas bajas.'),
('fis_hpp_0','fisio','Hemorragia posparto','¿Causa más frecuente de hemorragia posparto?','["Atonía uterina","Desgarro cervical","Restos placentarios","Coagulopatía"]'::jsonb,0,'Es la "T" de tono, ≈ 70 %.'),
('fis_hpp_1','fisio','Hemorragia posparto','¿Qué uterotónico NO darías a una puérpera con preeclampsia?','["Ergometrina","Oxitocina","Misoprostol","Carbetocina"]'::jsonb,0,'Es vasoconstrictora: sube la PA.'),
('fis_hpp_2','fisio','Hemorragia posparto','¿Qué medida previene la hemorragia posparto en todo parto?','["Oxitocina tras la salida del bebé","Ácido tranexámico a todas","Masaje uterino durante el embarazo","Reposo absoluto"]'::jsonb,0,'Es el manejo activo del alumbramiento.'),
('fis_ect_0','fisio','Embarazo ectópico','¿Dónde ocurre la mayoría de embarazos ectópicos?','["Ampolla tubárica","Ovario","Cuello uterino","Cavidad abdominal"]'::jsonb,0,'≈ 95 % en la trompa, sobre todo la ampolla.'),
('fis_ect_1','fisio','Embarazo ectópico','Mujer con β-hCG 4000 mUI/mL y útero vacío en la ecografía transvaginal. ¿Qué piensas?','["Embarazo ectópico","Embarazo normal muy temprano","Aborto completo seguro","Mola hidatiforme"]'::jsonb,0,'Por encima de la zona discriminatoria ya debería verse el saco en el útero.'),
('fis_ect_2','fisio','Embarazo ectópico','¿Qué ectópico se trata con cirugía y no con metotrexato?','["Roto con inestabilidad hemodinámica","β-hCG de 1200 sin latido","Masa de 2 cm sin líquido libre","Paciente estable que acepta controles"]'::jsonb,0,'La inestabilidad es indicación de cirugía urgente.'),
('fis_dgest_0','fisio','Diabetes gestacional','¿Cuándo se tamiza la diabetes gestacional?','["Semanas 24–28","Semana 8","Semana 36","Solo si hay glucosuria"]'::jsonb,0,'Cuando la resistencia a la insulina por la placenta ya es evidente.'),
('fis_dgest_1','fisio','Diabetes gestacional','¿Por qué el bebé de una madre con diabetes nace grande?','["Hiperinsulinismo fetal","Insulina materna que cruza la placenta","Exceso de hormona tiroidea","Más líquido amniótico"]'::jsonb,0,'La glucosa cruza, la insulina no: el feto fabrica la suya, que lo hace crecer.'),
('fis_dgest_2','fisio','Diabetes gestacional','PTOG 75 g: ayunas 88, 1 h 175, 2 h 160 mg/dL. ¿Diagnóstico?','["Diabetes gestacional","Normal","Intolerancia a la glucosa","Diabetes tipo 2"]'::jsonb,0,'Basta un valor alterado: 2 h ≥ 153.'),
('fis_sop_0','fisio','Síndrome de ovario poliquístico','¿Cuántos criterios de Rotterdam se necesitan?','["2 de 3","3 de 3","1 de 3","Solo la ecografía"]'::jsonb,0,'Y descartar otras causas.'),
('fis_sop_1','fisio','Síndrome de ovario poliquístico','¿Qué fármaco induce la ovulación en el SOP como primera línea?','["Letrozol","Metformina","Anticonceptivo combinado","Espironolactona"]'::jsonb,0,'Inhibidor de la aromatasa: baja el estrógeno y sube la FSH.'),
('fis_sop_2','fisio','Síndrome de ovario poliquístico','¿Qué cáncer aumenta en el SOP con anovulación prolongada?','["Endometrio","Cuello uterino","Ovario de células germinales","Mama masculina"]'::jsonb,0,'Estrógeno sin oposición de progesterona.'),
('fis_ccu_0','fisio','Cáncer de cuello uterino','¿Qué proteína del VPH degrada a p53?','["E6","E7","L1","E2"]'::jsonb,0,'E7 inactiva Rb; L1 es la cápside (la que lleva la vacuna).'),
('fis_ccu_1','fisio','Cáncer de cuello uterino','¿Cuál es el síntoma típico del cáncer de cuello?','["Sangrado poscoital","Dolor pélvico cíclico","Amenorrea secundaria","Flujo vaginal con prurito"]'::jsonb,0,'Sinusorragia por un tumor friable.'),
('fis_ccu_2','fisio','Cáncer de cuello uterino','¿Qué prueba de tamizaje se recomienda desde los 30 años?','["Prueba molecular de VPH","Ecografía transvaginal","Dosaje de CA-125","Tomografía pélvica"]'::jsonb,0,'Más sensible que la citología; si es negativa se repite a los 5 años.'),
('fis_bronq_0','fisio','Bronquiolitis','¿Virus más frecuente en la bronquiolitis?','["Virus sincitial respiratorio","Virus de la influenza A","Metapneumovirus humano","Rinovirus humano"]'::jsonb,0,'Le siguen rinovirus, metapneumovirus y otros.'),
('fis_bronq_1','fisio','Bronquiolitis','¿Qué tratamiento tiene evidencia en la bronquiolitis?','["Oxígeno y soporte","Salbutamol nebulizado","Prednisolona oral","Amoxicilina oral"]'::jsonb,0,'Las guías desaconsejan los broncodilatadores y corticoides de rutina.'),
('fis_bronq_2','fisio','Bronquiolitis','Lactante de 6 semanas con bronquiolitis. ¿Qué síntoma te preocupa más?','["Apneas","Rinorrea","Tos","Fiebre de 37,8 °C"]'::jsonb,0,'Los menores de 2 meses pueden hacer apneas: hospitalizar.'),
('fis_eda_0','fisio','Diarrea aguda y deshidratación','Niño con ojos hundidos, inquieto y que bebe con avidez. ¿Qué plan corresponde?','["Plan B: SRO 75 mL/kg en 4 h","Plan A: SRO en casa tras cada deposición","Plan C: hidratación EV rápida","Antibiótico oral y SRO en casa"]'::jsonb,0,'Algún grado de deshidratación.'),
('fis_eda_1','fisio','Diarrea aguda y deshidratación','¿Qué suplemento reduce la duración de la diarrea en niños?','["Zinc","Hierro","Vitamina C","Calcio"]'::jsonb,0,'10–20 mg al día por 10–14 días.'),
('fis_eda_2','fisio','Diarrea aguda y deshidratación','¿Por qué las sales de rehidratación tienen glucosa?','["Cotransporte de sodio y glucosa","Aporte de energía al niño","Mejorar el sabor de la solución","Efecto contra las bacterias"]'::jsonb,0,'Y el agua sigue al sodio.'),
('fis_cfeb_0','fisio','Convulsión febril','¿Qué define una convulsión febril compleja?','["Focal, > 15 min o repetida en 24 h","Fiebre mayor de 39 °C al inicio","Edad mayor de 2 años","Vómito después de la crisis"]'::jsonb,0,'Cualquiera de los tres criterios.'),
('fis_cfeb_1','fisio','Convulsión febril','Niña de 18 meses con convulsión febril simple, ya despierta y sin signos meníngeos. ¿Qué estudio pides?','["Ninguno: buscar el foco de la fiebre","Electroencefalograma en las primeras 24 h","TC de cráneo sin contraste urgente","Punción lumbar de rutina en todo niño"]'::jsonb,0,'La simple no necesita estudios del SNC.'),
('fis_cfeb_2','fisio','Convulsión febril','¿Qué das si la convulsión dura más de 5 minutos?','["Midazolam bucal o nasal","Paracetamol por vía rectal","Ácido valproico oral","Fenobarbital por vía oral"]'::jsonb,0,'Benzodiacepina.'),
('fis_shock_0','fisio','Shock (choque)','¿Qué tipo de shock tiene piel caliente y vasodilatación al inicio?','["Distributivo","Hipovolémico","Cardiogénico","Obstructivo"]'::jsonb,0,'La resistencia vascular está baja.'),
('fis_shock_1','fisio','Shock (choque)','¿Primer fármaco en la anafilaxia?','["Adrenalina IM","Clorfenamina IV","Hidrocortisona IV","Salbutamol"]'::jsonb,0,'Los antihistamínicos y corticoides son complementarios.'),
('fis_shock_2','fisio','Shock (choque)','Shock con yugulares ingurgitadas, ruidos cardiacos apagados e hipotensión tras una puñalada en el tórax. ¿Qué es?','["Taponamiento cardiaco","Shock hipovolémico","Shock séptico tardío","Shock neurogénico"]'::jsonb,0,'Tríada de Beck.'),
('fis_iha_0','fisio','Insuficiencia hepática aguda','¿Qué define la insuficiencia hepática aguda?','["INR ≥ 1,5 y encefalopatía, sin hepatopatía previa","Transaminasas mayores de 1000 UI/L con ictericia","Ictericia de más de 2 semanas con INR normal","Ascitis y várices esofágicas de reciente aparición"]'::jsonb,0,'Coagulopatía + encefalopatía en un hígado previamente sano.'),
('fis_iha_1','fisio','Insuficiencia hepática aguda','¿Antídoto del paracetamol?','["N-acetilcisteína","Flumazenil IV","Naloxona IV","Fomepizol"]'::jsonb,0,'Repone el glutatión que neutraliza el NAPQI.'),
('fis_iha_2','fisio','Insuficiencia hepática aguda','¿Principal causa de muerte en la insuficiencia hepática aguda?','["Edema cerebral","Hemorragia por várices","Peritonitis bacteriana","Hipoglucemia"]'::jsonb,0,'El amoníaco hincha los astrocitos.'),
('fis_eii_0','fisio','Enfermedad inflamatoria intestinal','¿Qué es típico de la enfermedad de Crohn y no de la colitis ulcerosa?','["Fístulas perianales y lesiones salteadas","Inflamación continua que empieza en el recto","Afectación limitada a la mucosa y submucosa","Curación definitiva con la colectomía total"]'::jsonb,0,'Crohn es transmural y en parches.'),
('fis_eii_1','fisio','Enfermedad inflamatoria intestinal','¿Qué prueba en heces distingue inflamación intestinal del intestino irritable?','["Calprotectina fecal","Sangre oculta en heces","Elastasa pancreática fecal","Coprocultivo"]'::jsonb,0,'Proteína de los neutrófilos.'),
('fis_eii_2','fisio','Enfermedad inflamatoria intestinal','¿Qué hábito empeora el Crohn?','["Tabaquismo","Café","Ejercicio","Lácteos"]'::jsonb,0,'En la colitis ulcerosa, en cambio, el tabaco se asocia a menos actividad.'),
('farm_receptor_0','farma','Interacción fármaco–receptor','Un fármaco A tiene EC50 de 1 mg y un fármaco B de 10 mg, con el mismo efecto máximo. ¿Qué afirmación es correcta?','["A es más potente e igual de eficaz","A es más eficaz e igual de potente","B es más potente e igual de eficaz","A tiene menor afinidad que B"]'::jsonb,0,'La EC50 mide la potencia: menor EC50 = más potente. Si el Emax es igual, la eficacia es la misma.'),
('farm_receptor_1','farma','Interacción fármaco–receptor','¿Qué efecto tiene un antagonista competitivo sobre la curva dosis–respuesta del agonista?','["Desplazamiento a la derecha, mismo máximo","Igual EC50, pero menor efecto máximo","Desplazamiento a la izquierda, mismo máximo","Desplazamiento a la derecha, menor máximo"]'::jsonb,0,'Compite por el mismo sitio: hace falta más agonista, pero con dosis altas se alcanza el mismo máximo.'),
('farm_receptor_2','farma','Interacción fármaco–receptor','La buprenorfina, usada en un paciente dependiente de heroína, puede causar abstinencia porque es un…','["Agonista parcial de alta afinidad","Antagonista no competitivo","Agonista inverso","Agonista completo de baja afinidad"]'::jsonb,0,'Desplaza a la heroína (agonista completo) y la reemplaza por una activación menor del receptor μ.'),
('farm_receptor_3','farma','Interacción fármaco–receptor','La pérdida rápida del efecto de la nitroglicerina con dosis continuas se llama:','["Taquifilaxia","Idiosincrasia","Supersensibilidad","Potenciación"]'::jsonb,0,'La tolerancia aguda o taquifilaxia aparece en horas o pocas dosis; por eso se deja un intervalo libre de nitratos.'),
('farm_receptor_4','farma','Interacción fármaco–receptor','¿Qué parámetro es más importante para elegir entre dos fármacos para un efecto clínico?','["La eficacia máxima","La potencia relativa","La EC50 de cada uno","La afinidad por el receptor"]'::jsonb,0,'Un fármaco más potente solo necesita menos mg; si es menos eficaz nunca logrará el mismo efecto.'),
('farm_metabolismo_0','farma','Metabolismo de los fármacos','¿Cuál es la reacción de fase II más frecuente?','["Glucuronidación","Oxidación por CYP450","Hidrólisis","Reducción"]'::jsonb,0,'La conjugación con ácido glucurónico es la vía de fase II más común.'),
('farm_metabolismo_1','farma','Metabolismo de los fármacos','Un paciente con warfarina inicia rifampicina. ¿Qué se espera?','["Baja el INR por inducción enzimática","Sube el INR por inhibición enzimática","Sube el INR por desplazamiento proteico","Baja el INR por menor absorción oral"]'::jsonb,0,'La rifampicina induce las enzimas que eliminan la warfarina: baja su nivel y su efecto anticoagulante.'),
('farm_metabolismo_2','farma','Metabolismo de los fármacos','¿Cuál de estos fármacos es un profármaco?','["Clopidogrel","Amoxicilina","Furosemida","Atenolol"]'::jsonb,0,'El clopidogrel necesita activarse por CYP2C19; los metabolizadores lentos tienen menos efecto antiagregante.'),
('farm_metabolismo_3','farma','Metabolismo de los fármacos','¿Qué enzima metaboliza aproximadamente la mitad de los fármacos?','["CYP3A4","CYP2D6","CYP1A2","NAT2"]'::jsonb,0,'CYP3A4 es la isoenzima más abundante en el hígado y el intestino.'),
('farm_metabolismo_4','farma','Metabolismo de los fármacos','Un acetilador lento que recibe isoniazida tiene más riesgo de:','["Neuropatía periférica","Neuritis óptica","Ototoxicidad coclear","Nefrotoxicidad tubular"]'::jsonb,0,'La isoniazida se acumula y agota la piridoxina (B6): por eso se da B6 profiláctica.'),
('farm_clinica_0','farma','Farmacología clínica','¿Qué mide el índice terapéutico?','["Dosis tóxica frente a dosis eficaz","Velocidad de eliminación renal","Fracción que llega a la circulación","Afinidad del fármaco por su receptor"]'::jsonb,0,'IT = DT50/DE50: un IT alto indica un fármaco seguro.'),
('farm_clinica_1','farma','Farmacología clínica','¿Cuál de estos fármacos tiene un margen terapéutico estrecho?','["Litio","Amoxicilina","Paracetamol","Omeprazol"]'::jsonb,0,'El litio requiere medir niveles plasmáticos con regularidad.'),
('farm_clinica_2','farma','Farmacología clínica','¿En qué fase de un ensayo clínico se evalúa principalmente la seguridad en voluntarios sanos?','["Fase I","Fase II","Fase III","Fase IV"]'::jsonb,0,'La fase I es la primera administración en humanos, en grupos pequeños.'),
('farm_clinica_3','farma','Farmacología clínica','La farmacovigilancia corresponde a la fase:','["IV","I","II","III"]'::jsonb,0,'Después de la comercialización se vigilan los efectos en la población real.'),
('farm_clinica_4','farma','Farmacología clínica','Un medicamento genérico debe demostrar frente al de marca:','["Bioequivalencia","Mayor potencia","Igual excipiente","Menor dosis"]'::jsonb,0,'Mismo principio activo, misma dosis y biodisponibilidad equivalente.'),
('farm_factores_0','farma','Factores que condicionan la respuesta','Una mujer de 80 años, 50 kg, creatinina 1 mg/dL. Con Cockcroft-Gault su depuración aproximada es:','["≈ 35 mL/min","≈ 90 mL/min","≈ 120 mL/min","≈ 10 mL/min"]'::jsonb,0,'(140 − 80) × 50 / (72 × 1) × 0,85 ≈ 35 mL/min: función renal moderadamente disminuida pese a una creatinina "normal".'),
('farm_factores_1','farma','Factores que condicionan la respuesta','El síndrome del niño gris se debe a:','["Cloranfenicol en el neonato","Tetraciclinas en el embarazo","Aspirina en la varicela","Sulfas en el déficit de G6PD"]'::jsonb,0,'El neonato no glucuronida bien y el cloranfenicol se acumula.'),
('farm_factores_2','farma','Factores que condicionan la respuesta','¿En qué periodo del embarazo es mayor el riesgo de malformaciones estructurales?','["Semanas 3 a 8","Semanas 10 a 14","Semanas 20 a 24","Semanas 36 a 40"]'::jsonb,0,'En la organogénesis se forman los órganos; antes de la semana 3 rige el "todo o nada".'),
('farm_factores_3','farma','Factores que condicionan la respuesta','En la cirrosis, un fármaco muy unido a albúmina tendrá:','["Más fracción libre y más efecto","Menos fracción libre y menos efecto","Más eliminación renal del fármaco","Menor volumen de distribución"]'::jsonb,0,'La hipoalbuminemia deja más fármaco libre (activo).'),
('farm_factores_4','farma','Factores que condicionan la respuesta','La hemólisis tras primaquina en un paciente con déficit de G6PD es un ejemplo de:','["Factor farmacogenético","Tolerancia","Interacción farmacocinética","Reacción tipo C"]'::jsonb,0,'Es una variación genética que cambia la respuesta (idiosincrasia).'),
('farm_farmacocinetica_0','farma','Farmacocinética','Un fármaco con t½ de 6 h alcanza el estado estable aproximadamente a las:','["24–30 h","6–8 h","12–14 h","60–72 h"]'::jsonb,0,'Se alcanza tras 4–5 vidas medias: 4–5 × 6 h.'),
('farm_farmacocinetica_1','farma','Farmacocinética','La biodisponibilidad de un fármaco IV es:','["100 %","75 %","50 %","Variable"]'::jsonb,0,'Por definición, todo el fármaco IV llega a la circulación.'),
('farm_farmacocinetica_2','farma','Farmacocinética','¿Qué fármaco sigue cinética de orden cero a dosis terapéuticas?','["Fenitoína","Amoxicilina","Enalapril","Metformina"]'::jsonb,0,'Su metabolismo se satura: se elimina una cantidad fija por unidad de tiempo.'),
('farm_farmacocinetica_3','farma','Farmacocinética','Para alcanzar rápido un nivel con un fármaco de t½ larga se usa:','["Una dosis de carga","Un intervalo más corto","Una vía de absorción lenta","Un inhibidor enzimático"]'::jsonb,0,'Dosis de carga = Vd × concentración deseada.'),
('farm_farmacocinetica_4','farma','Farmacocinética','Un volumen de distribución muy alto indica que el fármaco:','["Se concentra en los tejidos","Permanece en el plasma","Se une mucho a la albúmina","Se elimina muy rápido"]'::jsonb,0,'Concentración plasmática baja respecto de la dosis → está en los tejidos.'),
('farm_farmacocinetica_5','farma','Farmacocinética','En una intoxicación por aspirina, alcalinizar la orina sirve porque:','["Atrapa el salicilato ionizado en la orina","Acelera su metabolismo hepático","Neutraliza el salicilato en la sangre","Reduce su absorción en el intestino"]'::jsonb,0,'Atrapamiento iónico: el ácido débil se ioniza en orina alcalina y se elimina.'),
('farm_farmacodinamica_0','farma','Farmacodinámica','¿Qué tipo de receptor es el receptor de insulina?','["Con actividad tirosina-cinasa","Canal iónico activado por ligando","Acoplado a proteína Gq","Receptor nuclear intracelular"]'::jsonb,0,'La unión de la insulina provoca autofosforilación en tirosinas.'),
('farm_farmacodinamica_1','farma','Farmacodinámica','El receptor β2 adrenérgico está acoplado a:','["Gs → ↑ AMPc","Gi → ↓ AMPc","Gq → ↑ IP3","Un canal de cloro"]'::jsonb,0,'La activación β2 sube el AMPc y relaja el músculo liso bronquial.'),
('farm_farmacodinamica_2','farma','Farmacodinámica','¿Cuál de estos actúa sobre un receptor nuclear?','["Hidrocortisona","Salbutamol","Atropina","Diazepam"]'::jsonb,0,'Los corticoides son liposolubles y regulan la transcripción.'),
('farm_farmacodinamica_3','farma','Farmacodinámica','El receptor nicotínico de la placa motora es:','["Canal iónico activado por ligando","Receptor acoplado a proteína Gq","Receptor con actividad tirosina-cinasa","Receptor nuclear intracelular"]'::jsonb,0,'Al unirse la ACh se abre un canal de Na⁺/K⁺.'),
('farm_farmacodinamica_4','farma','Farmacodinámica','El receptor α1 produce vasoconstricción por la vía:','["Gq → IP3 → ↑ Ca²⁺","Gs → ↑ AMPc → PKA","Gi → ↓ AMPc → ↓ PKA","Canal de Cl⁻ → hiperpolarización"]'::jsonb,0,'El IP3 libera calcio del retículo y contrae el músculo liso.'),
('farm_interacciones_0','farma','Interacciones farmacológicas','La combinación de ciprofloxacino con un antiácido de aluminio produce:','["Menor absorción por quelación","Mayor nivel plasmático por inhibición","Mayor excreción renal del antibiótico","Prolongación del QT por sinergia"]'::jsonb,0,'Los cationes forman complejos insolubles con las quinolonas.'),
('farm_interacciones_1','farma','Interacciones farmacológicas','¿Por qué no se deben combinar sildenafil y nitratos?','["Ambos elevan el GMPc: hipotensión grave","El sildenafil induce el CYP3A4 del nitrato","Los nitratos inhiben la PDE-5: priapismo","Ambos prolongan el QT: arritmias graves"]'::jsonb,0,'Interacción farmacodinámica (sinergia vasodilatadora).'),
('farm_interacciones_2','farma','Interacciones farmacológicas','El probenecid aumenta el nivel de penicilina porque:','["Inhibe su secreción tubular","Aumenta su absorción oral","Inhibe su metabolismo hepático","La desplaza de la albúmina"]'::jsonb,0,'Ambos compiten por el transportador de aniones orgánicos.'),
('farm_interacciones_3','farma','Interacciones farmacológicas','Enalapril + espironolactona tienen riesgo de:','["Hiperpotasemia","Hipopotasemia","Hipoglucemia","Ototoxicidad"]'::jsonb,0,'Ambos retienen potasio; cuidado en falla renal.'),
('farm_interacciones_4','farma','Interacciones farmacológicas','Un paciente con litio inicia ibuprofeno a diario. ¿Qué esperas?','["Aumento del nivel de litio","Disminución del nivel de litio","Hipopotasemia por el AINE","Inducción del metabolismo del litio"]'::jsonb,0,'Los AINE reducen la eliminación renal del litio.'),
('farm_autonomo_0','farma','Actividad adrenérgica y colinérgica','¿Qué receptor produce broncodilatación?','["β2","α1","β1","M3"]'::jsonb,0,'β2 relaja el músculo liso bronquial (salbutamol).'),
('farm_autonomo_1','farma','Actividad adrenérgica y colinérgica','La reserpina actúa:','["Bloquea el VMAT y vacía las vesículas","Bloquea el NET y la recaptación de NA","Inhibe la MAO en la terminal nerviosa","Estimula los receptores α2 presinápticos"]'::jsonb,0,'Sin almacenamiento, la NA se degrada en el citoplasma.'),
('farm_autonomo_2','farma','Actividad adrenérgica y colinérgica','Un agricultor con miosis, sialorrea, broncorrea y bradicardia. El tratamiento inicial es:','["Atropina y pralidoxima","Neostigmina endovenosa","Adrenalina intramuscular","Propranolol endovenoso"]'::jsonb,0,'Es un síndrome colinérgico por organofosforados.'),
('farm_autonomo_3','farma','Actividad adrenérgica y colinérgica','La cocaína aumenta la noradrenalina en la sinapsis porque:','["Bloquea su recaptación","Aumenta su síntesis","Bloquea receptores α2","Inhibe la COMT"]'::jsonb,0,'Por eso causa taquicardia, hipertensión y vasoespasmo.'),
('farm_autonomo_4','farma','Actividad adrenérgica y colinérgica','La toxina botulínica produce parálisis porque:','["Impide la liberación de acetilcolina","Bloquea el receptor nicotínico muscular","Inhibe la acetilcolinesterasa sináptica","Bloquea la recaptación de la colina"]'::jsonb,0,'Destruye las proteínas SNARE necesarias para la exocitosis.'),
('farm_autonomo_5','farma','Actividad adrenérgica y colinérgica','¿Cuál de estos es un efecto de la estimulación M3?','["Broncoconstricción y secreciones","Taquicardia e inotropismo positivo","Midriasis y parálisis de la acomodación","Relajación del detrusor vesical"]'::jsonb,0,'M3: músculo liso y glándulas exocrinas.'),
('farm_autonomo_6','farma','Actividad adrenérgica y colinérgica','¿Por qué el tiotropio inhalado casi no da confusión, a diferencia de la atropina?','["Es cuaternario y no cruza la barrera","Se metaboliza por completo en el pulmón","Es un agonista M3 de acción corta","Se une por completo a la albúmina"]'::jsonb,0,'La carga positiva le impide atravesar membranas: se queda en el bronquio.'),
('farm_snc_0','farma','Fármacos del sistema nervioso','¿Qué diferencia a las benzodiacepinas de los barbitúricos?','["BZD: más frecuencia; barbitúricos: más duración","BZD: más duración; barbitúricos: más frecuencia","BZD: bloquean el GABA-A; barbitúricos: lo activan","BZD: inducen el CYP; barbitúricos: lo inhiben"]'::jsonb,0,'Por eso los barbitúricos son más peligrosos en sobredosis.'),
('farm_snc_1','farma','Fármacos del sistema nervioso','El antídoto de una intoxicación por benzodiacepinas es:','["Flumazenil","Naloxona","Atropina","Fisostigmina"]'::jsonb,0,'Antagonista competitivo del sitio de BZD; cuidado: puede precipitar convulsiones en dependientes.'),
('farm_snc_2','farma','Fármacos del sistema nervioso','Una sobredosis de amitriptilina con QRS ancho se trata con:','["Bicarbonato de sodio","Flumazenil IV","Naloxona IV","Fisostigmina IV"]'::jsonb,0,'El bicarbonato contrarresta el bloqueo de canales de sodio.'),
('farm_snc_3','farma','Fármacos del sistema nervioso','¿Qué efecto adverso es típico de los antipsicóticos típicos como el haloperidol?','["Síntomas extrapiramidales","Agranulocitosis","Sialorrea intensa","Aumento de peso marcado"]'::jsonb,0,'Por el bloqueo D2 en la vía nigroestriada.'),
('farm_snc_4','farma','Fármacos del sistema nervioso','¿Por qué se asocia carbidopa a la levodopa?','["Evitar su conversión periférica","Aumentar su excreción renal","Bloquear los receptores D2","Inducir su metabolismo central"]'::jsonb,0,'Así llega más levodopa al cerebro y hay menos náuseas.'),
('farm_snc_5','farma','Fármacos del sistema nervioso','La tríada de la intoxicación por opioides es:','["Coma, miosis y bradipnea","Midriasis, taquicardia e hipertermia","Sialorrea, diarrea y bradicardia","Convulsiones, hipertermia y rigidez"]'::jsonb,0,'Se trata con naloxona y soporte ventilatorio.'),
('farm_cardio_0','farma','Fármacos del sistema cardiovascular','La tos seca por IECA se debe a:','["Acumulación de bradicinina","Bloqueo del receptor AT1","Aumento de angiotensina II","Liberación de histamina"]'::jsonb,0,'La ECA también degrada la bradicinina.'),
('farm_cardio_1','farma','Fármacos del sistema cardiovascular','¿Qué diurético actúa en la rama ascendente gruesa del asa de Henle?','["Furosemida","Hidroclorotiazida","Espironolactona","Acetazolamida"]'::jsonb,0,'Bloquea el cotransportador Na⁺-K⁺-2Cl⁻.'),
('farm_cardio_2','farma','Fármacos del sistema cardiovascular','¿Qué diurético puede producir hipercalcemia?','["Hidroclorotiazida","Furosemida","Espironolactona","Acetazolamida"]'::jsonb,0,'Las tiazidas aumentan la reabsorción de calcio; útiles en la litiasis por calcio.'),
('farm_cardio_3','farma','Fármacos del sistema cardiovascular','La amiodarona pertenece principalmente a la clase:','["III","I","II","IV"]'::jsonb,0,'Bloquea canales de potasio, aunque tiene acciones de las 4 clases.'),
('farm_cardio_4','farma','Fármacos del sistema cardiovascular','Un paciente con amiodarona desde hace años presenta disnea progresiva. Hay que descartar:','["Fibrosis pulmonar","Asma alérgica","Tos por bradicinina","Edema por amlodipino"]'::jsonb,0,'Es una toxicidad pulmonar conocida de la amiodarona.'),
('farm_cardio_5','farma','Fármacos del sistema cardiovascular','¿Qué antihipertensivo está contraindicado en el embarazo?','["Enalapril","Metildopa","Labetalol","Nifedipino"]'::jsonb,0,'IECA y ARA II causan daño renal fetal.'),
('farm_cardio_6','farma','Fármacos del sistema cardiovascular','El edema de tobillos es un efecto adverso típico de:','["Amlodipino","Enalapril","Furosemida","Bisoprolol"]'::jsonb,0,'Por vasodilatación arteriolar que aumenta la presión capilar.'),
('farm_inflamacion_0','farma','Inflamación y sistema inmunitario','¿Por qué la aspirina en dosis bajas tiene efecto antiagregante prolongado?','["Acetila la COX-1 de forma irreversible","Bloquea el receptor P2Y12 plaquetario","Inhibe la trombina de forma directa","Bloquea la COX-2 vascular reversiblemente"]'::jsonb,0,'La plaqueta no puede sintetizar COX nueva durante su vida.'),
('farm_inflamacion_1','farma','Inflamación y sistema inmunitario','Los corticoides inhiben la formación de prostaglandinas y leucotrienos porque bloquean:','["La fosfolipasa A2","Solo la COX-2","La 5-lipooxigenasa","El receptor CysLT1"]'::jsonb,0,'Actúan en el primer paso de la cascada.'),
('farm_inflamacion_2','farma','Inflamación y sistema inmunitario','¿Qué efecto adverso se asocia más a los coxibs frente a los AINE no selectivos?','["Trombosis cardiovascular","Úlcera gástrica sangrante","Broncoespasmo por leucotrienos","Hemorragia por antiagregación"]'::jsonb,0,'Bajan la prostaciclina sin bajar el tromboxano.'),
('farm_inflamacion_3','farma','Inflamación y sistema inmunitario','El metotrexato inhibe:','["La dihidrofolato reductasa","La calcineurina del linfocito","La ciclooxigenasa","El factor de necrosis tumoral"]'::jsonb,0,'Por eso se suplementa con ácido fólico.'),
('farm_inflamacion_4','farma','Inflamación y sistema inmunitario','Antes de iniciar infliximab (anti-TNF) hay que descartar:','["Tuberculosis latente","Hipotiroidismo primario","Hiperuricemia","Diabetes mellitus tipo 2"]'::jsonb,0,'El TNF es clave para contener la TB; su bloqueo la reactiva.'),
('farm_inflamacion_5','farma','Inflamación y sistema inmunitario','El paracetamol, a diferencia de los AINE:','["No es antiinflamatorio ni ulcera","Es un potente antiagregante","Acetila la COX-1 irreversiblemente","Produce úlcera con frecuencia"]'::jsonb,0,'Su acción es sobre todo central.'),
('farm_inflamacion_6','farma','Inflamación y sistema inmunitario','¿Por qué el efecto de un corticoide tarda horas en aparecer?','["Actúa cambiando la expresión de genes","Debe activarse primero en el riñón","Se absorbe muy lento por vía oral","Bloquea primero la COX-2 inducible"]'::jsonb,0,'El receptor de glucocorticoides es nuclear: hay que transcribir y traducir proteínas.'),
('farm_endocrino_0','farma','Farmacología endocrina','¿Cuál es el mecanismo de las sulfonilureas?','["Cierran el canal K-ATP de la célula β","Activan el PPAR-γ en el tejido graso","Bloquean el SGLT2 del túbulo proximal","Inhiben la α-glucosidasa intestinal"]'::jsonb,0,'Despolarizan la célula β y liberan insulina aunque la glucosa esté baja.'),
('farm_endocrino_1','farma','Farmacología endocrina','Paciente con diabetes tipo 2 e insuficiencia cardiaca. Según el consenso ADA/EASD 2026, ¿qué fármaco conviene iniciar?','["Empagliflozina","Glibenclamida","Insulina NPH","Pioglitazona"]'::jsonb,0,'Con enfermedad cardiorrenal se elige desde el inicio un iSGLT2 (o un arGLP-1), sin esperar a la metformina.'),
('farm_endocrino_2','farma','Farmacología endocrina','La única insulina que se usa por vía IV es:','["Regular","Glargina","NPH","Detemir"]'::jsonb,0,'Se usa en la cetoacidosis y en el estado hiperosmolar.'),
('farm_endocrino_3','farma','Farmacología endocrina','¿Qué antitiroideo se prefiere en el primer trimestre del embarazo?','["Propiltiouracilo","Metimazol","Yodo radiactivo","Carbimazol"]'::jsonb,0,'El metimazol se asocia a malformaciones en el primer trimestre.'),
('farm_endocrino_4','farma','Farmacología endocrina','Los iSGLT2 bajan la glucosa porque:','["Aumentan la glucosuria","Estimulan la insulina","Frenan la absorción intestinal","Inhiben la gluconeogénesis"]'::jsonb,0,'Bloquean el cotransportador de sodio-glucosa en el túbulo proximal.'),
('farm_endocrino_5','farma','Farmacología endocrina','El examen para ajustar la dosis de levotiroxina es:','["TSH","T3 total","Anticuerpos anti-TPO","Gammagrafía"]'::jsonb,0,'La TSH refleja la retroalimentación sobre la hipófisis.'),
('farm_vias_0','farma','Vías de administración','¿Qué vía evita por completo el efecto de primer paso hepático?','["Sublingual","Oral","Rectal","Intraduodenal"]'::jsonb,0,'La mucosa oral drena a la vena cava superior, sin pasar por la porta.'),
('farm_vias_1','farma','Vías de administración','¿Por qué la nitroglicerina oral es poco eficaz?','["Intenso metabolismo de primer paso","No se absorbe en el intestino","Se destruye en el ácido gástrico","Es demasiado hidrosoluble"]'::jsonb,0,'Se usa sublingual, transdérmica o IV.'),
('farm_vias_2','farma','Vías de administración','La vía con biodisponibilidad de 100 % es:','["Intravenosa","Intramuscular","Subcutánea","Inhalatoria"]'::jsonb,0,'Todo el fármaco entra directo a la circulación.'),
('farm_vias_3','farma','Vías de administración','La penicilina benzatínica se administra por vía:','["Intramuscular","Intravenosa","Oral","Subcutánea"]'::jsonb,0,'Es una suspensión de depósito; nunca IV.'),
('farm_vias_4','farma','Vías de administración','Una ventaja de la vía inhalatoria en el asma es:','["Efecto local con dosis pequeñas","Biodisponibilidad sistémica total","Efecto que dura varias semanas","No requiere enseñar la técnica"]'::jsonb,0,'La técnica correcta (con espaciador) es clave.'),
('farm_ram_0','farma','Reacciones adversas','La hipoglucemia por exceso de insulina es una reacción de tipo:','["A, dependiente de la dosis","B, idiosincrásica","C, por uso crónico","D, de aparición diferida"]'::jsonb,0,'Es una extensión del efecto farmacológico.'),
('farm_ram_1','farma','Reacciones adversas','La anafilaxia por penicilina corresponde a hipersensibilidad tipo:','["Tipo I, mediada por IgE","Tipo II, citotóxica","Tipo III, por inmunocomplejos","Tipo IV, por linfocitos T"]'::jsonb,0,'Es inmediata y mediada por IgE y mastocitos.'),
('farm_ram_2','farma','Reacciones adversas','El tratamiento de primera línea de la anafilaxia es:','["Adrenalina intramuscular","Hidrocortisona endovenosa","Clorfenamina endovenosa","Salbutamol nebulizado"]'::jsonb,0,'Los demás son complementarios.'),
('farm_ram_3','farma','Reacciones adversas','¿Qué evalúa el algoritmo de Naranjo?','["La causalidad fármaco–reacción","La gravedad de la reacción","La dosis tóxica del fármaco","La interacción entre fármacos"]'::jsonb,0,'Puntaje ≥ 9 definida, 5–8 probable, 1–4 posible, ≤ 0 dudosa.'),
('farm_ram_4','farma','Reacciones adversas','El síndrome de Stevens-Johnson es una reacción de tipo:','["Tipo IV, por linfocitos T","Tipo I, mediada por IgE","Tipo II, citotóxica","Tipo III, por inmunocomplejos"]'::jsonb,0,'Reacción tardía, grave, mucocutánea.'),
('farm_ram_5','farma','Reacciones adversas','El efecto rebote al suspender bruscamente un betabloqueador es una RAM tipo:','["E, por fin del uso","A, por dosis","B, idiosincrásica","F, por falla terapéutica"]'::jsonb,0,'Por supersensibilidad de los receptores β.'),
('farm_toxicidad_0','farma','Toxicidad y antídotos','El antídoto del paracetamol es:','["N-acetilcisteína","Flumazenil","Deferoxamina","Fomepizol"]'::jsonb,0,'Repone el glutatión hepático.'),
('farm_toxicidad_1','farma','Toxicidad y antídotos','La intoxicación por metanol se trata con:','["Fomepizol","Naloxona","Fisostigmina","Atropina"]'::jsonb,0,'Bloquean la alcohol deshidrogenasa y evitan el ácido fórmico.'),
('farm_toxicidad_2','farma','Toxicidad y antídotos','¿Qué tóxico NO se adsorbe bien en el carbón activado?','["Hierro","Paracetamol","Amitriptilina","Fenobarbital"]'::jsonb,0,'Metales, alcoholes y cáusticos no se adsorben.'),
('farm_toxicidad_3','farma','Toxicidad y antídotos','El antídoto de la heparina es:','["Sulfato de protamina","Vitamina K endovenosa","Idarucizumab","Ácido tranexámico"]'::jsonb,0,'La protamina neutraliza la heparina.'),
('farm_toxicidad_4','farma','Toxicidad y antídotos','En la intoxicación por isoniazida con convulsiones se da:','["Piridoxina","Glucagón","Fisostigmina","Oxígeno hiperbárico"]'::jsonb,0,'La isoniazida agota la vitamina B6 y baja el GABA.'),
('farm_toxicidad_5','farma','Toxicidad y antídotos','Un paciente con midriasis, piel seca y caliente, retención urinaria y delirio presenta un síndrome:','["Anticolinérgico","Colinérgico","Opioide","Sedante-hipnótico"]'::jsonb,0,'Típico de atropina, antihistamínicos y tricíclicos.'),
('farm_drogas_0','farma','Farmacología de las drogas','La cocaína aumenta la dopamina en la sinapsis porque:','["Bloquea el transportador DAT","Libera dopamina de las vesículas","Activa los receptores μ","Activa los receptores CB1"]'::jsonb,0,'Las anfetaminas, en cambio, liberan la dopamina.'),
('farm_drogas_1','farma','Farmacología de las drogas','El delirium tremens aparece típicamente:','["48 a 96 horas tras la última bebida","En las primeras 6 horas sin beber","Durante la intoxicación aguda","Entre 2 y 3 semanas después"]'::jsonb,0,'Es la forma más grave de abstinencia alcohólica; se trata con benzodiacepinas.'),
('farm_drogas_2','farma','Farmacología de las drogas','En un paciente alcohólico desnutrido, antes de la glucosa se debe dar:','["Tiamina","Naloxona","Flumazenil","Ácido fólico"]'::jsonb,0,'Previene la encefalopatía de Wernicke.'),
('farm_drogas_3','farma','Farmacología de las drogas','¿Cuál de estos fármacos se usa para dejar de fumar?','["Vareniclina","Disulfiram","Naltrexona","Metadona"]'::jsonb,0,'Agonista parcial del receptor nicotínico α4β2.'),
('farm_drogas_4','farma','Farmacología de las drogas','Los opioides aumentan la dopamina en el circuito de recompensa porque:','["Desinhiben las neuronas del ATV","Bloquean el transportador DAT","Activan directamente los D2","Inhiben la MAO de la terminal"]'::jsonb,0,'Al quitar el freno GABA, la neurona dopaminérgica descarga más.'),
('farm_drogas_5','farma','Farmacología de las drogas','El disulfiram produce malestar al beber alcohol porque:','["Acumula acetaldehído","Bloquea receptores opioides","Acelera el metabolismo del etanol","Bloquea el receptor GABA-A"]'::jsonb,0,'Es un tratamiento disuasivo; requiere el compromiso del paciente.'),
('farm_antimicro_0','farma','Antimicrobianos','¿Por qué la vancomicina no sirve contra E. coli?','["No atraviesa la membrana externa","E. coli no tiene peptidoglicano","La destruyen las β-lactamasas","Solo actúa sobre anaerobios"]'::jsonb,0,'Los gramnegativos tienen una membrana externa que la vancomicina no cruza.'),
('farm_antimicro_1','farma','Antimicrobianos','Los aminoglucósidos no sirven contra anaerobios porque:','["Entran con un transporte dependiente de O₂","Los anaerobios no tienen ribosomas 30S","Se inactivan con el pH ácido del absceso","Son solo bacteriostáticos en anaerobios"]'::jsonb,0,'Sin oxígeno, la bacteria no los incorpora.'),
('farm_antimicro_2','farma','Antimicrobianos','¿Qué antibiótico se asocia a rotura del tendón de Aquiles?','["Ciprofloxacino","Amoxicilina","Azitromicina","Ceftriaxona"]'::jsonb,0,'Las fluoroquinolonas dañan el colágeno del tendón, más en adultos mayores y con corticoides.'),
('farm_antimicro_3','farma','Antimicrobianos','¿Para qué se agrega ácido clavulánico a la amoxicilina?','["Inhibe las β-lactamasas","Aumenta su absorción oral","Amplía su acción a atípicos","Disminuye las alergias"]'::jsonb,0,'Protege el anillo β-lactámico.'),
('farm_antimicro_4','farma','Antimicrobianos','Un paciente con TBC que toma anticonceptivos orales inicia rifampicina. ¿Qué le adviertes?','["El anticonceptivo puede fallar","Su orina se volverá verde","No debe tomar lácteos","No hay interacción relevante"]'::jsonb,0,'La rifampicina induce el CYP3A4 y acelera el metabolismo de los estrógenos.'),
('farm_antimicro_5','farma','Antimicrobianos','El S. aureus resistente a meticilina (SARM) resiste porque:','["PBP alterada (PBP2a)","Bomba de expulsión","Pérdida de porinas","β-lactamasa de espectro extendido"]'::jsonb,0,'Se trata con vancomicina, linezolid o daptomicina.'),
('farm_antimicro_6','farma','Antimicrobianos','¿Qué pareja de antibióticos bloquea dos pasos seguidos de la síntesis de folato?','["Sulfametoxazol y trimetoprima","Amoxicilina y ácido clavulánico","Ampicilina y gentamicina IV","Isoniacida y rifampicina juntas"]'::jsonb,0,'DHPS (sulfa) y DHFR (trimetoprima).'),
('farm_digestivo_0','farma','Fármacos del aparato digestivo','¿Por qué el omeprazol se toma 30 minutos antes del desayuno?','["Se activa en bombas que la comida estimula","La comida destruye el fármaco en el estómago","Así se evitan las náuseas que produce","Solo se absorbe con el pH gástrico neutro"]'::jsonb,0,'Es un profármaco que se activa en el canalículo ácido de bombas que están trabajando.'),
('farm_digestivo_1','farma','Fármacos del aparato digestivo','¿Qué fármaco bloquea el paso final de la secreción ácida, sea cual sea el estímulo?','["Omeprazol","Famotidina","Atropina","Misoprostol"]'::jsonb,0,'La bomba H⁺/K⁺ es la vía final común.'),
('farm_digestivo_2','farma','Fármacos del aparato digestivo','Una mujer en edad fértil que toma AINE pide un protector. ¿Qué fármaco evitas si puede estar embarazada?','["Misoprostol","Omeprazol","Famotidina","Sucralfato"]'::jsonb,0,'El misoprostol contrae el útero.'),
('farm_digestivo_3','farma','Fármacos del aparato digestivo','La terapia cuádruple de H. pylori incluye:','["IBP, bismuto, tetraciclina y metronidazol","IBP, amoxicilina y claritromicina","IBP, amoxicilina y levofloxacino","Bismuto, amoxicilina y claritromicina"]'::jsonb,0,'Primera línea donde la resistencia a claritromicina es alta.'),
('farm_digestivo_4','farma','Fármacos del aparato digestivo','Antes de una prueba de aliento con urea para H. pylori, el paciente debe:','["Suspender el IBP 2 semanas antes","Tomar el IBP en doble dosis","Suspender el IBP solo el mismo día","Tomar un antiácido antes de la prueba"]'::jsonb,0,'Los IBP suprimen la bacteria y dan falsos negativos.'),
('farm_digestivo_5','farma','Fármacos del aparato digestivo','¿Cuál de estos efectos se asocia al uso prolongado de IBP?','["Hipomagnesemia y déficit de B12","Hiperpotasemia y acidosis","Ototoxicidad y vértigo","Fibrosis pulmonar progresiva"]'::jsonb,0,'El ácido es necesario para absorber B12 y el IBP altera el transporte de Mg.'),
('farm_digestivo_6','farma','Fármacos del aparato digestivo','¿Qué antiemético es antagonista D₂ y puede dar distonía aguda?','["Metoclopramida","Ondansetrón","Domperidona","Dimenhidrinato"]'::jsonb,0,'Bloquea dopamina también en los ganglios basales.'),
('farm_respiratorio_0','farma','Fármacos del aparato respiratorio','¿Por qué ya no se trata el asma solo con salbutamol a demanda?','["No trata la inflamación y aumenta las crisis","Produce candidiasis oral con mucha frecuencia","Bloquea el receptor M₃ del músculo bronquial","Tarda varias semanas en lograr su efecto"]'::jsonb,0,'GINA recomienda que cada rescate lleve corticoide (budesonida-formoterol).'),
('farm_respiratorio_1','farma','Fármacos del aparato respiratorio','¿Qué β₂ de acción larga también sirve como rescate por su inicio rápido?','["Formoterol","Salmeterol","Tiotropio","Montelukast"]'::jsonb,0,'El salmeterol tarda unos 20 min en actuar.'),
('farm_respiratorio_2','farma','Fármacos del aparato respiratorio','Un paciente con corticoide inhalado presenta placas blancas en la boca. ¿Qué le indicas?','["Enjuagarse la boca y usar espaciador","Suspender el corticoide para siempre","Agregar salmeterol como único fármaco","Cambiar el corticoide por teofilina"]'::jsonb,0,'La candidiasis oral es local y se previene.'),
('farm_respiratorio_3','farma','Fármacos del aparato respiratorio','¿Cuál es la base del tratamiento farmacológico de la EPOC estable?','["Broncodilatadores de acción larga","Corticoide inhalado en monoterapia","Montelukast como fármaco de base","Antibióticos en forma continua"]'::jsonb,0,'El ICS se agrega solo con exacerbaciones y eosinófilos altos.'),
('farm_respiratorio_4','farma','Fármacos del aparato respiratorio','¿Sobre qué receptor actúa el tiotropio?','["Muscarínico M₃","β₂ adrenérgico","CysLT1","Receptor de glucocorticoides"]'::jsonb,0,'Bloquea la broncoconstricción mediada por el vago.'),
('farm_respiratorio_5','farma','Fármacos del aparato respiratorio','¿Qué alteración de laboratorio puede producir el salbutamol en dosis altas?','["Hipopotasemia","Hipercalcemia","Hiponatremia","Hiperpotasemia"]'::jsonb,0,'Activa la Na⁺/K⁺-ATPasa y mete K⁺ en las células.'),
('farm_respiratorio_6','farma','Fármacos del aparato respiratorio','Un fumador con asma toma teofilina y empieza ciprofloxacino. ¿Qué riesgo hay?','["Intoxicación por teofilina","Menor efecto de la teofilina","Hiperpotasemia","Prolongación del QT"]'::jsonb,0,'El ciprofloxacino inhibe el CYP1A2 que metaboliza la teofilina.'),
('farm_abmapa_0','farma','Mapa de antibióticos','¿Qué bacteria NO cubre ninguna cefalosporina?','["Enterococcus faecalis","Streptococcus pneumoniae","Escherichia coli","Neisseria meningitidis"]'::jsonb,0,'El enterococo tiene resistencia natural a las cefalosporinas; también Listeria.'),
('farm_abmapa_1','farma','Mapa de antibióticos','¿Por qué los β-lactámicos no sirven contra Mycoplasma?','["No tiene pared celular","Produce β-lactamasa","Es un anaerobio estricto","Vive dentro de macrófagos"]'::jsonb,0,'Sin peptidoglicano, los β-lactámicos no tienen dónde actuar.'),
('farm_abmapa_2','farma','Mapa de antibióticos','¿Cuál es el único antipseudomonas por vía oral?','["Ciprofloxacino","Amoxicilina-clavulánico","Ceftriaxona","Doxiciclina"]'::jsonb,0,'Las demás opciones antipseudomonas son endovenosas.'),
('farm_abmapa_3','farma','Mapa de antibióticos','Paciente de 70 años con meningitis bacteriana. ¿Qué agregas a ceftriaxona + vancomicina?','["Ampicilina","Metronidazol","Gentamicina","Azitromicina"]'::jsonb,0,'Mayores de 50, embarazadas, neonatos e inmunodeprimidos: cubrir Listeria.'),
('farm_abmapa_4','farma','Mapa de antibióticos','Diarrea por C. difficile. ¿Qué vía de vancomicina sirve?','["Oral","Endovenosa","Intramuscular","Inhalada"]'::jsonb,0,'Por vía oral queda en el colon; la EV no llega a la luz intestinal.'),
('farm_abmapa_5','farma','Mapa de antibióticos','¿Qué antibiótico usarías en una infección grave por enterobacteria BLEE?','["Meropenem","Ceftriaxona","Amoxicilina-clavulánico","Cefazolina"]'::jsonb,0,'Las BLEE destruyen las cefalosporinas; los carbapenémicos resisten.'),
('inf_cistitis_0','infec','Cistitis (ITU baja)','Mujer de 26 años con disuria y polaquiuria de 2 días. ¿Qué hallazgo te obliga a pensar en pielonefritis y no en cistitis?','["Disuria muy intensa","Fiebre y puñopercusión positiva","Polaquiuria con urgencia miccional","Nitritos positivos en la tira"]'::jsonb,1,'La fiebre y el dolor lumbar indican compromiso del riñón.'),
('inf_pielo_0','infec','Pielonefritis aguda','Mujer de 30 años con fiebre de 39 °C, escalofríos y dolor lumbar derecho. ¿Qué maniobra del examen apoya el diagnóstico de pielonefritis?','["Puñopercusión lumbar","Signo de Murphy","Signo de Kernig","Signo de Rovsing"]'::jsonb,0,'El golpe en la fosa lumbar duele por la inflamación renal.'),
('inf_nac_0','infec','Neumonía adquirida en la comunidad','Varón de 62 años con fiebre, tos productiva y dolor pleurítico. ¿Qué hallazgo del examen apoya una consolidación y no un derrame?','["Frémito abolido con matidez","Frémito aumentado con matidez","Hipersonoridad con frémito abolido","Murmullo normal con sibilancias"]'::jsonb,1,'El tejido consolidado transmite mejor las vibraciones.'),
('inf_tbc_0','infec','Tuberculosis pulmonar','En el establecimiento de salud, ¿a quién debes pedirle baciloscopía de esputo por ser sintomático respiratorio?','["Fiebre de más de 3 días","Tos de más de 2 semanas","Disnea de esfuerzo reciente","Hemoptisis de un solo episodio"]'::jsonb,1,'Es el criterio para pedir baciloscopía en el Perú.'),
('inf_faringo_0','infec','Faringoamigdalitis estreptocócica','Escolar de 9 años con odinofagia y fiebre. ¿Qué dato te orienta a faringitis viral y no estreptocócica?','["Exudado amigdalino","Tos y rinorrea","Fiebre de 38,5 °C","Adenopatía cervical dolorosa"]'::jsonb,1,'La tos resta puntos en Centor.'),
('inf_otitis_0','infec','Otitis media aguda','Niño de 2 años con fiebre e irritabilidad. En la otoscopía, ¿qué hallazgo es el más específico de otitis media aguda?','["Tímpano eritematoso","Tímpano abombado","Cerumen impactado","Otorrea serosa clara"]'::jsonb,1,'El enrojecimiento solo puede deberse al llanto.'),
('inf_ira_0','infec','Influenza y COVID-19','Adulta de 70 años con diabetes, fiebre, mialgias y tos de 24 horas en temporada de influenza. ¿Qué antiviral indicas?','["Aciclovir","Oseltamivir","Ribavirina","Ganciclovir"]'::jsonb,1,'Mejor en las primeras 48 horas.'),
('inf_eda_0','infec','Enfermedad diarreica aguda','Preescolar con 6 deposiciones líquidas al día, sin sangre y con sed. ¿Cuál es el pilar del tratamiento?','["Antibiótico empírico","Rehidratación oral","Loperamida oral","Ayuno de 24 horas"]'::jsonb,1,'Las sales de rehidratación salvan vidas.'),
('inf_parasit_0','infec','Parasitosis intestinal','Escolar con prurito anal nocturno que despierta al niño; su hermano tiene lo mismo. ¿Qué parásito sospechas?','["Giardia lamblia","Enterobius vermicularis","Ascaris lumbricoides","Entamoeba histolytica"]'::jsonb,1,'La hembra pone los huevos en la región perianal de noche.'),
('inf_meningitis_0','infec','Meningitis bacteriana','Adulto con fiebre, cefalea y rigidez de nuca; LCR turbio con 2 000 neutrófilos/µL. ¿Cómo esperas la glucosa del LCR?','["Elevada","Baja","Normal","Indetectable"]'::jsonb,1,'Las bacterias y los neutrófilos la consumen.'),
('inf_celulitis_0','infec','Celulitis y erisipela','Mujer de 60 años con placa roja, caliente y dolorosa en la pierna, con fiebre. ¿Qué te orienta a erisipela y no a celulitis?','["Bordes difusos y mal definidos","Bordes netos y elevados","Ausencia de fiebre","Vesículas agrupadas"]'::jsonb,1,'Es más superficial.'),
('inf_dengue_0','infec','Dengue','Joven de Satipo con 3 días de fiebre, cefalea retroocular y mialgias. ¿Qué analgésico no debes indicar?','["Paracetamol","Ibuprofeno","Metamizol","Tramadol"]'::jsonb,1,'Los AINE aumentan el riesgo de sangrado.'),
('inf_malaria_0','infec','Malaria (paludismo)','Varón de Iquitos con gota gruesa positiva para P. vivax. ¿Para qué agregas primaquina a la cloroquina?','["Bajar la fiebre más rápido","Eliminar los hipnozoítos","Tratar la anemia hemolítica","Evitar la resistencia a cloroquina"]'::jsonb,1,'Evita las recaídas.'),
('inf_its_0','infec','Infecciones de transmisión sexual','Varón de 24 años con una úlcera genital única de 3 semanas. ¿Qué característica sugiere chancro sifilítico?','["Dolorosa y de fondo sucio","Indolora y de borde duro","Vesicular y agrupada","Múltiple y muy dolorosa"]'::jsonb,1,'Con adenopatía inguinal indolora.'),
('inf_vih_0','infec','Infección por VIH','Paciente con VIH sin tratamiento y candidiasis oral. ¿Qué célula disminuye y explica su inmunodeficiencia?','["Linfocito B","Linfocito T CD4","Neutrófilo","Linfocito T CD8"]'::jsonb,1,'El recuento de CD4 define la inmunosupresión.')
on conflict (id) do update set modulo=excluded.modulo,tema=excluded.tema,enunciado=excluded.enunciado,opciones=excluded.opciones,correcta=excluded.correcta,explicacion=excluded.explicacion;

-- ===== multijugador.sql =====
-- Atlas clínico · multijugador en vivo (salas de 2 a 8 estudiantes)
-- Correr en Supabase → SQL Editor DESPUÉS de esquema.sql y preguntas.sql (usa sus tablas).
-- Seguro de volver a correr.
--
-- Cómo funciona: todos ven la misma pregunta al mismo tiempo. El servidor manda el reloj
-- (la página solo recibe "te quedan N ms"), califica y reparte los puntos: acertar rápido
-- vale más. Al terminar, el XP clasificatorio se reparte según los aciertos y el puesto,
-- solo si jugaron al menos 2 personas. La página consulta el estado cada segundo.

-- ── Tablas (nadie las lee directamente; todo pasa por las funciones) ─────────────
create table if not exists public.salas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  anfitrion uuid references public.perfiles on delete set null,
  modulo text,
  n integer not null default 10 check (n between 5 and 20),
  seg integer not null default 20 check (seg between 10 and 60),
  publica boolean not null default false,
  estado text not null default 'espera' check (estado in ('espera', 'juego', 'fin')),
  preguntas text[],
  ordenes jsonb,
  idx integer not null default 0,
  inicio timestamptz,          -- cuándo se muestra la pregunta actual
  cierre timestamptz,          -- cuándo se cierra (antes si todos respondieron)
  ultimo_ingreso timestamptz not null default now(),
  siguiente uuid,              -- sala de la revancha
  creada timestamptz not null default now(),
  terminada timestamptz
);
create index if not exists salas_publicas on public.salas (publica, estado, creada desc);
alter table public.salas enable row level security;

create table if not exists public.sala_jugadores (
  sala uuid not null references public.salas on delete cascade,
  jugador uuid not null references public.perfiles on delete cascade,
  puntos integer not null default 0,
  aciertos integer not null default 0,
  racha integer not null default 0,
  xp integer not null default 0,
  puesto integer,
  unido timestamptz not null default now(),
  visto timestamptz not null default now(),
  fuera boolean not null default false,
  primary key (sala, jugador)
);
create index if not exists sala_jugadores_jugador on public.sala_jugadores (jugador, unido desc);
alter table public.sala_jugadores enable row level security;

create table if not exists public.sala_respuestas (
  sala uuid not null references public.salas on delete cascade,
  jugador uuid not null,
  idx integer not null,
  opcion integer not null,
  ok boolean not null,
  ms integer not null,
  puntos integer not null,
  creada timestamptz not null default now(),
  primary key (sala, jugador, idx)
);
alter table public.sala_respuestas enable row level security;

-- ── Ayudantes internos ──────────────────────────────────────────────────────────
create or replace function public._sala_codigo() returns text language plpgsql set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text; i int;
begin
  loop
    c := '';
    for i in 1..5 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from salas where codigo = c and estado <> 'fin');
  end loop;
  return c;
end $$;

create or replace function public._sala_activos(p_sala uuid) returns integer language sql stable set search_path = public as $$
  select count(*)::int from sala_jugadores where sala = p_sala and not fuera and visto > now() - interval '15 seconds';
$$;

-- arranca la partida: elige las preguntas y baraja las opciones
create or replace function public._sala_empezar(p_sala uuid) returns void language plpgsql set search_path = public as $$
declare s salas; v_ids text[]; v_ord jsonb := '[]'::jsonb; v_id text; v_n int;
begin
  select * into s from salas where id = p_sala for update;
  if s.estado <> 'espera' then return; end if;
  select array_agg(id) into v_ids from (select id from preguntas
    where (s.modulo is null or modulo = s.modulo) order by random() * (case when s.modulo is null and modulo = 'img' then 3 else 1 end) limit s.n) t;
  if v_ids is null then raise exception 'No hay preguntas para ese módulo'; end if;
  foreach v_id in array v_ids loop
    select jsonb_array_length(opciones) into v_n from preguntas where id = v_id;
    v_ord := v_ord || jsonb_build_array((select jsonb_agg(i order by random()) from generate_series(0, v_n - 1) i));
  end loop;
  -- 4 s de cuenta regresiva antes de la primera pregunta
  update salas set estado = 'juego', preguntas = v_ids, ordenes = v_ord, n = array_length(v_ids, 1), idx = 0,
    inicio = now() + interval '4 seconds', cierre = now() + interval '4 seconds' + make_interval(secs => s.seg)
    where id = p_sala;
  update sala_jugadores set fuera = true where sala = p_sala and visto < now() - interval '15 seconds';
end $$;

-- cierra la partida y reparte el XP clasificatorio
create or replace function public._sala_terminar(p_sala uuid) returns void language plpgsql set search_path = public as $$
declare s salas; v_jug int; r record; v_xp int; v_hora int;
begin
  select * into s from salas where id = p_sala for update;
  if s.estado = 'fin' then return; end if;
  update salas set estado = 'fin', terminada = now() where id = p_sala;
  -- puesto por puntos (empates comparten puesto)
  update sala_jugadores j set puesto = t.p from (
    select jugador, rank() over (order by puntos desc) p from sala_jugadores where sala = p_sala) t
    where j.sala = p_sala and j.jugador = t.jugador;
  -- jugaron de verdad: respondieron al menos 1 pregunta
  select count(distinct jugador) into v_jug from sala_respuestas where sala = p_sala;
  if v_jug < 2 then return; end if;  -- solo: práctica, sin XP
  for r in select j.* from sala_jugadores j where j.sala = p_sala
           and exists (select 1 from sala_respuestas x where x.sala = p_sala and x.jugador = j.jugador) loop
    -- el bono por puesto exige al menos 1 acierto (nadie gana XP por quedar 2.º sin acertar)
    v_xp := 4 * r.aciertos + case when r.aciertos = 0 then 0 when r.puesto = 1 then 25 when r.puesto = 2 then 12 when r.puesto = 3 then 6 else 0 end;
    -- freno a la granja de XP: más de 12 salas con XP en una hora → sin XP y bandera (no bloquea)
    select count(*) into v_hora from sala_jugadores j join salas x on x.id = j.sala
      where j.jugador = r.jugador and j.xp > 0 and x.terminada > now() - interval '1 hour';
    if v_hora >= 12 then
      insert into banderas (jugador, motivo, detalle) values (r.jugador, 'muchas_salas', jsonb_build_object('por_hora', v_hora, 'sala', p_sala));
      v_xp := 0;
    end if;
    update sala_jugadores set xp = v_xp where sala = p_sala and jugador = r.jugador;
    update perfiles set xp = xp + v_xp, partidas = partidas + 1, activo = now() where id = r.jugador;
  end loop;
end $$;

-- avanza el reloj de la sala (lo llama cualquiera que consulte el estado)
create or replace function public._sala_avanzar(p_sala uuid) returns void language plpgsql set search_path = public as $$
declare s salas; v_guard int := 0;
begin
  select * into s from salas where id = p_sala for update;
  if s.estado = 'espera' then
    -- las salas públicas arrancan solas: 2 o más jugadores y 12 s sin que entre nadie (o 8 jugadores)
    if s.publica and _sala_activos(p_sala) >= 2
       and (now() > s.ultimo_ingreso + interval '12 seconds' or _sala_activos(p_sala) >= 8) then
      perform _sala_empezar(p_sala);
    end if;
    -- sala abandonada
    if _sala_activos(p_sala) = 0 and now() > s.ultimo_ingreso + interval '2 minutes' then
      update salas set estado = 'fin', terminada = now() where id = p_sala;
    end if;
    return;
  end if;
  while s.estado = 'juego' and now() >= s.cierre + interval '5 seconds' and v_guard < 30 loop
    v_guard := v_guard + 1;
    if s.idx + 1 >= s.n then perform _sala_terminar(p_sala); return; end if;
    update salas set idx = idx + 1, inicio = s.cierre + interval '5 seconds',
      cierre = s.cierre + interval '5 seconds' + make_interval(secs => seg) where id = p_sala
      returning * into s;
  end loop;
  -- si todos se fueron a mitad de partida, se cierra
  if s.estado = 'juego' and _sala_activos(p_sala) = 0 and now() > s.cierre then perform _sala_terminar(p_sala); end if;
end $$;

-- ── Funciones públicas ─────────────────────────────────────────────────────────
create or replace function public.crear_sala(p_modulo text default null, p_n integer default 10, p_seg integer default 20, p_publica boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_c text;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if not exists (select 1 from perfiles where id = auth.uid()) then raise exception 'Crea tu perfil primero'; end if;
  if p_modulo is not null and p_modulo not in ('fisio', 'farma', 'infec') then raise exception 'Módulo no válido'; end if;
  -- deja la sala de espera en la que estuviera
  update sala_jugadores j set fuera = true from salas s where s.id = j.sala and j.jugador = auth.uid() and s.estado = 'espera';
  v_c := _sala_codigo();
  insert into salas (codigo, anfitrion, modulo, n, seg, publica)
    values (v_c, auth.uid(), p_modulo, greatest(5, least(coalesce(p_n, 10), 20)), greatest(10, least(coalesce(p_seg, 20), 60)), coalesce(p_publica, false))
    returning id into v_id;
  insert into sala_jugadores (sala, jugador) values (v_id, auth.uid());
  return jsonb_build_object('sala', v_id, 'codigo', v_c);
end $$;

create or replace function public.unirse_sala(p_codigo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s salas;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if not exists (select 1 from perfiles where id = auth.uid()) then raise exception 'Crea tu perfil primero'; end if;
  select * into s from salas where codigo = upper(btrim(p_codigo)) order by creada desc limit 1 for update;
  if s.id is null then raise exception 'No existe una sala con ese código'; end if;
  if exists (select 1 from sala_jugadores where sala = s.id and jugador = auth.uid()) then
    update sala_jugadores set fuera = false, visto = now() where sala = s.id and jugador = auth.uid();
    return jsonb_build_object('sala', s.id, 'codigo', s.codigo);
  end if;
  if s.estado <> 'espera' then raise exception 'Esa partida ya empezó'; end if;
  if _sala_activos(s.id) >= 8 then raise exception 'La sala está llena (8 jugadores)'; end if;
  update sala_jugadores j set fuera = true from salas x where x.id = j.sala and j.jugador = auth.uid() and x.estado = 'espera';
  insert into sala_jugadores (sala, jugador) values (s.id, auth.uid());
  update salas set ultimo_ingreso = now() where id = s.id;
  return jsonb_build_object('sala', s.id, 'codigo', s.codigo);
end $$;

-- busca una sala pública esperando con el mismo módulo; si no hay, crea una
create or replace function public.emparejar(p_modulo text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select s.id into v_id from salas s
    where s.publica and s.estado = 'espera' and s.modulo is not distinct from p_modulo
      and s.creada > now() - interval '10 minutes' and _sala_activos(s.id) between 1 and 7
      and not exists (select 1 from sala_jugadores j where j.sala = s.id and j.jugador = auth.uid() and not j.fuera)
    order by s.creada limit 1;
  if v_id is null then return crear_sala(p_modulo, 10, 20, true) || jsonb_build_object('nueva', true); end if;
  return unirse_sala((select codigo from salas where id = v_id));
end $$;

create or replace function public.empezar_sala(p_sala uuid)
returns void language plpgsql security definer set search_path = public as $$
declare s salas;
begin
  select * into s from salas where id = p_sala;
  if s.id is null then raise exception 'Sala no encontrada'; end if;
  if s.anfitrion is distinct from auth.uid() then raise exception 'Solo el anfitrión puede empezar'; end if;
  perform _sala_empezar(p_sala);
end $$;

create or replace function public.salir_sala(p_sala uuid)
returns void language plpgsql security definer set search_path = public as $$
declare s salas; v_nuevo uuid;
begin
  update sala_jugadores set fuera = true where sala = p_sala and jugador = auth.uid();
  select * into s from salas where id = p_sala for update;
  if s.anfitrion = auth.uid() then
    select jugador into v_nuevo from sala_jugadores where sala = p_sala and not fuera and jugador <> auth.uid() order by unido limit 1;
    update salas set anfitrion = v_nuevo where id = p_sala;
  end if;
end $$;

create or replace function public.responder_sala(p_sala uuid, p_opcion integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s salas; j sala_jugadores; q preguntas; v_ord jsonb; v_ms int; v_ok boolean; v_pts int := 0; v_resp int;
begin
  perform _sala_avanzar(p_sala);
  select * into s from salas where id = p_sala for update;
  select * into j from sala_jugadores where sala = p_sala and jugador = auth.uid() for update;
  if j.jugador is null then raise exception 'No estás en esta sala'; end if;
  if s.estado <> 'juego' or now() < s.inicio then raise exception 'Todavía no hay pregunta'; end if;
  if now() >= s.cierre then raise exception 'Se acabó el tiempo'; end if;
  if exists (select 1 from sala_respuestas where sala = p_sala and jugador = auth.uid() and idx = s.idx) then raise exception 'Ya respondiste'; end if;
  v_ord := s.ordenes -> s.idx;
  if p_opcion < 0 or p_opcion >= jsonb_array_length(v_ord) then raise exception 'Opción no válida'; end if;
  select * into q from preguntas where id = s.preguntas[s.idx + 1];
  v_ms := (extract(epoch from (clock_timestamp() - s.inicio)) * 1000)::int;
  v_ok := (v_ord ->> p_opcion)::int = q.correcta;
  if v_ms < 1500 then
    insert into banderas (jugador, motivo, detalle) values (auth.uid(), 'sala_rapida', jsonb_build_object('ms', v_ms, 'pregunta', q.id));
  elsif v_ok then
    -- acertar vale 600; lo rápido suma hasta 400 más; la racha +50 por acierto seguido (hasta +200)
    v_pts := 600 + round(400 * greatest(0, 1 - v_ms::numeric / (s.seg * 1000)))::int + 50 * least(j.racha, 4);
  end if;
  insert into sala_respuestas (sala, jugador, idx, opcion, ok, ms, puntos) values (p_sala, auth.uid(), s.idx, p_opcion, v_ok, v_ms, v_pts);
  update sala_jugadores set puntos = puntos + v_pts, aciertos = aciertos + v_ok::int,
    racha = case when v_ok then racha + 1 else 0 end, visto = now(), fuera = false
    where sala = p_sala and jugador = auth.uid();
  update perfiles set respondidas = respondidas + 1, aciertos = aciertos + v_ok::int,
    racha_max = greatest(racha_max, case when v_ok then j.racha + 1 else 0 end), activo = now() where id = auth.uid();
  -- si ya respondieron todos los que siguen conectados, se revela antes
  select count(*) into v_resp from sala_respuestas where sala = p_sala and idx = s.idx;
  if v_resp >= _sala_activos(p_sala) then update salas set cierre = least(cierre, now()) where id = p_sala; end if;
  return jsonb_build_object('ok', true);
end $$;

-- todo lo que la página necesita para dibujar la sala (y marca al jugador como conectado)
-- estado_sala: lo consulta cada jugador ~1 vez por segundo, así que manda lo mínimo.
--   p_tengo = índice de la pregunta que la página ya tiene (no se reenvía el texto)
--   p_rev   = índice de la pregunta cuya explicación ya tiene (no se reenvía)
--   los datos de cada jugador van solo cuando sirven en esa fase; se omiten los vacíos
drop function if exists public.estado_sala(uuid);
create or replace function public.estado_sala(p_sala uuid, p_tengo integer default -1, p_rev integer default -1)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s salas; q preguntas; v_ord jsonb; v_fase text; v_rest int; v_mia sala_respuestas; v_out jsonb; v_buena int; v_soy boolean;
begin
  update sala_jugadores set visto = now() where sala = p_sala and jugador = auth.uid() and not fuera
    returning true into v_soy;
  perform _sala_avanzar(p_sala);
  select * into s from salas where id = p_sala;
  if s.id is null then raise exception 'Sala no encontrada'; end if;
  if s.estado = 'espera' then v_fase := 'espera';
  elsif s.estado = 'fin' then v_fase := 'fin';
  elsif now() < s.inicio then v_fase := 'cuenta'; v_rest := (extract(epoch from s.inicio - now()) * 1000)::int;
  elsif now() < s.cierre then v_fase := 'pregunta'; v_rest := (extract(epoch from s.cierre - now()) * 1000)::int;
  else v_fase := 'revelar'; v_rest := (extract(epoch from s.cierre + interval '5 seconds' - now()) * 1000)::int;
  end if;
  v_out := jsonb_build_object('fase', v_fase, 'idx', s.idx, 'restante_ms', v_rest,
    'siguiente', (select codigo from salas where id = s.siguiente),
    'auto_ms', case when s.estado = 'espera' and s.publica and _sala_activos(s.id) >= 2
      then greatest(0, (extract(epoch from s.ultimo_ingreso + interval '12 seconds' - now()) * 1000)::int) end,
    'jugadores', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'usuario', p.usuario, 'xp_total', p.xp,
        'puntos', case when v_fase <> 'espera' then j.puntos end,
        'aciertos', case when v_fase = 'fin' then j.aciertos end,
        'xp', case when v_fase = 'fin' then j.xp end,
        'puesto', case when v_fase = 'fin' then j.puesto end,
        'yo', nullif(j.jugador = auth.uid(), false), 'anfitrion', nullif(j.jugador = s.anfitrion, false),
        'activo', (not j.fuera and j.visto > now() - interval '15 seconds'),
        'respondio', case when v_fase = 'pregunta' then nullif(exists (select 1 from sala_respuestas x where x.sala = s.id and x.jugador = j.jugador and x.idx = s.idx), false) end,
        'ok', case when v_fase = 'revelar' then (select x.ok from sala_respuestas x where x.sala = s.id and x.jugador = j.jugador and x.idx = s.idx) end,
        'gano', case when v_fase = 'revelar' then (select nullif(x.puntos, 0) from sala_respuestas x where x.sala = s.id and x.jugador = j.jugador and x.idx = s.idx) end
      )) order by j.puntos desc, j.unido), '[]'::jsonb)
      from sala_jugadores j join perfiles p on p.id = j.jugador
      where j.sala = s.id and (not j.fuera or s.estado <> 'espera')));
  -- datos fijos de la sala: solo en la primera consulta (p_tengo = -1) o mientras se espera
  if p_tengo = -1 or v_fase = 'espera' then
    v_out := v_out || jsonb_build_object('id', s.id, 'codigo', s.codigo, 'modulo', s.modulo, 'n', s.n, 'seg', s.seg,
      'publica', s.publica, 'dentro', coalesce(v_soy, false), 'anfitrion', s.anfitrion = auth.uid());
  end if;
  if v_fase in ('pregunta', 'revelar') then
    select * into v_mia from sala_respuestas where sala = s.id and jugador = auth.uid() and idx = s.idx;
    v_ord := s.ordenes -> s.idx;
    if v_mia.jugador is not null then v_out := v_out || jsonb_build_object('mia', jsonb_build_object('opcion', v_mia.opcion, 'puntos', v_mia.puntos)); end if;
    if p_tengo is distinct from s.idx or (v_fase = 'revelar' and p_rev is distinct from s.idx) then
      select * into q from preguntas where id = s.preguntas[s.idx + 1];
    end if;
    if p_tengo is distinct from s.idx then
      v_out := v_out || jsonb_build_object('pregunta', jsonb_build_object('tema', q.tema, 'enunciado', q.enunciado,
        'opciones', (select jsonb_agg(q.opciones -> (o::int) order by k) from jsonb_array_elements_text(v_ord) with ordinality e(o, k))));
    end if;
    if v_fase = 'revelar' then
      if p_rev is distinct from s.idx then
        select (k - 1)::int into v_buena from jsonb_array_elements_text(v_ord) with ordinality e(o, k) where o::int = q.correcta;
        v_out := v_out || jsonb_build_object('correcta', v_buena, 'explicacion', q.explicacion,
          'conteo', (select coalesce(jsonb_object_agg(opcion, c), '{}'::jsonb) from (select opcion, count(*) c from sala_respuestas where sala = s.id and idx = s.idx group by opcion) t));
      end if;
      v_out := v_out || jsonb_build_object('mia_ok', v_mia.ok);
    end if;
  end if;
  return jsonb_strip_nulls(v_out);
end $$;

-- revancha: nueva sala con lo mismo; los demás ven el botón para unirse
create or replace function public.revancha(p_sala uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s salas; r jsonb;
begin
  select * into s from salas where id = p_sala for update;
  if s.id is null or s.estado <> 'fin' then raise exception 'La partida no ha terminado'; end if;
  if not exists (select 1 from sala_jugadores where sala = p_sala and jugador = auth.uid()) then raise exception 'No estabas en esta sala'; end if;
  if s.siguiente is not null then return unirse_sala((select codigo from salas where id = s.siguiente)); end if;
  r := crear_sala(s.modulo, s.n, s.seg, false);
  update salas set siguiente = (r ->> 'sala')::uuid where id = p_sala;
  return r;
end $$;

-- salas públicas esperando jugadores (para la lista "Únete a una partida")
create or replace function public.salas_abiertas()
returns table (codigo text, modulo text, jugadores integer, anfitrion text)
language sql stable security definer set search_path = public as $$
  select s.codigo, s.modulo, _sala_activos(s.id), p.usuario from salas s left join perfiles p on p.id = s.anfitrion
  where s.publica and s.estado = 'espera' and s.creada > now() - interval '10 minutes' and _sala_activos(s.id) between 1 and 7
  order by s.creada desc limit 20;
$$;

revoke all on function public._sala_codigo(), public._sala_activos(uuid), public._sala_empezar(uuid), public._sala_terminar(uuid),
  public._sala_avanzar(uuid) from anon, authenticated, public;
revoke all on function public.crear_sala(text, integer, integer, boolean), public.unirse_sala(text), public.emparejar(text),
  public.empezar_sala(uuid), public.salir_sala(uuid), public.responder_sala(uuid, integer), public.estado_sala(uuid, integer, integer),
  public.revancha(uuid), public.salas_abiertas() from anon, public;
grant execute on function public.crear_sala(text, integer, integer, boolean), public.unirse_sala(text), public.emparejar(text),
  public.empezar_sala(uuid), public.salir_sala(uuid), public.responder_sala(uuid, integer), public.estado_sala(uuid, integer, integer),
  public.revancha(uuid), public.salas_abiertas() to authenticated;


-- ===== xp_unico.sql =====
-- Atlas clínico · un solo XP (navegador + clasificatoria)
-- Correr después de esquema.sql, preguntas.sql y multijugador.sql. Se puede volver a correr.
--
-- Con sesión iniciada, el XP que se gana estudiando en cualquier módulo (Fisiopatología,
-- Semiología, Imágenes, ECOE…) se suma al mismo XP del servidor que usa la Clasificatoria.
-- El navegador no puede escribir el XP: solo pide sumarlo, y el servidor pone topes:
--   · máximo 40 XP por envío y un envío cada 2 s;
--   · máximo 400 XP de estudio por hora (lo que pase de eso no se suma y queda anotado);
--   · al entrar por primera vez se trae el XP que ya había en el navegador, hasta 5000
--     (si había más, se anota en "banderas" para revisarlo).

alter table public.perfiles add column if not exists xp_importado boolean not null default false;

create table if not exists public.xp_estudio (
  id bigserial primary key,
  jugador uuid not null references public.perfiles on delete cascade,
  cantidad integer not null,
  fuente text,
  creada timestamptz not null default now()
);
create index if not exists xp_estudio_jugador on public.xp_estudio (jugador, creada desc);
alter table public.xp_estudio enable row level security;

-- Trae una sola vez el XP que ya tenía el navegador
create or replace function public.importar_xp_local(p_xp integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p perfiles; v_n int;
begin
  select * into p from perfiles where id = auth.uid() for update;
  if p.id is null then raise exception 'Crea tu perfil primero'; end if;
  if p.xp_importado then return jsonb_build_object('xp', p.xp, 'importado', 0); end if;
  v_n := greatest(0, least(coalesce(p_xp, 0), 5000));
  if coalesce(p_xp, 0) > 5000 then
    insert into banderas (jugador, motivo, detalle) values (auth.uid(), 'importe_grande', jsonb_build_object('xp_local', p_xp));
  end if;
  update perfiles set xp = xp + v_n, xp_importado = true, activo = now() where id = auth.uid();
  if v_n > 0 then insert into xp_estudio (jugador, cantidad, fuente) values (auth.uid(), v_n, 'importe'); end if;
  return jsonb_build_object('xp', p.xp + v_n, 'importado', v_n);
end $$;

-- Suma el XP ganado estudiando
create or replace function public.sumar_xp_estudio(p_n integer, p_fuente text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p perfiles; v_n int; v_hora int; v_ult timestamptz; v_libre int;
begin
  select * into p from perfiles where id = auth.uid() for update;
  if p.id is null then raise exception 'Crea tu perfil primero'; end if;
  v_n := greatest(0, least(coalesce(p_n, 0), 40));
  select max(creada) into v_ult from xp_estudio where jugador = auth.uid() and fuente is distinct from 'importe';
  if v_ult is not null and v_ult > now() - interval '2 seconds' then
    return jsonb_build_object('xp', p.xp, 'sumado', 0, 'espera', true);
  end if;
  select coalesce(sum(cantidad), 0) into v_hora from xp_estudio
    where jugador = auth.uid() and fuente is distinct from 'importe' and creada > now() - interval '1 hour';
  v_libre := greatest(0, 400 - v_hora);
  if v_n > v_libre then
    insert into banderas (jugador, motivo, detalle) values (auth.uid(), 'xp_estudio_tope', jsonb_build_object('pedido', p_n, 'hora', v_hora));
    v_n := v_libre;
  end if;
  if v_n > 0 then
    update perfiles set xp = xp + v_n, activo = now() where id = auth.uid();
    insert into xp_estudio (jugador, cantidad, fuente) values (auth.uid(), v_n, left(p_fuente, 40));
  end if;
  return jsonb_build_object('xp', p.xp + v_n, 'sumado', v_n);
end $$;

revoke all on function public.importar_xp_local(integer), public.sumar_xp_estudio(integer, text) from anon, public;
grant execute on function public.importar_xp_local(integer), public.sumar_xp_estudio(integer, text) to authenticated;


-- ===== imagenes_funciones.sql =====
-- Preguntas con imagen (módulo img). Correr una vez, antes de preguntas_img.sql.
alter table public.preguntas add column if not exists imagen text;

create or replace function public.pregunta_actual(p_partida uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g partidas; q preguntas; v_ord jsonb;
begin
  select * into g from partidas where id = p_partida and jugador = auth.uid();
  if g.id is null then raise exception 'Partida no encontrada'; end if;
  if g.terminada or g.idx >= array_length(g.preguntas, 1) then
    return jsonb_build_object('fin', true, 'aciertos', g.aciertos, 'xp', g.xp, 'total', array_length(g.preguntas, 1));
  end if;
  select * into q from preguntas where id = g.preguntas[g.idx + 1];
  v_ord := g.ordenes -> g.idx;
  if g.servida is null then update partidas set servida = now() where id = g.id; end if;
  return jsonb_build_object('n', g.idx + 1, 'total', array_length(g.preguntas, 1), 'tema', q.tema, 'modulo', q.modulo,
    'enunciado', q.enunciado, 'imagen', q.imagen,
    'opciones', (select jsonb_agg(q.opciones -> (o::int) order by k) from jsonb_array_elements_text(v_ord) with ordinality e(o, k)),
    'racha', g.racha, 'aciertos', g.aciertos, 'xp', g.xp);
end $$;

create or replace function public.crear_sala(p_modulo text default null, p_n integer default 10, p_seg integer default 20, p_publica boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_c text;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if not exists (select 1 from perfiles where id = auth.uid()) then raise exception 'Crea tu perfil primero'; end if;
  if p_modulo is not null and p_modulo not in ('fisio', 'farma', 'infec', 'img') then raise exception 'Módulo no válido'; end if;
  -- deja la sala de espera en la que estuviera
  update sala_jugadores j set fuera = true from salas s where s.id = j.sala and j.jugador = auth.uid() and s.estado = 'espera';
  v_c := _sala_codigo();
  insert into salas (codigo, anfitrion, modulo, n, seg, publica)
    values (v_c, auth.uid(), p_modulo, greatest(5, least(coalesce(p_n, 10), 20)), greatest(10, least(coalesce(p_seg, 20), 60)), coalesce(p_publica, false))
    returning id into v_id;
  insert into sala_jugadores (sala, jugador) values (v_id, auth.uid());
  return jsonb_build_object('sala', v_id, 'codigo', v_c);
end $$;

create or replace function public.estado_sala(p_sala uuid, p_tengo integer default -1, p_rev integer default -1)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s salas; q preguntas; v_ord jsonb; v_fase text; v_rest int; v_mia sala_respuestas; v_out jsonb; v_buena int; v_soy boolean;
begin
  update sala_jugadores set visto = now() where sala = p_sala and jugador = auth.uid() and not fuera
    returning true into v_soy;
  perform _sala_avanzar(p_sala);
  select * into s from salas where id = p_sala;
  if s.id is null then raise exception 'Sala no encontrada'; end if;
  if s.estado = 'espera' then v_fase := 'espera';
  elsif s.estado = 'fin' then v_fase := 'fin';
  elsif now() < s.inicio then v_fase := 'cuenta'; v_rest := (extract(epoch from s.inicio - now()) * 1000)::int;
  elsif now() < s.cierre then v_fase := 'pregunta'; v_rest := (extract(epoch from s.cierre - now()) * 1000)::int;
  else v_fase := 'revelar'; v_rest := (extract(epoch from s.cierre + interval '5 seconds' - now()) * 1000)::int;
  end if;
  v_out := jsonb_build_object('fase', v_fase, 'idx', s.idx, 'restante_ms', v_rest,
    'siguiente', (select codigo from salas where id = s.siguiente),
    'auto_ms', case when s.estado = 'espera' and s.publica and _sala_activos(s.id) >= 2
      then greatest(0, (extract(epoch from s.ultimo_ingreso + interval '12 seconds' - now()) * 1000)::int) end,
    'jugadores', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'usuario', p.usuario, 'xp_total', p.xp,
        'puntos', case when v_fase <> 'espera' then j.puntos end,
        'aciertos', case when v_fase = 'fin' then j.aciertos end,
        'xp', case when v_fase = 'fin' then j.xp end,
        'puesto', case when v_fase = 'fin' then j.puesto end,
        'yo', nullif(j.jugador = auth.uid(), false), 'anfitrion', nullif(j.jugador = s.anfitrion, false),
        'activo', (not j.fuera and j.visto > now() - interval '15 seconds'),
        'respondio', case when v_fase = 'pregunta' then nullif(exists (select 1 from sala_respuestas x where x.sala = s.id and x.jugador = j.jugador and x.idx = s.idx), false) end,
        'ok', case when v_fase = 'revelar' then (select x.ok from sala_respuestas x where x.sala = s.id and x.jugador = j.jugador and x.idx = s.idx) end,
        'gano', case when v_fase = 'revelar' then (select nullif(x.puntos, 0) from sala_respuestas x where x.sala = s.id and x.jugador = j.jugador and x.idx = s.idx) end
      )) order by j.puntos desc, j.unido), '[]'::jsonb)
      from sala_jugadores j join perfiles p on p.id = j.jugador
      where j.sala = s.id and (not j.fuera or s.estado <> 'espera')));
  -- datos fijos de la sala: solo en la primera consulta (p_tengo = -1) o mientras se espera
  if p_tengo = -1 or v_fase = 'espera' then
    v_out := v_out || jsonb_build_object('id', s.id, 'codigo', s.codigo, 'modulo', s.modulo, 'n', s.n, 'seg', s.seg,
      'publica', s.publica, 'dentro', coalesce(v_soy, false), 'anfitrion', s.anfitrion = auth.uid());
  end if;
  if v_fase in ('pregunta', 'revelar') then
    select * into v_mia from sala_respuestas where sala = s.id and jugador = auth.uid() and idx = s.idx;
    v_ord := s.ordenes -> s.idx;
    if v_mia.jugador is not null then v_out := v_out || jsonb_build_object('mia', jsonb_build_object('opcion', v_mia.opcion, 'puntos', v_mia.puntos)); end if;
    if p_tengo is distinct from s.idx or (v_fase = 'revelar' and p_rev is distinct from s.idx) then
      select * into q from preguntas where id = s.preguntas[s.idx + 1];
    end if;
    if p_tengo is distinct from s.idx then
      v_out := v_out || jsonb_build_object('pregunta', jsonb_build_object('tema', q.tema, 'enunciado', q.enunciado, 'imagen', q.imagen,
        'opciones', (select jsonb_agg(q.opciones -> (o::int) order by k) from jsonb_array_elements_text(v_ord) with ordinality e(o, k))));
    end if;
    if v_fase = 'revelar' then
      if p_rev is distinct from s.idx then
        select (k - 1)::int into v_buena from jsonb_array_elements_text(v_ord) with ordinality e(o, k) where o::int = q.correcta;
        v_out := v_out || jsonb_build_object('correcta', v_buena, 'explicacion', q.explicacion,
          'conteo', (select coalesce(jsonb_object_agg(opcion, c), '{}'::jsonb) from (select opcion, count(*) c from sala_respuestas where sala = s.id and idx = s.idx group by opcion) t));
      end if;
      v_out := v_out || jsonb_build_object('mia_ok', v_mia.ok);
    end if;
  end if;
  return jsonb_strip_nulls(v_out);
end $$;

-- ===== preguntas_img.sql =====
-- Preguntas con imagen de la Clasificatoria (generado por scripts/construir_preguntas_img.py; no editar a mano)
-- 326 preguntas con imagen, repartidas en sus materias (fisio, infec). Correr después de imagenes_funciones.sql.
insert into public.preguntas (id,modulo,tema,enunciado,opciones,correcta,explicacion,imagen) values
('img_derrame','fisio','Radiografía','¿Qué muestra esta imagen?','["Derrame pleural", "Neumotórax espontáneo", "Corazón \"en garrafa\"", "Aspergiloma"]'::jsonb,0,'Opacidad homogénea que ocupa la mitad inferior del hemitórax derecho, con un borde superior cóncavo que sube hacia la pared lateral (menisco). Borra el hemidiafragma y el seno costofrénico derechos.','img/cq/a8f66d9fcde8.jpg'),
('img_atelectasia','fisio','Radiografía','¿Qué muestra esta imagen?','["Atelectasia del lóbulo medio", "Atelectasia del lóbulo superior derecho", "Hiperinsuflación unilateral", "Fibrosis pulmonar"]'::jsonb,0,'En la PA hay una opacidad junto al corazón, del lado derecho, que borra el borde cardíaco derecho (signo de la silueta: la lesión está en contacto con la aurícula derecha, es decir, en el lóbulo medio). En la lateral se ve una banda triangular que va del hilio hacia delante y abajo. El patrón es compatible con…','img/cq/ff46e69b31a9.jpg'),
('img_covid','infec','Radiografía','¿Qué muestra esta imagen?','["Neumonía bilateral (COVID-19)", "Neumotórax bilateral", "Derrame pleural", "Adenopatías hiliares"]'::jsonb,0,'Radiografía portátil (AP) de un paciente con COVID-19: opacidades en vidrio esmerilado y consolidaciones en ambos pulmones, de predominio periférico y basal. La colección es de pacientes con COVID-19 confirmado.','img/cq/36604e40de2d.jpg'),
('img_cardio','fisio','Radiografía','¿Qué muestra esta imagen?','["Cardiomegalia con DAI", "Hiperinsuflación unilateral", "Absceso pulmonar", "Edema pulmonar"]'::jsonb,0,'Silueta cardíaca aumentada: el índice cardiotorácico medido sobre la PA es de aproximadamente 0,57. Tiene un desfibrilador automático implantable (DAI) con el generador en la región pectoral izquierda y electrodos que llegan al ventrículo derecho.','img/cq/fbc77f7da846.jpg'),
('img_rx_consolidacion_lsd','infec','Radiografía','¿Qué muestra esta imagen?','["Consolidación del lóbulo superior derecho", "Mieloma múltiple: cráneo en \"sal y pimienta\"", "Atelectasia del lóbulo superior derecho", "Hernia diafragmática congénita"]'::jsonb,0,'Opacidad blanca y homogénea en el campo superior derecho que borra los vasos: el aire de los alvéolos fue reemplazado por líquido o células (consolidación). La causa más frecuente es la neumonía bacteriana; en este paciente fue una neumonía eosinofílica por un fármaco, por eso la imagen sola no basta: se junta con la…','img/cq/b892a3ff3512.jpg'),
('img_rx_atelectasia_lsd','fisio','Radiografía','¿Qué muestra esta imagen?','["Atelectasia del lóbulo superior derecho", "Consolidación del lóbulo superior derecho", "Mieloma múltiple: cráneo en \"sal y pimienta\"", "Neumoperitoneo por perforación"]'::jsonb,0,'El lóbulo superior derecho se colapsó: se ve una opacidad en el vértice derecho y la tráquea está jalada hacia ese lado. A diferencia del derrame o de una masa, la atelectasia atrae las estructuras (tráquea, cisura, hilio, diafragma) porque el pulmón pierde volumen.','img/cq/e64f3fa01759.jpg'),
('img_rx_crup','fisio','Radiografía','¿Qué muestra esta imagen?','["Signo del campanario", "Neumonía bilateral (COVID-19)", "Neumotórax espontáneo", "Tuberculosis con cavitación"]'::jsonb,0,'La tráquea, que debería tener paredes paralelas debajo de las cuerdas vocales, se afina hacia arriba como la punta de un campanario (flecha). Es el edema subglótico del crup (laringotraqueítis), casi siempre viral, en niños de 6 meses a 3 años.','img/cq/4890f4ea6e5e.jpg'),
('img_rx_epiglotitis','fisio','Radiografía','¿Qué muestra esta imagen?','["Signo del pulgar", "Nódulos pulmonares múltiples", "Atelectasia del lóbulo medio", "Neumotórax espontáneo"]'::jsonb,0,'En la placa lateral del cuello la epiglotis, que debería ser fina como un dedo meñique, está gruesa y redondeada como un pulgar (flecha): epiglotitis. Es una urgencia de la vía aérea.','img/cq/df9c5403237b.jpg'),
('img_rx_masa_apical','fisio','Radiografía','¿Qué muestra esta imagen?','["Masa del vértice pulmonar", "Edema pulmonar cardiogénico", "Cardiomegalia con DAI", "Neumotórax bilateral"]'::jsonb,0,'Masa mal definida en el vértice derecho que empuja la tráquea al lado contrario. Un tumor en el surco superior (tumor de Pancoast) invade el plexo braquial, la cadena simpática y las costillas; en este paciente se presentó con escápula alada.','img/cq/fd500cbf7095.jpg'),
('img_rx_hiperinsuflacion_cuerpo','fisio','Radiografía','¿Qué muestra esta imagen?','["Hiperinsuflación unilateral", "Hernia diafragmática congénita", "Atelectasia del lóbulo medio", "Neumonía bilateral (COVID-19)"]'::jsonb,0,'El pulmón izquierdo se ve más negro y grande que el derecho, con el mediastino corrido a la derecha. Un objeto en el bronquio funciona como válvula: deja entrar aire pero no salir (atrapamiento aéreo). Es el cuadro típico de la aspiración de un cuerpo extraño en el niño pequeño.','img/cq/cb2ad8980f13.jpg'),
('img_rx_ic_congestion','fisio','Radiografía','¿Qué muestra esta imagen?','["Cardiomegalia con congestión", "Adenopatías hiliares", "Enfisema subcutáneo", "Neumotórax bilateral"]'::jsonb,0,'La silueta del corazón ocupa más de la mitad del ancho del tórax (la línea mide el diámetro cardiaco) y los vasos de los vértices están más marcados que los de las bases: redistribución del flujo, primer grado del edema pulmonar en la insuficiencia cardiaca.','img/cq/647901a77cbc.jpg'),
('img_ntx_tension','fisio','Radiografía','¿Qué muestra esta imagen?','["Neumotórax a tensión", "Edema pulmonar cardiogénico", "Hernia diafragmática congénita", "Masa pulmonar bien delimitada"]'::jsonb,0,'Hemitórax izquierdo muy oscuro, sin trama pulmonar, con el pulmón colapsado hacia el hilio. La cánula de traqueostomía y el mediastino se desplazan hacia la derecha: el aire a presión empuja todo hacia el lado sano.','img/cq/e776d5acb7fb.jpg'),
('img_ntx_bilateral','fisio','Radiografía','¿Qué muestra esta imagen?','["Neumotórax bilateral", "Fibrosis pulmonar", "Tuberculosis miliar", "Dextrocardia"]'::jsonb,0,'Aire pleural en ambos hemitórax (flechas rojas), mayor en el derecho, tras colocar una válvula endobronquial. Se ven los catéteres de la descompresión. Los vértices y las bases laterales no muestran trama vascular.','img/cq/e2d6517b4378.jpg'),
('img_tb_cavitaria','infec','Radiografía','¿Qué muestra esta imagen?','["Tuberculosis con cavitación", "Neumonía bilateral (COVID-19)", "Neumotórax derecho", "Enfisema subcutáneo"]'::jsonb,0,'Consolidación densa en el campo superior izquierdo con cavidades bajo la clavícula (flecha). Es la ubicación típica de la tuberculosis de reactivación: los segmentos apicales y posteriores, donde hay más oxígeno.','img/cq/2cb5bf087d63.jpg'),
('img_tb_miliar','infec','Radiografía','¿Qué muestra esta imagen?','["Tuberculosis miliar", "Neumotórax a tensión", "Adenopatías hiliares", "Atelectasia del lóbulo medio"]'::jsonb,0,'Innumerables nódulos de 1–3 mm repartidos de forma uniforme en ambos pulmones (flechas), como granos de mijo. Es diseminación hematógena: el bacilo llegó a los pulmones por la sangre.','img/cq/288cd9108da4.jpg'),
('img_edema_rx','fisio','Radiografía','¿Qué muestra esta imagen?','["Edema pulmonar", "Hidroneumotórax", "Masa del vértice pulmonar", "Bronquiectasias centrales"]'::jsonb,0,'Opacidades difusas en ambos pulmones, de predominio central y basal, que borran parcialmente los vasos. En este caso fue un edema por presión negativa tras una obstrucción de la vía aérea; el cardiogénico se ve parecido, pero con corazón grande y redistribución vascular.','img/cq/b60966facf63.jpg'),
('img_enfisema_rx','fisio','Radiografía','¿Qué muestra esta imagen?','["Enfisema: hiperinsuflación", "Edema pulmonar cardiogénico", "Neumoperitoneo por perforación", "Adenopatías hiliares"]'::jsonb,0,'Pulmones muy radiotransparentes, con poca trama vascular periférica, diafragmas bajos y aplanados y un corazón alargado y estrecho ("en gota"). Son los signos de atrapamiento de aire del enfisema.','img/cq/21b714a22ed7.jpg'),
('img_absceso_pulm','infec','Radiografía','¿Qué muestra esta imagen?','["Absceso pulmonar", "Masa pulmonar bien delimitada", "Hemitórax derecho opaco", "Edema pulmonar"]'::jsonb,0,'Lesión cavitada grande en el campo inferior izquierdo con un nivel hidroaéreo (flecha): aire arriba, pus abajo, con línea recta horizontal. Se forma cuando una neumonía necrotiza el pulmón.','img/cq/397d5dcb2775.jpg'),
('img_opacidad_masiva','fisio','Radiografía','¿Qué muestra esta imagen?','["Hemitórax derecho opaco", "Atelectasia del lóbulo medio", "Cardiomegalia con congestión", "Neumoperitoneo por perforación"]'::jsonb,0,'El hemitórax derecho está casi completamente blanco (elipse azul) y se pierde la trama bronquial (flecha naranja). Fue un empiema causado por un cáncer de pulmón. Ante un "hemitórax blanco", la pista es hacia dónde va el mediastino.','img/cq/4c9cd09df1db.jpg'),
('img_hidroneumotorax','infec','Radiografía','¿Qué muestra esta imagen?','["Hidroneumotórax", "Edema pulmonar", "Aspergiloma", "Dextrocardia"]'::jsonb,0,'Hemitórax derecho con aire pleural y el pulmón colapsado (A), consolidación en los campos medio e inferior (B) y una lesión cavitada basal (C). En la base hay un nivel hidroaéreo recto: aire y líquido juntos en la pleura.','img/cq/cde387c6cbc9.jpg'),
('img_enfisema_sc','fisio','Radiografía','¿Qué muestra esta imagen?','["Enfisema subcutáneo", "Masa del vértice pulmonar", "Tuberculosis con cavitación", "Dextrocardia"]'::jsonb,0,'Líneas y burbujas oscuras de aire dentro de los tejidos blandos de la pared lateral derecha (flecha negra), tras fracturas costales. El aire sale del pulmón o de la vía aérea y diseca los planos musculares.','img/cq/57f9750e6b71.jpg'),
('img_fibrosis_amio','fisio','Radiografía','¿Qué muestra esta imagen?','["Fibrosis pulmonar", "Cardiomegalia con congestión", "Neumotórax espontáneo", "Edema pulmonar"]'::jsonb,0,'Patrón reticular (líneas finas entrecruzadas) mezclado con consolidaciones en ambos pulmones (flechas negras), más en el derecho. Es la toxicidad pulmonar por amiodarona, que puede terminar en fibrosis.','img/cq/db950729ddf2.jpg'),
('img_sarcoidosis_rx','fisio','Radiografía','¿Qué muestra esta imagen?','["Adenopatías hiliares", "Hernia diafragmática congénita", "Neumotórax espontáneo", "Hiperinsuflación unilateral"]'::jsonb,0,'Hilios aumentados de tamaño y lobulados (flecha amarilla) por ganglios linfáticos grandes. Las adenopatías hiliares bilaterales y simétricas en un adulto joven sugieren sarcoidosis.','img/cq/13177c01a483.jpg'),
('img_hdc','fisio','Radiografía','¿Qué muestra esta imagen?','["Hernia diafragmática congénita", "Atelectasia del lóbulo superior derecho", "Corazón \"en garrafa\"", "Hiperinsuflación unilateral"]'::jsonb,0,'Asas intestinales llenas de aire dentro del hemitórax izquierdo y el mediastino desplazado hacia la derecha. El intestino pasó al tórax por un defecto del diafragma (casi siempre posterolateral izquierdo, de Bochdalek) y el pulmón no se desarrolló bien.','img/cq/6e83de752ebe.jpg'),
('img_nodulos_multiples','fisio','Radiografía','¿Qué muestra esta imagen?','["Nódulos pulmonares múltiples", "Fractura costal", "Adenopatías hiliares", "Fibrosis pulmonar"]'::jsonb,0,'Muchas opacidades redondeadas de distinto tamaño en ambos pulmones (flechas amarillas), en "bala de cañón". Este patrón se asocia sobre todo a metástasis; en este paciente fueron nódulos de granulomatosis con poliangitis (una vasculitis).','img/cq/39b4aa4e0b10.jpg'),
('img_derrame_pericardico_rx','fisio','Radiografía','¿Qué muestra esta imagen?','["Corazón \"en garrafa\"", "Enfisema: hiperinsuflación", "Silicosis", "Neumotórax derecho"]'::jsonb,0,'Silueta cardiaca muy agrandada y globular, con forma de garrafa o botella de agua, y campos pulmonares limpios. Un derrame pericárdico grande da este aspecto; la ecografía lo confirma en minutos.','img/cq/5395474cd0ec.jpg'),
('img_dextrocardia','fisio','Radiografía','¿Qué muestra esta imagen?','["Dextrocardia", "Signo del campanario", "Signo del pulgar", "Neumotórax espontáneo"]'::jsonb,0,'La punta del corazón apunta a la derecha y la mayor parte de la silueta está en el hemitórax derecho. Antes de concluirlo, revisa el marcador de lado de la placa y dónde está la cámara gástrica.','img/cq/43827b1cfdd4.jpg'),
('img_fractura_costal','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura costal", "Fibrosis pulmonar", "Signo del pulgar", "Edema pulmonar"]'::jsonb,0,'Interrupción de la cortical de un arco costal derecho (flecha amarilla), con pulmones limpios. En esta paciente se fracturó por tos intensa.','img/cq/076019e7cc4a.jpg'),
('img_bronquiectasias_rx','fisio','Radiografía','¿Qué muestra esta imagen?','["Bronquiectasias centrales", "Hernia diafragmática congénita", "Edema pulmonar cardiogénico", "Neumonía bilateral (COVID-19)"]'::jsonb,0,'Opacidades tubulares ramificadas que salen del hilio (flecha roja): bronquios dilatados y llenos de moco, con forma de dedos de guante. En un asmático mal controlado sugiere aspergilosis broncopulmonar alérgica.','img/cq/0406231326d0.jpg'),
('img_silicosis','fisio','Radiografía','¿Qué muestra esta imagen?','["Silicosis", "Absceso pulmonar", "Acalasia", "Aspergiloma"]'::jsonb,0,'Opacidades nodulares y reticulares en ambos pulmones, más en los campos superiores y medios. El polvo de sílice inhalado durante años causa una fibrosis nodular; se pregunta siempre por el trabajo (minería, canteras, arenado).','img/cq/2c6a7e1d4def.jpg'),
('img_aspergiloma','infec','Radiografía','¿Qué muestra esta imagen?','["Aspergiloma", "Silicosis", "Acalasia", "Raquitismo"]'::jsonb,0,'Nódulos con un halo fino de aire en forma de semiluna alrededor (flechas), en el hilio derecho y el campo inferior izquierdo. Es una bola de hongos que crece dentro de una cavidad preexistente; además hay opacidades reticulares en las bases.','img/cq/fe81af87d5d6.jpg'),
('img_masa_bien_delimitada','fisio','Radiografía','¿Qué muestra esta imagen?','["Masa pulmonar bien delimitada", "Consolidación del lóbulo superior derecho", "Hernia diafragmática congénita", "Cardiomegalia con DAI"]'::jsonb,0,'Opacidad grande, redondeada, homogénea y de bordes nítidos en el campo medio izquierdo, que borra el borde cardiaco y el hemidiafragma. Se sospechó un quiste hidatídico (frecuente en la sierra del Perú) y resultó un schwannoma.','img/cq/a1d6be0a3e2e.jpg'),
('img_rx_neumotorax_izq','fisio','Radiografía','¿Qué muestra esta imagen?','["Neumotórax espontáneo", "Masa pulmonar bien delimitada", "Cardiomegalia con congestión", "Neumoperitoneo"]'::jsonb,0,'En el hemitórax izquierdo se ve una línea fina y blanca (flechas): es el borde del pulmón colapsado (pleura visceral). Por fuera de esa línea no hay trama pulmonar, solo aire negro: neumotórax espontáneo primario, típico del joven alto y delgado.','img/cq/52513a674d71.jpg'),
('img_rx_neumotorax_der','fisio','Radiografía','¿Qué muestra esta imagen?','["Neumotórax derecho", "Hidroneumotórax", "Edema pulmonar", "Signo del pulgar"]'::jsonb,0,'El pulmón derecho está retraído hacia el hilio (flechas señalan su borde) y todo alrededor queda aire sin trama pulmonar: neumotórax derecho grande con colapso casi total del pulmón.','img/cq/29bc9e63283b.jpg'),
('img_rx_neumoperitoneo','fisio','Radiografía','¿Qué muestra esta imagen?','["Neumoperitoneo", "Cardiomegalia con DAI", "Enfisema subcutáneo", "Dextrocardia"]'::jsonb,0,'Debajo de ambos hemidiafragmas hay una franja negra en forma de media luna (flechas): aire libre en la cavidad peritoneal. Casi siempre significa que una víscera hueca se perforó (úlcera péptica, divertículo).','img/cq/76fedaabcc95.jpg'),
('img_rx_neumoperitoneo_pa','fisio','Radiografía','¿Qué muestra esta imagen?','["Neumoperitoneo por perforación", "Atelectasia del lóbulo superior derecho", "Consolidación del lóbulo superior derecho", "Signo del pulgar"]'::jsonb,0,'Bandas negras bajo las dos cúpulas diafragmáticas (flechas), bien separadas del hígado a la derecha y del estómago a la izquierda: neumoperitoneo por perforación de una víscera hueca.','img/cq/492b22477c17.jpg'),
('img_rx_edema_kerley','fisio','Radiografía','¿Qué muestra esta imagen?','["Edema pulmonar cardiogénico", "Neumotórax espontáneo", "Fibrosis pulmonar", "Absceso pulmonar"]'::jsonb,0,'Corazón agrandado, hilios congestivos y opacidad algodonosa en ambos campos; en las bases laterales hay líneas horizontales cortas que llegan a la pleura (líneas B de Kerley, por los septos interlobulillares llenos de líquido): edema pulmonar por insuficiencia cardiaca.','img/cq/e4613c7a2a07.jpg'),
('img_rx_mieloma','fisio','Radiografía','¿Qué muestra esta imagen?','["Mieloma múltiple: cráneo en \"sal y pimienta\"", "Enterocolitis necrotizante", "Masa del vértice pulmonar", "Consolidación del lóbulo superior derecho"]'::jsonb,0,'Radiografía lateral de cráneo de un adulto con mieloma múltiple, como parte de la serie ósea. La bóveda tiene múltiples lesiones líticas pequeñas y redondas, de bordes netos y sin reacción esclerótica alrededor: el aspecto "en sacabocado" o "sal y pimienta".','img/cq/18e286640f02.jpg'),
('img_rx_escafoides','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura del escafoides", "Fractura del radio distal", "Luxación posterior del hombro", "Osteosarcoma"]'::jsonb,0,'Línea fina en el escafoides (flecha) y fractura de la base de la apófisis estiloides cubital (punta de flecha). El escafoides se fractura al caer sobre la mano extendida; su riego entra por el polo distal, así que el proximal puede quedarse sin sangre.','img/cq/14e8cd719261.jpg'),
('img_rx_radio_distal','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura del radio distal", "Artrosis de rodilla", "Osteosarcoma", "Fractura del escafoides"]'::jsonb,0,'Fractura del extremo distal del radio con varios fragmentos que llegan a la articulación (proyección frontal y lateral). Si el fragmento distal se va hacia atrás da la deformidad "en dorso de tenedor" (fractura de Colles). En una persona mayor que se cae de su altura sugiere osteoporosis.','img/cq/d0d0c8e857e4.jpg'),
('img_fx_cadera','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura del cuello del fémur", "Fractura de la diáfisis de la tibia", "Fractura supracondílea del húmero", "Fractura del radio distal"]'::jsonb,0,'Pelvis AP: fractura subcapital desplazada del cuello del fémur izquierdo (flecha blanca). Es la fractura típica de la mujer mayor con osteoporosis; las desplazadas comprometen la irrigación de la cabeza femoral.','img/cq/09d9b61daaff.jpg'),
('img_lux_hombro_post','fisio','Radiografía','¿Qué muestra esta imagen?','["Luxación posterior del hombro", "Fractura de la diáfisis de la tibia", "Fractura vertebral por compresión", "Fractura supracondílea del húmero"]'::jsonb,0,'Hombro AP: la cabeza del húmero está en rotación interna fija y se ve redonda y simétrica, como una bombilla, alineada con la metáfisis. Además hay fractura de ambos tubérculos (flechas). La luxación posterior se pasa por alto con frecuencia.','img/cq/a42888cbbed8.jpg'),
('img_fx_supracondilea','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura supracondílea del húmero", "Fractura de la diáfisis de la tibia", "Atelectasia del lóbulo superior derecho", "Fractura del cuello femoral"]'::jsonb,0,'Codo derecho de un niño tras caer de los juegos: fractura supracondílea desplazada y rotada (tipo III de Gartland). Es la fractura de codo más frecuente en niños.','img/cq/2ec53d4ea9e2.jpg'),
('img_artrosis_rodilla','fisio','Radiografía','¿Qué muestra esta imagen?','["Artrosis de rodilla", "Fractura de clavícula", "Raquitismo", "Osteomielitis"]'::jsonb,0,'Rodilla AP: estrechamiento del espacio articular del compartimento medial (flecha), osteofitos en los márgenes y esclerosis del hueso bajo el cartílago. Es una artrosis grado III.','img/cq/18c299a056d2.jpg'),
('img_osteosarcoma','fisio','Radiografía','¿Qué muestra esta imagen?','["Osteosarcoma", "Osteomielitis", "Artrosis de rodilla", "Raquitismo"]'::jsonb,0,'Rodilla lateral: lesión mal delimitada, mixta (lítica y esclerótica), en la metáfisis proximal de la tibia, con espículas de hueso que salen perpendiculares a la cortical (sol naciente) y una masa de partes blandas.','img/cq/454eb942d653.jpg'),
('img_raquitismo','fisio','Radiografía','¿Qué muestra esta imagen?','["Raquitismo", "Osteomielitis", "Osteosarcoma", "Silicosis"]'::jsonb,0,'Rodillas AP de un niño de 8 años: metáfisis distales del fémur ensanchadas, en copa y deshilachadas, con placas de crecimiento irregulares (flechas). Falla la mineralización del hueso nuevo; aquí por hipofosfatemia ligada al FGF23.','img/cq/4be04c17ebd0.jpg'),
('img_fx_clavicula','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura de clavícula", "Fractura vertebral por compresión", "Fractura del cuello femoral", "Artrosis de rodilla"]'::jsonb,0,'Fractura del tercio medio de la clavícula izquierda con desplazamiento de los fragmentos (triángulo). Es la fractura más frecuente de la clavícula (caída sobre el hombro).','img/cq/f73c7d188676.jpg'),
('img_osteomielitis','infec','Radiografía','¿Qué muestra esta imagen?','["Osteomielitis", "Artrosis de rodilla", "Fractura de clavícula", "Osteosarcoma"]'::jsonb,0,'Pie derecho AP: destrucción ósea y reacción perióstica del tercer metatarsiano distal, junto a un muñón de amputación (flecha). En un pie diabético con úlcera, este hallazgo sugiere osteomielitis.','img/cq/a9705025c5f6.jpg'),
('img_fx_tibia','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura de la diáfisis de la tibia", "Consolidación del lóbulo superior derecho", "Fractura vertebral por compresión", "Artrosis de rodilla"]'::jsonb,0,'Pierna izquierda AP: fractura oblicua de la diáfisis de la tibia con fractura asociada del peroné. Es la fractura de hueso largo más frecuente y a menudo es abierta (la tibia está justo bajo la piel).','img/cq/c3ec7b7000a8.jpg'),
('img_fx_vertebral','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura vertebral por compresión", "Luxación posterior del hombro", "Fractura del cuello del fémur", "Fractura del escafoides"]'::jsonb,0,'Columna lateral: el cuerpo vertebral fracturado perdió altura en su parte anterior (AVH) y quedó en cuña, comparado con las alturas posteriores de las vértebras de arriba y abajo (PVH₁ y PVH₂). Es la fractura típica de la osteoporosis.','img/cq/f80635193100.jpg'),
('img_rx_fx_cuello_femur','fisio','Radiografía','¿Qué muestra esta imagen?','["Fractura del cuello femoral", "Fractura vertebral por compresión", "Fractura supracondílea del húmero", "Luxación posterior del hombro"]'::jsonb,0,'En la cadera izquierda la línea de fractura cruza el cuello del fémur justo debajo de la cabeza (flecha), con la cabeza desplazada: fractura subcapital desplazada. Típica de la anciana con osteoporosis que cae.','img/cq/9e56edf8ebed.jpg'),
('img_obstruccion_id','fisio','Radiografía','¿Qué muestra esta imagen?','["Obstrucción del intestino delgado", "Atelectasia del lóbulo superior derecho", "Mieloma múltiple: cráneo en \"sal y pimienta\"", "Fractura de la diáfisis de la tibia"]'::jsonb,0,'Placa de abdomen de pie con asas de intestino delgado dilatadas y varios niveles hidroaéreos, sobre todo en el lado derecho. En este caso la causa fue una hernia paraduodenal.','img/cq/b327c731de67.jpg'),
('img_volvulo','fisio','Radiografía','¿Qué muestra esta imagen?','["Vólvulo de sigmoides", "Enterocolitis necrotizante", "Signo de Rigler", "Megacolon tóxico"]'::jsonb,0,'Asa de colon enormemente dilatada en forma de U invertida, que sube desde la pelvis hasta el abdomen superior (flecha blanca), con aspecto de grano de café. El sigmoides giró sobre su mesenterio y se cerró en ambos extremos.','img/cq/5108da8eec1e.jpg'),
('img_litiasis_cor','fisio','Radiografía','¿Qué muestra esta imagen?','["Litiasis coraliforme bilateral", "Pila de botón en el esófago", "Vólvulo de sigmoides", "Megacolon tóxico"]'::jsonb,0,'Calcificaciones grandes y ramificadas que siguen la forma de los cálices de ambos riñones (flechas amarillas). Los cálculos coraliformes suelen ser de estruvita, por infección urinaria con bacterias productoras de ureasa.','img/cq/76c17d126b8c.jpg'),
('img_megacolon','fisio','Radiografía','¿Qué muestra esta imagen?','["Megacolon tóxico", "Vólvulo de sigmoides", "Signo de Rigler", "Hidroneumotórax"]'::jsonb,0,'Colon transverso muy dilatado (hasta 9,7 cm, flecha roja), con distensión del estómago (flecha negra) y del ciego (flecha azul). Es una colitis grave que paraliza y dilata el colon; hay riesgo de perforación.','img/cq/a0fdba8e080c.jpg'),
('img_nec','fisio','Radiografía','¿Qué muestra esta imagen?','["Enterocolitis necrotizante", "Signo de Rigler", "Megacolon tóxico", "Signo de Chilaiditi"]'::jsonb,0,'Asas intestinales distendidas (flecha larga) con gas dentro de la pared del intestino (neumatosis intestinal, flecha corta): pequeñas burbujas y líneas oscuras junto a la luz. Es la urgencia digestiva más común del prematuro.','img/cq/bf0d992ff76e.jpg'),
('img_pila_boton','fisio','Radiografía','¿Qué muestra esta imagen?','["Pila de botón en el esófago", "Litiasis coraliforme bilateral", "Obstrucción del intestino delgado", "Fractura del cuello del fémur"]'::jsonb,0,'Objeto metálico redondo en el esófago, a la altura del tórax, con un borde doble (halo). Ese doble anillo la diferencia de una moneda: una pila de botón quema la mucosa en horas y debe sacarse de urgencia.','img/cq/e0dc802eb485.jpg'),
('img_rx_chilaiditi','fisio','Radiografía','¿Qué muestra esta imagen?','["Signo de Chilaiditi", "Litiasis coraliforme bilateral", "Pila de botón en el esófago", "Signo de Rigler"]'::jsonb,0,'Bajo el hemidiafragma derecho hay gas, pero dentro se ven pliegues (haustras): es colon interpuesto entre el hígado y el diafragma, no aire libre. Es el signo de Chilaiditi, el gran imitador del neumoperitoneo.','img/cq/50bf74bed117.jpg'),
('img_rx_rigler','fisio','Radiografía','¿Qué muestra esta imagen?','["Signo de Rigler", "Signo de Chilaiditi", "Edema pulmonar", "Silicosis"]'::jsonb,0,'Las paredes de las asas intestinales se ven como líneas finas y nítidas por ambos lados, porque hay aire dentro y fuera del intestino: signo de Rigler (doble pared), que indica neumoperitoneo grande en un paciente acostado.','img/cq/783ec8175589.jpg'),
('img_acalasia','fisio','Radiografía','¿Qué muestra esta imagen?','["Acalasia", "Silicosis", "Raquitismo", "Aspergiloma"]'::jsonb,0,'Esofagograma con bario: esófago dilatado que termina en un afinamiento liso y progresivo en la unión gastroesofágica (flecha), como pico de pájaro o cola de ratón, con bario retenido encima. El esfínter esofágico inferior no se relaja.','img/cq/28c91d09d2ae.jpg'),
('img_tc_nodulo','fisio','Tomografía','¿Qué muestra esta imagen?','["TC de tórax: nódulo espiculado", "Hernia inguinal incarcerada", "Obstrucción intestinal", "Apendicitis perforada"]'::jsonb,0,'Tomografía de tórax sin contraste de un adulto con cáncer de pulmón confirmado por biopsia (colección Lung-PET-CT-Dx, grupo de adenocarcinoma). En el lóbulo inferior derecho hay un nódulo de bordes espiculados. El mismo corte se muestra con dos ventanas: la de pulmón deja ver los bordes y la de mediastino, la densidad.','img/cq/a682a7324dc0.jpg'),
('img_tc_meta','fisio','Tomografía','¿Qué muestra esta imagen?','["TC de abdomen: metástasis hepáticas", "Fibrosis pulmonar idiopática", "Aneurisma del arco aórtico", "Apendicitis perforada"]'::jsonb,0,'Tomografía de abdomen con contraste intravenoso de un adulto con metástasis hepáticas de cáncer colorrectal, antes de la cirugía (colección Colorectal-Liver-Metastases). Las metástasis se ven más oscuras (hipodensas) que el hígado sano, algunas con un borde que realza.','img/cq/dc8e288d93a4.jpg'),
('img_tc_hcc','fisio','Tomografía','¿Qué muestra esta imagen?','["TC trifásica del hígado: hepatocarcinoma", "Derrame pleural bilateral", "Neumomediastino (síndrome de Boerhaave)", "Consolidación con broncograma aéreo"]'::jsonb,0,'Tomografía del hígado en tres fases (sin contraste, arterial y portal) del mismo corte, de un adulto con hepatocarcinoma antes de la quimioembolización (colección HCC-TACE-Seg). El tumor toma el contraste en la fase arterial y lo "lava" en la portal: es el patrón que permite diagnosticarlo sin biopsia en un hígado con…','img/cq/d17194e20e2c.jpg'),
('img_tc_abd','fisio','Tomografía','¿Qué muestra esta imagen?','["TC de abdomen: masa renal", "Hematoma subdural agudo", "Diverticulitis de Meckel", "Hematoma epidural"]'::jsonb,0,'Tomografía de abdomen con contraste intravenoso (fase arterial) de un adulto con un tumor renal. Cortes axiales vistos desde los pies: el lado derecho del paciente queda a la izquierda de la pantalla. Recorre de arriba abajo: hígado y bazo → páncreas → hilios renales → la masa en el polo inferior del riñón derecho.…','img/cq/076cef0cf2a6.jpg'),
('img_tc_hemorragia_ip','fisio','Tomografía','¿Qué muestra esta imagen?','["Hemorragia intraparenquimatosa", "TC de abdomen: masa renal", "Neumotórax a tensión en TC", "Aneurisma del arco aórtico"]'::jsonb,0,'Mancha blanca (sangre reciente) dentro del encéfalo, en la región de los ganglios basales y el tálamo, con edema alrededor. Es la localización típica de la hemorragia por hipertensión crónica, que rompe pequeñas arterias perforantes.','img/cq/25dd3eae5153.jpg'),
('img_tc_pancreatitis_int','fisio','Tomografía','¿Qué muestra esta imagen?','["Pancreatitis edematosa", "Hematoma subdural agudo", "Hemorragia subaracnoidea", "Abscesos hepáticos"]'::jsonb,0,'El páncreas está grande en toda su extensión y la grasa que lo rodea se ve sucia, con hebras (inflamación), pero la glándula capta el contraste de forma pareja: pancreatitis aguda intersticial o edematosa, la forma más común y de mejor pronóstico.','img/cq/95d2629304b4.jpg'),
('img_tc_broncograma','infec','Tomografía','¿Qué muestra esta imagen?','["Consolidación con broncograma aéreo", "TC trifásica del hígado: hepatocarcinoma", "Neumomediastino (síndrome de Boerhaave)", "Isquemia intestinal"]'::jsonb,0,'Zona blanca de pulmón consolidado en el lóbulo superior izquierdo y la língula, y dentro se ven los bronquios como tubos negros (flechas): broncograma aéreo. El bronquio sigue con aire, pero los alvéolos de alrededor están llenos.','img/cq/084bee999417.jpg'),
('img_tc_apendicolito','fisio','Tomografía','¿Qué muestra esta imagen?','["Apendicolito", "Abscesos hepáticos", "Disección aórtica", "Cáncer gástrico difuso"]'::jsonb,0,'En la fosa ilíaca derecha hay una piedrita muy blanca dentro del apéndice (apendicolito o fecalito). Puede tapar la luz del apéndice y desencadenar la apendicitis; si está presente, el riesgo de perforación es mayor.','img/cq/c73f90e5b408.jpg'),
('img_tc_cirrosis','fisio','Tomografía','¿Qué muestra esta imagen?','["Cirrosis con esplenomegalia", "Neumomediastino (síndrome de Boerhaave)", "Metástasis cerebrales hemorrágicas", "Aneurisma de aorta abdominal roto"]'::jsonb,0,'El borde del hígado es irregular, con bultitos (contorno nodular, punta de flecha), y el bazo está agrandado. Son signos de cirrosis con hipertensión portal: la sangre no pasa bien por el hígado y se estanca en el bazo.','img/cq/d2da486fee04.jpg'),
('img_tc_isquemico','fisio','Tomografía','¿Qué muestra esta imagen?','["ACV isquémico agudo", "Metástasis cerebrales hemorrágicas", "Quistes hidatídicos del hígado", "Hemorragia intraparenquimatosa"]'::jsonb,0,'TC de cráneo sin contraste: zona hipodensa (más oscura) cortico-subcortical en el territorio de la arteria cerebral media izquierda (flecha azul; recuerda que en la TC la izquierda del paciente está a la derecha de la imagen). Es un infarto isquémico; en un paciente joven se buscó la causa en la carótida.','img/cq/f29d4cfe6d85.jpg'),
('img_tc_subdural_cronico','fisio','Tomografía','¿Qué muestra esta imagen?','["Colección subdural hipodensa", "Invaginación intestinal del adulto", "TC de tórax: nódulo espiculado", "TC de abdomen: masa renal"]'::jsonb,0,'Lesión hipodensa en forma de semiluna sobre la convexidad frontoparietal izquierda (flecha roja), que comprime el cerebro. Así se ve un hematoma subdural crónico; en este paciente resultó ser un linfoma de la duramadre que lo imitaba.','img/cq/b69fe2019526.jpg'),
('img_tc_hsa','fisio','Tomografía','¿Qué muestra esta imagen?','["Hemorragia subaracnoidea", "Hemorragia intraparenquimatosa", "TC trifásica del hígado: hepatocarcinoma", "Cálculos ureterales bilaterales"]'::jsonb,0,'Sangre hiperdensa (blanca) que ocupa las cisternas de la base del cerebro (flecha), donde normalmente hay líquido cefalorraquídeo oscuro. Además hay hidrocefalia aguda. La causa más común no traumática es un aneurisma roto.','img/cq/856f77397dc4.jpg'),
('img_tc_hidrocefalia','fisio','Tomografía','¿Qué muestra esta imagen?','["Hidrocefalia postraumática", "Quistes hidatídicos del hígado", "Colección subdural hipodensa", "Abscesos hepáticos"]'::jsonb,0,'TC de un paciente tras un traumatismo craneal grave operado con craniectomía: ventrículos laterales muy dilatados. El líquido cefalorraquídeo no se reabsorbe bien tras la sangre y la cirugía.','img/cq/ebb1a0181c66.jpg'),
('img_tc_neurocisticercosis','infec','Tomografía','¿Qué muestra esta imagen?','["Neurocisticercosis", "Mastoiditis", "Absceso pulmonar", "Masa suprarrenal"]'::jsonb,0,'Lesión calcificada en el lóbulo frontal derecho (flecha) en la TC sin contraste; con contraste realzaba en anillo. Es un quiste de Taenia solium. En el Perú es la primera causa de epilepsia adquirida en adultos.','img/cq/2c73814d3439.jpg'),
('img_tc_mets_cerebro','fisio','Tomografía','¿Qué muestra esta imagen?','["Metástasis cerebrales hemorrágicas", "Neumomediastino (síndrome de Boerhaave)", "Consolidación con broncograma aéreo", "TC de abdomen: metástasis hepáticas"]'::jsonb,0,'Dos lesiones hiperdensas en los lóbulos temporal y parietal derechos (flechas), rodeadas de edema hipodenso. Son metástasis con sangrado, de un melanoma.','img/cq/6cfbe640efbc.jpg'),
('img_tc_sinusitis','fisio','Tomografía','¿Qué muestra esta imagen?','["Sinusitis maxilar unilateral", "Celulitis orbitaria con empiema", "Invaginación intestinal del adulto", "TC trifásica del hígado: hepatocarcinoma"]'::jsonb,0,'TC coronal de senos paranasales: uno de los senos maxilares está completamente ocupado (gris; según los autores, el izquierdo), mientras el otro tiene aire (negro). Una sinusitis de un solo lado hace pensar en un origen dental, un cuerpo extraño o un tumor.','img/cq/6a33fbc472ef.jpg'),
('img_tc_mastoiditis','fisio','Tomografía','¿Qué muestra esta imagen?','["Mastoiditis", "Apendicolito", "COVID-19 grave", "Bronquiectasias"]'::jsonb,0,'TC del hueso temporal: las celdillas mastoideas derechas (flechas rojas) están llenas de material y sus tabiques se adelgazan y destruyen; el oído medio también está ocupado. Es una complicación de una otitis media.','img/cq/20199d4bb5c4.jpg'),
('img_tc_tep','fisio','Tomografía','¿Qué muestra esta imagen?','["Tromboembolismo pulmonar", "Colecistitis enfisematosa", "Cirrosis con esplenomegalia", "Neumotórax a tensión en TC"]'::jsonb,0,'AngioTC de tórax: dentro de una rama de la arteria pulmonar derecha, que debería estar toda blanca por el contraste, hay un defecto de llenado oscuro (flecha): es el trombo.','img/cq/40c1cbbf1a33.jpg'),
('img_tc_diseccion','fisio','Tomografía','¿Qué muestra esta imagen?','["Disección aórtica", "Apendicitis perforada", "Absceso pulmonar", "Bronquiectasias"]'::jsonb,0,'AngioTC coronal: una línea fina dentro de la aorta abdominal (flecha roja), justo debajo de las arterias renales, la divide en dos luces. Es el colgajo de la íntima: la sangre entró en la pared y abrió una luz falsa.','img/cq/2cf07ea4ac77.jpg'),
('img_tc_aaa_roto','fisio','Tomografía','¿Qué muestra esta imagen?','["Aneurisma de aorta abdominal roto", "Metástasis cerebrales hemorrágicas", "Invaginación intestinal del adulto", "Hernia inguinal incarcerada"]'::jsonb,0,'Aorta infrarrenal de 70 mm de diámetro (medida en naranja) con trombo en la pared y una rotura contenida que formó un hematoma en el retroperitoneo. Se presentó con dolor en la fosa ilíaca derecha que parecía una apendicitis.','img/cq/ad3b5118ee25.jpg'),
('img_tc_bronquiectasias','fisio','Tomografía','¿Qué muestra esta imagen?','["Bronquiectasias", "ACV isquémico agudo", "Hemorragia subaracnoidea", "Enfisema centrolobulillar"]'::jsonb,0,'Bronquios muy dilatados y agrupados, algunos quísticos (flecha), con el signo del anillo de sello: el bronquio es más ancho que la arteria que lo acompaña. Son secuelas de una tuberculosis.','img/cq/bbb86129c890.jpg'),
('img_tc_fibrosis','fisio','Tomografía','¿Qué muestra esta imagen?','["Fibrosis pulmonar idiopática", "Quistes hidatídicos del hígado", "Neumoperitoneo por úlcera perforada", "TC de tórax: nódulo espiculado"]'::jsonb,0,'Reticulación (líneas finas) en la periferia de ambos pulmones, bajo la pleura, de predominio basal. Con el tiempo aparecen bronquiectasias de tracción y panal de abejas: el patrón de neumonía intersticial usual.','img/cq/8f9d2886ccb8.jpg'),
('img_tc_enfisema','fisio','Tomografía','¿Qué muestra esta imagen?','["Enfisema centrolobulillar", "Aneurisma del arco aórtico", "Neurocisticercosis", "Pancreatitis edematosa"]'::jsonb,0,'Pequeñas zonas redondas sin pared, más oscuras que el pulmón normal (flechas), en el centro de los lobulillos, sobre todo en los vértices. Es el enfisema típico del fumador.','img/cq/9364ab651b23.jpg'),
('img_tc_covid','infec','Tomografía','¿Qué muestra esta imagen?','["COVID-19 grave", "Hidrocefalia postraumática", "TC de abdomen: masa renal", "Pielonefritis enfisematosa"]'::jsonb,0,'Opacidades en vidrio esmerilado en varios lóbulos de ambos pulmones, con bandas de atelectasia bajo la pleura, y un derrame pericárdico moderado alrededor del corazón.','img/cq/e6e9bbc25cca.jpg'),
('img_tc_tb','infec','Tomografía','¿Qué muestra esta imagen?','["Tuberculosis pulmonar extensa", "Pancreatitis necrotizante", "Sinusitis maxilar unilateral", "Diverticulitis perforada"]'::jsonb,0,'Pulmón derecho con lesiones extensas: cavidades y destrucción del parénquima (flecha blanca) y un hidroneumotórax (flecha amarilla). La tuberculosis puede romperse hacia la pleura.','img/cq/f7870bb9d3dd.jpg'),
('img_tc_neumotorax','fisio','Tomografía','¿Qué muestra esta imagen?','["Neumotórax a tensión en TC", "Sinusitis maxilar unilateral", "Metástasis cerebrales hemorrágicas", "Obstrucción intestinal"]'::jsonb,0,'Neumotórax derecho (flecha blanca) con el pulmón colapsado hacia el hilio (flecha azul) y el mediastino desplazado a la izquierda (flecha amarilla). En esta mujer se repetía con la menstruación (endometriosis torácica).','img/cq/7572babc18ea.jpg'),
('img_tc_boerhaave','fisio','Tomografía','¿Qué muestra esta imagen?','["Neumomediastino (síndrome de Boerhaave)", "TC trifásica del hígado: hepatocarcinoma", "Obstrucción intestinal", "Hidrocefalia postraumática"]'::jsonb,0,'Aire alrededor de los vasos y la tráquea en el mediastino (negro donde debería haber grasa gris) y pequeños derrames pleurales (flechas amarillas). Fue una rotura del esófago tras vómitos intensos.','img/cq/b22b16f4f2bc.jpg'),
('img_tc_empiema','infec','Tomografía','¿Qué muestra esta imagen?','["Derrame pleural masivo / empiema", "Celulitis orbitaria con empiema", "Masa suprarrenal", "ACV isquémico agudo"]'::jsonb,0,'TC coronal: una gran colección de líquido ocupa la mitad inferior del hemitórax derecho (flecha roja) y comprime el pulmón. Fue un empiema con un absceso pulmonar.','img/cq/33270a6ae645.jpg'),
('img_tc_apendicitis','fisio','Tomografía','¿Qué muestra esta imagen?','["Apendicitis perforada", "Neumotórax a tensión en TC", "Disección aórtica", "Abscesos hepáticos"]'::jsonb,0,'Colección hipodensa en la fosa ilíaca derecha, junto a la vejiga (flecha): un absceso por un apéndice perforado. El paciente tenía leucocitos normales: un hemograma normal no descarta apendicitis.','img/cq/0af90b11b1b9.jpg'),
('img_tc_meckel','fisio','Tomografía','¿Qué muestra esta imagen?','["Diverticulitis de Meckel", "Hidrocefalia postraumática", "Pielonefritis enfisematosa", "Invaginación intestinal del adulto"]'::jsonb,0,'Bolsa ciega inflamada (flecha) unida al íleon, cuya pared está engrosada (punta de flecha), con la grasa de alrededor infiltrada y algo de líquido en la pelvis. Es un divertículo de Meckel inflamado, que se confunde con apendicitis.','img/cq/0cf8f995b47a.jpg'),
('img_tc_pancreatitis_nec','fisio','Tomografía','¿Qué muestra esta imagen?','["Pancreatitis necrotizante", "TC trifásica del hígado: hepatocarcinoma", "Hemorragia subaracnoidea", "Pancreatitis edematosa"]'::jsonb,0,'Líquido libre de baja densidad en las goteras paracólicas y el abdomen anterior (flechas), en un paciente con pancreatitis necrotizante.','img/cq/5c2175bea5c6.jpg'),
('img_tc_obstruccion','fisio','Tomografía','¿Qué muestra esta imagen?','["Obstrucción intestinal", "Derrame pleural masivo / empiema", "Rotura esplénica", "Apendicolito"]'::jsonb,0,'Asas de intestino delgado dilatadas y llenas de líquido hasta un punto donde cambian de calibre (punto de transición, flecha amarilla), en el que hay una masa: una metástasis de melanoma.','img/cq/6ff86a44f9a4.jpg'),
('img_tc_neumoperitoneo','fisio','Tomografía','¿Qué muestra esta imagen?','["Neumoperitoneo por úlcera perforada", "Neumomediastino (síndrome de Boerhaave)", "TC trifásica del hígado: hepatocarcinoma", "Consolidación con broncograma aéreo"]'::jsonb,0,'Aire libre (negro) delante del hígado y entre las asas (flechas amarillas) y el sitio de la perforación en el estómago (flecha azul discontinua). La TC detecta muy poco aire, menos que la radiografía.','img/cq/1233755f4f43.jpg'),
('img_tc_absceso_hep','infec','Tomografía','¿Qué muestra esta imagen?','["Abscesos hepáticos", "Diverticulitis perforada", "Hernia inguinal incarcerada", "Vólvulo de ciego"]'::jsonb,0,'Varias lesiones hipodensas en el hígado, algunas con gas en su interior: abscesos piógenos. Suelen venir de la vía biliar o del intestino a través de la vena porta.','img/cq/166f381051ce.jpg'),
('img_tc_hidatidico','fisio','Tomografía','¿Qué muestra esta imagen?','["Quistes hidatídicos del hígado", "Derrame pleural masivo / empiema", "Hematoma epidural", "Apendicitis perforada"]'::jsonb,0,'Varias lesiones quísticas grandes y redondas en el hígado (flechas), de paredes nítidas. Son quistes de Echinococcus granulosus; en este paciente uno se rompió por un golpe y causó anafilaxia.','img/cq/bebe05f12376.jpg'),
('img_tc_ca_gastrico','fisio','Tomografía','¿Qué muestra esta imagen?','["Cáncer gástrico difuso", "Aneurisma del arco aórtico", "Abscesos hepáticos", "Neurocisticercosis"]'::jsonb,0,'Engrosamiento difuso de la pared del estómago, que pierde su distensibilidad. Es un adenocarcinoma de tipo difuso (escirro): infiltra la pared sin formar una masa, como una "bota de cuero".','img/cq/fcc506adbbab.jpg'),
('img_tc_ca_colon','fisio','Tomografía','¿Qué muestra esta imagen?','["Cáncer de recto-sigmoides", "Neumotórax a tensión en TC", "Hernia inguinal incarcerada", "Cirrosis con esplenomegalia"]'::jsonb,0,'Engrosamiento circunferencial y corto de la pared del recto-sigmoides que estrecha su luz (flechas): el aspecto en corazón de manzana de un cáncer colorrectal.','img/cq/48a63bc2ab11.jpg'),
('img_tc_invaginacion','fisio','Tomografía','¿Qué muestra esta imagen?','["Invaginación intestinal del adulto", "TC de abdomen: metástasis hepáticas", "Neumomediastino (síndrome de Boerhaave)", "ACV isquémico agudo"]'::jsonb,0,'Imagen en anillos concéntricos (flecha), como una diana: un segmento de intestino se metió dentro del siguiente, con su grasa mesentérica. En el adulto casi siempre hay una lesión que hace de "cabeza" (pólipo, tumor).','img/cq/24151601d28b.jpg'),
('img_tc_rotura_bazo','fisio','Tomografía','¿Qué muestra esta imagen?','["Rotura esplénica", "Neumotórax a tensión en TC", "Tromboembolismo pulmonar", "Cáncer gástrico difuso"]'::jsonb,0,'Bazo grande con laceraciones y contusiones y un hematoma alrededor y dentro del abdomen (flecha roja). Se ven también quistes en el hígado (poliquistosis). El bazo es el órgano que más se rompe en el trauma abdominal.','img/cq/e9a9802c2417.jpg'),
('img_tc_colecistitis_enf','fisio','Tomografía','¿Qué muestra esta imagen?','["Colecistitis enfisematosa", "Hidrocefalia postraumática", "Cálculos ureterales bilaterales", "Bronquiectasias"]'::jsonb,0,'Vesícula biliar llena de gas (negra) con la grasa de alrededor inflamada. Es una colecistitis por bacterias productoras de gas, más común en diabéticos y adultos mayores; tiene alto riesgo de gangrena y perforación.','img/cq/d0c1e251895e.jpg'),
('img_tc_feocromocitoma','fisio','Tomografía','¿Qué muestra esta imagen?','["Masa suprarrenal", "Tromboembolismo pulmonar", "Hematoma epidural", "Hematoma subdural agudo"]'::jsonb,0,'Masa suprarrenal derecha de 5,9 cm, heterogénea, con áreas quísticas (flecha). Era un feocromocitoma: un tumor que produce catecolaminas.','img/cq/8923b6afce43.jpg'),
('img_tc_hernia_inguinal','fisio','Tomografía','¿Qué muestra esta imagen?','["Hernia inguinal incarcerada", "Hemorragia intraparenquimatosa", "TC de abdomen: masa renal", "Enfisema centrolobulillar"]'::jsonb,0,'Asas de intestino delgado dentro de un saco herniario que baja por el conducto inguinal izquierdo hasta el escroto. No se podía reducir (incarcerada) y causó una obstrucción intestinal.','img/cq/008fce876fc4.jpg'),
('img_tc_volvulo_ciego','fisio','Tomografía','¿Qué muestra esta imagen?','["Vólvulo de ciego", "Bronquiectasias", "Apendicolito", "Mastoiditis"]'::jsonb,0,'Ciego enormemente dilatado y desplazado hacia el abdomen superior izquierdo, con su pared que realza menos de lo normal (sufrimiento). El ciego giró sobre su eje.','img/cq/9e82c55706bf.jpg'),
('img_tc_fx_estallido','fisio','Tomografía','¿Qué muestra esta imagen?','["Fractura vertebral por estallido", "Invaginación intestinal del adulto", "TC de abdomen: metástasis hepáticas", "Aneurisma de aorta abdominal roto"]'::jsonb,0,'Fractura de L1 con un fragmento óseo que se mete en el canal raquídeo y ocupa cerca del 50 % de su diámetro. A diferencia de la fractura por compresión, aquí se rompe el muro posterior del cuerpo vertebral.','img/cq/94aef5ff9653.jpg'),
('img_tc_epidural','fisio','Tomografía','¿Qué muestra esta imagen?','["Hematoma epidural", "Bronquiectasias", "Vólvulo de ciego", "Absceso pulmonar"]'::jsonb,0,'Colección blanca (sangre aguda) frontal derecha con forma de lente biconvexa (flecha), que no cruza las suturas: hematoma epidural, por lo general por rotura de la arteria meníngea media tras un golpe.','img/cq/84d2493fa21c.jpg'),
('img_tc_subdural_agudo','fisio','Tomografía','¿Qué muestra esta imagen?','["Hematoma subdural agudo", "Quistes hidatídicos del hígado", "Hernia inguinal incarcerada", "ACV isquémico agudo"]'::jsonb,0,'Colección blanca en forma de media luna sobre el hemisferio derecho, que empuja el cerebro y desvía la línea media: hematoma subdural agudo, por rotura de venas puente.','img/cq/9643d7635dd6.jpg'),
('img_tc_absceso_pulmon','infec','Tomografía','¿Qué muestra esta imagen?','["Absceso pulmonar", "Diverticulitis de Meckel", "Mastoiditis", "COVID-19 grave"]'::jsonb,0,'Cavidad de pared gruesa en el lóbulo inferior izquierdo (flecha amarilla): absceso pulmonar. Suele venir de aspirar contenido de la boca (alcohol, convulsiones, mala dentición).','img/cq/fedd1c7629a9.jpg'),
('img_tc_derrame_bilateral','fisio','Tomografía','¿Qué muestra esta imagen?','["Derrame pleural bilateral", "Neumotórax a tensión en TC", "Hemorragia intraparenquimatosa", "Sinusitis maxilar unilateral"]'::jsonb,0,'Líquido en ambas bases pleurales (flechas), mucho mayor a la derecha, que comprime el pulmón. En este paciente era quilotórax (líquido lechoso por lesión del conducto torácico).','img/cq/71a57333f353.jpg'),
('img_tc_diverticulitis','fisio','Tomografía','¿Qué muestra esta imagen?','["Diverticulitis perforada", "Neumomediastino (síndrome de Boerhaave)", "Hidrocefalia postraumática", "COVID-19 grave"]'::jsonb,0,'Líquido mal definido en el cuadrante inferior izquierdo junto al sigmoides, con una burbuja de aire fuera del intestino (flecha verde): diverticulitis perforada.','img/cq/627670d42c50.jpg'),
('img_tc_isquemia','fisio','Tomografía','¿Qué muestra esta imagen?','["Isquemia intestinal", "Tromboembolismo pulmonar", "Hematoma epidural", "Masa suprarrenal"]'::jsonb,0,'Asas del íleon distal que casi no captan contraste, con pared edematosa y gas dentro de la pared (neumatosis, círculo): isquemia intestinal no oclusiva en un paciente grave.','img/cq/9aae91a838e9.jpg'),
('img_tc_litiasis_bilateral','fisio','Tomografía','¿Qué muestra esta imagen?','["Cálculos ureterales bilaterales", "TC trifásica del hígado: hepatocarcinoma", "Apendicitis perforada", "Diverticulitis perforada"]'::jsonb,0,'Dos cálculos blancos en los uréteres proximales (flechas naranjas), uno a cada lado, con riñones y uréteres dilatados por encima: litiasis ureteral bilateral con hidronefrosis.','img/cq/828ae777734a.jpg'),
('img_tc_pielo_enfisematosa','infec','Tomografía','¿Qué muestra esta imagen?','["Pielonefritis enfisematosa", "Sinusitis maxilar unilateral", "Fibrosis pulmonar idiopática", "Aneurisma de aorta abdominal roto"]'::jsonb,0,'Gas y líquido alrededor del riñón derecho y del uréter (flechas grises) que llega al duodeno y al psoas (flechas blancas): infección productora de gas, pielonefritis enfisematosa.','img/cq/4d22e25e8f15.jpg'),
('img_tc_celulitis_orbitaria','infec','Tomografía','¿Qué muestra esta imagen?','["Celulitis orbitaria con empiema", "TC trifásica del hígado: hepatocarcinoma", "Aneurisma de aorta abdominal roto", "Neumomediastino (síndrome de Boerhaave)"]'::jsonb,0,'Colecciones frente al seno frontal y por encima de la órbita derecha (flechas azules), que entran en la órbita, junto con una colección dentro del cráneo: complicación orbitaria e intracraneal de una sinusitis.','img/cq/6fe5c4cc9da7.jpg'),
('img_tc_aneurisma_aortico','fisio','Tomografía','¿Qué muestra esta imagen?','["Aneurisma del arco aórtico", "ACV isquémico agudo", "Rotura esplénica", "Enfisema centrolobulillar"]'::jsonb,0,'El arco de la aorta está muy dilatado (flecha horizontal) y hay derrame pleural izquierdo (flecha hacia abajo), que puede indicar inflamación alrededor de la aorta o una rotura inminente.','img/cq/176467e98e31.jpg'),
('img_rm_gbm','fisio','RM y mamografía','¿Qué muestra esta imagen?','["RM de cerebro: glioblastoma", "Enfermedad de Creutzfeldt-Jakob", "Macroadenoma hipofisario", "Atrofia multisistémica"]'::jsonb,0,'Resonancia magnética de cerebro de una adulta de 61 años con glioblastoma (colección UPENN-GBM, estudio previo a la cirugía). Corte axial al nivel de los ventrículos laterales, el mismo en dos secuencias: T1 con gadolinio (lo que realza tiene la barrera hematoencefálica rota) y FLAIR (el agua libre del LCR se apaga y…','img/cq/df67fd748c6f.jpg'),
('img_mg','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Mamografía: masa mamaria", "Meningitis por criptococo", "Fractura por estrés del cuboides", "Toxoplasmosis cerebral"]'::jsonb,0,'Mamografía de la mama izquierda en sus dos proyecciones de rutina (película digitalizada de la colección CBIS-DDSM). Hay una masa marcada por los radiólogos de la base de datos; se ve en las dos proyecciones, lo que confirma que es real y no una superposición de tejido.','img/cq/0e65a10be355.jpg'),
('img_rm_lca','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Rotura del ligamento cruzado anterior", "Metástasis vertebral con compresión medular", "Coledocolitiasis en colangiorresonancia", "Rotura meniscal en asa de balde"]'::jsonb,0,'El ligamento cruzado anterior, que normalmente se ve como una banda oscura y tensa del fémur a la tibia, está interrumpido y desflecado (flecha). Se rompe al girar con el pie fijo o al frenar en seco.','img/cq/76afdcee0480.jpg'),
('img_mr_menisco','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Rotura meniscal en asa de balde", "Tumor de partes blandas del muslo", "Necrosis de la cabeza femoral", "Rotura del manguito rotador"]'::jsonb,0,'Corte sagital de la rodilla: el menisco medial tiene una zona anormal (flecha negra) tras una reparación de una rotura en asa de balde. En la RM el menisco sano es un triángulo negro.','img/cq/95d8ea84da05.jpg'),
('img_mr_manguito','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Rotura del manguito rotador", "Mielinólisis pontina", "Lesión del bulbo raquídeo", "Neurocisticercosis"]'::jsonb,0,'En el hombro derecho, el tendón del supraespinoso está interrumpido y hay líquido brillante en el hueco (flechas rojas): rotura del manguito rotador. En este paciente apareció tras una cardioversión eléctrica.','img/cq/b34d8eef5d5d.jpg'),
('img_mr_osteonecrosis','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Necrosis de la cabeza femoral", "Rotura del ligamento cruzado anterior", "Rotura del manguito rotador", "Macroadenoma hipofisario"]'::jsonb,0,'La cabeza del fémur derecho tiene edema (blanco) que baja por el cuello y un hundimiento de la superficie bajo el cartílago (flecha roja): osteonecrosis avanzada (Ficat III).','img/cq/47cd28f82f6c.jpg'),
('img_mr_sarcoma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Tumor de partes blandas del muslo", "Rotura del ligamento cruzado anterior", "Coledocolitiasis en colangiorresonancia", "Siringomielia por banda aracnoidea"]'::jsonb,0,'Masa sólida, lobulada y bien definida en la profundidad del muslo derecho, brillante en T2 con supresión grasa (A) y oscura y heterogénea en T1 (B). Una masa profunda y grande se estudia como posible sarcoma.','img/cq/9bddfa93625b.jpg'),
('img_mr_fx_estres','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Fractura por estrés del cuboides", "Rotura del ligamento cruzado anterior", "Necrosis de la cabeza femoral", "Rotura del manguito rotador"]'::jsonb,0,'Edema en la médula ósea del cuboides (puntas de flecha naranjas) con una línea de fractura (flecha azul): fractura por estrés, que la radiografía al inicio no muestra.','img/cq/d07d08f1cad5.jpg'),
('img_rm_hernia_cervical','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Hernias discales cervicales", "Metástasis vertebral con compresión medular", "Hematoma epidural espinal", "Encefalitis herpética"]'::jsonb,0,'En varios niveles de la columna cervical los discos se salen hacia atrás (flechas) y estrechan el conducto donde va la médula. Si comprimen una raíz dan dolor irradiado al brazo; si comprimen la médula, mielopatía.','img/cq/d611bcd02719.jpg'),
('img_mr_hernia_discal','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Hernia discal lumbar secuestrada", "Espondilodiscitis bacteriana", "Mielitis transversa extensa", "Hernias discales cervicales"]'::jsonb,0,'Corte sagital de la columna lumbar: a nivel L4-L5 hay un fragmento de disco (flecha) que salió y quedó en el conducto, separado del disco. Simulaba un tumor. Comprime las raíces y causa ciática.','img/cq/a2b3f26e6229.jpg'),
('img_mr_mielopatia','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Mielopatía cervical espondilótica", "Siringomielia por banda aracnoidea", "Hematoma epidural espinal", "Mielitis transversa extensa"]'::jsonb,0,'La médula cervical está comprimida en varios niveles por discos y osteofitos (puntas de flecha) y tiene una señal blanca dentro (flecha): sufrimiento de la médula. Da torpeza de manos, marcha inestable e hiperreflexia.','img/cq/d144a2c4c5fe.jpg'),
('img_mr_mielitis','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Mielitis transversa extensa", "Hernia discal lumbar secuestrada", "Espondilodiscitis bacteriana", "Hematoma epidural espinal"]'::jsonb,0,'La médula tiene una señal blanca que empieza en C2-C3 y baja por muchos segmentos (flecha roja): mielitis transversa longitudinalmente extensa (o un infarto medular), en un niño con debilidad y pérdida de sensibilidad.','img/cq/19265afe5439.jpg'),
('img_mr_siringomielia','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Siringomielia por banda aracnoidea", "Hernia discal lumbar secuestrada", "Hematoma epidural espinal", "Mielopatía cervical espondilótica"]'::jsonb,0,'La médula dorsal tiene una muesca en su cara posterior en T8-T9, como un bisturí (flecha), por una banda aracnoidea, y por debajo una cavidad con líquido (siringe).','img/cq/4b20bba878fc.jpg'),
('img_mr_pott','infec','RM y mamografía','¿Qué muestra esta imagen?','["Mal de Pott", "Meduloblastoma", "Hematoma epidural espinal", "Hernias discales cervicales"]'::jsonb,0,'Destrucción de los cuerpos vertebrales de T3 a T5 con compresión de la médula a nivel de T4 (flecha). Parecía un cáncer, pero era tuberculosis de la columna.','img/cq/956c561b0ca7.jpg'),
('img_mr_espondilodiscitis','infec','RM y mamografía','¿Qué muestra esta imagen?','["Espondilodiscitis bacteriana", "Siringomielia por banda aracnoidea", "Hernia discal lumbar secuestrada", "Síndrome de cola de caballo"]'::jsonb,0,'Las vértebras L4 y L5 y el disco entre ellas están afectados, con un absceso en el disco (flecha) y flemón epidural. Infección bacteriana (frecuente por Staphylococcus aureus).','img/cq/c73cdfd8f9a2.jpg'),
('img_mr_cola_caballo','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Síndrome de cola de caballo", "Espondilodiscitis bacteriana", "Hematoma epidural espinal", "Toxoplasmosis cerebral"]'::jsonb,0,'Fractura por estallido de L3 con un fragmento que entra al canal y un hematoma (flecha) que comprime el saco dural de L2 a L5, donde van las raíces de la cola de caballo.','img/cq/0caf00aefa3e.jpg'),
('img_mr_hematoma_ep','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Hematoma epidural espinal", "Síndrome de cola de caballo", "Espondilodiscitis bacteriana", "Mielitis transversa extensa"]'::jsonb,0,'Colección en la parte de atrás del canal en T1-T2 que estrecha mucho el saco dural (flecha): hematoma epidural espontáneo, aquí en un paciente con una crisis hipertensiva. Da dolor brusco y debilidad.','img/cq/0b65c2bee29c.jpg'),
('img_mr_mets_vert','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Metástasis vertebral con compresión medular", "Siringomielia por banda aracnoidea", "Mielopatía cervical espondilótica", "Hernia discal lumbar secuestrada"]'::jsonb,0,'La vértebra T9 está destruida por un tumor (fractura patológica) y una masa de tejido blando se mete al conducto raquídeo y aplasta la médula: compresión medular metastásica, una urgencia oncológica.','img/cq/5412471c17e6.jpg'),
('img_rm_atrofia','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Atrofia cerebral global", "Esclerosis temporal mesial", "Neurocisticercosis", "Hemorragia talámica"]'::jsonb,0,'Los surcos de la corteza están anchos y los ventrículos grandes: el cerebro perdió volumen (flecha azul) y hay algunas manchas blancas en la sustancia blanca. La atrofia es esperable con la edad, pero cuando es marcada y predomina en los hipocampos orienta a enfermedad de Alzheimer.','img/cq/b104a56430d0.jpg'),
('img_rm_toxoplasmosis','infec','RM y mamografía','¿Qué muestra esta imagen?','["Toxoplasmosis cerebral", "Trombosis de senos venosos", "Esclerosis múltiple", "Craneofaringioma"]'::jsonb,0,'Varias lesiones en los ganglios basales con edema alrededor en un paciente con VIH avanzado. Es la causa más frecuente de lesiones cerebrales con efecto de masa en el sida, por reactivación de Toxoplasma gondii.','img/cq/4a095e64ca06.jpg'),
('img_mr_em','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Esclerosis múltiple", "Mielinólisis pontina", "Esclerosis temporal mesial", "Lesión con realce en anillo"]'::jsonb,0,'En FLAIR (el líquido se ve negro y las lesiones blancas) hay varias lesiones ovaladas pegadas a los ventrículos y perpendiculares a ellos (flechas): los "dedos de Dawson", típicos de la esclerosis múltiple, una enfermedad desmielinizante de adultos jóvenes.','img/cq/0fc06addfda1.jpg'),
('img_mr_dwi_embolico','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Infartos cerebrales embólicos", "Encefalomielitis aguda diseminada", "Encefalopatía posterior reversible", "Neurocisticercosis"]'::jsonb,0,'En la secuencia de difusión, las zonas recién infartadas se ven muy blancas: aquí hay varias, en distintos territorios. Eso sugiere émbolos que vienen del corazón; este paciente tenía una endocarditis.','img/cq/25e723441b45.jpg'),
('img_mr_herpes','infec','RM y mamografía','¿Qué muestra esta imagen?','["Encefalitis herpética", "Macroadenoma hipofisario", "Trombosis de senos venosos", "Aneurisma cerebral"]'::jsonb,0,'Hiperintensidad (blanco) en la cara medial del lóbulo temporal izquierdo (flecha negra) y en el hipocampo derecho (flecha blanca). Con fiebre, confusión y convulsiones, es el patrón del virus herpes simple.','img/cq/120bf54b66b6.jpg'),
('img_mr_neurocisticercosis','infec','RM y mamografía','¿Qué muestra esta imagen?','["Neurocisticercosis", "Craneofaringioma", "Absceso cerebral", "Meduloblastoma"]'::jsonb,0,'Lesión del lóbulo frontal derecho (flechas amarillas): quiste con edema alrededor y realce en anillo con contraste (D). Es un cisticerco en fase de degeneración. Primera causa de epilepsia adquirida en zonas como la sierra del Perú.','img/cq/d24adaecdef5.jpg'),
('img_mr_toxo','infec','RM y mamografía','¿Qué muestra esta imagen?','["Lesión con realce en anillo", "Malformación de Chiari tipo 1", "Encefalopatía posterior reversible", "Infartos cerebrales embólicos"]'::jsonb,0,'Lesión temporoparietal izquierda con realce en anillo (flecha azul) que parecía un glioblastoma; resultó ser toxoplasmosis cerebral en un paciente inmunodeprimido. En personas con VIH y CD4 bajos es la primera sospecha.','img/cq/0ecb8e799cde.jpg'),
('img_mr_absceso','infec','RM y mamografía','¿Qué muestra esta imagen?','["Absceso cerebral", "Atrofia multisistémica", "Meduloblastoma", "Adenomiosis"]'::jsonb,0,'Lesión del lóbulo parietal izquierdo con pared que realza en anillo y edema alrededor: absceso cerebral (aquí por Nocardia en un paciente inmunodeprimido). La difusión ayuda a separarlo de un tumor: el pus restringe.','img/cq/2571e9900513.jpg'),
('img_mr_wernicke','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Encefalopatía de Wernicke", "Enfermedad de Creutzfeldt-Jakob", "Encefalopatía posterior reversible", "Encefalomielitis aguda diseminada"]'::jsonb,0,'Señal alta simétrica alrededor del acueducto, en el mesencéfalo (flecha), en un paciente con cirrosis por alcohol. Es la encefalopatía de Wernicke por falta de tiamina (vitamina B1).','img/cq/9808fde8efa3.jpg'),
('img_mr_cjd','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Enfermedad de Creutzfeldt-Jakob", "Encefalomielitis aguda diseminada", "Leucoencefalopatía multifocal progresiva", "Encefalopatía posterior reversible"]'::jsonb,0,'La corteza parietooccipital izquierda se ve brillante en la difusión siguiendo la forma de las circunvoluciones (flechas rojas): el "listón cortical". Con demencia rápida y mioclonías sugiere una enfermedad por priones.','img/cq/88dcde34c280.jpg'),
('img_mr_cavernoma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Lesión del bulbo raquídeo", "Enfermedad de Creutzfeldt-Jakob", "Infartos cerebrales embólicos", "Encefalitis herpética"]'::jsonb,0,'Lesión en el bulbo raquídeo (flechas rojas) vista en varias secuencias, sin sangrado ni realce. Se pensó en un glioma (el paciente tenía neurofibromatosis), pero era una malformación cavernosa.','img/cq/4724d3975fb8.jpg'),
('img_mr_esclerosis_mesial','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Esclerosis temporal mesial", "Encefalopatía posterior reversible", "Enfermedad de Creutzfeldt-Jakob", "Infartos cerebrales embólicos"]'::jsonb,0,'Corte coronal: el hipocampo derecho (círculo) es más pequeño y brillante que el izquierdo, y el asta temporal está más grande. Es la esclerosis temporal mesial, la causa más común de epilepsia focal que no responde a fármacos.','img/cq/6110c71a4318.jpg'),
('img_mr_craneofaringioma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Craneofaringioma", "Meduloblastoma", "Mal de Pott", "Miocarditis"]'::jsonb,0,'Masa quística grande (flecha) que agranda la silla turca y sube por encima de ella. Es un craneofaringioma: puede comprimir el quiasma (pérdida de visión) y la hipófisis (déficit hormonal, aquí con hipoglucemia e hiponatremia).','img/cq/5421f313f5df.jpg'),
('img_mr_hipofisis','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Macroadenoma hipofisario", "Meningitis por criptococo", "Encefalopatía de Wernicke", "Neurocisticercosis"]'::jsonb,0,'Masa en la silla turca que crece hacia arriba, con aspecto de adenoma de hipófisis (en este paciente, dentro del adenoma había además una metástasis de colon, algo muy raro).','img/cq/c9845e627024.jpg'),
('img_mr_meduloblastoma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Meduloblastoma", "Adenomiosis", "Miocarditis", "Mal de Pott"]'::jsonb,0,'Gran masa en la fosa posterior que ocupa el cuarto ventrículo y lo obstruye: meduloblastoma, el tumor cerebral maligno más frecuente en niños. La obstrucción produce hidrocefalia (cefalea matinal, vómitos).','img/cq/94e80c5ba228.jpg'),
('img_mr_chiari','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Malformación de Chiari tipo 1", "Enfermedad de Creutzfeldt-Jakob", "Leucoencefalopatía multifocal progresiva", "Encefalitis herpética"]'::jsonb,0,'Las amígdalas del cerebelo bajan por el agujero magno en forma de punta (flecha blanca) y lo llenan: Chiari tipo 1. Puede dar cefalea al toser y asociarse a siringomielia.','img/cq/af1ae88dc053.jpg'),
('img_mr_trombosis_senos','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Trombosis de senos venosos", "Encefalomielitis aguda diseminada", "Enfermedad de Creutzfeldt-Jakob", "Toxoplasmosis cerebral"]'::jsonb,0,'En la venografía por RM faltan segmentos de los senos venosos (flechas): no hay flujo porque están trombosados. Da cefalea, papiledema, convulsiones; aquí, en una paciente con lupus, llegó a causar ceguera.','img/cq/e108562a45ea.jpg'),
('img_mr_aneurisma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Aneurisma cerebral", "Hemorragia talámica", "Craneofaringioma", "Meduloblastoma"]'::jsonb,0,'Angio-RM del polígono de Willis: pequeño aneurisma sacular de 3,8 mm en la bifurcación de la arteria cerebral media izquierda (flecha). Si se rompe, causa una hemorragia subaracnoidea.','img/cq/2e89a603c8cc.jpg'),
('img_mr_meningioma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Meningioma parasagital", "Meningitis por criptococo", "Trombosis de senos venosos", "Schwannoma vestibular"]'::jsonb,0,'Masa que capta mucho contraste, pegada a la duramadre junto a la línea media, con una "cola" de duramadre engrosada que sale de sus bordes (puntas de flecha): meningioma.','img/cq/26dadca96b9e.jpg'),
('img_mr_schwannoma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Schwannoma vestibular", "Macroadenoma hipofisario", "Encefalopatía de Wernicke", "Mielinólisis pontina"]'::jsonb,0,'Masa grande en el ángulo pontocerebeloso derecho que se mete en el conducto auditivo interno (flecha roja) y comprime el tronco y el cerebelo: schwannoma del nervio vestibular.','img/cq/fedd7a308dd1.jpg'),
('img_mr_hematoma_talamo','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Hemorragia talámica", "Meningioma parasagital", "Meningitis por criptococo", "Craneofaringioma"]'::jsonb,0,'Hematoma en el tálamo izquierdo (flecha) seis semanas después del sangrado. El tálamo, los ganglios basales, la protuberancia y el cerebelo son los sitios típicos de la hemorragia por hipertensión.','img/cq/e7da38cff563.jpg'),
('img_mr_adem','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Encefalomielitis aguda diseminada", "Aneurisma cerebral", "Meningioma parasagital", "Esclerosis múltiple"]'::jsonb,0,'Lesiones blancas en T2 en ambos centros semiovales y coronas radiadas (flechas), en un cuadro agudo tras una infección: encefalomielitis aguda diseminada (EMAD/ADEM).','img/cq/e250b4ad3f53.jpg'),
('img_mr_lmp','infec','RM y mamografía','¿Qué muestra esta imagen?','["Leucoencefalopatía multifocal progresiva", "Metástasis vertebral con compresión medular", "Schwannoma vestibular", "Encefalopatía de Wernicke"]'::jsonb,0,'Lesiones blancas en FLAIR en la sustancia blanca subcortical de ambos hemisferios que crecen en controles sucesivos, sin efecto de masa: leucoencefalopatía multifocal progresiva, por el virus JC en un inmunodeprimido.','img/cq/9ec419e26bad.jpg'),
('img_mr_criptococo','infec','RM y mamografía','¿Qué muestra esta imagen?','["Meningitis por criptococo", "Enfermedad de Creutzfeldt-Jakob", "Aneurisma cerebral", "Esclerosis múltiple"]'::jsonb,0,'Hallazgos de la meningitis por criptococo: meninges que captan contraste (A), hidrocefalia (B), un infarto agudo (C) y espacios perivasculares dilatados en los ganglios basales llenos de hongos, los "pseudoquistes gelatinosos" (D).','img/cq/48862a0a1e9e.jpg'),
('img_mr_pres','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Encefalopatía posterior reversible", "Leucoencefalopatía multifocal progresiva", "Encefalopatía de Wernicke", "Hemorragia talámica"]'::jsonb,0,'Edema blanco en FLAIR en la corteza y sustancia blanca parieto-occipital de ambos lados (flechas): síndrome de encefalopatía posterior reversible (PRES). Aparece con hipertensión muy alta, eclampsia o algunos fármacos.','img/cq/1b33be2cf0fc.jpg'),
('img_mr_mielinolisis','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Mielinólisis pontina", "Infartos cerebrales embólicos", "Hemorragia talámica", "Meduloblastoma"]'::jsonb,0,'Lesión blanca, simétrica y triangular en el centro de la protuberancia (flecha blanca), que se extiende a los pedúnculos cerebelosos medios (flecha azul): mielinólisis pontina central.','img/cq/2c245e8ef6f8.jpg'),
('img_mr_ams','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Atrofia multisistémica", "Trombosis de senos venosos", "Craneofaringioma", "Neurocisticercosis"]'::jsonb,0,'En la protuberancia se dibuja una cruz blanca en T2 (flecha), el signo del "hot cross bun": apoya el diagnóstico de atrofia multisistémica, un parkinsonismo atípico.','img/cq/c3cbbc3bacbf.jpg'),
('img_mr_prostata','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Lesión de la próstata PI-RADS 4", "Coledocolitiasis en colangiorresonancia", "Quiste de colédoco", "Adenoma suprarrenal"]'::jsonb,0,'En la zona periférica derecha de la próstata hay una lesión (flecha roja): oscura en T2 (A), brillante en difusión (B) y oscura en el mapa ADC (C). Es sospechosa de cáncer (PI-RADS 4): se indica biopsia dirigida.','img/cq/1fe38bdb674f.jpg'),
('img_mr_colangio','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Coledocolitiasis en colangiorresonancia", "Leucoencefalopatía multifocal progresiva", "Metástasis vertebral con compresión medular", "Trombo en el ventrículo izquierdo"]'::jsonb,0,'En la colangiorresonancia la bilis se ve blanca: el colédoco está dilatado y en su parte final hay un defecto oscuro (flechas), un cálculo. También quedó una piedra en el muñón del cístico tras una colecistectomía.','img/cq/bd2e77e657a9.jpg'),
('img_mr_hemangioma','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Hemangioma hepático gigante", "Lesión de la próstata PI-RADS 4", "Coledocolitiasis en colangiorresonancia", "Trombo en el ventrículo izquierdo"]'::jsonb,0,'Masa grande y lobulada que ocupa casi todo el lóbulo derecho del hígado y desplaza las venas. Es un hemangioma, el tumor benigno más común del hígado; aquí tan grande que necesitó cirugía.','img/cq/401af54ac5d8.jpg'),
('img_mr_miocarditis','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Miocarditis", "Acretismo placentario", "Nódulo hepático en RM", "Adenomiosis"]'::jsonb,0,'En la RM del corazón, la pared inferolateral del ventrículo izquierdo se ve más brillante (flecha): edema del miocardio por inflamación. Con dolor torácico, troponina alta y coronarias normales, sugiere miocarditis.','img/cq/845cc8641854.jpg'),
('img_mr_adenomiosis','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Adenomiosis", "Nódulo de mama en RM", "Adenoma suprarrenal", "Miocarditis"]'::jsonb,0,'Útero grande con la zona de unión (la capa oscura entre endometrio y miometrio) engrosada y mal definida, llena de pequeños focos quísticos brillantes (puntas de flecha): adenomiosis, endometrio dentro del miometrio.','img/cq/a5c5c6dcc67e.jpg'),
('img_mr_acretismo','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Acretismo placentario", "Hemangioma hepático gigante", "Enfermedad perianal activa", "Lesión de la próstata PI-RADS 4"]'::jsonb,0,'El miometrio detrás de la placenta no se distingue y el útero se abomba hacia afuera en esa zona: signos de placenta acreta, que invade la pared del útero.','img/cq/00161f3612d4.jpg'),
('img_mr_hcc','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Nódulo hepático en RM", "Adenoma suprarrenal", "Adenomiosis", "Quiste de colédoco"]'::jsonb,0,'Lesión exofítica en el segmento VI del hígado: oscura en T1 (A), algo más brillante que el hígado en T2 (B) y que restringe en difusión. En un hígado enfermo, se estudia como posible hepatocarcinoma (LI-RADS).','img/cq/27e97db86473.jpg'),
('img_mr_quiste_coledoco','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Quiste de colédoco", "Hemangioma hepático gigante", "Nódulo hepático en RM", "Miocarditis"]'::jsonb,0,'ColangioRM: vesícula (punta de flecha) y colédoco (flecha). En los cortes coronales el colédoco está muy dilatado en forma de quiste (B, C) y vuelve a ser normal más abajo (D): quiste de colédoco.','img/cq/559ef13b16ca.jpg'),
('img_mr_adenoma_supra','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Adenoma suprarrenal", "Miocarditis", "Adenomiosis", "Quiste de colédoco"]'::jsonb,0,'Nódulo suprarrenal izquierdo (flechas verdes) que se oscurece en la secuencia de "fase opuesta": contiene grasa microscópica. Es un adenoma rico en lípidos, benigno.','img/cq/f3a4a9ff1bbe.jpg'),
('img_mr_trombo_vi','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Trombo en el ventrículo izquierdo", "Coledocolitiasis en colangiorresonancia", "Metástasis vertebral con compresión medular", "Encefalopatía posterior reversible"]'::jsonb,0,'RM cardiaca en 4, 2 y 3 cámaras: cine (izquierda) y realce tardío con gadolinio (derecha). En la punta hay una masa oscura y móvil (recuadros): un trombo en el ventrículo izquierdo, que no capta contraste.','img/cq/a8e345736b92.jpg'),
('img_mr_fistula_anal','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Enfermedad perianal activa", "Lesión de la próstata PI-RADS 4", "Trombo en el ventrículo izquierdo", "Coledocolitiasis en colangiorresonancia"]'::jsonb,0,'En la secuencia STIR, trayecto brillante de inflamación junto al canal anal (flecha): enfermedad perianal activa con fístula, frecuente en la enfermedad de Crohn.','img/cq/38dedfe021e3.jpg'),
('img_mr_mama','fisio','RM y mamografía','¿Qué muestra esta imagen?','["Nódulo de mama en RM", "Adenoma suprarrenal", "Miocarditis", "Adenomiosis"]'::jsonb,0,'Nódulo ovalado de 8 mm en el cuadrante superoexterno de la mama izquierda (flecha) que capta contraste de forma homogénea y lo pierde rápido (curva de lavado): patrón que obliga a biopsiar.','img/cq/ec367a61bf76.jpg'),
('img_eco_hidro','fisio','Ecografía','¿Qué muestra esta imagen?','["Hidronefrosis y quiste renal", "Trombosis venosa profunda femoral", "Trombosis venosa profunda", "Invaginación intestinal"]'::jsonb,0,'Ecografía renal de un adulto (transductor convexo). Según el informe original: hidronefrosis del riñón izquierdo, riñón derecho normal con un quiste medido junto a él (2,75 × 2,52 cm) y vejiga normal. Compara los dos riñones: en el izquierdo, el centro (seno renal), que debería ser blanco, está ocupado por líquido…','img/cq/9058024b64f4.jpg'),
('img_eco_derrame','fisio','Ecografía','¿Qué muestra esta imagen?','["Derrame pleural en ecografía", "Disfunción del ventrículo derecho", "Trombosis venosa profunda", "Absceso dental"]'::jsonb,0,'Ecografía del hemitórax derecho hecha para guiar una toracocentesis: una colección anecoica (negra) sobre el diafragma, con el pulmón colapsado moviéndose dentro del líquido. Paciente con cáncer de pulmón.','img/cq/fb6a818fb85b.jpg'),
('img_mic_leuc','fisio','Microscopía','¿Qué muestra esta imagen?','["Leucemias agudas: blastos", "Adenocarcinoma de próstata", "Adenocarcinoma colorrectal", "Trypanosoma cruzi"]'::jsonb,0,'Campos reales de aspirados de médula ósea de niños con leucemia, con las células clasificadas por hematólogos del estudio. La médula está tomada por blastos: células grandes, núcleo con cromatina fina y nucléolos, poco citoplasma. Se compara el aspecto de los tres linajes. El tipo exacto se confirma con citometría de…','img/cq/7051dbbfea35.jpg'),
('img_mic_falciforme','fisio','Microscopía','¿Qué muestra esta imagen?','["Drepanocitos", "Esquistocitos", "Esferocitos", "Malaria mixta"]'::jsonb,0,'Frotis de sangre periférica con glóbulos rojos alargados en forma de hoz (drepanocitos). Es la hemoglobina S, que se polimeriza cuando falta oxígeno. Este paciente tuvo una crisis aplásica por parvovirus B19.','img/cq/5ab72349b13b.jpg'),
('img_mic_esquistocitos','fisio','Microscopía','¿Qué muestra esta imagen?','["Esquistocitos", "Anemia ferropénica", "Esferocitos", "Drepanocitos"]'::jsonb,0,'Frotis con glóbulos rojos rotos, en forma de casco o triángulo (esquistocitos): se cortan al pasar por vasos pequeños llenos de microtrombos. Aquí, en una púrpura trombótica trombocitopénica.','img/cq/391150b1371a.jpg'),
('img_mic_vivax','infec','Microscopía','¿Qué muestra esta imagen?','["Malaria por P. vivax", "Leucemia promielocítica aguda", "Leucemia linfocítica crónica", "Malaria mixta"]'::jsonb,0,'Gota fina teñida con Giemsa: glóbulos rojos agrandados, con puntitos (granulaciones de Schüffner) y parásitos dentro (trofozoítos y esquizontes) de Plasmodium vivax, la especie más común en la Amazonía peruana.','img/cq/687dcc3070f3.jpg'),
('img_mic_mixta','infec','Microscopía','¿Qué muestra esta imagen?','["Malaria mixta", "Anillos de Cabot", "Linfocitos atípicos", "Malaria por P. vivax"]'::jsonb,0,'En el mismo frotis hay un gametocito redondo de P. vivax (flecha azul) y uno alargado "en banana" de P. falciparum (flecha roja): infección mixta.','img/cq/0682bf381576.jpg'),
('img_mic_ferropenica','fisio','Microscopía','¿Qué muestra esta imagen?','["Anemia ferropénica", "Malaria mixta", "Esferocitos", "Esquistocitos"]'::jsonb,0,'Glóbulos rojos pequeños y pálidos (centro claro grande) y algunas formas alargadas "en lápiz" (flecha negra): anemia microcítica hipocrómica por falta de hierro.','img/cq/a9e54ad77c18.jpg'),
('img_mic_cabot','fisio','Microscopía','¿Qué muestra esta imagen?','["Anillos de Cabot", "Malaria mixta", "Esferocitos", "Drepanocitos"]'::jsonb,0,'Dentro de un glóbulo rojo grande hay un anillo fino (flecha verde): un anillo de Cabot, resto del huso de la división que aparece en la eritropoyesis anormal del déficit de B12.','img/cq/535c4a326838.jpg'),
('img_mic_hipersegmentado','fisio','Microscopía','¿Qué muestra esta imagen?','["Neutrófilo hipersegmentado", "Leucemia linfocítica crónica", "Leucemia promielocítica aguda", "Anillos de Cabot"]'::jsonb,0,'Neutrófilo con muchos lóbulos en el núcleo (flecha roja), ovalocitos y algún esquistocito (flecha amarilla): déficit de B12 que simuló una microangiopatía trombótica.','img/cq/5895abce6db5.jpg'),
('img_mic_llc','fisio','Microscopía','¿Qué muestra esta imagen?','["Leucemia linfocítica crónica", "Anillos de Cabot", "Linfocitos atípicos", "Neutrófilo hipersegmentado"]'::jsonb,0,'Biopsia de ganglio linfático reemplazada por láminas de linfocitos pequeños y uniformes: infiltración por LLC, la leucemia más frecuente en adultos mayores. En sangre se ven "células en mancha".','img/cq/70e30e5827b5.jpg'),
('img_mic_auer','fisio','Microscopía','¿Qué muestra esta imagen?','["Leucemia promielocítica aguda", "Protoescólices de Echinococcus", "Anillos de Cabot", "Leucemia mieloide crónica"]'::jsonb,0,'Promielocitos llenos de gránulos con agujas rosadas en el citoplasma (bastones de Auer, rotulados por los autores); algunos con haces de bastones. Es la LMA M3, que se asocia a CID.','img/cq/3e08f78037f9.jpg'),
('img_mic_atipicos','fisio','Microscopía','¿Qué muestra esta imagen?','["Linfocitos atípicos", "Leucemia mieloide crónica", "Leucemia promielocítica aguda", "Malaria mixta"]'::jsonb,0,'Linfocitos grandes con citoplasma azul que "abraza" a los glóbulos rojos vecinos: linfocitos atípicos (reactivos). Aquí por citomegalovirus; la causa más común es el virus de Epstein-Barr.','img/cq/ea3e35d492b5.jpg'),
('img_mic_esferocitos','fisio','Microscopía','¿Qué muestra esta imagen?','["Esferocitos", "Anemia ferropénica", "Drepanocitos", "Malaria mixta"]'::jsonb,0,'Entre glóbulos rojos normales hay algunos más pequeños, redondos y densos, sin la palidez del centro (flechas): esferocitos. Perdieron membrana y el bazo los destruye. Aquí, en una anemia hemolítica autoinmune por anticuerpos calientes.','img/cq/3d7736664ae3.jpg'),
('img_mic_lmc','fisio','Microscopía','¿Qué muestra esta imagen?','["Leucemia mieloide crónica", "Linfocitos atípicos", "Malaria por P. vivax", "Anillos de Cabot"]'::jsonb,0,'Sangre con muchísimos leucocitos de la serie granulocítica en todas sus etapas: mielocitos, metamielocitos, cayados y neutrófilos, como si la médula se volcara a la sangre. Es la leucemia mieloide crónica, causada por el cromosoma Filadelfia (BCR-ABL).','img/cq/c0066d9a9fb2.jpg'),
('img_mic_neumococo','infec','Microscopía','¿Qué muestra esta imagen?','["Diplococos grampositivos", "Amastigotes de Leishmania", "Criptococos en tejido", "Leishmaniasis cutánea"]'::jsonb,0,'Esputo con neutrófilos (rosados) y abundantes cocos morados en pares, alargados como punta de lanza: diplococos grampositivos lanceolados, típicos de Streptococcus pneumoniae.','img/cq/0160c8049f87.jpg'),
('img_mic_diplococos','infec','Microscopía','¿Qué muestra esta imagen?','["Diplococos gramnegativos", "Amastigotes de Leishmania", "Larva de Strongyloides en esputo", "Rueda de timón"]'::jsonb,0,'Gram de esputo con muchos neutrófilos y pequeños cocos rosados en pares (diplococos gramnegativos). En este paciente creció Neisseria meningitidis; Moraxella se ve igual.','img/cq/16d7d6433e94.jpg'),
('img_mic_baar','infec','Microscopía','¿Qué muestra esta imagen?','["Bacilos ácido-alcohol resistentes", "Amastigotes de Leishmania", "Diplococos grampositivos", "Candida con seudohifas"]'::jsonb,0,'Bacilos rojos finos (flechas) sobre fondo azul: BAAR, micobacterias. En este caso venían de leche de vaca (tuberculosis bovina, M. bovis), pero así se ve también en la baciloscopía de esputo.','img/cq/f79e243025fd.jpg'),
('img_mic_candida','infec','Microscopía','¿Qué muestra esta imagen?','["Candida con seudohifas", "Parasitismo masivo por Bartonella", "Huevo de Ascaris con larva", "Giardia en biopsia duodenal"]'::jsonb,0,'(A) Montaje con KOH: levaduras en gemación y seudohifas (flecha). (B) En el Gram, las levaduras son grampositivas (moradas). Candidiasis vulvovaginal, frecuente en el embarazo.','img/cq/92c1786a4e8a.jpg'),
('img_mic_tinta_china','infec','Microscopía','¿Qué muestra esta imagen?','["Criptococo en tinta china", "Bacilos ácido-alcohol resistentes", "Leishmaniasis cutánea", "Criptococos en tejido"]'::jsonb,0,'Con tinta china el fondo se ve oscuro y la levadura queda rodeada por un halo claro (su cápsula), con una yema (flecha roja): Cryptococcus neoformans en el LCR de un paciente con meningitis.','img/cq/59b9e9537931.jpg'),
('img_mic_cripto_pas','infec','Microscopía','¿Qué muestra esta imagen?','["Criptococos en tejido", "Bartonella bacilliformis", "Esporotricosis", "Rueda de timón"]'::jsonb,0,'Grupos de levaduras redondas con cápsula, teñidas de rosado-morado con PAS, invadiendo la glándula suprarrenal: criptococosis diseminada en una autopsia.','img/cq/f3dfce475309.jpg'),
('img_mic_ascaris','infec','Microscopía','¿Qué muestra esta imagen?','["Huevo de Ascaris con larva", "Leishmaniasis cutánea", "Trypanosoma cruzi", "Diplococos gramnegativos"]'::jsonb,0,'Huevo de Ascaris lumbricoides de cáscara gruesa y mamelonada, del que sale la larva infectante. Los huevos llegan al suelo con las heces y se tragan con agua o verduras mal lavadas.','img/cq/9cf6d45fb5f7.jpg'),
('img_mic_protoescolices','infec','Microscopía','¿Qué muestra esta imagen?','["Protoescólices de Echinococcus", "Bacilos ácido-alcohol resistentes", "Parasitismo masivo por Bartonella", "Bartonella bacilliformis"]'::jsonb,0,'Protoescólices (las futuras cabezas del parásito) del líquido de un quiste hidatídico. Los no teñidos están vivos (flecha azul). Su presencia confirma la hidatidosis.','img/cq/33e6fadd77e3.jpg'),
('img_mic_lsh_amastigotes','infec','Microscopía','¿Qué muestra esta imagen?','["Amastigotes de Leishmania", "Huevo de Fasciola hepatica", "Larva de Strongyloides en esputo", "Bacilos ácido-alcohol resistentes"]'::jsonb,0,'Macrófagos llenos de puntitos ovalados de 1–5 µm: amastigotes de Leishmania, cada uno con núcleo (flecha amarilla) y cinetoplasto (flecha verde). Aquí en el estómago de un paciente inmunodeprimido.','img/cq/ba948fc4b9f6.jpg'),
('img_mic_lsh_frotis','infec','Microscopía','¿Qué muestra esta imagen?','["Leishmaniasis cutánea", "Parasitismo masivo por Bartonella", "Rueda de timón", "Trypanosoma cruzi"]'::jsonb,0,'Frotis de la piel teñido con Giemsa: abundantes amastigotes (flechas negras) libres y dentro de células. Es el examen directo más simple para la leishmaniasis cutánea.','img/cq/0b0462360bd9.jpg'),
('img_mic_chagas','infec','Microscopía','¿Qué muestra esta imagen?','["Trypanosoma cruzi", "Huevo de Fasciola hepatica", "Criptococo en tinta china", "Leishmaniasis cutánea"]'::jsonb,0,'Entre los glóbulos rojos hay parásitos alargados en forma de C o S, con un punto grande en un extremo (cinetoplasto): tripomastigotes de T. cruzi. Aquí, transmitidos por un corazón trasplantado.','img/cq/79c86babd6ee.jpg'),
('img_mic_bartonella','infec','Microscopía','¿Qué muestra esta imagen?','["Bartonella bacilliformis", "Rueda de timón", "Leishmaniasis cutánea", "Esporotricosis"]'::jsonb,0,'Bacilos y cocos pequeños dentro de los glóbulos rojos (flecha): Bartonella bacilliformis en la fase aguda (fiebre de la Oroya). Es una enfermedad de valles interandinos del Perú.','img/cq/13d3a61c655a.jpg'),
('img_mic_bartonella2','infec','Microscopía','¿Qué muestra esta imagen?','["Parasitismo masivo por Bartonella", "Candida con seudohifas", "Trypanosoma cruzi", "Criptococo en tinta china"]'::jsonb,0,'Casi todos los glóbulos rojos tienen bacilos y cocos de B. bacilliformis: parasitismo intenso de la fiebre de la Oroya, con hemólisis grave.','img/cq/0899ebc7f91f.jpg'),
('img_mic_fasciola','infec','Microscopía','¿Qué muestra esta imagen?','["Huevo de Fasciola hepatica", "Trofozoítos de Entamoeba histolytica", "Diplococos grampositivos", "Trypanosoma cruzi"]'::jsonb,0,'Huevo grande, ovalado, de color amarillento y con un opérculo (tapita) en un extremo. La fasciolosis es frecuente en los valles interandinos del Perú: se adquiere comiendo berros o lechugas regadas con agua contaminada.','img/cq/9abf2bfcbedb.jpg'),
('img_mic_giardia','infec','Microscopía','¿Qué muestra esta imagen?','["Giardia en biopsia duodenal", "Larva de Strongyloides en esputo", "Diplococos gramnegativos", "Criptococos en tejido"]'::jsonb,0,'Sobre la superficie de las vellosidades del duodeno se ven trofozoítos en forma de lágrima o de pera (flecha). Giardia se pega al epitelio y daña la absorción.','img/cq/e36605b23c84.jpg'),
('img_mic_entamoeba','infec','Microscopía','¿Qué muestra esta imagen?','["Trofozoítos de Entamoeba histolytica", "Giardia en biopsia duodenal", "Huevo de Ascaris con larva", "Criptococos en tejido"]'::jsonb,0,'Mucosa del colon ulcerada con trofozoítos grandes que tienen glóbulos rojos dentro (flechas): eritrofagocitosis, el dato que distingue a E. histolytica de las amebas no patógenas.','img/cq/a9e237ccb456.jpg'),
('img_mic_strongyloides','infec','Microscopía','¿Qué muestra esta imagen?','["Larva de Strongyloides en esputo", "Candida con seudohifas", "Protoescólices de Echinococcus", "Diplococos grampositivos"]'::jsonb,0,'Larva larga y fina en una muestra de esputo. Strongyloides stercoralis puede reinfectar al mismo paciente; con corticoides o HTLV-1 se multiplica sin control y las larvas pasan a los pulmones (síndrome de hiperinfección).','img/cq/7d7cd62883d8.jpg'),
('img_mic_paracoccidioides','infec','Microscopía','¿Qué muestra esta imagen?','["Rueda de timón", "Trypanosoma cruzi", "Esquistocitos", "Glioblastoma"]'::jsonb,0,'Levaduras grandes de pared gruesa; una de ellas tiene muchas yemas pequeñas alrededor, como el timón de un barco (flecha). Es Paracoccidioides, el hongo de la paracoccidioidomicosis, presente en la selva y ceja de selva del Perú.','img/cq/333e6279bcec.jpg'),
('img_mic_esporotricosis','infec','Microscopía','¿Qué muestra esta imagen?','["Esporotricosis", "Candida con seudohifas", "Leishmaniasis cutánea", "Huevo de Fasciola hepatica"]'::jsonb,0,'Biopsia de piel con pequeñas levaduras que se tiñen con PAS. Sporothrix entra por una herida con plantas o tierra (o arañazo de gato) y forma nódulos que suben por el trayecto de los linfáticos. Es frecuente en la sierra del Perú (Abancay, Cusco).','img/cq/ddac8c42bafc.jpg'),
('img_mic_cristales','fisio','Microscopía','¿Qué muestra esta imagen?','["Cristales en líquido sinovial", "Depósito de pirofosfato de calcio", "Glomerulonefritis con semilunas", "Levaduras en orina"]'::jsonb,0,'Líquido sinovial con luz polarizada. (A) Cristal romboidal de pirofosfato de calcio, débilmente birrefringente. (B) Cristal en aguja de urato monosódico, fuertemente birrefringente (dentro de un leucocito).','img/cq/9920c7b8cc8f.jpg'),
('img_mic_cppd_tejido','fisio','Microscopía','¿Qué muestra esta imagen?','["Depósito de pirofosfato de calcio", "Trofozoítos de Entamoeba histolytica", "Cristales en líquido sinovial", "Leucocitos en orina"]'::jsonb,0,'Biopsia con abundantes depósitos cristalinos angulares y alargados (flechas): enfermedad por depósito de pirofosfato de calcio en forma de masa ("tumoral").','img/cq/4bd088cf957e.jpg'),
('img_mic_coilocito','infec','Microscopía','¿Qué muestra esta imagen?','["Coilocito en orina", "Esquistocitos", "Hepatocarcinoma", "Esferocitos"]'::jsonb,0,'Célula escamosa del sedimento urinario con un halo claro alrededor del núcleo (flecha): un coilocito, cambio típico del virus del papiloma humano (VPH).','img/cq/826a1dbb9b88.jpg'),
('img_mic_piuria','infec','Microscopía','¿Qué muestra esta imagen?','["Leucocitos en orina", "Levaduras en orina", "Coilocito en orina", "Hepatocarcinoma"]'::jsonb,0,'Orina fresca sin teñir con muchos leucocitos (neutrófilos): células redondas y granulosas, algo más grandes que un hematíe (flechas). Es la piuria de la infección urinaria.','img/cq/30239e0b0f39.jpg'),
('img_mic_levaduras_orina','infec','Microscopía','¿Qué muestra esta imagen?','["Levaduras en orina", "Leucocitos en orina", "Cristales en líquido sinovial", "Tumor filoides"]'::jsonb,0,'Levaduras ovaladas, algunas en gemación (flechas), en orina fresca sin teñir: Candida albicans. Frecuente con sonda vesical, diabetes o antibióticos.','img/cq/dfc00943864b.jpg'),
('img_mic_granuloma_tb','infec','Microscopía','¿Qué muestra esta imagen?','["Granuloma tuberculoso", "Miocarditis linfocítica", "Adenocarcinoma de próstata", "Esteatohepatitis"]'::jsonb,0,'Granuloma con una célula gigante multinucleada con los núcleos en herradura en la periferia (célula de Langhans), en una tuberculosis ileocecal.','img/cq/b466a0e540bd.jpg'),
('img_mic_sarcoidosis','fisio','Microscopía','¿Qué muestra esta imagen?','["Granulomas no caseificantes", "Melanoma de extensión superficial", "Metástasis ganglionar de mama", "Adenocarcinoma colorrectal"]'::jsonb,0,'Ganglio con varios granulomas compactos (círculos blancos) sin necrosis central: granulomas no caseificantes, típicos de la sarcoidosis. Aquí con hipercalcemia.','img/cq/b2966399a4f5.jpg'),
('img_mic_celiaca','fisio','Microscopía','¿Qué muestra esta imagen?','["Enfermedad celíaca", "Granulomas no caseificantes", "Esteatohepatitis", "Glioblastoma"]'::jsonb,0,'Biopsia del duodeno sin vellosidades (mucosa plana) y con criptas alargadas: atrofia vellositaria con hiperplasia de criptas, por la reacción al gluten.','img/cq/4a3ac7469d70.jpg'),
('img_mic_adenoca_colon','fisio','Microscopía','¿Qué muestra esta imagen?','["Adenocarcinoma colorrectal", "Granulomas no caseificantes", "Glomerulonefritis con semilunas", "Metástasis ganglionar de mama"]'::jsonb,0,'Adenocarcinoma de colon con nidos pequeños de células tumorales rodeados por un espacio claro (patrón micropapilar), que es más agresivo.','img/cq/8f3afe883223.jpg'),
('img_mic_hcc','fisio','Microscopía','¿Qué muestra esta imagen?','["Hepatocarcinoma", "Miocarditis linfocítica", "Tumor filoides", "Glioblastoma"]'::jsonb,0,'Células tumorales parecidas a hepatocitos, en trabéculas gruesas y nidos sólidos, con núcleos atípicos: carcinoma hepatocelular (aquí metastásico en el estómago).','img/cq/6bd326bb0057.jpg'),
('img_mic_iam','fisio','Microscopía','¿Qué muestra esta imagen?','["Infarto agudo de miocardio", "Carcinoma de células pequeñas", "Enfermedad celíaca", "Cirrosis hepática"]'::jsonb,0,'(A) Miocardio necrótico: fibras muy rosadas, sin estrías ni núcleos (necrosis coagulativa). (B) Comparación con zona menos dañada.','img/cq/5521d2d9c959.jpg'),
('img_mic_miocarditis','fisio','Microscopía','¿Qué muestra esta imagen?','["Miocarditis linfocítica", "Mola hidatiforme completa", "Linfoma de Hodgkin", "Nefropatía membranosa"]'::jsonb,0,'Infiltrado denso de linfocitos entre las fibras del miocardio, con fibras dañadas: miocarditis linfocítica (criterio de Dallas), en este paciente recurrente.','img/cq/a4d75b416880.jpg'),
('img_mic_cristales_colesterol','fisio','Microscopía','¿Qué muestra esta imagen?','["Ateroembolia", "Esferocitos", "Glioblastoma", "Tumor filoides"]'::jsonb,0,'Arteria pequeña del riñón con hendiduras alargadas vacías (el colesterol se disolvió al procesar) y reacción de la íntima: émbolos de colesterol tras un cateterismo ("síndrome del dedo azul").','img/cq/b969518d079c.jpg'),
('img_mic_microcitico','fisio','Microscopía','¿Qué muestra esta imagen?','["Carcinoma de células pequeñas", "Glomerulonefritis con semilunas", "Hepatocarcinoma", "Mola hidatiforme completa"]'::jsonb,0,'Biopsia bronquial con células tumorales pequeñas, casi sin citoplasma, cromatina fina y núcleos que se moldean entre sí: carcinoma de células pequeñas (microcítico).','img/cq/eb31ff3ffdf3.jpg'),
('img_mic_semilunas','fisio','Microscopía','¿Qué muestra esta imagen?','["Glomerulonefritis con semilunas", "Melanoma de extensión superficial", "Bacilos ácido-alcohol resistentes", "Granulomas no caseificantes"]'::jsonb,0,'Glomérulo con una semiluna (flecha): proliferación de células en el espacio de Bowman que comprime el ovillo. Aquí por vasculitis ANCA-MPO. Clínicamente: glomerulonefritis rápidamente progresiva.','img/cq/eba15163357c.jpg'),
('img_mic_membranosa','fisio','Microscopía','¿Qué muestra esta imagen?','["Nefropatía membranosa", "Adenocarcinoma colorrectal", "Miocarditis linfocítica", "Mola hidatiforme completa"]'::jsonb,0,'Con plata, la membrana basal del capilar glomerular está engrosada y tiene pequeñas espículas (flecha roja). Es la nefropatía membranosa, causa común de síndrome nefrótico en adultos; aquí asociada a cáncer de pulmón.','img/cq/26d038a1f89b.jpg'),
('img_mic_hashimoto','fisio','Microscopía','¿Qué muestra esta imagen?','["Tiroiditis de Hashimoto", "Adenocarcinoma colorrectal", "Adenocarcinoma de próstata", "Linfoma de Hodgkin"]'::jsonb,0,'Tiroides con infiltrado intenso de linfocitos que forma folículos linfoides con centros germinales (asteriscos); quedan pocos folículos tiroideos. Es la causa más común de hipotiroidismo en zonas con yodo suficiente.','img/cq/415368cd6cd8.jpg'),
('img_mic_mets_ganglio','fisio','Microscopía','¿Qué muestra esta imagen?','["Metástasis ganglionar de mama", "Melanoma de extensión superficial", "Adenocarcinoma de próstata", "Esteatohepatitis"]'::jsonb,0,'Biopsia de un ganglio axilar cuya arquitectura normal fue reemplazada por nidos de carcinoma ductal: metástasis ganglionar.','img/cq/26e833f813a8.jpg'),
('img_mic_filoides','fisio','Microscopía','¿Qué muestra esta imagen?','["Tumor filoides", "Mola hidatiforme completa", "Granuloma tuberculoso", "Adenocarcinoma colorrectal"]'::jsonb,0,'Tumor de mama con hendiduras en forma de hoja revestidas de epitelio y estroma abundante: tumor filoides, primo del fibroadenoma pero de crecimiento rápido.','img/cq/4b0232295204.jpg'),
('img_mic_mola','fisio','Microscopía','¿Qué muestra esta imagen?','["Mola hidatiforme completa", "Esteatohepatitis", "Nefropatía membranosa", "Tumor filoides"]'::jsonb,0,'Vellosidades coriales grandes, edematosas y de forma irregular, con proliferación del trofoblasto alrededor: mola completa (aquí, en una trompa).','img/cq/cbbb634ef1fc.jpg'),
('img_mic_prostata','fisio','Microscopía','¿Qué muestra esta imagen?','["Adenocarcinoma de próstata", "Melanoma de extensión superficial", "Glomerulonefritis con semilunas", "Granulomas no caseificantes"]'::jsonb,0,'Glándulas tumorales bien formadas (flecha azul) y otras fusionadas o cribiformes (flecha roja): adenocarcinoma de próstata Gleason 7 (3 + 4).','img/cq/092a8c0f5367.jpg'),
('img_mic_melanoma','fisio','Microscopía','¿Qué muestra esta imagen?','["Melanoma de extensión superficial", "Carcinoma de células pequeñas", "Nefropatía membranosa", "Tiroiditis de Hashimoto"]'::jsonb,0,'Piel con melanocitos atípicos grandes, muy pigmentados, en la unión dermoepidérmica y subiendo por la epidermis: melanoma de extensión superficial.','img/cq/92b5d9365b20.jpg'),
('img_mic_basocelular','fisio','Microscopía','¿Qué muestra esta imagen?','["Carcinoma basocelular", "Ateroembolia", "Cirrosis hepática", "Enfermedad celíaca"]'::jsonb,0,'Nidos de células basaloides en la dermis, con núcleos alineados en el borde (empalizada) y una retracción del estroma alrededor: carcinoma basocelular, el cáncer de piel más frecuente.','img/cq/53438d848ae2.jpg'),
('img_mic_glioblastoma','fisio','Microscopía','¿Qué muestra esta imagen?','["Glioblastoma", "Hepatocarcinoma", "Esferocitos", "Ateroembolia"]'::jsonb,0,'Zonas de necrosis rodeadas por células tumorales alineadas (flechas blancas): necrosis en seudoempalizada, sello del glioblastoma, el tumor cerebral primario maligno más frecuente en adultos.','img/cq/69e0fbbe5e2b.jpg'),
('img_mic_hodgkin','fisio','Microscopía','¿Qué muestra esta imagen?','["Linfoma de Hodgkin", "Carcinoma basocelular", "Hepatocarcinoma", "Glioblastoma"]'::jsonb,0,'Células grandes con núcleo doble y nucléolos prominentes (Reed-Sternberg, flechas amarillas) y células de Hodgkin mononucleares (flechas rojas) entre linfocitos y eosinófilos.','img/cq/cf3aaaa6e51b.jpg'),
('img_mic_mieloma','fisio','Microscopía','¿Qué muestra esta imagen?','["Mieloma múltiple", "Infarto agudo de miocardio", "Linfoma de Hodgkin", "Ateroembolia"]'::jsonb,0,'Médula ósea dominada por células plasmáticas: núcleo excéntrico, citoplasma abundante y halo claro junto al núcleo (flecha). Mieloma múltiple.','img/cq/0f340498f1f1.jpg'),
('img_mic_esteatohepatitis','fisio','Microscopía','¿Qué muestra esta imagen?','["Esteatohepatitis", "Tiroiditis de Hashimoto", "Enfermedad celíaca", "Mola hidatiforme completa"]'::jsonb,0,'Hígado con gotas grandes de grasa (huecos blancos redondos), neutrófilos en el lobulillo (flechas negras) y un hepatocito hinchado y claro (balonamiento, flecha amarilla). Grasa + inflamación + daño celular = esteatohepatitis, que puede avanzar a cirrosis.','img/cq/51aa28d3c440.jpg'),
('img_mic_cirrosis','fisio','Microscopía','¿Qué muestra esta imagen?','["Cirrosis hepática", "Adenocarcinoma colorrectal", "Enfermedad celíaca", "Esteatohepatitis"]'::jsonb,0,'La arquitectura normal del hígado desapareció: hay nódulos redondos de hepatocitos rodeados por bandas de fibrosis que los separan. Eso es la cirrosis: daño crónico, cicatriz y regeneración desordenada.','img/cq/323284704557.jpg'),
('img_mic_epidermoide','fisio','Microscopía','¿Qué muestra esta imagen?','["Carcinoma epidermoide", "Mola hidatiforme completa", "Cirrosis hepática", "Mieloma múltiple"]'::jsonb,0,'Nidos de células escamosas atípicas de citoplasma rosado y, en el centro, láminas de queratina en capas concéntricas (perlas de queratina). Es el carcinoma epidermoide o escamoso bien diferenciado.','img/cq/efe8dc75d543.jpg'),
('img_eco_aaa','fisio','Ecografía','¿Qué muestra esta imagen?','["Aneurisma de aorta abdominal", "Aneurisma de aorta abdominal grande", "Trombosis venosa profunda", "Absceso dental"]'::jsonb,0,'Ecografía abdominal de un varón de 79 años (estudio de estadificación de otra enfermedad). La aorta distal mide unos 4 cm de diámetro (medidas originales del estudio, en la esquina), mientras que más arriba mide ≈ 2,5 cm: es un aneurisma de aorta abdominal (diámetro ≥ 3 cm o 1,5 veces el segmento normal). Textos…','img/cq/0850e83b23d0.jpg'),
('img_eco_tvp','fisio','Ecografía','¿Qué muestra esta imagen?','["Trombosis venosa profunda", "Hidronefrosis y quiste renal", "Derrame pleural en ecografía", "Quiste de ovario gigante"]'::jsonb,0,'Eco-Doppler venoso de miembros inferiores por dolor en la pierna izquierda. El informe original del estudio describe una trombosis venosa profunda no oclusiva en la vena femoral común y la femoral superficial proximal izquierdas; el lado derecho es normal.','img/cq/521490a0708d.jpg'),
('img_us_litiasis_ves','fisio','Ecografía','¿Qué muestra esta imagen?','["Litiasis vesicular", "Hígado cirrótico", "Apendicitis aguda", "Esplenomegalia"]'::jsonb,0,'Dentro de la vesícula (bolsa negra, con bilis) hay una imagen muy brillante (flecha) que deja una sombra oscura detrás: es un cálculo. A la derecha, con el paciente de costado, el mismo cálculo se movió: los cálculos caen a la parte más baja.','img/cq/cefeb54409bf.jpg'),
('img_us_colecistitis_ag','fisio','Ecografía','¿Qué muestra esta imagen?','["Colecistitis aguda", "Gas dentro del riñón", "Poliquistosis renal", "Absceso hepático amebiano"]'::jsonb,0,'Vesícula grande y tensa, con material ecogénico en su interior (barro biliar, asterisco) y pared en el límite alto de grosor (punta de flecha). Con dolor en hipocondrio derecho, fiebre y Murphy positivo, apoya una colecistitis aguda (en este paciente había además una lesión del hígado).','img/cq/b27e43fc72aa.jpg'),
('img_us_apendicitis_ag','fisio','Ecografía','¿Qué muestra esta imagen?','["Apendicitis aguda", "Gas dentro del riñón", "Colecistitis aguda", "Absceso hepático amebiano"]'::jsonb,0,'En la fosa ilíaca derecha se ve una estructura tubular ciega, dilatada, que no se aplasta al presionar con el transductor: es el apéndice inflamado. Es el método de elección en niños y embarazadas porque no usa radiación.','img/cq/d2decef0ea14.jpg'),
('img_us_litiasis_renal','fisio','Ecografía','¿Qué muestra esta imagen?','["Cálculo en la pelvis renal", "Hidronefrosis con adelgazamiento del riñón", "Derrame pleural en ecografía", "Esplenomegalia"]'::jsonb,0,'En el centro del riñón derecho, donde está la pelvis renal, hay una imagen muy brillante con sombra acústica detrás: un cálculo grande. (Este paciente tenía también un tumor en el mismo riñón.)','img/cq/e9adfa7a5cdb.jpg'),
('img_us_hidroureteronefrosis','fisio','Ecografía','¿Qué muestra esta imagen?','["Hidronefrosis con adelgazamiento del riñón", "Absceso hepático amebiano", "Cálculo en la pelvis renal", "Estenosis hipertrófica del píloro"]'::jsonb,0,'El sistema colector del riñón está muy dilatado (zonas negras, flecha) y la corteza que lo rodea se ve delgada: la orina se acumuló durante tiempo por una obstrucción más abajo. En este paciente la orina llegó incluso al tórax.','img/cq/7b51e63eb32d.jpg'),
('img_us_retencion','fisio','Ecografía','¿Qué muestra esta imagen?','["Retención urinaria", "Absceso hepático amebiano", "Apendicitis aguda", "Esplenomegalia"]'::jsonb,0,'Vejiga muy distendida (gran área negra) medida después de que el paciente intentó orinar: queda mucha orina. Es retención urinaria; en este paciente se debía a una neuropatía (Guillain-Barré).','img/cq/c8e8b99dd498.jpg'),
('img_us_poliquistosis','fisio','Ecografía','¿Qué muestra esta imagen?','["Poliquistosis renal", "Gas dentro del riñón", "Colédoco dilatado", "Retención urinaria"]'::jsonb,0,'El riñón derecho está ocupado por muchos quistes de distinto tamaño (asteriscos): poliquistosis renal autosómica dominante. Puede dar hematuria, hipertensión, dolor en flanco y, con los años, insuficiencia renal.','img/cq/9ab2ee235f79.jpg'),
('img_us_esplenomegalia','fisio','Ecografía','¿Qué muestra esta imagen?','["Esplenomegalia", "Absceso hepático amebiano", "Angiomiolipoma renal", "Apendicitis aguda"]'::jsonb,0,'Corte longitudinal del bazo con su eje largo medido (línea): unos 15 cm, mayor que lo normal. En este paciente la causa fue una anemia hemolítica hereditaria.','img/cq/f312d2bd1ac4.jpg'),
('img_us_absceso_hep','infec','Ecografía','¿Qué muestra esta imagen?','["Absceso hepático amebiano", "Cálculo en la pelvis renal", "Colecistitis aguda", "Hígado cirrótico"]'::jsonb,0,'Gran lesión redondeada, hipoecoica (gris oscuro) y bien delimitada en el lóbulo derecho del hígado: un absceso amebiano. Típico en un adulto con fiebre y dolor en hipocondrio derecho tras una diarrea.','img/cq/909c65d2dcbf.jpg'),
('img_us_hidatidico','fisio','Ecografía','¿Qué muestra esta imagen?','["Quiste hidatídico roto", "Absceso hepático amebiano", "Angiomiolipoma renal", "Gas dentro del riñón"]'::jsonb,0,'Dentro de la vesícula se ven varias líneas brillantes que flotan: son membranas del quiste hidatídico que se rompió hacia la vía biliar. La hidatidosis es frecuente en zonas ganaderas de la sierra del Perú.','img/cq/663e1f844bfe.jpg'),
('img_us_cirrosis','fisio','Ecografía','¿Qué muestra esta imagen?','["Hígado cirrótico", "Litiasis vesicular", "Esplenomegalia", "Placenta previa"]'::jsonb,0,'Hígado de ecotextura gruesa y con el borde irregular, "abollado" (flecha negra): signos de cirrosis. En el cirrótico la ecografía se repite cada 6 meses para buscar hepatocarcinoma.','img/cq/b632e4f0e988.jpg'),
('img_us_pielo_enfisematosa','infec','Ecografía','¿Qué muestra esta imagen?','["Gas dentro del riñón", "Absceso hepático amebiano", "Quiste hidatídico roto", "Esplenomegalia"]'::jsonb,0,'Dentro del parénquima renal hay un foco muy brillante con sombra "sucia" detrás (flecha): gas. En un paciente diabético grave hace sospechar una pielonefritis enfisematosa, que se confirma con TC.','img/cq/91e6794eae07.jpg'),
('img_us_angiomiolipoma','fisio','Ecografía','¿Qué muestra esta imagen?','["Angiomiolipoma renal", "Quiste hidatídico roto", "Absceso hepático amebiano", "Esplenomegalia"]'::jsonb,0,'Varias lesiones redondeadas muy blancas (hiperecogénicas) en el riñón derecho (flechas): su brillo se debe a la grasa que contienen. Son angiomiolipomas, tumores benignos de vasos, músculo liso y grasa.','img/cq/ccab6c7462d4.jpg'),
('img_eco_coledoco','fisio','Ecografía','¿Qué muestra esta imagen?','["Colédoco dilatado", "Absceso hepático amebiano", "Litiasis vesicular", "Gas dentro del riñón"]'::jsonb,0,'El colédoco mide 10 mm (marcadores), cuando lo normal es menos de 6 mm. El Doppler color confirma que es un conducto sin flujo y no un vaso. Indica que algo tapa la vía biliar más abajo, como un cálculo (coledocolitiasis).','img/cq/0d0a5a8512f9.jpg'),
('img_us_mola','fisio','Ecografía','¿Qué muestra esta imagen?','["Mola hidatiforme completa", "Quiste de ovario gigante", "Mioma uterino", "Torsión de ovario"]'::jsonb,0,'La cavidad del útero está llena de una masa con muchos espacios quísticos pequeños (vesículas), sin embrión: mola hidatiforme completa. El útero es más grande de lo que corresponde a la edad gestacional y la β-hCG está muy alta.','img/cq/0ae880ebaba5.jpg'),
('img_us_ectopico_cervical','fisio','Ecografía','¿Qué muestra esta imagen?','["Embarazo ectópico cervical", "Torsión de ovario", "Embarazo gemelar bicorial", "Ovario poliquístico"]'::jsonb,0,'Corte sagital transvaginal: el útero está vacío y el saco gestacional con su vesícula vitelina está en el cuello, por debajo del orificio cervical interno. Es una forma rara y peligrosa de ectópico porque puede sangrar mucho.','img/cq/c8bab963f992.jpg'),
('img_us_iup','fisio','Ecografía','¿Qué muestra esta imagen?','["Embarazo intrauterino viable", "Quiste de ovario con proyección papilar", "Embarazo gemelar bicorial", "Mola hidatiforme completa"]'::jsonb,0,'Saco gestacional dentro del útero con un embrión que mide 23 mm de longitud cráneo-caudal, correspondiente a unas 9 semanas. Confirmar que el embarazo está en el útero es el primer paso cuando se sospecha un ectópico.','img/cq/cf0929bdd4bb.jpg'),
('img_us_quiste_ovario','fisio','Ecografía','¿Qué muestra esta imagen?','["Quiste de ovario gigante", "Embarazo intrauterino viable", "Mola hidatiforme completa", "Mioma uterino"]'::jsonb,0,'Enorme imagen anecoica (negra), de pared fina, que ocupa el abdomen: un quiste de ovario lleno de líquido. La paciente tenía el abdomen tan aumentado que parecía embarazada.','img/cq/b89c01335ae1.jpg'),
('img_us_torsion_ovario','fisio','Ecografía','¿Qué muestra esta imagen?','["Torsión de ovario", "Embarazo anembrionado", "Embarazo intrauterino viable", "Mola hidatiforme completa"]'::jsonb,0,'El ovario derecho está agrandado (A) y en el Doppler no se ve flujo arterial (B) ni venoso (C). Con dolor pélvico brusco y vómitos, sugiere torsión: es una urgencia quirúrgica para salvar el ovario.','img/cq/c178c04f341d.jpg'),
('img_us_mioma','fisio','Ecografía','¿Qué muestra esta imagen?','["Mioma uterino", "Embarazo anembrionado", "Torsión de ovario", "Líneas B"]'::jsonb,0,'Corte sagital transvaginal del útero: en el fondo hay un nódulo redondeado (flecha) que deforma el contorno: un mioma (leiomioma). Es el tumor benigno más frecuente del útero.','img/cq/a83419e04a60.jpg'),
('img_us_gemelar','fisio','Ecografía','¿Qué muestra esta imagen?','["Embarazo gemelar bicorial", "Quiste de ovario gigante", "Placenta previa", "Torsión de ovario"]'::jsonb,0,'Dos fetos separados por una membrana que, al llegar a la placenta, forma un triángulo de tejido (signo lambda, flecha): cada gemelo tiene su propia placenta (bicorial, biamniótico).','img/cq/9883287c9aed.jpg'),
('img_us_anembrionado','fisio','Ecografía','¿Qué muestra esta imagen?','["Embarazo anembrionado", "Ovario poliquístico", "Mioma uterino", "Torsión de ovario"]'::jsonb,0,'Saco gestacional irregular dentro del útero, sin embrión en su interior: embarazo anembrionado ("huevo huero"), una forma de pérdida temprana del embarazo.','img/cq/93051ca968e4.jpg'),
('img_us_ovario_papilar','fisio','Ecografía','¿Qué muestra esta imagen?','["Quiste de ovario con proyección papilar", "Hidronefrosis con adelgazamiento del riñón", "Embarazo intrauterino viable", "Embarazo ectópico cervical"]'::jsonb,0,'Quiste de ovario de una sola cavidad con contenido en "vidrio esmerilado" y una proyección sólida que sale de la pared hacia adentro: tumor de ovario limítrofe (borderline). Lo sólido en un quiste preocupa.','img/cq/4c2780110552.jpg'),
('img_us_sop','fisio','Ecografía','¿Qué muestra esta imagen?','["Ovario poliquístico", "Embarazo gemelar bicorial", "Mioma uterino", "Torsión de ovario"]'::jsonb,0,'Ovario con muchos folículos pequeños (flechas rojas) en el corte longitudinal y transversal: morfología de ovario poliquístico, uno de los 3 criterios de Rotterdam.','img/cq/144f9c027b19.jpg'),
('img_eco_placenta_previa','fisio','Ecografía','¿Qué muestra esta imagen?','["Placenta previa", "Quiste de ovario gigante", "Embarazo gemelar bicorial", "Mioma uterino"]'::jsonb,0,'La placenta está insertada en la parte baja del útero, en la cara posterior, y llega a cubrir parte del orificio interno del cuello. El feto está en cefálica. Es la causa típica de sangrado vaginal rojo e indoloro en el tercer trimestre.','img/cq/58c3d667f4f9.jpg'),
('img_us_taponamiento','fisio','Ecografía','¿Qué muestra esta imagen?','["Derrame pericárdico grande", "Esplenomegalia", "Invaginación intestinal", "Embarazo anembrionado"]'::jsonb,0,'Eje largo paraesternal: alrededor del corazón hay una banda negra de líquido (flechas rojas): derrame pericárdico grande. Si comprime las cavidades derechas produce taponamiento (hipotensión, ingurgitación yugular, ruidos apagados).','img/cq/88e608b4a1ce.jpg'),
('img_us_vegetacion','infec','Ecografía','¿Qué muestra esta imagen?','["Endocarditis de la válvula tricúspide", "Quiste de ovario con proyección papilar", "Hidronefrosis con adelgazamiento del riñón", "Signo de la orilla del mar"]'::jsonb,0,'Vista apical de 4 cámaras: una masa ecogénica pegada a la válvula tricúspide (flecha) y un pequeño derrame pericárdico (asterisco). Es una vegetación: endocarditis del lado derecho, típica en personas que se inyectan drogas.','img/cq/c3e39cf0c8b3.jpg'),
('img_us_trombo_vi','fisio','Ecografía','¿Qué muestra esta imagen?','["Trombo en el ventrículo izquierdo", "Signo de la orilla del mar", "Masa en la aurícula izquierda", "Derrame pericárdico grande"]'::jsonb,0,'En la punta del ventrículo izquierdo hay una masa (flecha roja) pegada a la pared que no se contrae: un trombo. Aparece tras un infarto anterior extenso y puede soltarse y causar un ACV.','img/cq/cff29a4529bf.jpg'),
('img_us_tvp2','fisio','Ecografía','¿Qué muestra esta imagen?','["Trombosis venosa profunda femoral", "Signo de la orilla del mar", "Masa en la aurícula izquierda", "Derrame pericárdico grande"]'::jsonb,0,'Vena femoral distal derecha dilatada que no se aplasta con el transductor y sin flujo de color en su interior (flecha): trombo agudo. En este paciente el trombo estaba infectado.','img/cq/ad5860471ac5.jpg'),
('img_us_aaa_pocus','fisio','Ecografía','¿Qué muestra esta imagen?','["Aneurisma de aorta abdominal grande", "Endocarditis de la válvula tricúspide", "Trombosis venosa profunda femoral", "Derrame pericárdico grande"]'::jsonb,0,'Aorta abdominal en corte transversal muy agrandada, de unos 5 cm (flecha azul), vista con ecografía a pie de cama en urgencias.','img/cq/73dcce2a4611.jpg'),
('img_us_mixoma','fisio','Ecografía','¿Qué muestra esta imagen?','["Masa en la aurícula izquierda", "Aneurisma de aorta abdominal grande", "Endocarditis de la válvula tricúspide", "Signo de la orilla del mar"]'::jsonb,0,'Masa redondeada de 3 × 2 cm en la aurícula izquierda (flecha), unida por un pedículo al tabique interauricular a nivel de la fosa oval: mixoma auricular, el tumor primario del corazón más frecuente.','img/cq/44e31506c0b5.jpg'),
('img_us_mcconnell','fisio','Ecografía','¿Qué muestra esta imagen?','["Disfunción del ventrículo derecho", "Derrame pericárdico grande", "Masa en la aurícula izquierda", "Signo de la orilla del mar"]'::jsonb,0,'Ecocardiograma apical de 4 cámaras en diástole (A, B) y sístole (C, D): la pared libre del ventrículo derecho casi no se mueve, pero la punta sí se contrae (signo de McConnell). Es típico de una sobrecarga aguda del VD, como en el tromboembolismo pulmonar.','img/cq/d1868d4a245d.jpg'),
('img_us_lineas_b','fisio','Ecografía','¿Qué muestra esta imagen?','["Líneas B", "Celulitis", "Signo de la orilla del mar", "Derrame pericárdico grande"]'::jsonb,0,'Líneas verticales brillantes que salen de la pleura y llegan hasta el fondo de la imagen (asteriscos): líneas B. Indican líquido o engrosamiento del intersticio pulmonar, como en el edema pulmonar.','img/cq/b5eb85c1cbe1.jpg'),
('img_eco_orilla','fisio','Ecografía','¿Qué muestra esta imagen?','["Signo de la orilla del mar", "Trombo en el ventrículo izquierdo", "Gas dentro del riñón", "Quiste de ovario gigante"]'::jsonb,0,'En modo M, arriba se ven líneas horizontales quietas (la pared del tórax: "las olas") y debajo de la línea pleural un granulado (el pulmón que se desliza: "la arena"). Es el pulmón normal. En el neumotórax desaparece el granulado y todo se vuelve líneas: signo del código de barras.','img/cq/c96b29039425.jpg'),
('img_us_nodulo_tiroideo','fisio','Ecografía','¿Qué muestra esta imagen?','["Nódulo tiroideo sólido", "Tumor testicular pequeño", "Torsión testicular", "Absceso dental"]'::jsonb,0,'Nódulo sólido, hipoecoico (más oscuro que la tiroides) y con calcificaciones gruesas en el lóbulo derecho. Por sus características se clasifica TI-RADS 4 y se indica punción.','img/cq/d01325b91afb.jpg'),
('img_us_mama','fisio','Ecografía','¿Qué muestra esta imagen?','["Masa de mama sospechosa", "Estenosis hipertrófica del píloro", "Quiste del canal de Nuck", "Nódulo tiroideo sólido"]'::jsonb,0,'Masa hipoecoica de bordes irregulares (flecha) en la mama: características de sospecha. La biopsia confirmó un carcinoma.','img/cq/335e89b5902d.jpg'),
('img_us_torsion_testicular','fisio','Ecografía','¿Qué muestra esta imagen?','["Torsión testicular", "Nódulo tiroideo sospechoso", "Desprendimiento de retina", "Absceso dental"]'::jsonb,0,'Testículo agrandado, de ecogenicidad heterogénea y sin flujo en el Doppler color: torsión. En adolescentes con dolor escrotal brusco, la cirugía no debe esperar a la ecografía si la clínica es clara.','img/cq/ce0431b484da.jpg'),
('img_us_nuck','fisio','Ecografía','¿Qué muestra esta imagen?','["Quiste del canal de Nuck", "Desprendimiento de retina", "Nódulo tiroideo sospechoso", "Estenosis hipertrófica del píloro"]'::jsonb,0,'En la ingle de una mujer hay una imagen anecoica bien delimitada, sin contenido: un quiste del canal de Nuck, el equivalente femenino del hidrocele. Se confunde con una hernia inguinal.','img/cq/51146436e2d0.jpg'),
('img_us_estenosis_pilorica','fisio','Ecografía','¿Qué muestra esta imagen?','["Estenosis hipertrófica del píloro", "Displasia del desarrollo de la cadera", "Endocarditis de la válvula tricúspide", "Quiste de ovario con proyección papilar"]'::jsonb,0,'El píloro tiene un músculo engrosado (4,5 mm; marcas) y un canal largo (15 mm) con la luz estrechada. Es la estenosis hipertrófica del píloro, típica de lactantes de 3–6 semanas.','img/cq/052ca563f349.jpg'),
('img_us_invaginacion','fisio','Ecografía','¿Qué muestra esta imagen?','["Invaginación intestinal", "Quiste del canal de Nuck", "Displasia del desarrollo de la cadera", "Nódulo tiroideo sólido"]'::jsonb,0,'Corte transversal con anillos concéntricos alternando claro y oscuro: el "signo de la diana". Un segmento de intestino se metió dentro del siguiente. En este niño se repetía y la causa fue un tumor.','img/cq/a5a8f05a741a.jpg'),
('img_us_ddc','fisio','Ecografía','¿Qué muestra esta imagen?','["Displasia del desarrollo de la cadera", "Quiste de ovario con proyección papilar", "Nódulo tiroideo sospechoso", "Ventrículos dilatados"]'::jsonb,0,'Comparación de ambas caderas de un lactante (R = derecha, L = izquierda): en la derecha la cabeza del fémur (redonda, oscura) está fuera del acetábulo. Es una cadera luxada por displasia del desarrollo.','img/cq/71a5724bf868.jpg'),
('img_us_seminoma','fisio','Ecografía','¿Qué muestra esta imagen?','["Tumor testicular pequeño", "Nódulo tiroideo sólido", "Torsión testicular", "Absceso dental"]'::jsonb,0,'Pequeña lesión oscura (hipoecoica) dentro del testículo (asterisco), encontrada en un estudio de infertilidad. En la cirugía era un seminoma.','img/cq/93e41003e528.jpg'),
('img_us_nodulo_sospechoso','fisio','Ecografía','¿Qué muestra esta imagen?','["Nódulo tiroideo sospechoso", "Displasia del desarrollo de la cadera", "Invaginación intestinal", "Ventrículos dilatados"]'::jsonb,0,'Nódulo irregular y muy oscuro (flechas blancas) dentro de una tiroides heterogénea. Lo hipoecoico y de bordes irregulares sugiere malignidad y pide punción con aguja fina.','img/cq/a1d70175bf0b.jpg'),
('img_us_absceso_dental','infec','Ecografía','¿Qué muestra esta imagen?','["Absceso dental", "Celulitis", "Líneas B", "Mioma uterino"]'::jsonb,0,'Colección negra (anecoica) entre los tejidos blandos de la mejilla (estrella) y la cortical del maxilar (flecha simple): absceso de origen dental. La doble flecha mide su altura.','img/cq/a3e7e6195149.jpg'),
('img_us_celulitis','infec','Ecografía','¿Qué muestra esta imagen?','["Celulitis", "Torsión testicular", "Líneas B", "Absceso dental"]'::jsonb,0,'Tejido subcutáneo engrosado (flecha roja) con líneas oscuras de líquido entre los lobulillos de grasa (flecha blanca), que lo hacen parecer un empedrado: celulitis, sin colección drenable.','img/cq/75f0d3741899.jpg'),
('img_us_retina','fisio','Ecografía','¿Qué muestra esta imagen?','["Desprendimiento de retina", "Nódulo tiroideo sospechoso", "Tumor testicular pequeño", "Masa de mama sospechosa"]'::jsonb,0,'Dentro del ojo, una membrana fina y brillante separada de la pared (la retina), con un desgarro (flecha roja); la coroides queda aplanada debajo (flechas verdes): desprendimiento de retina regmatógeno.','img/cq/ccba5d87bc14.jpg'),
('img_eco_hidrocefalia','fisio','Ecografía','¿Qué muestra esta imagen?','["Ventrículos dilatados", "Nódulo tiroideo sospechoso", "Invaginación intestinal", "Absceso dental"]'::jsonb,0,'Por la fontanela anterior se ven los ventrículos laterales muy agrandados (zonas negras de líquido): hidrocefalia. En este recién nacido la causa fue una malformación de la vena de Galeno.','img/cq/a2fd52039c17.jpg'),
('img_endo_esofagitis','fisio','Endoscopía','¿Qué muestra esta imagen?','["Esofagitis erosiva", "Hemorroides internas", "Tumor submucoso gástrico", "Desgarro de Mallory-Weiss"]'::jsonb,0,'Rupturas de la mucosa (erosiones) en el esófago distal, junto a la unión esofagogástrica, por reflujo gastroesofágico. Los endoscopistas de la base la clasificaron como grado B a D de Los Ángeles.','img/cq/de7dae73c5d0.jpg'),
('img_endo_barrett','fisio','Endoscopía','¿Qué muestra esta imagen?','["Esófago de Barrett", "Colitis ulcerosa", "Pólipo de colon", "Lipoma de colon"]'::jsonb,0,'Mucosa de color salmón que sube desde la unión esofagogástrica en forma de lengua, reemplazando al epitelio escamoso pálido del esófago: metaplasia columnar (esófago de Barrett), por reflujo crónico.','img/cq/b0e199d28be6.jpg'),
('img_endo_polipo','fisio','Endoscopía','¿Qué muestra esta imagen?','["Pólipo de colon", "Melanosis coli", "Epiglotitis", "Pólipo juvenil"]'::jsonb,0,'Pólipo de colon y, en otra colonoscopía, un pólipo elevado con una inyección submucosa teñida de azul antes de resecarlo (mucosectomía).','img/cq/19e436cc6dc3.jpg'),
('img_endo_cu','fisio','Endoscopía','¿Qué muestra esta imagen?','["Colitis ulcerosa", "Esofagitis erosiva", "Hemorroides internas", "Pólipo de colon"]'::jsonb,0,'Colitis ulcerosa en dos pacientes: una con actividad leve (eritema y pérdida del patrón vascular) y otra grave (mucosa muy roja y friable). Grados asignados por los endoscopistas de la base.','img/cq/c68535246c85.jpg'),
('img_endo_hemorroides','fisio','Endoscopía','¿Qué muestra esta imagen?','["Hemorroides internas", "Esofagitis por Candida", "Colitis ulcerosa", "Esófago de Barrett"]'::jsonb,0,'Paquetes hemorroidales internos vistos con el endoscopio en retroflexión dentro del recto, alrededor del canal anal.','img/cq/a92ae36c7222.jpg'),
('img_en_varices','fisio','Endoscopía','¿Qué muestra esta imagen?','["Várices esofágicas", "Gastritis nodular", "Bezoar gástrico", "Acalasia avanzada"]'::jsonb,0,'Cordones azulados y tortuosos que sobresalen en la luz del esófago distal: várices esofágicas por hipertensión portal (aquí en un niño).','img/cq/d4c7d579a8a5.jpg'),
('img_en_mallory','fisio','Endoscopía','¿Qué muestra esta imagen?','["Desgarro de Mallory-Weiss", "Úlcera duodenal con vaso visible", "Tumor submucoso gástrico", "Esofagitis por Candida"]'::jsonb,0,'Desgarro lineal de la mucosa en la unión entre esófago y estómago (flecha amarilla). Aparece tras vómitos o arcadas fuertes y causa hematemesis.','img/cq/91027fa04c42.jpg'),
('img_en_candida_esof','infec','Endoscopía','¿Qué muestra esta imagen?','["Esofagitis por Candida", "Cáncer gástrico infiltrante", "Bezoar gástrico", "Acalasia avanzada"]'::jsonb,0,'Placas blancas como algodón pegadas a la mucosa del esófago, que no se desprenden con el agua: esofagitis por Candida, en un paciente con cáncer.','img/cq/9415d9c7d149.jpg'),
('img_en_acalasia','fisio','Endoscopía','¿Qué muestra esta imagen?','["Acalasia avanzada", "Ascariasis duodenal", "Tumor submucoso gástrico", "Bezoar gástrico"]'::jsonb,0,'Esófago muy dilatado, lleno de restos de comida retenida (se está retirando con una red): acalasia en etapa final, el esófago ya no empuja y el esfínter inferior no se relaja.','img/cq/a3767efb16bb.jpg'),
('img_en_caustica','fisio','Endoscopía','¿Qué muestra esta imagen?','["Estenosis por cáusticos", "Hernia hiatal por deslizamiento", "Enfermedad celíaca", "Ascariasis duodenal"]'::jsonb,0,'El canal pilórico está estrechado, con erosiones y edema: secuela de la ingestión de una sustancia corrosiva (los álcalis dañan más el esófago; los ácidos, el estómago).','img/cq/6193919db06e.jpg'),
('img_en_ulcera_aspirina','fisio','Endoscopía','¿Qué muestra esta imagen?','["Úlceras gástricas por aspirina", "Hernia hiatal por deslizamiento", "Úlcera duodenal con vaso visible", "Uncinaria en el duodeno"]'::jsonb,0,'Varias úlceras superficiales en el antro con coágulos oscuros adheridos (estigmas de sangrado reciente), en un paciente que tomaba aspirina a dosis bajas.','img/cq/fe7a5db257df.jpg'),
('img_en_ulcera_forrest3','fisio','Endoscopía','¿Qué muestra esta imagen?','["Úlcera gástrica de base limpia", "Hernia hiatal por deslizamiento", "Úlcera duodenal con vaso visible", "Várices esofágicas"]'::jsonb,0,'Úlcera de bordes elevados en el cuerpo gástrico, con fondo blanco y sin sangrado ni vaso visible: Forrest III, bajo riesgo de volver a sangrar. En el estómago se biopsia para descartar cáncer.','img/cq/ee83f3bd91c2.jpg'),
('img_en_ulcera_duodenal','fisio','Endoscopía','¿Qué muestra esta imagen?','["Úlcera duodenal con vaso visible", "Gastritis nodular", "Lesión de Dieulafoy", "Hernia hiatal por deslizamiento"]'::jsonb,0,'Úlcera duodenal gigante con un vaso visible en su fondo (protuberancia oscura): alto riesgo de volver a sangrar. Necesita tratamiento endoscópico.','img/cq/098c73738ad0.jpg'),
('img_en_dieulafoy','fisio','Endoscopía','¿Qué muestra esta imagen?','["Lesión de Dieulafoy", "Úlceras gástricas por aspirina", "Angiodisplasia que sangra", "Enfermedad celíaca"]'::jsonb,0,'Un punto de la mucosa normal por donde rezuma sangre, sin úlcera alrededor: lesión de Dieulafoy, una arteria grande y superficial (aquí, rara, en el colon ascendente).','img/cq/190ef3f26847.jpg'),
('img_en_submucoso','fisio','Endoscopía','¿Qué muestra esta imagen?','["Tumor submucoso gástrico", "Cáncer gástrico infiltrante", "Desgarro de Mallory-Weiss", "Hernia hiatal por deslizamiento"]'::jsonb,0,'Abultamiento cubierto por mucosa normal (flecha blanca) con un hoyo central (flecha negra): lesión submucosa. Parecía un GIST; era un tumor glómico.','img/cq/cb58332b36a0.jpg'),
('img_en_celiaca','fisio','Endoscopía','¿Qué muestra esta imagen?','["Enfermedad celíaca", "Acalasia avanzada", "Bezoar gástrico", "Gastritis nodular"]'::jsonb,0,'Segunda porción del duodeno con pliegues "festoneados" (como borde de sello) y edema: signo de atrofia vellositaria. Se confirma con biopsias.','img/cq/d44b862b215a.jpg'),
('img_en_anisakis','fisio','Endoscopía','¿Qué muestra esta imagen?','["Anisakiasis gástrica", "Úlceras gástricas por aspirina", "Angiodisplasia que sangra", "Gastritis nodular"]'::jsonb,0,'Una larva fina y blanquecina clavada en la mucosa del estómago (flecha): Anisakis, adquirida al comer pescado crudo (como en un cebiche mal preparado). Se retira con pinza.','img/cq/21cbd4e73874.jpg'),
('img_en_ascaris','fisio','Endoscopía','¿Qué muestra esta imagen?','["Ascariasis duodenal", "Úlcera gástrica de base limpia", "Cáncer gástrico infiltrante", "Tumor submucoso gástrico"]'::jsonb,0,'Gusanos largos, cilíndricos y blanquecinos en el duodeno (flecha): Ascaris lumbricoides, en un paciente con anemia ferropénica grave.','img/cq/92fb5ad2d274.jpg'),
('img_en_uncinaria','infec','Endoscopía','¿Qué muestra esta imagen?','["Uncinaria en el duodeno", "Desgarro de Mallory-Weiss", "Esofagitis por Candida", "Gastritis nodular"]'::jsonb,0,'Gusano pequeño pegado a la mucosa del duodeno, con enrojecimiento y sangrado donde se fija: anquilostoma (uncinaria), que chupa sangre y causa anemia ferropénica.','img/cq/bd188e898e7c.jpg'),
('img_en_hernia_hiato','fisio','Endoscopía','¿Qué muestra esta imagen?','["Hernia hiatal por deslizamiento", "Úlcera duodenal con vaso visible", "Esofagitis por Candida", "Lesión plana del esófago"]'::jsonb,0,'Entre la marca que deja el diafragma (círculo azul) y el inicio de los pliegues gástricos (línea amarilla) hay 3 cm: parte del estómago subió al tórax. Hernia hiatal (≥ 2 cm).','img/cq/8749cdcecec2.jpg'),
('img_en_bezoar','fisio','Endoscopía','¿Qué muestra esta imagen?','["Bezoar gástrico", "Epiglotitis", "Melanosis coli", "Pólipo juvenil"]'::jsonb,0,'Masa de material vegetal compacto en el estómago (bezoar), que se está cortando con un asa. Se forma con fibras no digeribles, sobre todo si el estómago vacía lento.','img/cq/419c14ce5912.jpg'),
('img_en_angiodisplasia','fisio','Endoscopía','¿Qué muestra esta imagen?','["Angiodisplasia que sangra", "Gastritis nodular", "Lesión de Dieulafoy", "Várices esofágicas"]'::jsonb,0,'Sangrado activo desde vasos dilatados anormales en la papila mayor del duodeno: angiodisplasia. Son causa de sangrado oculto y anemia en adultos mayores.','img/cq/1857a9ea8dbf.jpg'),
('img_endo_gastritis_nodular','fisio','Endoscopía','¿Qué muestra esta imagen?','["Gastritis nodular", "Ascariasis duodenal", "Bezoar gástrico", "Colitis amebiana"]'::jsonb,0,'La mucosa del antro está enrojecida y llena de granitos pequeños (folículos linfoides), como piel de gallina. Es la gastritis nodular, muy asociada a la infección por Helicobacter pylori, sobre todo en niños y jóvenes.','img/cq/5e26dc479cc1.jpg'),
('img_endo_borrmann4','fisio','Endoscopía','¿Qué muestra esta imagen?','["Cáncer gástrico infiltrante", "Tumor submucoso gástrico", "Gastritis nodular", "Uncinaria en el duodeno"]'::jsonb,0,'Los pliegues del estómago están gruesos, rígidos y no se distienden al insuflar aire. El tumor crece dentro de la pared sin formar una masa clara: cáncer gástrico Borrmann IV (linitis plástica). La biopsia superficial puede salir negativa.','img/cq/889b3593e6cc.jpg'),
('img_endo_esofago_sospechoso','fisio','Endoscopía','¿Qué muestra esta imagen?','["Lesión plana del esófago", "Hernia hiatal por deslizamiento", "Uncinaria en el duodeno", "Bezoar gástrico"]'::jsonb,0,'Con luz blanca solo se ve una zona algo rojiza y rugosa (puntas de flecha): es fácil pasarla por alto. Las lesiones tempranas del carcinoma escamoso se buscan con lugol (no se tiñen) o con luz de banda estrecha.','img/cq/a76bdf2ff992.jpg'),
('img_en_crohn','fisio','Endoscopía','¿Qué muestra esta imagen?','["Enfermedad de Crohn ileal", "Colitis por citomegalovirus", "Colitis isquémica seudotumoral", "Cáncer de colon"]'::jsonb,0,'Íleon terminal con protuberancias nodulares (flechas blancas) y mucosa inflamada: Crohn temprano. El Crohn salta zonas, afecta toda la pared y prefiere el íleon terminal.','img/cq/f5dee4de182c.jpg'),
('img_en_cu_mayo3','fisio','Endoscopía','¿Qué muestra esta imagen?','["Colitis ulcerosa grave", "Enfermedad de Crohn ileal", "Tuberculosis intestinal", "Colitis seudomembranosa"]'::jsonb,0,'Recto con úlceras, sangrado espontáneo y pérdida del patrón vascular: colitis ulcerosa activa grave (Mayo 3).','img/cq/afdb80244000.jpg'),
('img_en_seudomembranosa','fisio','Endoscopía','¿Qué muestra esta imagen?','["Colitis seudomembranosa", "Colitis isquémica seudotumoral", "Melanosis coli", "Colitis amebiana"]'::jsonb,0,'Placas amarillas elevadas (seudomembranas) repartidas por todo el colon sobre mucosa enrojecida: colitis por Clostridioides difficile, tras antibióticos.','img/cq/ed535f2fc387.jpg'),
('img_en_amebiasis','infec','Endoscopía','¿Qué muestra esta imagen?','["Colitis amebiana", "Colitis ulcerosa grave", "Vólvulo de sigmoides", "Pólipo juvenil"]'::jsonb,0,'Varias erosiones con exudado blanquecino rodeadas de mucosa edematosa (flechas), en el ciego y colon ascendente: colitis por Entamoeba histolytica.','img/cq/4af302cc6734.jpg'),
('img_en_tb_intestinal','infec','Endoscopía','¿Qué muestra esta imagen?','["Tuberculosis intestinal", "Colitis por citomegalovirus", "Vólvulo de sigmoides", "Pólipo juvenil"]'::jsonb,0,'Úlcera grande y semicircular en el íleon terminal, de fondo irregular y con un vaso visible: tuberculosis intestinal que sangró.','img/cq/d7d91690b258.jpg'),
('img_en_melanosis','fisio','Endoscopía','¿Qué muestra esta imagen?','["Melanosis coli", "Epiglotitis", "Pólipo juvenil", "Lipoma de colon"]'::jsonb,0,'Mucosa del colon oscura, con un patrón como piel de reptil: melanosis coli. Se debe al uso prolongado de laxantes antraquinónicos (sen, cáscara sagrada) y es benigna.','img/cq/07915eba24d0.jpg'),
('img_en_cmv','fisio','Endoscopía','¿Qué muestra esta imagen?','["Colitis por citomegalovirus", "Cáncer de colon", "Colitis ulcerosa grave", "Lipoma de colon"]'::jsonb,0,'Masa friable de bordes irregulares en el ciego (flecha) que parecía cáncer; la biopsia mostró infección por citomegalovirus.','img/cq/2e20a2b6bcec.jpg'),
('img_en_volvulo','fisio','Endoscopía','¿Qué muestra esta imagen?','["Vólvulo de sigmoides", "Enfermedad de Crohn ileal", "Colitis isquémica seudotumoral", "Lipoma de colon"]'::jsonb,0,'Luz del colon torcida en espiral, con mucosa congestiva y pliegues que convergen (punta de flecha): vólvulo de sigmoides. En este paciente se relacionó con subir rápido a la altura.','img/cq/94baf8e541dc.jpg'),
('img_en_isquemica','fisio','Endoscopía','¿Qué muestra esta imagen?','["Colitis isquémica seudotumoral", "Hernia hiatal por deslizamiento", "Úlcera duodenal con vaso visible", "Divertículos del colon"]'::jsonb,0,'Lesión ulcerada que estrecha la luz en el ángulo hepático y no deja pasar el colonoscopio; parecía un cáncer, pero fue una colitis isquémica.','img/cq/4b40583c5fc2.jpg'),
('img_en_lipoma','fisio','Endoscopía','¿Qué muestra esta imagen?','["Lipoma de colon", "Colitis seudomembranosa", "Vólvulo de sigmoides", "Pólipo juvenil"]'::jsonb,0,'Masa redondeada, lisa, cubierta por mucosa normal y algo amarillenta. Al presionarla con la pinza se hunde ("signo de la almohada"): lipoma submucoso.','img/cq/db12219a6ba3.jpg'),
('img_en_polipo_juvenil','fisio','Endoscopía','¿Qué muestra esta imagen?','["Pólipo juvenil", "Colitis seudomembranosa", "Colitis ulcerosa grave", "Cáncer de colon"]'::jsonb,0,'Pólipo rojizo, con superficie erosionada, en el recto: pólipo juvenil, la causa más frecuente de sangrado rectal indoloro en niños.','img/cq/306603b7e86b.jpg'),
('img_endo_cancer_colon','fisio','Endoscopía','¿Qué muestra esta imagen?','["Cáncer de colon", "Colitis ulcerosa grave", "Colitis amebiana", "Melanosis coli"]'::jsonb,0,'Masa grande, irregular, ulcerada y friable que ocupa buena parte de la luz del colon ascendente (flechas). Los tumores del colon derecho suelen sangrar poco a poco y dar anemia ferropénica antes que obstrucción.','img/cq/7950c78b98b0.jpg'),
('img_endo_diverticulos','fisio','Endoscopía','¿Qué muestra esta imagen?','["Divertículos del colon", "Colitis por citomegalovirus", "Colitis isquémica seudotumoral", "Enfermedad de Crohn ileal"]'::jsonb,0,'Abajo se ven orificios redondos y oscuros en la pared del colon: son las bocas de los divertículos. La mucosa de alrededor está roja y con erosiones (colitis segmentaria asociada a divertículos). La diverticulosis es muy común con la edad y la dieta pobre en fibra.','img/cq/1d3f6584bc56.jpg'),
('img_en_bronco_tb','infec','Endoscopía','¿Qué muestra esta imagen?','["Tuberculosis endobronquial", "Úlceras gástricas por aspirina", "Papilomatosis laríngea", "Parálisis de cuerda vocal"]'::jsonb,0,'Lesiones nodulares blanquecinas en la carina y el bronquio principal izquierdo: tuberculosis endobronquial. Puede estrechar el bronquio y dejar estenosis.','img/cq/ba1d7ec950e3.jpg'),
('img_en_bronco_cuerpo','fisio','Endoscopía','¿Qué muestra esta imagen?','["Cuerpo extraño bronquial", "Tuberculosis endobronquial", "Epiglotitis", "Papilomatosis laríngea"]'::jsonb,0,'Un objeto atascado en el bronquio principal derecho. Los cuerpos extraños aspirados van con más frecuencia al lado derecho porque ese bronquio es más vertical y ancho.','img/cq/8438d3bc427b.jpg'),
('img_en_papiloma_laringe','fisio','Endoscopía','¿Qué muestra esta imagen?','["Papilomatosis laríngea", "Parálisis de cuerda vocal", "Tuberculosis endobronquial", "Cuerpo extraño bronquial"]'::jsonb,0,'Masa pediculada en la comisura anterior de las cuerdas vocales (flecha negra) y mucosa irregular en la cuerda derecha (flecha roja): papilomatosis respiratoria recurrente (VPH 6 y 11).','img/cq/9edbec64cea3.jpg'),
('img_en_paralisis_cuerda','fisio','Endoscopía','¿Qué muestra esta imagen?','["Parálisis de cuerda vocal", "Tuberculosis endobronquial", "Úlcera duodenal con vaso visible", "Cuerpo extraño bronquial"]'::jsonb,0,'La cuerda vocal izquierda queda fija hacia afuera (flecha) y no se cierra: parálisis del nervio laríngeo recurrente izquierdo, aquí por un cáncer de esófago cervical.','img/cq/018215d5bacf.jpg'),
('img_en_epiglotitis','infec','Endoscopía','¿Qué muestra esta imagen?','["Epiglotitis", "Ascariasis duodenal", "Gastritis nodular", "Esófago de Barrett"]'::jsonb,0,'Epiglotis muy hinchada y roja (flecha), que estrecha la entrada de la vía aérea: epiglotitis, aquí con absceso. Riesgo de obstrucción súbita.','img/cq/11da6b0e43d1.jpg')
on conflict (id) do update set modulo=excluded.modulo,tema=excluded.tema,enunciado=excluded.enunciado,opciones=excluded.opciones,correcta=excluded.correcta,explicacion=excluded.explicacion,imagen=excluded.imagen;

-- ===== imagenes_repartidas.sql =====
-- Preguntas con imagen repartidas en sus materias (dic. 2026): ya no hay módulo «Imágenes».
-- Las preguntas con imagen van en Fisiopatología e Infecciones (columna modulo de preguntas_img.sql)
-- y en cada partida ≈ 1 de cada 4 preguntas lleva imagen (3 de 10), en cualquier módulo y en «Todo mezclado».
-- Correr después de imagenes_funciones.sql y preguntas_img.sql.

-- Elige p_n preguntas: round(p_n/4) con imagen y el resto sin imagen, evitando p_evitar si alcanza; orden al azar.
create or replace function public._elegir_preguntas(p_modulo text, p_n integer, p_evitar text[] default '{}')
returns text[] language plpgsql set search_path = public as $$
declare v_k int := round(p_n * 0.25); v_ids text[]; v_falta int;
begin
  select coalesce(array_agg(id), '{}') into v_ids from (
    (select id from preguntas where (p_modulo is null or modulo = p_modulo) and imagen is not null
       and id <> all (p_evitar) order by random() limit v_k)
    union all
    (select id from preguntas where (p_modulo is null or modulo = p_modulo) and imagen is null
       and id <> all (p_evitar) order by random() limit p_n - v_k)) t;
  v_falta := p_n - coalesce(array_length(v_ids, 1), 0);
  if v_falta > 0 then  -- si no alcanza, completa con lo que haya (primero lo no visto)
    v_ids := v_ids || coalesce((select array_agg(id) from (select id from preguntas
      where (p_modulo is null or modulo = p_modulo) and id <> all (v_ids)
      order by (id = any (p_evitar)), random() limit v_falta) t), '{}');
  end if;
  if coalesce(array_length(v_ids, 1), 0) = 0 then return null; end if;
  return (select array_agg(x order by random()) from unnest(v_ids) x);
end $$;
revoke all on function public._elegir_preguntas(text, integer, text[]) from public, anon, authenticated;

create or replace function public.nueva_partida(p_modulo text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_ids text[]; v_ord jsonb := '[]'::jsonb; v_id text; v_n int; v_p uuid; v_rec int;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if not exists (select 1 from perfiles where id = auth.uid()) then raise exception 'Crea tu perfil primero'; end if;
  if p_modulo = 'img' then p_modulo := null; end if;  -- páginas viejas con el módulo «Imágenes»
  -- se cierran las partidas abiertas
  update partidas set terminada = true where jugador = auth.uid() and not terminada;
  -- evitar repetir lo que el jugador vio en las últimas 3 partidas, si alcanza
  v_ids := _elegir_preguntas(p_modulo, 10, coalesce((select array_agg(x) from (select unnest(preguntas) x from partidas
                     where jugador = auth.uid() order by creada desc limit 30) s), '{}'));
  if v_ids is null then raise exception 'No hay preguntas para ese módulo'; end if;
  foreach v_id in array v_ids loop
    select jsonb_array_length(opciones) into v_n from preguntas where id = v_id;
    v_ord := v_ord || jsonb_build_array((select jsonb_agg(i order by random()) from generate_series(0, v_n - 1) i));
  end loop;
  insert into partidas (jugador, modulo, preguntas, ordenes) values (auth.uid(), p_modulo, v_ids, v_ord) returning id into v_p;
  update perfiles set partidas = partidas + 1, activo = now() where id = auth.uid();
  select count(*) into v_rec from partidas where jugador = auth.uid() and creada > now() - interval '1 hour';
  if v_rec > 40 then insert into banderas (jugador, motivo, detalle) values (auth.uid(), 'muchas_partidas', jsonb_build_object('por_hora', v_rec)); end if;
  return jsonb_build_object('partida', v_p, 'total', array_length(v_ids, 1));
end $$;

create or replace function public._sala_empezar(p_sala uuid)
returns void language plpgsql set search_path = public as $$
declare s salas; v_ids text[]; v_ord jsonb := '[]'::jsonb; v_id text; v_n int;
begin
  select * into s from salas where id = p_sala for update;
  if s.estado <> 'espera' then return; end if;
  v_ids := _elegir_preguntas(case when s.modulo = 'img' then null else s.modulo end, s.n, '{}');
  if v_ids is null then raise exception 'No hay preguntas para ese módulo'; end if;
  foreach v_id in array v_ids loop
    select jsonb_array_length(opciones) into v_n from preguntas where id = v_id;
    v_ord := v_ord || jsonb_build_array((select jsonb_agg(i order by random()) from generate_series(0, v_n - 1) i));
  end loop;
  -- 4 s de cuenta regresiva antes de la primera pregunta
  update salas set estado = 'juego', preguntas = v_ids, ordenes = v_ord, n = array_length(v_ids, 1), idx = 0,
    inicio = now() + interval '4 seconds', cierre = now() + interval '4 seconds' + make_interval(secs => s.seg)
    where id = p_sala;
  update sala_jugadores set fuera = true where sala = p_sala and visto < now() - interval '15 seconds';
end $$;

-- crear_sala ya no acepta el módulo «Imágenes»
do $x$ declare d text; begin
  d := pg_get_functiondef('public.crear_sala(text,integer,integer,boolean)'::regprocedure);
  d := replace(d, '(''fisio'', ''farma'', ''infec'', ''img'')', '(''fisio'', ''farma'', ''infec'')');
  execute d;
end $x$;
