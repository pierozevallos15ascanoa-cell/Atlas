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
