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
  explicacion text,
  imagen text                     -- ruta de la imagen (preguntas del módulo img)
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
    'enunciado', q.enunciado, 'imagen', q.imagen,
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
