-- Todo junto: esquema + preguntas + multijugador + xp_unico. Pegar entero en SQL Editor y tocar Run.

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
    order by random() limit 10) t;
  if coalesce(array_length(v_ids, 1), 0) < 10 then
    select array_agg(id) into v_ids from (select id from preguntas
      where (p_modulo is null or modulo = p_modulo) order by random() limit 10) t;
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
-- 320 preguntas. Se puede volver a correr: reemplaza las que ya existen.
insert into public.preguntas (id,modulo,tema,enunciado,opciones,correcta,explicacion) values
('fis_afe_0','fisio','Anemia ferropénica','¿Qué examen baja primero en la deficiencia de hierro?','["Ferritina","Hemoglobina","VCM","Reticulocitos"]'::jsonb,0,'Los depósitos se vacían antes de que aparezca la anemia.'),
('fis_afe_1','fisio','Anemia ferropénica','¿Qué índices tiene la anemia ferropénica?','["VCM bajo, HCM baja, ADE alto","VCM alto, ADE normal","VCM normal y reticulocitos altos","VCM alto y neutrófilos hipersegmentados"]'::jsonb,0,'Microcítica e hipocrómica con anisocitosis.'),
('fis_afe_2','fisio','Anemia ferropénica','¿Qué bebida mejora la absorción del sulfato ferroso?','["Jugo de naranja (vitamina C)","Leche","Té","Café"]'::jsonb,0,'La vitamina C mantiene el hierro en forma ferrosa, que se absorbe mejor.'),
('fis_ameg_0','fisio','Anemia megaloblástica (B12 y folato)','¿Qué hallazgo del frotis es típico de la anemia megaloblástica?','["Neutrófilos hipersegmentados","Células en lápiz","Esferocitos","Esquistocitos"]'::jsonb,0,'Seis o más lóbulos en el núcleo del neutrófilo.'),
('fis_ameg_1','fisio','Anemia megaloblástica (B12 y folato)','¿Qué distingue la falta de B12 de la falta de folato?','["La B12 da síntomas neurológicos y sube el ácido metilmalónico","El folato da neuropatía","La B12 da microcitosis","No hay diferencia"]'::jsonb,0,'Por eso se mide la B12 antes de dar folato.'),
('fis_ameg_2','fisio','Anemia megaloblástica (B12 y folato)','¿Qué antidiabético se asocia a déficit de B12 con el uso prolongado?','["Metformina","Insulina","Empagliflozina","Sitagliptina"]'::jsonb,0,'Se recomienda medir B12 periódicamente en usuarios crónicos.'),
('fis_lla_0','fisio','Leucemias agudas','¿Qué porcentaje de blastos en la médula define una leucemia aguda?','["≥ 20 %","≥ 5 %","≥ 50 %","≥ 90 %"]'::jsonb,0,'Según la OMS (algunos subtipos con alteraciones específicas, menos).'),
('fis_lla_1','fisio','Leucemias agudas','¿Cuál es el cáncer más frecuente en niños?','["Leucemia linfoblástica aguda","Leucemia mieloide crónica","Linfoma de Hodgkin","Neuroblastoma"]'::jsonb,0,'Pico entre los 2 y 5 años.'),
('fis_lla_2','fisio','Leucemias agudas','¿Qué complicación hay que prevenir al iniciar la quimioterapia?','["Síndrome de lisis tumoral","Hipoglucemia","Hipercalcemia","Hipotiroidismo"]'::jsonb,0,'Hidratación, alopurinol o rasburicasa y control de electrolitos.'),
('fis_hta_0','fisio','Hipertensión arterial','La presión arterial depende principalmente de:','["Gasto cardiaco × resistencia periférica","Frecuencia cardiaca sola","Volumen de las venas","Viscosidad de la sangre sola"]'::jsonb,0,'PA = GC × RVP; la HTA crónica se mantiene sobre todo por una resistencia periférica alta.'),
('fis_hta_1','fisio','Hipertensión arterial','¿Qué hormona contrae las arteriolas y libera aldosterona?','["Péptido natriurético","Angiotensina II","Bradicinina","Óxido nítrico"]'::jsonb,1,'La angiotensina II, producida por la ECA, es el eje del SRAA y el blanco de IECA y ARA II.'),
('fis_hta_2','fisio','Hipertensión arterial','El 4.º ruido en un hipertenso se explica por:','["Insuficiencia mitral","Ventrículo rígido por hipertrofia","Pericarditis","Anemia"]'::jsonb,1,'La aurícula se contrae contra un ventrículo izquierdo hipertrófico y poco distensible.'),
('fis_ic_0','fisio','Insuficiencia cardiaca','¿Qué fármaco NO reduce la mortalidad en la IC con FE reducida?','["Furosemida","Espironolactona","Bisoprolol","Dapagliflozina"]'::jsonb,0,'El diurético de asa mejora los síntomas de congestión, pero no cambia la supervivencia.'),
('fis_ic_1','fisio','Insuficiencia cardiaca','La ortopnea se debe a:','["Mayor retorno venoso al tórax al acostarse","Hipoxia cerebral","Broncoespasmo","Anemia"]'::jsonb,0,'En decúbito vuelve más sangre al pulmón y aumenta la congestión.'),
('fis_ic_2','fisio','Insuficiencia cardiaca','¿Qué examen es clave para medir la fracción de eyección?','["Radiografía","ECG","Ecocardiograma","Troponina"]'::jsonb,2,'El ecocardiograma mide la fracción de eyección y define el tipo de IC.'),
('fis_isq_0','fisio','Cardiopatía isquémica','¿Qué evento convierte una placa estable en un síndrome coronario agudo?','["Calcificación","Rotura de la placa y trombosis","Vasodilatación","Bradicardia"]'::jsonb,1,'La rotura expone el núcleo trombogénico y se forma el trombo.'),
('fis_isq_1','fisio','Cardiopatía isquémica','El primer examen ante dolor torácico sospechoso es:','["Troponina","Ecocardiograma","ECG en menos de 10 minutos","Radiografía"]'::jsonb,2,'El ECG detecta la elevación del ST, que exige reperfusión inmediata.'),
('fis_isq_2','fisio','Cardiopatía isquémica','¿Por qué el dolor se irradia al brazo izquierdo?','["Por compresión nerviosa","Por dolor referido de segmentos medulares compartidos","Por isquemia del brazo","Por espasmo muscular"]'::jsonb,1,'Las aferencias cardiacas entran a los mismos segmentos que las del brazo.'),
('fis_arr_0','fisio','Arritmias (fibrilación auricular)','En el ECG de la fibrilación auricular se observa:','["Ondas P en sierra","Ausencia de P y RR irregular","PR largo","QRS ancho regular"]'::jsonb,1,'No hay P; hay ondas f y la respuesta ventricular es irregular.'),
('fis_arr_1','fisio','Arritmias (fibrilación auricular)','¿Dónde se forman los trombos en la FA?','["Ventrículo derecho","Orejuela izquierda","Vena cava","Aorta"]'::jsonb,1,'La estasis en la orejuela izquierda favorece el trombo.'),
('fis_arr_2','fisio','Arritmias (fibrilación auricular)','¿Qué escala estima el riesgo de ACV en FA?','["Glasgow","CHA₂DS₂-VASc","Wells","CURB-65"]'::jsonb,1,'CHA₂DS₂-VASc decide la anticoagulación.'),
('fis_tvp_0','fisio','Trombosis venosa profunda y TEP','¿Cuáles son los 3 elementos de la tríada de Virchow?','["Estasis, daño endotelial e hipercoagulabilidad","Fiebre, dolor y edema","Hipoxemia, hipercapnia y acidosis","Taquicardia, hipotensión e ingurgitación yugular"]'::jsonb,0,'Los tres favorecen que se forme un coágulo.'),
('fis_tvp_1','fisio','Trombosis venosa profunda y TEP','¿Para qué sirve un dímero D normal?','["Para descartar TEP o TVP cuando la probabilidad clínica es baja","Para confirmar TEP","Para medir la gravedad del TEP","Para decidir trombólisis"]'::jsonb,0,'Es muy sensible pero poco específico.'),
('fis_tvp_2','fisio','Trombosis venosa profunda y TEP','¿Qué estudio confirma una TVP de la pierna?','["Ecografía con compresión","Radiografía de la pierna","Dímero D","Electrocardiograma"]'::jsonb,0,'La vena trombosada no se colapsa al apretarla con el transductor.'),
('fis_valv_0','fisio','Valvulopatías (estenosis aórtica e insuficiencia mitral)','¿Cuál es la tríada de síntomas de la estenosis aórtica grave?','["Angina, síncope y disnea","Fiebre, soplo y esplenomegalia","Palpitaciones, temblor y pérdida de peso","Edema, ascitis y hepatomegalia"]'::jsonb,0,'Al aparecer, hay que reemplazar la válvula.'),
('fis_valv_1','fisio','Valvulopatías (estenosis aórtica e insuficiencia mitral)','¿A dónde se irradia el soplo de la insuficiencia mitral?','["A la axila","Al cuello","A la espalda","Al epigastrio"]'::jsonb,0,'El de la estenosis aórtica va a las carótidas.'),
('fis_valv_2','fisio','Valvulopatías (estenosis aórtica e insuficiencia mitral)','¿Qué anticoagulante se usa en la fibrilación auricular con estenosis mitral reumática?','["Warfarina","Rivaroxabán","Apixabán","Dabigatrán"]'::jsonb,0,'Los ACOD no están indicados en la estenosis mitral moderada-grave ni en válvulas mecánicas.'),
('fis_dlp_0','fisio','Dislipidemia','¿Qué enzima inhiben las estatinas?','["Lipoproteína lipasa","HMG-CoA reductasa","PCSK9","ECA"]'::jsonb,1,'Bloquean la síntesis de colesterol y aumentan los receptores de LDL.'),
('fis_dlp_1','fisio','Dislipidemia','Los xantomas tendinosos sugieren:','["Hipertrigliceridemia","Hipercolesterolemia familiar","Hipotiroidismo","Diabetes"]'::jsonb,1,'Son típicos del LDL muy alto de origen genético.'),
('fis_dlp_2','fisio','Dislipidemia','¿Qué célula forma las células espumosas?','["Neutrófilo","Macrófago","Plaqueta","Linfocito B"]'::jsonb,1,'El macrófago fagocita LDL oxidado.'),
('fis_erc_0','fisio','Enfermedad renal crónica','¿Cuáles son las 2 causas principales de ERC?','["Litiasis e infección","Diabetes e hipertensión","Lupus y vasculitis","AINE y contraste"]'::jsonb,1,'Juntas explican la mayoría de los casos.'),
('fis_erc_1','fisio','Enfermedad renal crónica','La anemia de la ERC se debe sobre todo a:','["Sangrado","Déficit de eritropoyetina","Déficit de B12","Hemólisis"]'::jsonb,1,'El riñón produce la eritropoyetina.'),
('fis_erc_2','fisio','Enfermedad renal crónica','¿Qué fármacos frenan la progresión de la ERC?','["AINE","IECA/ARA II e iSGLT2","Diuréticos de asa","Aminoglucósidos"]'::jsonb,1,'Reducen la hiperfiltración y la proteinuria.'),
('fis_lra_0','fisio','Lesión renal aguda','Una FENa menor de 1 % sugiere:','["Necrosis tubular","Lesión prerrenal","Obstrucción","Nefritis intersticial"]'::jsonb,1,'El túbulo sano retiene sodio ávidamente en la hipoperfusión.'),
('fis_lra_1','fisio','Lesión renal aguda','Los cilindros granulosos "café" sugieren:','["Prerrenal","Necrosis tubular aguda","Glomerulonefritis","Pielonefritis"]'::jsonb,1,'Son restos de células tubulares necróticas.'),
('fis_lra_2','fisio','Lesión renal aguda','¿Qué examen descarta la causa posrenal?','["Creatinina","Ecografía renal","Urocultivo","Biopsia"]'::jsonb,1,'Busca hidronefrosis.'),
('fis_hk_0','fisio','Hiperpotasemia','¿Cuál es el primer cambio del ECG en la hiperpotasemia?','["Ondas T altas y picudas","Onda U","QT largo","Elevación del ST"]'::jsonb,0,'Luego se alarga el PR y se ensancha el QRS.'),
('fis_hk_1','fisio','Hiperpotasemia','¿Para qué sirve el gluconato de calcio en la hiperpotasemia?','["Estabiliza la membrana del miocardio; no baja el potasio","Baja el potasio rápido","Elimina el potasio por la orina","Corrige la acidosis"]'::jsonb,0,'Por eso se acompaña de insulina con dextrosa.'),
('fis_hk_2','fisio','Hiperpotasemia','¿Qué antihipertensivo puede causar hiperpotasemia?','["Enalapril (IECA)","Amlodipino","Hidroclorotiazida","Furosemida"]'::jsonb,0,'Bajan la aldosterona; también los ARA II y la espironolactona.'),
('fis_itu_0','fisio','Infección urinaria','El germen más frecuente de ITU es:','["Klebsiella","E. coli","Proteus","Enterococo"]'::jsonb,1,'E. coli uropatógena causa la mayoría.'),
('fis_itu_1','fisio','Infección urinaria','La fiebre con dolor lumbar sugiere:','["Cistitis","Uretritis","Pielonefritis","Vaginitis"]'::jsonb,2,'Fiebre y Giordano positivo indican infección alta.'),
('fis_itu_2','fisio','Infección urinaria','¿En quién se trata la bacteriuria asintomática?','["Anciano con sonda","Embarazada","Diabético","Mujer joven sana"]'::jsonb,1,'En el embarazo se asocia a pielonefritis y parto prematuro.'),
('fis_glom_0','fisio','Síndrome nefrítico y nefrótico','Un niño tiene orina oscura, edema palpebral e hipertensión 2 semanas después de una faringitis. ¿Qué esperas encontrar?','["C3 bajo y cilindros hemáticos","Proteinuria de 10 g sin hematuria","Cilindros leucocitarios y nitritos","Glucosuria"]'::jsonb,0,'Glomerulonefritis postestreptocócica: síndrome nefrítico con complemento bajo.'),
('fis_glom_1','fisio','Síndrome nefrítico y nefrótico','¿Por qué hay hiperlipidemia en el síndrome nefrótico?','["Por la dieta","El hígado produce más lipoproteínas al bajar la albúmina","Por la hipertensión","Por los diuréticos"]'::jsonb,1,'La baja presión oncótica estimula la síntesis hepática.'),
('fis_glom_2','fisio','Síndrome nefrítico y nefrótico','¿Qué fármaco baja la proteinuria además de la presión?','["Amlodipino","IECA o ARA II","Hidralazina","Furosemida"]'::jsonb,1,'Dilatan la arteriola eferente y bajan la presión dentro del glomérulo.'),
('fis_lit_0','fisio','Litiasis renal','El cálculo más frecuente es de:','["Ácido úrico","Oxalato de calcio","Estruvita","Cistina"]'::jsonb,1,'Representa la mayoría.'),
('fis_lit_1','fisio','Litiasis renal','El estándar para el diagnóstico es:','["Radiografía simple","TC sin contraste","Urografía","Gammagrafía"]'::jsonb,1,'Detecta casi todos los cálculos y su tamaño.'),
('fis_lit_2','fisio','Litiasis renal','¿Qué fármaco facilita la expulsión del cálculo?','["Furosemida","Tamsulosina","Espironolactona","Omeprazol"]'::jsonb,1,'Relaja el músculo liso del uréter distal.'),
('fis_asma_0','fisio','Asma','La obstrucción del asma es típicamente:','["Fija","Variable y reversible","Solo inspiratoria","Restrictiva"]'::jsonb,1,'Mejora con broncodilatador, a diferencia de la EPOC.'),
('fis_asma_1','fisio','Asma','¿Qué célula domina la inflamación del asma alérgica?','["Neutrófilo","Eosinófilo","Linfocito B","Macrófago"]'::jsonb,1,'Reclutado por IL-5 en la respuesta Th2.'),
('fis_asma_2','fisio','Asma','Un "tórax silencioso" en crisis indica:','["Mejoría","Crisis muy grave","Neumotórax siempre","Fin del broncoespasmo"]'::jsonb,1,'Casi no hay flujo de aire: riesgo de paro respiratorio.'),
('fis_epoc_0','fisio','EPOC','La EPOC se confirma con:','["Radiografía","FEV₁/FVC menor de 0,70 postbroncodilatador","Gases arteriales","TC"]'::jsonb,1,'La espirometría define la obstrucción persistente.'),
('fis_epoc_1','fisio','EPOC','¿Qué intervención frena la progresión de la EPOC?','["Corticoide inhalado","Dejar de fumar","Antibióticos","Teofilina"]'::jsonb,1,'Es la única que cambia la caída del FEV₁.'),
('fis_epoc_2','fisio','EPOC','El enfisema se produce por:','["Exceso de antiproteasas","Exceso de elastasa sobre la alfa-1 antitripsina","Eosinófilos","Moco"]'::jsonb,1,'La elastasa destruye las paredes alveolares.'),
('fis_nac_0','fisio','Neumonía adquirida en la comunidad','El germen más frecuente de NAC es:','["Staphylococcus aureus","Streptococcus pneumoniae","Pseudomonas","Klebsiella"]'::jsonb,1,'El neumococo sigue siendo la causa principal.'),
('fis_nac_1','fisio','Neumonía adquirida en la comunidad','La matidez con aumento de frémito sugiere:','["Derrame pleural","Consolidación","Neumotórax","Enfisema"]'::jsonb,1,'El derrame da matidez pero con frémito disminuido.'),
('fis_nac_2','fisio','Neumonía adquirida en la comunidad','¿Qué escala decide dónde tratar la neumonía?','["Glasgow","CURB-65","Wells","Child-Pugh"]'::jsonb,1,'Estima la mortalidad.'),
('fis_ntx_0','fisio','Neumotórax','¿Hacia dónde se desvía la tráquea en un neumotórax a tensión?','["Hacia el lado sano","Hacia el lado del neumotórax","No se desvía","Hacia atrás"]'::jsonb,0,'La presión del aire empuja el mediastino al lado contrario.'),
('fis_ntx_1','fisio','Neumotórax','¿Qué hallazgo a la percusión esperas en el lado del neumotórax?','["Hipersonoridad","Matidez","Submatidez","Sonido normal"]'::jsonb,0,'Hay aire en lugar de pulmón aireado normal.'),
('fis_ntx_2','fisio','Neumotórax','¿Qué es lo primero en un neumotórax a tensión con hipotensión?','["Descompresión con aguja","Radiografía de tórax","TC de tórax","Gasometría arterial"]'::jsonb,0,'Es un diagnóstico clínico y una emergencia.'),
('fis_tbc_0','fisio','Tuberculosis','¿Qué estructura del bacilo impide la fusión fagolisosomal?','["Cápsula","Pared rica en ácido micólico","Flagelo","Pili"]'::jsonb,1,'Los lípidos de la pared lo protegen dentro del macrófago.'),
('fis_tbc_1','fisio','Tuberculosis','La lesión típica de la reactivación está en:','["Bases","Vértices","Língula","Hilios"]'::jsonb,1,'Los vértices están más oxigenados.'),
('fis_tbc_2','fisio','Tuberculosis','¿Qué antituberculoso da neuritis óptica?','["Isoniacida","Rifampicina","Etambutol","Pirazinamida"]'::jsonb,2,'Controla la agudeza visual y los colores.'),
('fis_acv_0','fisio','Accidente cerebrovascular','El primer examen de imagen en un ACV agudo es:','["RM","TC sin contraste","Angiografía","Eco carotídeo"]'::jsonb,1,'Descarta la hemorragia antes de trombolisar.'),
('fis_acv_1','fisio','Accidente cerebrovascular','La zona que se puede salvar se llama:','["Núcleo","Penumbra isquémica","Gliosis","Edema"]'::jsonb,1,'Es tejido isquémico pero vivo.'),
('fis_acv_2','fisio','Accidente cerebrovascular','¿Hasta cuántas horas se puede trombolisar con alteplasa IV?','["1 h","4,5 h","12 h","24 h"]'::jsonb,1,'Ventana clásica de 4,5 horas desde el inicio.'),
('fis_epi_0','fisio','Epilepsia','Una crisis de más de 5 minutos se considera:','["Crisis simple","Estado epiléptico","Síncope","Pseudocrisis"]'::jsonb,1,'Requiere benzodiacepina inmediata.'),
('fis_epi_1','fisio','Epilepsia','¿Qué antiepiléptico es teratógeno y se evita en mujeres jóvenes?','["Levetiracetam","Valproato","Lamotrigina","Lacosamida"]'::jsonb,1,'Defectos del tubo neural y alteraciones del neurodesarrollo.'),
('fis_epi_2','fisio','Epilepsia','Una causa frecuente de epilepsia en el Perú es:','["Neurocisticercosis","Esclerosis múltiple","Alzheimer","Migraña"]'::jsonb,0,'Taenia solium en zonas con mala higiene.'),
('fis_park_0','fisio','Enfermedad de Parkinson','¿Qué neuronas se pierden en el Parkinson?','["Colinérgicas del núcleo basal","Dopaminérgicas de la sustancia negra","Serotoninérgicas del rafe","Motoneuronas"]'::jsonb,1,'Neuronas de la pars compacta.'),
('fis_park_1','fisio','Enfermedad de Parkinson','El temblor del Parkinson es:','["De intención","De reposo","Postural","Aleteo"]'::jsonb,1,'Disminuye con el movimiento voluntario.'),
('fis_park_2','fisio','Enfermedad de Parkinson','¿Para qué se combina carbidopa con levodopa?','["Aumenta la dopamina periférica","Evita la conversión periférica de levodopa","Es un agonista","Bloquea la COMT"]'::jsonb,1,'Inhibe la dopa-descarboxilasa periférica.'),
('fis_alz_0','fisio','Enfermedad de Alzheimer','¿Qué neurotransmisor se pierde primero y es la base del tratamiento con donepezilo?','["Acetilcolina","Dopamina","Serotonina","GABA"]'::jsonb,0,'El donepezilo inhibe la acetilcolinesterasa y deja más acetilcolina en la sinapsis.'),
('fis_alz_1','fisio','Enfermedad de Alzheimer','¿Qué examen de laboratorio es obligatorio en un paciente con deterioro de la memoria?','["TSH y vitamina B12","Troponina","Amilasa","Procalcitonina"]'::jsonb,0,'Hipotiroidismo y déficit de B12 son causas reversibles de deterioro cognitivo.'),
('fis_alz_2','fisio','Enfermedad de Alzheimer','¿Qué estructura se atrofia primero en el Alzheimer?','["Hipocampo","Cerebelo","Ganglios basales","Tronco encefálico"]'::jsonb,0,'Por eso falla primero la memoria reciente.'),
('fis_mig_0','fisio','Migraña','La base del aura migrañosa es:','["Hemorragia","Depresión cortical propagada","Vasoespasmo carotídeo","Hipoglucemia"]'::jsonb,1,'Onda lenta de despolarización cortical.'),
('fis_mig_1','fisio','Migraña','¿Qué neuropéptido es clave en la migraña?','["Sustancia P","CGRP","Histamina","Oxitocina"]'::jsonb,1,'Blanco de los nuevos anticuerpos y gepantes.'),
('fis_mig_2','fisio','Migraña','Los triptanes están contraindicados en:','["Asma","Cardiopatía isquémica","Glaucoma","Diabetes"]'::jsonb,1,'Pueden producir vasoconstricción coronaria.'),
('fis_dm2_0','fisio','Diabetes mellitus tipo 2','Según el consenso ADA/EASD 2026, en un diabético con insuficiencia cardiaca se recomienda desde el inicio:','["Sulfonilurea","iSGLT2","Solo metformina","Insulina rápida"]'::jsonb,1,'Los iSGLT2 reducen hospitalizaciones por IC, con o sin metformina.'),
('fis_dm2_1','fisio','Diabetes mellitus tipo 2','La poliuria de la diabetes se debe a:','["Déficit de ADH","Diuresis osmótica por glucosuria","Hipercalcemia","Nefropatía"]'::jsonb,1,'La glucosa en el túbulo arrastra agua.'),
('fis_dm2_2','fisio','Diabetes mellitus tipo 2','¿Qué valor de HbA1c diagnostica diabetes?','["≥ 5,7 %","≥ 6,5 %","≥ 7 %","≥ 8 %"]'::jsonb,1,'5,7–6,4 % es prediabetes.'),
('fis_cad_0','fisio','Cetoacidosis diabética','¿Por qué se mide el potasio antes de iniciar la insulina?','["Porque la insulina mete el potasio a las células y puede causar hipopotasemia grave","Porque la insulina sube el potasio","Porque el potasio inactiva la insulina","No es necesario medirlo"]'::jsonb,0,'Si K &lt; 3,3 se repone primero.'),
('fis_cad_1','fisio','Cetoacidosis diabética','¿Qué tipo de respiración es típica de la cetoacidosis?','["Kussmaul: profunda y rápida","Cheyne-Stokes","Biot","Superficial y lenta"]'::jsonb,0,'Compensación respiratoria de la acidosis metabólica.'),
('fis_cad_2','fisio','Cetoacidosis diabética','¿Qué fármaco antidiabético puede causar cetoacidosis con glucosa casi normal?','["Inhibidores de SGLT2","Metformina","Sitagliptina","Insulina glargina"]'::jsonb,0,'Por eso se suspenden en enfermedad aguda o antes de una cirugía.'),
('fis_dm1_0','fisio','Diabetes mellitus tipo 1','¿Qué causa la diabetes tipo 1?','["Resistencia a la insulina","Destrucción autoinmune de las células β","Exceso de glucagón","Obesidad"]'::jsonb,1,'Linfocitos T destruyen los islotes.'),
('fis_dm1_1','fisio','Diabetes mellitus tipo 1','La respiración de Kussmaul compensa:','["Alcalosis","Acidosis metabólica","Hipoxemia","Hipercapnia"]'::jsonb,1,'Elimina CO₂ para subir el pH.'),
('fis_dm1_2','fisio','Diabetes mellitus tipo 1','En la cetoacidosis, antes de la insulina hay que verificar:','["Sodio","Potasio","Calcio","Magnesio"]'::jsonb,1,'La insulina baja el potasio y puede causar arritmias.'),
('fis_supr_0','fisio','Cushing e insuficiencia suprarrenal','¿Cuál es la causa más frecuente de síndrome de Cushing?','["Los corticoides que toma el paciente","Un adenoma suprarrenal","Un cáncer de pulmón con ACTH ectópica","La enfermedad de Addison"]'::jsonb,0,'Por eso lo primero es preguntar por corticoides de cualquier vía.'),
('fis_supr_1','fisio','Cushing e insuficiencia suprarrenal','¿Por qué hay hiperpigmentación en la enfermedad de Addison?','["Porque la ACTH alta estimula a los melanocitos","Porque falta aldosterona","Por la hiponatremia","Por el exceso de cortisol"]'::jsonb,0,'La ACTH y la MSH salen del mismo precursor (POMC).'),
('fis_supr_2','fisio','Cushing e insuficiencia suprarrenal','¿Qué se da primero en una crisis suprarrenal?','["Hidrocortisona 100 mg IV y suero fisiológico","Esperar el cortisol","Fludrocortisona oral","Insulina"]'::jsonb,0,'Es una emergencia que mata por shock.'),
('fis_hipo_0','fisio','Hipotiroidismo','La causa más frecuente de hipotiroidismo con yodo suficiente es:','["Graves","Hashimoto","Adenoma","Cáncer"]'::jsonb,1,'Tiroiditis autoinmune.'),
('fis_hipo_1','fisio','Hipotiroidismo','En el hipotiroidismo primario la TSH está:','["Baja","Alta","Normal","Indetectable"]'::jsonb,1,'Por falta de retroalimentación negativa.'),
('fis_hipo_2','fisio','Hipotiroidismo','La levotiroxina se toma:','["Con la comida","En ayunas","Con calcio","En la noche con leche"]'::jsonb,1,'Para una absorción óptima.'),
('fis_hiper_0','fisio','Hipertiroidismo','La causa más frecuente de hipertiroidismo es:','["Adenoma tóxico","Enfermedad de Graves","Tiroiditis","Exceso de yodo"]'::jsonb,1,'Anticuerpos estimulantes del receptor de TSH.'),
('fis_hiper_1','fisio','Hipertiroidismo','¿Qué antitiroideo se prefiere en el 1.er trimestre del embarazo?','["Metimazol","Propiltiouracilo","Yodo radiactivo","Levotiroxina"]'::jsonb,1,'El metimazol se asocia a malformaciones en ese período.'),
('fis_hiper_2','fisio','Hipertiroidismo','Un efecto adverso grave de los antitiroideos es:','["Hipoglucemia","Agranulocitosis","Hiperpotasemia","Tos"]'::jsonb,1,'Fiebre o faringitis obligan a un hemograma.'),
('fis_eap_0','fisio','Enfermedad ácido-péptica','¿Por qué los AINE producen úlceras?','["Aumentan la gastrina","Bajan las prostaglandinas protectoras","Activan H. pylori","Aumentan el moco"]'::jsonb,1,'Inhiben la COX-1 de la mucosa.'),
('fis_eap_1','fisio','Enfermedad ácido-péptica','El dolor que mejora con la comida sugiere úlcera:','["Gástrica","Duodenal","Esofágica","Colónica"]'::jsonb,1,'La comida neutraliza el ácido en el duodeno.'),
('fis_eap_2','fisio','Enfermedad ácido-péptica','¿Qué enzima bloquea el omeprazol?','["Anhidrasa carbónica","Bomba H⁺/K⁺ ATPasa","Pepsina","Gastrina"]'::jsonb,1,'Es el paso final de la secreción ácida.'),
('fis_hp_0','fisio','Infección por Helicobacter pylori','¿Qué enzima permite a H. pylori sobrevivir al ácido?','["Catalasa","Ureasa","Coagulasa","Lipasa"]'::jsonb,1,'Produce amoníaco que neutraliza el ácido.'),
('fis_hp_1','fisio','Infección por Helicobacter pylori','H. pylori es un factor de riesgo de:','["Cáncer de colon","Cáncer gástrico y linfoma MALT","Cáncer de esófago escamoso","Hepatocarcinoma"]'::jsonb,1,'Por la cascada de Correa.'),
('fis_hp_2','fisio','Infección por Helicobacter pylori','¿Qué prueba NO sirve para confirmar la erradicación?','["Test de aliento","Antígeno en heces","Serología","Biopsia"]'::jsonb,2,'Los anticuerpos persisten meses.'),
('fis_hep_0','fisio','Hepatitis viral','¿Qué marcador indica infección actual por hepatitis B?','["Anti-HBs","HBsAg","Anti-HBc IgG sola","Anti-HAV"]'::jsonb,1,'El antígeno de superficie indica infección.'),
('fis_hep_1','fisio','Hepatitis viral','¿Qué hepatitis se transmite por vía fecal-oral?','["B","C","A","D"]'::jsonb,2,'También la E.'),
('fis_hep_2','fisio','Hepatitis viral','¿Quién destruye los hepatocitos infectados?','["El virus directamente","Los linfocitos T citotóxicos","Los anticuerpos","Los neutrófilos"]'::jsonb,1,'El daño es inmunomediado.'),
('fis_hda_0','fisio','Hemorragia digestiva alta','¿Qué es la melena?','["Heces negras y pegajosas por sangre digerida","Sangre roja por el recto","Vómito con sangre","Heces blancas"]'::jsonb,0,'Indica sangrado alto (o del intestino delgado o colon derecho lento).'),
('fis_hda_1','fisio','Hemorragia digestiva alta','¿Qué tres medidas se dan en la hemorragia por várices esofágicas?','["Octreotida o terlipresina, ceftriaxona y ligadura endoscópica","Omeprazol oral, sucralfato y dieta","Heparina, aspirina y reposo","Solo transfusión"]'::jsonb,0,'Vasoactivo + antibiótico profiláctico + endoscopía.'),
('fis_hda_2','fisio','Hemorragia digestiva alta','¿Con qué cifra de hemoglobina se transfunde en general?','["&lt; 7 g/dL","&lt; 10 g/dL","&lt; 12 g/dL","Siempre"]'::jsonb,0,'La transfusión restrictiva reduce el resangrado y la mortalidad.'),
('fis_cir_0','fisio','Cirrosis hepática','¿Qué célula produce la fibrosis hepática?','["Kupffer","Célula estrellada","Hepatocito","Colangiocito"]'::jsonb,1,'Se transforma en miofibroblasto.'),
('fis_cir_1','fisio','Cirrosis hepática','La encefalopatía hepática se trata con:','["Furosemida","Lactulosa","Omeprazol","Propranolol"]'::jsonb,1,'Reduce la absorción de amoníaco.'),
('fis_cir_2','fisio','Cirrosis hepática','¿Qué escala mide la gravedad de la cirrosis?','["CURB-65","Child-Pugh","Ranson","Glasgow"]'::jsonb,1,'También el MELD.'),
('fis_apen_0','fisio','Apendicitis aguda','¿Por qué el dolor de la apendicitis empieza en el ombligo?','["Porque el apéndice está detrás del ombligo","Porque la distensión estimula fibras viscerales que llegan a T10","Porque hay una hernia umbilical","Por el reflejo gastrocólico"]'::jsonb,1,'El dolor visceral se refiere al dermatoma de la inervación (T10).'),
('fis_apen_1','fisio','Apendicitis aguda','El signo de Rovsing es:','["Dolor en fosa ilíaca derecha al presionar la izquierda","Dolor al soltar bruscamente la presión","Dolor al extender la cadera derecha","Dolor al rotar la cadera hacia adentro"]'::jsonb,0,'El gas desplazado distiende el ciego inflamado.'),
('fis_apen_2','fisio','Apendicitis aguda','¿Cuál es el estudio de imagen de elección en una niña con sospecha de apendicitis?','["TC con contraste","Ecografía","Radiografía simple","RM con gadolinio"]'::jsonb,1,'Sin radiación; la TC queda para la duda en adultos.'),
('fis_cole_0','fisio','Colecistitis aguda','¿Qué diferencia al cólico biliar de la colecistitis aguda?','["El cólico dura menos de 6 h y no tiene fiebre ni inflamación","El cólico siempre da ictericia","La colecistitis no duele","No hay diferencia"]'::jsonb,0,'En la colecistitis el cálculo queda impactado y la vesícula se inflama.'),
('fis_cole_1','fisio','Colecistitis aguda','El signo de Murphy consiste en:','["Dolor al soltar la presión en fosa ilíaca derecha","Detención de la inspiración al palpar el hipocondrio derecho","Dolor lumbar al golpear con el puño","Equimosis en los flancos"]'::jsonb,1,'La vesícula inflamada baja con el diafragma y choca con los dedos.'),
('fis_cole_2','fisio','Colecistitis aguda','¿Cuál es el estudio inicial de elección?','["TC sin contraste","Ecografía abdominal","Radiografía simple","Colangiorresonancia"]'::jsonb,1,'Barata, rápida y muy sensible para cálculos.'),
('fis_pan_0','fisio','Pancreatitis aguda','¿Qué enzima se activa primero dentro del páncreas e inicia la autodigestión?','["Lipasa","Amilasa","Tripsina","Elastasa"]'::jsonb,2,'La tripsina activa a las demás proenzimas.'),
('fis_pan_1','fisio','Pancreatitis aguda','¿Cuál es la causa más frecuente de pancreatitis aguda?','["Alcohol","Cálculos biliares","Hipertrigliceridemia","Fármacos"]'::jsonb,1,'Los cálculos que obstruyen la ampolla; el alcohol es la segunda.'),
('fis_pan_2','fisio','Pancreatitis aguda','¿Qué es lo primero y más importante del tratamiento?','["Antibiótico profiláctico","Hidratación intravenosa","Cirugía urgente","Ayuno absoluto prolongado"]'::jsonb,1,'La hipovolemia por tercer espacio es lo que lleva a la falla de órganos.'),
('fis_vih_0','fisio','Infección por VIH','¿A qué molécula de la célula se une la gp120 del VIH?','["CD4","CD8","HLA-B27","Receptor de LDL"]'::jsonb,0,'Con el correceptor CCR5 o CXCR4.'),
('fis_vih_1','fisio','Infección por VIH','¿Con qué cifra de CD4 se define sida?','["&lt; 200 /µL","&lt; 500 /µL","&lt; 1000 /µL","&lt; 50 /µL"]'::jsonb,0,'O con una enfermedad definitoria (Pneumocystis, toxoplasmosis, sarcoma de Kaposi…).'),
('fis_vih_2','fisio','Infección por VIH','¿Qué profilaxis se da con CD4 &lt; 200?','["Cotrimoxazol","Fluconazol","Aciclovir","Azitromicina"]'::jsonb,0,'Previene la neumonía por Pneumocystis y la toxoplasmosis.'),
('fis_mal_0','fisio','Malaria (paludismo)','¿Por qué se agrega primaquina en la malaria por P. vivax?','["Para eliminar los hipnozoítos del hígado y evitar recaídas","Para bajar la fiebre","Porque la cloroquina no actúa en la sangre","Para prevenir la anemia"]'::jsonb,0,'La cloroquina actúa en la sangre; la primaquina en las formas hepáticas latentes.'),
('fis_mal_1','fisio','Malaria (paludismo)','¿Qué especie causa la malaria grave con compromiso cerebral?','["P. falciparum","P. vivax","P. malariae","P. ovale"]'::jsonb,0,'Sus glóbulos parasitados se adhieren al endotelio y tapan la microcirculación.'),
('fis_mal_2','fisio','Malaria (paludismo)','¿Qué examen hay que pedir antes de dar primaquina?','["Actividad de G6PD","Función tiroidea","Electrocardiograma","Perfil lipídico"]'::jsonb,0,'En el déficit de G6PD la primaquina causa hemólisis.'),
('fis_sep_0','fisio','Sepsis y shock séptico','Según Sepsis-3, la sepsis se define por:','["Fiebre y leucocitosis","Disfunción orgánica por respuesta desregulada a una infección","Hemocultivo positivo","SIRS"]'::jsonb,1,'Aumento de SOFA ≥ 2.'),
('fis_sep_1','fisio','Sepsis y shock séptico','El vasopresor de primera elección es:','["Dopamina","Noradrenalina","Adrenalina","Vasopresina"]'::jsonb,1,'Recomendado por la Campaña Sobreviviendo a la Sepsis.'),
('fis_sep_2','fisio','Sepsis y shock séptico','¿Cuándo debe iniciarse el antibiótico?','["Tras el cultivo positivo","En la primera hora","A las 6 horas","Tras la imagen"]'::jsonb,1,'Lo antes posible.'),
('fis_piel_0','fisio','Infecciones de piel (celulitis)','La erisipela se diferencia de la celulitis por:','["Bordes netos y elevados","Ser más profunda","No tener fiebre","Ser por virus"]'::jsonb,0,'Es superficial con bordes definidos.'),
('fis_piel_1','fisio','Infecciones de piel (celulitis)','El tratamiento principal de un absceso es:','["Antibiótico solo","Drenaje","Corticoide","Antifúngico"]'::jsonb,1,'El antibiótico es complementario.'),
('fis_piel_2','fisio','Infecciones de piel (celulitis)','¿Qué signo sugiere fascitis necrosante?','["Prurito","Dolor desproporcionado","Bordes netos","Descamación"]'::jsonb,1,'Junto con crepitación y ampollas violáceas.'),
('fis_men_0','fisio','Meningitis bacteriana','¿Cuál es el LCR típico de la meningitis bacteriana?','["Claro, linfocitos, glucosa normal","Turbio, neutrófilos, glucosa baja","Xantocrómico, sin células","Claro, eosinófilos"]'::jsonb,1,'La bacteria consume glucosa y atrae neutrófilos.'),
('fis_men_1','fisio','Meningitis bacteriana','Las petequias en un paciente con fiebre y rigidez de nuca sugieren:','["Neumococo","Meningococo","Listeria","Virus"]'::jsonb,1,'La meningococcemia da púrpura y puede llevar al shock.'),
('fis_men_2','fisio','Meningitis bacteriana','¿Cuándo se da la dexametasona?','["Después de 3 días de antibiótico","Antes o con la primera dosis del antibiótico","Solo si hay convulsiones","Nunca"]'::jsonb,1,'Reduce la inflamación que causan las bacterias al morir.'),
('fis_den_0','fisio','Dengue','¿Qué analgésico se usa en el dengue?','["Ibuprofeno","Aspirina","Paracetamol","Diclofenaco IM"]'::jsonb,2,'Los AINE y la aspirina aumentan el riesgo de sangrado.'),
('fis_den_1','fisio','Dengue','En los primeros días de fiebre, ¿qué prueba confirma el dengue?','["IgG","Antígeno NS1","Gota gruesa","Hemocultivo"]'::jsonb,1,'La IgM aparece después del 5.º día.'),
('fis_den_2','fisio','Dengue','¿Qué indica un hematocrito que sube con plaquetas que bajan?','["Mejoría","Fuga de plasma","Anemia","Deshidratación leve sin importancia"]'::jsonb,1,'Es un signo de alarma: hay que hospitalizar.'),
('fis_ar_0','fisio','Artritis reumatoide','¿Qué articulaciones respeta típicamente la artritis reumatoide?','["Interfalángicas distales","Metacarpofalángicas","Muñecas","Interfalángicas proximales"]'::jsonb,0,'Las IFD se afectan en la artrosis (nódulos de Heberden) y en la artritis psoriásica.'),
('fis_ar_1','fisio','Artritis reumatoide','¿Qué estudio debes pedir antes de iniciar un anti-TNF?','["Prueba de tuberculosis latente (PPD o IGRA)","Densitometría","Ácido úrico","Electromiografía"]'::jsonb,0,'El TNF mantiene los granulomas: sin él, la TB latente se reactiva.'),
('fis_ar_2','fisio','Artritis reumatoide','¿Cuál es el fármaco ancla de la artritis reumatoide?','["Metotrexato","Prednisona en dosis alta","Ibuprofeno","Alopurinol"]'::jsonb,0,'FAME de primera línea, con ácido fólico.'),
('fis_gota_0','fisio','Gota','¿Qué cristales se ven en la gota?','["Agujas con birrefringencia negativa","Romboides con birrefringencia positiva","Cristales de colesterol","Oxalato de calcio"]'::jsonb,0,'Los romboides positivos son de pirofosfato de calcio (pseudogota).'),
('fis_gota_1','fisio','Gota','En un ataque agudo de gota, el ácido úrico en sangre puede estar:','["Normal","Siempre muy alto","Indetectable","Siempre bajo"]'::jsonb,0,'Por eso no descarta el diagnóstico; se repite después.'),
('fis_gota_2','fisio','Gota','¿Qué fármaco baja el ácido úrico inhibiendo la xantina oxidasa?','["Alopurinol","Colchicina","Indometacina","Hidroclorotiazida"]'::jsonb,0,'La colchicina solo controla la inflamación; las tiazidas suben el úrico.'),
('fis_les_0','fisio','Lupus eritematoso sistémico','¿Qué anticuerpo es el mejor para descartar lupus cuando es negativo?','["ANA","Anti-Smith","Anti-CCP","Factor reumatoide"]'::jsonb,0,'Es muy sensible: casi todos los pacientes lo tienen positivo.'),
('fis_les_1','fisio','Lupus eritematoso sistémico','¿Qué fármaco se indica a casi todos los pacientes con lupus?','["Hidroxicloroquina","Metotrexato","Alopurinol","Colchicina"]'::jsonb,0,'Reduce brotes, daño y mortalidad; vigilar la retina.'),
('fis_les_2','fisio','Lupus eritematoso sistémico','En un brote lúpico con nefritis, el complemento C3 suele estar:','["Bajo","Alto","Normal siempre","Indetectable por técnica"]'::jsonb,0,'Se consume por los complejos inmunes.'),
('fis_op_0','fisio','Osteoporosis','¿Qué T-score define osteoporosis en la densitometría?','["≤ −2,5","Entre −1 y −2,5","≥ +1","≤ −1"]'::jsonb,0,'Entre −1 y −2,5 es osteopenia.'),
('fis_op_1','fisio','Osteoporosis','¿Cómo se toma el alendronato?','["En ayunas, con un vaso de agua y sin acostarse 30 minutos","Con la leche del desayuno","Por la noche al acostarse","Con antiácidos"]'::jsonb,0,'Se absorbe muy poco y puede ulcerar el esófago.'),
('fis_op_2','fisio','Osteoporosis','¿Qué fármaco es la causa secundaria más frecuente de osteoporosis?','["Corticoides","Metformina","Estatinas","Amlodipino"]'::jsonb,0,'Inhiben a los osteoblastos y la absorción de calcio.'),
('fis_pti_0','fisio','Trombocitopenia inmune (PTI)','¿Qué tipo de sangrado es típico de la PTI?','["Petequias y sangrado de mucosas","Hemartrosis","Hematomas musculares profundos","Sangrado tardío tras cirugía"]'::jsonb,0,'Es un defecto de la hemostasia primaria (plaquetas); las hemartrosis son de la hemofilia.'),
('fis_pti_1','fisio','Trombocitopenia inmune (PTI)','¿Cómo están el TP y el TTPa en la PTI?','["Normales","Ambos prolongados","Solo el TTPa prolongado","Solo el TP prolongado"]'::jsonb,0,'Los factores de la coagulación están normales.'),
('fis_pti_2','fisio','Trombocitopenia inmune (PTI)','¿Qué tratamiento sube más rápido las plaquetas en una PTI con sangrado grave?','["Inmunoglobulina IV","Hierro oral","Vitamina K","Ácido fólico"]'::jsonb,0,'Bloquea los receptores Fc de los macrófagos del bazo; se da con corticoide.'),
('fis_hemof_0','fisio','Hemofilia','¿Qué prueba de coagulación se prolonga en la hemofilia?','["TTPa","TP/INR","Tiempo de sangría","Recuento de plaquetas"]'::jsonb,0,'Factores VIII y IX pertenecen a la vía intrínseca.'),
('fis_hemof_1','fisio','Hemofilia','¿Cuál es el sangrado característico de la hemofilia grave?','["Hemartrosis espontánea","Petequias","Epistaxis aislada","Sangrado menstrual"]'::jsonb,0,'Los sangrados profundos (articulación, músculo) son típicos de los defectos de la coagulación.'),
('fis_hemof_2','fisio','Hemofilia','¿Por qué afecta casi solo a varones?','["Es recesiva ligada al cromosoma X","Es autosómica dominante","Por las hormonas masculinas","Por mutación mitocondrial"]'::jsonb,0,'Las mujeres con un X sano suelen ser portadoras.'),
('fis_preec_0','fisio','Preeclampsia','¿Qué fármaco previene las convulsiones en la preeclampsia severa?','["Sulfato de magnesio","Fenitoína","Diazepam","Labetalol"]'::jsonb,0,'Es superior a los anticonvulsivantes clásicos para prevenir y tratar la eclampsia.'),
('fis_preec_1','fisio','Preeclampsia','¿Qué antihipertensivo está contraindicado en el embarazo?','["Enalapril (IECA)","Labetalol","Nifedipino","Metildopa"]'::jsonb,0,'IECA y ARA II dañan el riñón fetal (oligohidramnios, malformaciones).'),
('fis_preec_2','fisio','Preeclampsia','Embarazada de 34 semanas con PA 150/95, plaquetas 80 000, AST 250 y LDH alta. ¿Qué tiene?','["Síndrome HELLP","Preeclampsia sin severidad","Hipertensión gestacional","Colestasis del embarazo"]'::jsonb,0,'Hemólisis, enzimas hepáticas elevadas y plaquetas bajas.'),
('fis_hpp_0','fisio','Hemorragia posparto','¿Causa más frecuente de hemorragia posparto?','["Atonía uterina","Desgarro cervical","Restos placentarios","Coagulopatía"]'::jsonb,0,'Es la "T" de tono, ≈ 70 %.'),
('fis_hpp_1','fisio','Hemorragia posparto','¿Qué uterotónico NO darías a una puérpera con preeclampsia?','["Ergometrina","Oxitocina","Misoprostol","Carbetocina"]'::jsonb,0,'Es vasoconstrictora: sube la PA.'),
('fis_hpp_2','fisio','Hemorragia posparto','¿Qué medida previene la hemorragia posparto en todo parto?','["Oxitocina tras la salida del bebé","Ácido tranexámico a todas","Masaje uterino durante el embarazo","Reposo absoluto"]'::jsonb,0,'Es el manejo activo del alumbramiento.'),
('fis_ect_0','fisio','Embarazo ectópico','¿Dónde ocurre la mayoría de embarazos ectópicos?','["Ampolla de la trompa","Ovario","Cuello uterino","Cavidad abdominal"]'::jsonb,0,'≈ 95 % en la trompa, sobre todo la ampolla.'),
('fis_ect_1','fisio','Embarazo ectópico','Mujer con β-hCG 4000 mUI/mL y útero vacío en la ecografía transvaginal. ¿Qué piensas?','["Embarazo ectópico","Embarazo normal muy temprano","Aborto completo seguro","Mola hidatiforme"]'::jsonb,0,'Por encima de la zona discriminatoria ya debería verse el saco en el útero.'),
('fis_ect_2','fisio','Embarazo ectópico','¿Qué ectópico se trata con cirugía y no con metotrexato?','["Roto con inestabilidad hemodinámica","β-hCG de 1200 sin latido","Masa de 2 cm sin líquido libre","Paciente estable que acepta controles"]'::jsonb,0,'La inestabilidad es indicación de cirugía urgente.'),
('fis_dgest_0','fisio','Diabetes gestacional','¿Cuándo se tamiza la diabetes gestacional?','["Semanas 24–28","Semana 8","Semana 36","Solo si hay glucosuria"]'::jsonb,0,'Cuando la resistencia a la insulina por la placenta ya es evidente.'),
('fis_dgest_1','fisio','Diabetes gestacional','¿Por qué el bebé de una madre con diabetes nace grande?','["Hiperinsulinismo fetal","Insulina materna que cruza la placenta","Exceso de hormona tiroidea","Más líquido amniótico"]'::jsonb,0,'La glucosa cruza, la insulina no: el feto fabrica la suya, que lo hace crecer.'),
('fis_dgest_2','fisio','Diabetes gestacional','PTOG 75 g: ayunas 88, 1 h 175, 2 h 160 mg/dL. ¿Diagnóstico?','["Diabetes gestacional","Normal","Intolerancia a la glucosa","Diabetes tipo 2"]'::jsonb,0,'Basta un valor alterado: 2 h ≥ 153.'),
('fis_sop_0','fisio','Síndrome de ovario poliquístico','¿Cuántos criterios de Rotterdam se necesitan?','["2 de 3","3 de 3","1 de 3","Solo la ecografía"]'::jsonb,0,'Y descartar otras causas.'),
('fis_sop_1','fisio','Síndrome de ovario poliquístico','¿Qué fármaco induce la ovulación en el SOP como primera línea?','["Letrozol","Metformina","Anticonceptivo combinado","Espironolactona"]'::jsonb,0,'Inhibidor de la aromatasa: baja el estrógeno y sube la FSH.'),
('fis_sop_2','fisio','Síndrome de ovario poliquístico','¿Qué cáncer aumenta en el SOP con anovulación prolongada?','["Endometrio","Cuello uterino","Ovario de células germinales","Mama masculina"]'::jsonb,0,'Estrógeno sin oposición de progesterona.'),
('fis_ccu_0','fisio','Cáncer de cuello uterino','¿Qué proteína del VPH degrada a p53?','["E6","E7","L1","E2"]'::jsonb,0,'E7 inactiva Rb; L1 es la cápside (la que lleva la vacuna).'),
('fis_ccu_1','fisio','Cáncer de cuello uterino','¿Cuál es el síntoma típico del cáncer de cuello?','["Sangrado después de las relaciones","Dolor al orinar","Amenorrea","Galactorrea"]'::jsonb,0,'Sinusorragia por un tumor friable.'),
('fis_ccu_2','fisio','Cáncer de cuello uterino','¿Qué prueba de tamizaje se recomienda desde los 30 años?','["Prueba molecular de VPH","Ecografía transvaginal","CA-125","Tomografía pélvica"]'::jsonb,0,'Más sensible que la citología; si es negativa se repite a los 5 años.'),
('fis_bronq_0','fisio','Bronquiolitis','¿Virus más frecuente en la bronquiolitis?','["Virus sincitial respiratorio","Influenza","Adenovirus","Rinovirus"]'::jsonb,0,'Le siguen rinovirus, metapneumovirus y otros.'),
('fis_bronq_1','fisio','Bronquiolitis','¿Qué tratamiento tiene evidencia en la bronquiolitis?','["Oxígeno y soporte","Salbutamol","Prednisolona","Amoxicilina"]'::jsonb,0,'Las guías desaconsejan los broncodilatadores y corticoides de rutina.'),
('fis_bronq_2','fisio','Bronquiolitis','Lactante de 6 semanas con bronquiolitis. ¿Qué síntoma te preocupa más?','["Apneas","Rinorrea","Tos","Fiebre de 37,8 °C"]'::jsonb,0,'Los menores de 2 meses pueden hacer apneas: hospitalizar.'),
('fis_eda_0','fisio','Diarrea aguda y deshidratación','Niño con ojos hundidos, inquieto y que bebe con avidez. ¿Qué plan corresponde?','["Plan B: SRO 75 mL/kg en 4 h","Plan A en casa","Plan C IV","Antibiótico y alta"]'::jsonb,0,'Algún grado de deshidratación.'),
('fis_eda_1','fisio','Diarrea aguda y deshidratación','¿Qué suplemento reduce la duración de la diarrea en niños?','["Zinc","Hierro","Vitamina C","Calcio"]'::jsonb,0,'10–20 mg al día por 10–14 días.'),
('fis_eda_2','fisio','Diarrea aguda y deshidratación','¿Por qué las sales de rehidratación tienen glucosa?','["El SGLT1 absorbe sodio junto con glucosa","Para dar energía","Para mejorar el sabor","Para matar bacterias"]'::jsonb,0,'Y el agua sigue al sodio.'),
('fis_cfeb_0','fisio','Convulsión febril','¿Qué define una convulsión febril compleja?','["Focal, > 15 min o repetida en 24 h","Fiebre > 39 °C","Edad de 2 años","Vómito después"]'::jsonb,0,'Cualquiera de los tres criterios.'),
('fis_cfeb_1','fisio','Convulsión febril','Niña de 18 meses con convulsión febril simple, ya despierta y sin signos meníngeos. ¿Qué estudio pides?','["Ninguno: buscar el foco de la fiebre","EEG","TC de cráneo","Punción lumbar de rutina"]'::jsonb,0,'La simple no necesita estudios del SNC.'),
('fis_cfeb_2','fisio','Convulsión febril','¿Qué das si la convulsión dura más de 5 minutos?','["Midazolam bucal o nasal","Paracetamol","Ácido valproico oral","Antibiótico"]'::jsonb,0,'Benzodiacepina.'),
('fis_shock_0','fisio','Shock (choque)','¿Qué tipo de shock tiene piel caliente y vasodilatación al inicio?','["Distributivo (séptico)","Hipovolémico","Cardiogénico","Obstructivo"]'::jsonb,0,'La resistencia vascular está baja.'),
('fis_shock_1','fisio','Shock (choque)','¿Primer fármaco en la anafilaxia?','["Adrenalina IM","Clorfenamina IV","Hidrocortisona IV","Salbutamol"]'::jsonb,0,'Los antihistamínicos y corticoides son complementarios.'),
('fis_shock_2','fisio','Shock (choque)','Shock con yugulares ingurgitadas, ruidos cardiacos apagados e hipotensión tras una puñalada en el tórax. ¿Qué es?','["Taponamiento cardiaco (obstructivo)","Shock hipovolémico","Shock séptico","Shock neurogénico"]'::jsonb,0,'Tríada de Beck.'),
('fis_iha_0','fisio','Insuficiencia hepática aguda','¿Qué define la insuficiencia hepática aguda?','["INR ≥ 1,5 y encefalopatía sin hepatopatía previa","Transaminasas > 1000","Ictericia de 2 semanas","Ascitis y várices"]'::jsonb,0,'Coagulopatía + encefalopatía en un hígado previamente sano.'),
('fis_iha_1','fisio','Insuficiencia hepática aguda','¿Antídoto del paracetamol?','["N-acetilcisteína","Flumazenil","Naloxona","Vitamina K"]'::jsonb,0,'Repone el glutatión que neutraliza el NAPQI.'),
('fis_iha_2','fisio','Insuficiencia hepática aguda','¿Principal causa de muerte en la insuficiencia hepática aguda?','["Edema cerebral","Hemorragia por várices","Peritonitis bacteriana","Hipoglucemia"]'::jsonb,0,'El amoníaco hincha los astrocitos.'),
('fis_eii_0','fisio','Enfermedad inflamatoria intestinal','¿Qué es típico de la enfermedad de Crohn y no de la colitis ulcerosa?','["Fístulas perianales y lesiones salteadas","Inflamación continua desde el recto","Afectación solo de la mucosa","Mejora con colectomía"]'::jsonb,0,'Crohn es transmural y en parches.'),
('fis_eii_1','fisio','Enfermedad inflamatoria intestinal','¿Qué prueba en heces distingue inflamación intestinal del intestino irritable?','["Calprotectina fecal","Sangre oculta","Elastasa fecal","Coprocultivo"]'::jsonb,0,'Proteína de los neutrófilos.'),
('fis_eii_2','fisio','Enfermedad inflamatoria intestinal','¿Qué hábito empeora el Crohn?','["Tabaquismo","Café","Ejercicio","Lácteos"]'::jsonb,0,'En la colitis ulcerosa, en cambio, el tabaco se asocia a menos actividad.'),
('farm_receptor_0','farma','Interacción fármaco–receptor','Un fármaco A tiene EC50 de 1 mg y un fármaco B de 10 mg, con el mismo efecto máximo. ¿Qué afirmación es correcta?','["A es más potente que B, pero igual de eficaz","A es más eficaz que B","B es más potente que A","A tiene menor afinidad que B"]'::jsonb,0,'La EC50 mide la potencia: menor EC50 = más potente. Si el Emax es igual, la eficacia es la misma.'),
('farm_receptor_1','farma','Interacción fármaco–receptor','¿Qué efecto tiene un antagonista competitivo sobre la curva dosis–respuesta del agonista?','["La desplaza a la derecha sin cambiar el efecto máximo","Baja el efecto máximo","La desplaza a la izquierda","No la modifica"]'::jsonb,0,'Compite por el mismo sitio: hace falta más agonista, pero con dosis altas se alcanza el mismo máximo.'),
('farm_receptor_2','farma','Interacción fármaco–receptor','La buprenorfina, usada en un paciente dependiente de heroína, puede causar abstinencia porque es un…','["Agonista parcial de alta afinidad","Antagonista no competitivo","Agonista inverso","Agonista completo de baja afinidad"]'::jsonb,0,'Desplaza a la heroína (agonista completo) y la reemplaza por una activación menor del receptor μ.'),
('farm_receptor_3','farma','Interacción fármaco–receptor','La pérdida rápida del efecto de la nitroglicerina con dosis continuas se llama:','["Taquifilaxia","Idiosincrasia","Supersensibilidad","Potenciación"]'::jsonb,0,'La tolerancia aguda o taquifilaxia aparece en horas o pocas dosis; por eso se deja un intervalo libre de nitratos.'),
('farm_receptor_4','farma','Interacción fármaco–receptor','¿Qué parámetro es más importante para elegir entre dos fármacos para un efecto clínico?','["La eficacia máxima","La potencia","La EC50","El peso molecular"]'::jsonb,0,'Un fármaco más potente solo necesita menos mg; si es menos eficaz nunca logrará el mismo efecto.'),
('farm_metabolismo_0','farma','Metabolismo de los fármacos','¿Cuál es la reacción de fase II más frecuente?','["Glucuronidación","Oxidación por CYP450","Hidrólisis","Reducción"]'::jsonb,0,'La conjugación con ácido glucurónico es la vía de fase II más común.'),
('farm_metabolismo_1','farma','Metabolismo de los fármacos','Un paciente con warfarina inicia rifampicina. ¿Qué se espera?','["Baja el INR por inducción del CYP2C9","Sube el INR por inhibición enzimática","No cambia el INR","Hemorragia inmediata"]'::jsonb,0,'La rifampicina induce las enzimas que eliminan la warfarina: baja su nivel y su efecto anticoagulante.'),
('farm_metabolismo_2','farma','Metabolismo de los fármacos','¿Cuál de estos fármacos es un profármaco?','["Clopidogrel","Amoxicilina","Furosemida","Atenolol"]'::jsonb,0,'El clopidogrel necesita activarse por CYP2C19; los metabolizadores lentos tienen menos efecto antiagregante.'),
('farm_metabolismo_3','farma','Metabolismo de los fármacos','¿Qué enzima metaboliza aproximadamente la mitad de los fármacos?','["CYP3A4","CYP2D6","CYP1A2","NAT2"]'::jsonb,0,'CYP3A4 es la isoenzima más abundante en el hígado y el intestino.'),
('farm_metabolismo_4','farma','Metabolismo de los fármacos','Un acetilador lento que recibe isoniazida tiene más riesgo de:','["Neuropatía periférica","Hiperpotasemia","Ototoxicidad","Hipoglucemia"]'::jsonb,0,'La isoniazida se acumula y agota la piridoxina (B6): por eso se da B6 profiláctica.'),
('farm_clinica_0','farma','Farmacología clínica','¿Qué mide el índice terapéutico?','["La relación entre la dosis tóxica y la dosis eficaz","La velocidad de eliminación","La biodisponibilidad oral","La afinidad por el receptor"]'::jsonb,0,'IT = DT50/DE50: un IT alto indica un fármaco seguro.'),
('farm_clinica_1','farma','Farmacología clínica','¿Cuál de estos fármacos tiene un margen terapéutico estrecho?','["Litio","Amoxicilina","Paracetamol a dosis habituales","Omeprazol"]'::jsonb,0,'El litio requiere medir niveles plasmáticos con regularidad.'),
('farm_clinica_2','farma','Farmacología clínica','¿En qué fase de un ensayo clínico se evalúa principalmente la seguridad en voluntarios sanos?','["Fase I","Fase II","Fase III","Fase IV"]'::jsonb,0,'La fase I es la primera administración en humanos, en grupos pequeños.'),
('farm_clinica_3','farma','Farmacología clínica','La farmacovigilancia corresponde a la fase:','["IV","I","II","Preclínica"]'::jsonb,0,'Después de la comercialización se vigilan los efectos en la población real.'),
('farm_clinica_4','farma','Farmacología clínica','Un medicamento genérico debe demostrar frente al de marca:','["Bioequivalencia","Mayor potencia","Distinto principio activo","Menor dosis"]'::jsonb,0,'Mismo principio activo, misma dosis y biodisponibilidad equivalente.'),
('farm_factores_0','farma','Factores que condicionan la respuesta','Una mujer de 80 años, 50 kg, creatinina 1 mg/dL. Con Cockcroft-Gault su depuración aproximada es:','["≈ 35 mL/min","≈ 90 mL/min","≈ 120 mL/min","≈ 10 mL/min"]'::jsonb,0,'(140 − 80) × 50 / (72 × 1) × 0,85 ≈ 35 mL/min: función renal moderadamente disminuida pese a una creatinina "normal".'),
('farm_factores_1','farma','Factores que condicionan la respuesta','El síndrome del niño gris se debe a:','["Cloranfenicol, por falta de glucuronidación en el neonato","Tetraciclinas en el embarazo","Aspirina en niños con varicela","Sulfas en el déficit de G6PD"]'::jsonb,0,'El neonato no glucuronida bien y el cloranfenicol se acumula.'),
('farm_factores_2','farma','Factores que condicionan la respuesta','¿En qué periodo del embarazo es mayor el riesgo de malformaciones estructurales?','["Semanas 3 a 8 (organogénesis)","Últimas 2 semanas","Solo el 3.er trimestre","Antes de la concepción"]'::jsonb,0,'En la organogénesis se forman los órganos; antes de la semana 3 rige el "todo o nada".'),
('farm_factores_3','farma','Factores que condicionan la respuesta','En la cirrosis, un fármaco muy unido a albúmina tendrá:','["Más fracción libre y más efecto","Menos fracción libre","Mayor eliminación renal","Menos volumen de distribución siempre"]'::jsonb,0,'La hipoalbuminemia deja más fármaco libre (activo).'),
('farm_factores_4','farma','Factores que condicionan la respuesta','La hemólisis tras primaquina en un paciente con déficit de G6PD es un ejemplo de:','["Factor farmacogenético","Tolerancia","Interacción farmacocinética","Reacción tipo C"]'::jsonb,0,'Es una variación genética que cambia la respuesta (idiosincrasia).'),
('farm_farmacocinetica_0','farma','Farmacocinética','Un fármaco con t½ de 6 h alcanza el estado estable aproximadamente a las:','["24–30 h","6 h","12 h","72 h"]'::jsonb,0,'Se alcanza tras 4–5 vidas medias: 4–5 × 6 h.'),
('farm_farmacocinetica_1','farma','Farmacocinética','La biodisponibilidad de un fármaco IV es:','["100 %","50 %","Depende del primer paso","0 %"]'::jsonb,0,'Por definición, todo el fármaco IV llega a la circulación.'),
('farm_farmacocinetica_2','farma','Farmacocinética','¿Qué fármaco sigue cinética de orden cero a dosis terapéuticas?','["Fenitoína","Amoxicilina","Enalapril","Metformina"]'::jsonb,0,'Su metabolismo se satura: se elimina una cantidad fija por unidad de tiempo.'),
('farm_farmacocinetica_3','farma','Farmacocinética','Para alcanzar rápido un nivel con un fármaco de t½ larga se usa:','["Una dosis de carga","Un intervalo más corto sin dosis inicial","La vía oral","Un inhibidor enzimático"]'::jsonb,0,'Dosis de carga = Vd × concentración deseada.'),
('farm_farmacocinetica_4','farma','Farmacocinética','Un volumen de distribución muy alto indica que el fármaco:','["Se concentra en los tejidos","Permanece en el plasma","No se absorbe","Se elimina muy rápido"]'::jsonb,0,'Concentración plasmática baja respecto de la dosis → está en los tejidos.'),
('farm_farmacocinetica_5','farma','Farmacocinética','En una intoxicación por aspirina, alcalinizar la orina sirve porque:','["El salicilato ionizado no se reabsorbe en el túbulo","Aumenta su metabolismo hepático","Neutraliza el fármaco en la sangre","Bloquea su absorción intestinal"]'::jsonb,0,'Atrapamiento iónico: el ácido débil se ioniza en orina alcalina y se elimina.'),
('farm_farmacodinamica_0','farma','Farmacodinámica','¿Qué tipo de receptor es el receptor de insulina?','["Receptor con actividad tirosina-cinasa","Canal iónico","Acoplado a proteína Gq","Receptor nuclear"]'::jsonb,0,'La unión de la insulina provoca autofosforilación en tirosinas.'),
('farm_farmacodinamica_1','farma','Farmacodinámica','El receptor β2 adrenérgico está acoplado a:','["Gs → ↑ AMPc","Gi → ↓ AMPc","Gq → ↑ IP3","Un canal de cloro"]'::jsonb,0,'La activación β2 sube el AMPc y relaja el músculo liso bronquial.'),
('farm_farmacodinamica_2','farma','Farmacodinámica','¿Cuál de estos actúa sobre un receptor nuclear?','["Hidrocortisona","Salbutamol","Atropina","Diazepam"]'::jsonb,0,'Los corticoides son liposolubles y regulan la transcripción.'),
('farm_farmacodinamica_3','farma','Farmacodinámica','El receptor nicotínico de la placa motora es:','["Un canal iónico activado por ligando","Un receptor acoplado a Gq","Un receptor tirosina-cinasa","Un receptor nuclear"]'::jsonb,0,'Al unirse la ACh se abre un canal de Na⁺/K⁺.'),
('farm_farmacodinamica_4','farma','Farmacodinámica','El receptor α1 produce vasoconstricción por la vía:','["Gq → IP3 → ↑ Ca²⁺","Gs → ↑ AMPc","Gi → ↓ AMPc","Canal de cloro"]'::jsonb,0,'El IP3 libera calcio del retículo y contrae el músculo liso.'),
('farm_interacciones_0','farma','Interacciones farmacológicas','La combinación de ciprofloxacino con un antiácido de aluminio produce:','["Menor absorción del ciprofloxacino por quelación","Mayor nivel de ciprofloxacino","Hipotensión","Hiperpotasemia"]'::jsonb,0,'Los cationes forman complejos insolubles con las quinolonas.'),
('farm_interacciones_1','farma','Interacciones farmacológicas','¿Por qué no se deben combinar sildenafil y nitratos?','["Ambos aumentan el GMPc y causan hipotensión grave","Porque el sildenafil induce el CYP3A4","Porque producen hiperpotasemia","Porque los nitratos bloquean la PDE-5"]'::jsonb,0,'Interacción farmacodinámica (sinergia vasodilatadora).'),
('farm_interacciones_2','farma','Interacciones farmacológicas','El probenecid aumenta el nivel de penicilina porque:','["Inhibe su secreción tubular renal","Induce su absorción","Inhibe su metabolismo hepático","La desplaza de la albúmina"]'::jsonb,0,'Ambos compiten por el transportador de aniones orgánicos.'),
('farm_interacciones_3','farma','Interacciones farmacológicas','Enalapril + espironolactona tienen riesgo de:','["Hiperpotasemia","Hipopotasemia","Hipoglucemia","Ototoxicidad"]'::jsonb,0,'Ambos retienen potasio; cuidado en falla renal.'),
('farm_interacciones_4','farma','Interacciones farmacológicas','Un paciente con litio inicia ibuprofeno a diario. ¿Qué esperas?','["Aumento del nivel de litio","Disminución del nivel de litio","Ningún cambio","Hipopotasemia"]'::jsonb,0,'Los AINE reducen la eliminación renal del litio.'),
('farm_autonomo_0','farma','Actividad adrenérgica y colinérgica','¿Qué receptor produce broncodilatación?','["β2","α1","β1","M3"]'::jsonb,0,'β2 relaja el músculo liso bronquial (salbutamol).'),
('farm_autonomo_1','farma','Actividad adrenérgica y colinérgica','La reserpina actúa:','["Bloqueando el VMAT y vaciando las vesículas de NA","Bloqueando el NET","Inhibiendo la MAO","Estimulando α2"]'::jsonb,0,'Sin almacenamiento, la NA se degrada en el citoplasma.'),
('farm_autonomo_2','farma','Actividad adrenérgica y colinérgica','Un agricultor con miosis, sialorrea, broncorrea y bradicardia. El tratamiento inicial es:','["Atropina + pralidoxima","Neostigmina","Adrenalina","Propranolol"]'::jsonb,0,'Es un síndrome colinérgico por organofosforados.'),
('farm_autonomo_3','farma','Actividad adrenérgica y colinérgica','La cocaína aumenta la noradrenalina en la sinapsis porque:','["Bloquea su recaptación (NET)","Inhibe su síntesis","Bloquea los receptores β","Aumenta la MAO"]'::jsonb,0,'Por eso causa taquicardia, hipertensión y vasoespasmo.'),
('farm_autonomo_4','farma','Actividad adrenérgica y colinérgica','La toxina botulínica produce parálisis porque:','["Impide la liberación de acetilcolina","Bloquea el receptor nicotínico","Inhibe la colinesterasa","Bloquea la síntesis de colina"]'::jsonb,0,'Destruye las proteínas SNARE necesarias para la exocitosis.'),
('farm_autonomo_5','farma','Actividad adrenérgica y colinérgica','¿Cuál de estos es un efecto de la estimulación M3?','["Broncoconstricción y aumento de secreciones","Taquicardia","Midriasis","Relajación vesical"]'::jsonb,0,'M3: músculo liso y glándulas exocrinas.'),
('farm_autonomo_6','farma','Actividad adrenérgica y colinérgica','¿Por qué el tiotropio inhalado casi no da confusión, a diferencia de la atropina?','["Es un amonio cuaternario con carga: casi no cruza la barrera hematoencefálica","Se metaboliza en el pulmón","Es agonista M3","Se une a la albúmina al 100 %"]'::jsonb,0,'La carga positiva le impide atravesar membranas: se queda en el bronquio.'),
('farm_snc_0','farma','Fármacos del sistema nervioso','¿Qué diferencia a las benzodiacepinas de los barbitúricos?','["Las BZD aumentan la frecuencia de apertura del canal GABA-A; los barbitúricos, la duración","Las BZD bloquean el receptor GABA","Los barbitúricos tienen antídoto específico","Las BZD inducen enzimas hepáticas"]'::jsonb,0,'Por eso los barbitúricos son más peligrosos en sobredosis.'),
('farm_snc_1','farma','Fármacos del sistema nervioso','El antídoto de una intoxicación por benzodiacepinas es:','["Flumazenil","Naloxona","Atropina","Fisostigmina"]'::jsonb,0,'Antagonista competitivo del sitio de BZD; cuidado: puede precipitar convulsiones en dependientes.'),
('farm_snc_2','farma','Fármacos del sistema nervioso','Una sobredosis de amitriptilina con QRS ancho se trata con:','["Bicarbonato de sodio","Flumazenil","Naloxona","N-acetilcisteína"]'::jsonb,0,'El bicarbonato contrarresta el bloqueo de canales de sodio.'),
('farm_snc_3','farma','Fármacos del sistema nervioso','¿Qué efecto adverso es típico de los antipsicóticos típicos como el haloperidol?','["Síntomas extrapiramidales","Agranulocitosis frecuente","Hiperpotasemia","Tos seca"]'::jsonb,0,'Por el bloqueo D2 en la vía nigroestriada.'),
('farm_snc_4','farma','Fármacos del sistema nervioso','¿Por qué se asocia carbidopa a la levodopa?','["Para evitar su conversión periférica a dopamina","Para aumentar su excreción renal","Para bloquear los receptores D2","Para inducir su metabolismo"]'::jsonb,0,'Así llega más levodopa al cerebro y hay menos náuseas.'),
('farm_snc_5','farma','Fármacos del sistema nervioso','La tríada de la intoxicación por opioides es:','["Coma, miosis puntiforme y depresión respiratoria","Midriasis, taquicardia e hipertermia","Sialorrea, diarrea y bradicardia","Convulsiones, hipertermia y rigidez"]'::jsonb,0,'Se trata con naloxona y soporte ventilatorio.'),
('farm_cardio_0','farma','Fármacos del sistema cardiovascular','La tos seca por IECA se debe a:','["Acumulación de bradicinina","Bloqueo del receptor AT1","Hiperpotasemia","Aumento de aldosterona"]'::jsonb,0,'La ECA también degrada la bradicinina.'),
('farm_cardio_1','farma','Fármacos del sistema cardiovascular','¿Qué diurético actúa en la rama ascendente gruesa del asa de Henle?','["Furosemida","Hidroclorotiazida","Espironolactona","Acetazolamida"]'::jsonb,0,'Bloquea el cotransportador Na⁺-K⁺-2Cl⁻.'),
('farm_cardio_2','farma','Fármacos del sistema cardiovascular','¿Qué diurético puede producir hipercalcemia?','["Hidroclorotiazida","Furosemida","Manitol","Acetazolamida"]'::jsonb,0,'Las tiazidas aumentan la reabsorción de calcio; útiles en la litiasis por calcio.'),
('farm_cardio_3','farma','Fármacos del sistema cardiovascular','La amiodarona pertenece principalmente a la clase:','["III","I","II","IV"]'::jsonb,0,'Bloquea canales de potasio, aunque tiene acciones de las 4 clases.'),
('farm_cardio_4','farma','Fármacos del sistema cardiovascular','Un paciente con amiodarona desde hace años presenta disnea progresiva. Hay que descartar:','["Fibrosis pulmonar","Asma alérgica","Tos por bradicinina","Edema por amlodipino"]'::jsonb,0,'Es una toxicidad pulmonar conocida de la amiodarona.'),
('farm_cardio_5','farma','Fármacos del sistema cardiovascular','¿Qué antihipertensivo está contraindicado en el embarazo?','["Enalapril","Metildopa","Labetalol","Nifedipino"]'::jsonb,0,'IECA y ARA II causan daño renal fetal.'),
('farm_cardio_6','farma','Fármacos del sistema cardiovascular','El edema de tobillos es un efecto adverso típico de:','["Amlodipino","Enalapril","Furosemida","Bisoprolol"]'::jsonb,0,'Por vasodilatación arteriolar que aumenta la presión capilar.'),
('farm_inflamacion_0','farma','Inflamación y sistema inmunitario','¿Por qué la aspirina en dosis bajas tiene efecto antiagregante prolongado?','["Inhibe de forma irreversible la COX-1 de plaquetas, que no tienen núcleo","Bloquea el receptor P2Y12","Inhibe la trombina","Bloquea la COX-2 vascular de forma reversible"]'::jsonb,0,'La plaqueta no puede sintetizar COX nueva durante su vida.'),
('farm_inflamacion_1','farma','Inflamación y sistema inmunitario','Los corticoides inhiben la formación de prostaglandinas y leucotrienos porque bloquean:','["La fosfolipasa A2","Solo la COX-2","La 5-lipooxigenasa","El receptor CysLT1"]'::jsonb,0,'Actúan en el primer paso de la cascada.'),
('farm_inflamacion_2','farma','Inflamación y sistema inmunitario','¿Qué efecto adverso se asocia más a los coxibs frente a los AINE no selectivos?','["Trombosis cardiovascular","Úlcera gástrica","Broncoespasmo","Hemorragia"]'::jsonb,0,'Bajan la prostaciclina sin bajar el tromboxano.'),
('farm_inflamacion_3','farma','Inflamación y sistema inmunitario','El metotrexato inhibe:','["La dihidrofolato reductasa","La calcineurina","La COX","El TNF"]'::jsonb,0,'Por eso se suplementa con ácido fólico.'),
('farm_inflamacion_4','farma','Inflamación y sistema inmunitario','Antes de iniciar infliximab (anti-TNF) hay que descartar:','["Tuberculosis latente","Hipotiroidismo","Gota","Diabetes"]'::jsonb,0,'El TNF es clave para contener la TB; su bloqueo la reactiva.'),
('farm_inflamacion_5','farma','Inflamación y sistema inmunitario','El paracetamol, a diferencia de los AINE:','["Casi no tiene efecto antiinflamatorio ni daña el estómago","Es un potente antiagregante","Inhibe de forma irreversible la COX-1","Produce úlcera con frecuencia"]'::jsonb,0,'Su acción es sobre todo central.'),
('farm_inflamacion_6','farma','Inflamación y sistema inmunitario','¿Por qué el efecto de un corticoide tarda horas en aparecer?','["Su receptor está dentro de la célula y actúa cambiando la expresión de genes","Debe metabolizarse a su forma activa en el riñón","Se absorbe muy lento","Bloquea primero la COX-2"]'::jsonb,0,'El receptor de glucocorticoides es nuclear: hay que transcribir y traducir proteínas.'),
('farm_endocrino_0','farma','Farmacología endocrina','¿Cuál es el mecanismo de las sulfonilureas?','["Cierran el canal de K-ATP de la célula β","Aumentan la sensibilidad a la insulina en el músculo","Bloquean el SGLT2","Inhiben la α-glucosidasa"]'::jsonb,0,'Despolarizan la célula β y liberan insulina aunque la glucosa esté baja.'),
('farm_endocrino_1','farma','Farmacología endocrina','Paciente con diabetes tipo 2 e insuficiencia cardiaca. Según el consenso ADA/EASD 2026, ¿qué fármaco conviene iniciar?','["Un iSGLT2 (empagliflozina, dapagliflozina)","Glibenclamida","Insulina NPH","Acarbosa"]'::jsonb,0,'Con enfermedad cardiorrenal se elige desde el inicio un iSGLT2 (o un arGLP-1), sin esperar a la metformina.'),
('farm_endocrino_2','farma','Farmacología endocrina','La única insulina que se usa por vía IV es:','["Insulina regular (cristalina)","Glargina","NPH","Detemir"]'::jsonb,0,'Se usa en la cetoacidosis y en el estado hiperosmolar.'),
('farm_endocrino_3','farma','Farmacología endocrina','¿Qué antitiroideo se prefiere en el primer trimestre del embarazo?','["Propiltiouracilo","Metimazol","Yodo radiactivo","Levotiroxina"]'::jsonb,0,'El metimazol se asocia a malformaciones en el primer trimestre.'),
('farm_endocrino_4','farma','Farmacología endocrina','Los iSGLT2 bajan la glucosa porque:','["Aumentan la eliminación de glucosa por la orina","Estimulan la secreción de insulina","Bloquean la absorción intestinal","Inhiben la gluconeogénesis hepática"]'::jsonb,0,'Bloquean el cotransportador de sodio-glucosa en el túbulo proximal.'),
('farm_endocrino_5','farma','Farmacología endocrina','El examen para ajustar la dosis de levotiroxina es:','["TSH","T3 total","Anticuerpos anti-TPO","Gammagrafía"]'::jsonb,0,'La TSH refleja la retroalimentación sobre la hipófisis.'),
('farm_vias_0','farma','Vías de administración','¿Qué vía evita por completo el efecto de primer paso hepático?','["Sublingual","Oral","Rectal (completa)","Ninguna"]'::jsonb,0,'La mucosa oral drena a la vena cava superior, sin pasar por la porta.'),
('farm_vias_1','farma','Vías de administración','¿Por qué la nitroglicerina oral es poco eficaz?','["Por un intenso metabolismo de primer paso","Porque no se absorbe en el intestino","Porque se destruye en la sangre","Porque es muy hidrosoluble"]'::jsonb,0,'Se usa sublingual, transdérmica o IV.'),
('farm_vias_2','farma','Vías de administración','La vía con biodisponibilidad de 100 % es:','["Intravenosa","Intramuscular","Subcutánea","Inhalatoria"]'::jsonb,0,'Todo el fármaco entra directo a la circulación.'),
('farm_vias_3','farma','Vías de administración','La penicilina benzatínica se administra por vía:','["Intramuscular profunda","Intravenosa","Oral","Subcutánea"]'::jsonb,0,'Es una suspensión de depósito; nunca IV.'),
('farm_vias_4','farma','Vías de administración','Una ventaja de la vía inhalatoria en el asma es:','["Efecto local con dosis pequeñas y pocos efectos sistémicos","Biodisponibilidad sistémica del 100 %","Efecto que dura semanas","No requiere técnica"]'::jsonb,0,'La técnica correcta (con espaciador) es clave.'),
('farm_ram_0','farma','Reacciones adversas','La hipoglucemia por exceso de insulina es una reacción de tipo:','["A (aumentada, dependiente de la dosis)","B (bizarra)","C (crónica)","D (diferida)"]'::jsonb,0,'Es una extensión del efecto farmacológico.'),
('farm_ram_1','farma','Reacciones adversas','La anafilaxia por penicilina corresponde a hipersensibilidad tipo:','["I (mediada por IgE)","II","III","IV"]'::jsonb,0,'Es inmediata y mediada por IgE y mastocitos.'),
('farm_ram_2','farma','Reacciones adversas','El tratamiento de primera línea de la anafilaxia es:','["Adrenalina intramuscular","Hidrocortisona IV","Clorfenamina","Salbutamol inhalado"]'::jsonb,0,'Los demás son complementarios.'),
('farm_ram_3','farma','Reacciones adversas','¿Qué evalúa el algoritmo de Naranjo?','["La causalidad entre el fármaco y la reacción","La gravedad de la reacción","La dosis tóxica","La interacción entre dos fármacos"]'::jsonb,0,'Puntaje ≥ 9 definida, 5–8 probable, 1–4 posible, ≤ 0 dudosa.'),
('farm_ram_4','farma','Reacciones adversas','El síndrome de Stevens-Johnson es una reacción de tipo:','["IV (mediada por linfocitos T)","I","II","III"]'::jsonb,0,'Reacción tardía, grave, mucocutánea.'),
('farm_ram_5','farma','Reacciones adversas','El efecto rebote al suspender bruscamente un betabloqueador es una RAM tipo:','["E (fin del uso)","A","B","F"]'::jsonb,0,'Por supersensibilidad de los receptores β.'),
('farm_toxicidad_0','farma','Toxicidad y antídotos','El antídoto del paracetamol es:','["N-acetilcisteína","Flumazenil","Deferoxamina","Fomepizol"]'::jsonb,0,'Repone el glutatión hepático.'),
('farm_toxicidad_1','farma','Toxicidad y antídotos','La intoxicación por metanol se trata con:','["Fomepizol o etanol","Naloxona","Vitamina K","Atropina"]'::jsonb,0,'Bloquean la alcohol deshidrogenasa y evitan el ácido fórmico.'),
('farm_toxicidad_2','farma','Toxicidad y antídotos','¿Qué tóxico NO se adsorbe bien en el carbón activado?','["Hierro","Paracetamol","Amitriptilina","Fenobarbital"]'::jsonb,0,'Metales, alcoholes y cáusticos no se adsorben.'),
('farm_toxicidad_3','farma','Toxicidad y antídotos','El antídoto de la heparina es:','["Sulfato de protamina","Vitamina K","Idarucizumab","Ácido tranexámico"]'::jsonb,0,'La protamina neutraliza la heparina.'),
('farm_toxicidad_4','farma','Toxicidad y antídotos','En la intoxicación por isoniazida con convulsiones se da:','["Piridoxina","Glucagón","Fisostigmina","Oxígeno hiperbárico"]'::jsonb,0,'La isoniazida agota la vitamina B6 y baja el GABA.'),
('farm_toxicidad_5','farma','Toxicidad y antídotos','Un paciente con midriasis, piel seca y caliente, retención urinaria y delirio presenta un síndrome:','["Anticolinérgico","Colinérgico","Opioide","Sedante-hipnótico"]'::jsonb,0,'Típico de atropina, antihistamínicos y tricíclicos.'),
('farm_drogas_0','farma','Farmacología de las drogas','La cocaína aumenta la dopamina en la sinapsis porque:','["Bloquea el transportador de recaptación (DAT)","Libera la dopamina de las vesículas por inversión del transportador","Activa receptores μ","Activa receptores CB1"]'::jsonb,0,'Las anfetaminas, en cambio, liberan la dopamina.'),
('farm_drogas_1','farma','Farmacología de las drogas','El delirium tremens aparece típicamente:','["48 a 96 horas después de la última bebida","En la primera hora de la abstinencia","Durante la intoxicación aguda","Semanas después"]'::jsonb,0,'Es la forma más grave de abstinencia alcohólica; se trata con benzodiacepinas.'),
('farm_drogas_2','farma','Farmacología de las drogas','En un paciente alcohólico desnutrido, antes de la glucosa se debe dar:','["Tiamina","Naloxona","Flumazenil","Ácido fólico solamente"]'::jsonb,0,'Previene la encefalopatía de Wernicke.'),
('farm_drogas_3','farma','Farmacología de las drogas','¿Cuál de estos fármacos se usa para dejar de fumar?','["Vareniclina","Disulfiram","Naltrexona","Metadona"]'::jsonb,0,'Agonista parcial del receptor nicotínico α4β2.'),
('farm_drogas_4','farma','Farmacología de las drogas','Los opioides aumentan la dopamina en el circuito de recompensa porque:','["Inhiben interneuronas GABA del área tegmental ventral (desinhibición)","Bloquean el DAT","Activan directamente receptores D2","Inhiben la MAO"]'::jsonb,0,'Al quitar el freno GABA, la neurona dopaminérgica descarga más.'),
('farm_drogas_5','farma','Farmacología de las drogas','El disulfiram produce malestar al beber alcohol porque:','["Acumula acetaldehído al inhibir la aldehído deshidrogenasa","Bloquea receptores opioides","Aumenta el metabolismo del etanol","Bloquea el GABA-A"]'::jsonb,0,'Es un tratamiento disuasivo; requiere el compromiso del paciente.'),
('farm_antimicro_0','farma','Antimicrobianos','¿Por qué la vancomicina no sirve contra E. coli?','["Es grande y no atraviesa la membrana externa de los gramnegativos","E. coli no tiene peptidoglicano","La destruyen las β-lactamasas","Solo actúa en anaerobios"]'::jsonb,0,'Los gramnegativos tienen una membrana externa que la vancomicina no cruza.'),
('farm_antimicro_1','farma','Antimicrobianos','Los aminoglucósidos no sirven contra anaerobios porque:','["Necesitan un transporte dependiente de oxígeno para entrar a la bacteria","Los anaerobios no tienen ribosomas","Se inactivan con el pH ácido del estómago","Son bacteriostáticos"]'::jsonb,0,'Sin oxígeno, la bacteria no los incorpora.'),
('farm_antimicro_2','farma','Antimicrobianos','¿Qué antibiótico se asocia a rotura del tendón de Aquiles?','["Ciprofloxacino","Amoxicilina","Azitromicina","Ceftriaxona"]'::jsonb,0,'Las fluoroquinolonas dañan el colágeno del tendón, más en adultos mayores y con corticoides.'),
('farm_antimicro_3','farma','Antimicrobianos','¿Para qué se agrega ácido clavulánico a la amoxicilina?','["Inhibe las β-lactamasas que destruirían la amoxicilina","Aumenta su absorción","Amplía su acción a los atípicos","Disminuye las alergias"]'::jsonb,0,'Protege el anillo β-lactámico.'),
('farm_antimicro_4','farma','Antimicrobianos','Un paciente con TBC que toma anticonceptivos orales inicia rifampicina. ¿Qué le adviertes?','["Que el anticonceptivo puede fallar: use otro método","Que su orina será verde","Que no puede tomar lácteos","Ninguna interacción relevante"]'::jsonb,0,'La rifampicina induce el CYP3A4 y acelera el metabolismo de los estrógenos.'),
('farm_antimicro_5','farma','Antimicrobianos','El S. aureus resistente a meticilina (SARM) resiste porque:','["Tiene una PBP alterada (PBP2a) con baja afinidad por los β-lactámicos","Produce una bomba de expulsión de vancomicina","Pierde sus porinas","No tiene pared"]'::jsonb,0,'Se trata con vancomicina, linezolid o daptomicina.'),
('farm_antimicro_6','farma','Antimicrobianos','¿Qué pareja de antibióticos bloquea dos pasos seguidos de la síntesis de folato?','["Sulfametoxazol y trimetoprima","Amoxicilina y clavulánico","Gentamicina y ampicilina","Isoniacida y rifampicina"]'::jsonb,0,'DHPS (sulfa) y DHFR (trimetoprima).'),
('farm_digestivo_0','farma','Fármacos del aparato digestivo','¿Por qué el omeprazol se toma 30 minutos antes del desayuno?','["Porque necesita bombas activas y ácido para activarse, y la comida las activa","Porque la comida lo destruye por completo","Para evitar las náuseas","Porque así se absorbe en el estómago"]'::jsonb,0,'Es un profármaco que se activa en el canalículo ácido de bombas que están trabajando.'),
('farm_digestivo_1','farma','Fármacos del aparato digestivo','¿Qué fármaco bloquea el paso final de la secreción ácida, sea cual sea el estímulo?','["Omeprazol","Famotidina","Atropina","Misoprostol"]'::jsonb,0,'La bomba H⁺/K⁺ es la vía final común.'),
('farm_digestivo_2','farma','Fármacos del aparato digestivo','Una mujer en edad fértil que toma AINE pide un protector. ¿Qué fármaco evitas si puede estar embarazada?','["Misoprostol","Omeprazol","Famotidina","Sucralfato"]'::jsonb,0,'El misoprostol contrae el útero.'),
('farm_digestivo_3','farma','Fármacos del aparato digestivo','La terapia cuádruple de H. pylori incluye:','["IBP + bismuto + tetraciclina + metronidazol","IBP + amoxicilina + claritromicina","Famotidina + amoxicilina","Bismuto solo por 7 días"]'::jsonb,0,'Primera línea donde la resistencia a claritromicina es alta.'),
('farm_digestivo_4','farma','Fármacos del aparato digestivo','Antes de una prueba de aliento con urea para H. pylori, el paciente debe:','["Suspender el IBP 2 semanas antes","Tomar el IBP en doble dosis","Comer abundante","Tomar antiácidos"]'::jsonb,0,'Los IBP suprimen la bacteria y dan falsos negativos.'),
('farm_digestivo_5','farma','Fármacos del aparato digestivo','¿Cuál de estos efectos se asocia al uso prolongado de IBP?','["Hipomagnesemia y déficit de B12","Hiperpotasemia","Ototoxicidad","Fibrosis pulmonar"]'::jsonb,0,'El ácido es necesario para absorber B12 y el IBP altera el transporte de Mg.'),
('farm_digestivo_6','farma','Fármacos del aparato digestivo','¿Qué antiemético es antagonista D₂ y puede dar distonía aguda?','["Metoclopramida","Ondansetrón","Loperamida","Lactulosa"]'::jsonb,0,'Bloquea dopamina también en los ganglios basales.'),
('farm_respiratorio_0','farma','Fármacos del aparato respiratorio','¿Por qué ya no se trata el asma solo con salbutamol a demanda?','["Porque no trata la inflamación y aumenta el riesgo de crisis graves","Porque produce candidiasis oral","Porque bloquea el receptor M₃","Porque tarda semanas en actuar"]'::jsonb,0,'GINA recomienda que cada rescate lleve corticoide (budesonida-formoterol).'),
('farm_respiratorio_1','farma','Fármacos del aparato respiratorio','¿Qué β₂ de acción larga también sirve como rescate por su inicio rápido?','["Formoterol","Salmeterol","Tiotropio","Montelukast"]'::jsonb,0,'El salmeterol tarda unos 20 min en actuar.'),
('farm_respiratorio_2','farma','Fármacos del aparato respiratorio','Un paciente con corticoide inhalado presenta placas blancas en la boca. ¿Qué le indicas?','["Enjuagarse la boca después de cada uso y usar cámara espaciadora","Suspender el corticoide para siempre","Agregar salmeterol","Cambiar a teofilina"]'::jsonb,0,'La candidiasis oral es local y se previene.'),
('farm_respiratorio_3','farma','Fármacos del aparato respiratorio','¿Cuál es la base del tratamiento farmacológico de la EPOC estable?','["Broncodilatadores de acción larga (LAMA y/o LABA)","Corticoide inhalado solo","Montelukast","Antibióticos continuos"]'::jsonb,0,'El ICS se agrega solo con exacerbaciones y eosinófilos altos.'),
('farm_respiratorio_4','farma','Fármacos del aparato respiratorio','¿Sobre qué receptor actúa el tiotropio?','["Muscarínico M₃","β₂ adrenérgico","CysLT1","Receptor de glucocorticoides"]'::jsonb,0,'Bloquea la broncoconstricción mediada por el vago.'),
('farm_respiratorio_5','farma','Fármacos del aparato respiratorio','¿Qué alteración de laboratorio puede producir el salbutamol en dosis altas?','["Hipopotasemia","Hipercalcemia","Hiponatremia","Hiperpotasemia"]'::jsonb,0,'Activa la Na⁺/K⁺-ATPasa y mete K⁺ en las células.'),
('farm_respiratorio_6','farma','Fármacos del aparato respiratorio','Un fumador con asma toma teofilina y empieza ciprofloxacino. ¿Qué riesgo hay?','["Intoxicación por teofilina (arritmias, convulsiones)","Menor efecto de la teofilina","Hiperpotasemia","Ninguno"]'::jsonb,0,'El ciprofloxacino inhibe el CYP1A2 que metaboliza la teofilina.'),
('inf_cistitis_0','infec','Cistitis (ITU baja)','¿Qué hallazgo separa la cistitis de la pielonefritis?','["Disuria","Fiebre y puñopercusión positiva","Polaquiuria","Nitritos positivos"]'::jsonb,1,'La fiebre y el dolor lumbar indican compromiso del riñón.'),
('inf_pielo_0','infec','Pielonefritis aguda','La pielonefritis se diagnostica con fiebre, dolor lumbar y…','["Puñopercusión lumbar positiva","Signo de Murphy","Signo de Kernig","Rovsing"]'::jsonb,0,'El golpe en la fosa lumbar duele por la inflamación renal.'),
('inf_nac_0','infec','Neumonía adquirida en la comunidad','¿Qué hallazgo del examen sugiere consolidación?','["Frémito disminuido","Frémito aumentado con matidez","Timpanismo","Murmullo normal"]'::jsonb,1,'El tejido consolidado transmite mejor las vibraciones.'),
('inf_tbc_0','infec','Tuberculosis pulmonar','¿Qué define al sintomático respiratorio?','["Fiebre 3 días","Tos más de 2 semanas","Disnea","Hemoptisis"]'::jsonb,1,'Es el criterio para pedir baciloscopía en el Perú.'),
('inf_faringo_0','infec','Faringoamigdalitis estreptocócica','¿Qué dato orienta a faringitis viral y no estreptocócica?','["Exudado","Tos y rinorrea","Fiebre","Adenopatía dolorosa"]'::jsonb,1,'La tos resta puntos en Centor.'),
('inf_otitis_0','infec','Otitis media aguda','El signo otoscópico más específico de otitis media aguda es:','["Tímpano rojo","Tímpano abombado","Cerumen","Otorrea serosa"]'::jsonb,1,'El enrojecimiento solo puede deberse al llanto.'),
('inf_ira_0','infec','Influenza y COVID-19','¿Qué antiviral se usa en la influenza de pacientes de riesgo?','["Aciclovir","Oseltamivir","Ribavirina","Ganciclovir"]'::jsonb,1,'Mejor en las primeras 48 horas.'),
('inf_eda_0','infec','Enfermedad diarreica aguda','¿Cuál es el tratamiento principal de la diarrea aguda?','["Antibióticos","Rehidratación oral","Loperamida","Ayuno"]'::jsonb,1,'Las sales de rehidratación salvan vidas.'),
('inf_parasit_0','infec','Parasitosis intestinal','El prurito anal nocturno sugiere:','["Giardia","Enterobius (oxiuros)","Ascaris","Amebas"]'::jsonb,1,'La hembra pone los huevos en la región perianal de noche.'),
('inf_meningitis_0','infec','Meningitis bacteriana','En el LCR de la meningitis bacteriana la glucosa está:','["Alta","Baja","Normal siempre","Ausente"]'::jsonb,1,'Las bacterias y los neutrófilos la consumen.'),
('inf_celulitis_0','infec','Celulitis y erisipela','La erisipela se caracteriza por:','["Bordes difusos","Bordes netos y elevados","Ausencia de fiebre","Vesículas"]'::jsonb,1,'Es más superficial.'),
('inf_dengue_0','infec','Dengue','¿Qué analgésico está contraindicado en el dengue?','["Paracetamol","Ibuprofeno","Ninguno","Metamizol en dosis bajas"]'::jsonb,1,'Los AINE aumentan el riesgo de sangrado.'),
('inf_malaria_0','infec','Malaria (paludismo)','¿Para qué se da primaquina en la malaria por vivax?','["Bajar la fiebre","Eliminar los hipnozoítos hepáticos","Tratar la anemia","Prevenir el dengue"]'::jsonb,1,'Evita las recaídas.'),
('inf_its_0','infec','Infecciones de transmisión sexual','El chancro sifilítico es típicamente:','["Doloroso y blando","Indoloro y de bordes duros","Vesicular","Múltiple y sangrante"]'::jsonb,1,'Con adenopatía inguinal indolora.'),
('inf_vih_0','infec','Infección por VIH','¿Qué célula destruye el VIH?','["Linfocito B","Linfocito T CD4","Neutrófilo","Eritrocito"]'::jsonb,1,'El recuento de CD4 define la inmunosupresión.')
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
    where (s.modulo is null or modulo = s.modulo) order by random() limit s.n) t;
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

