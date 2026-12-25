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

-- En «Todo mezclado» las preguntas con imagen salen ≈ 1 de cada 4 (no la mitad):
do $x$ declare d text; begin
  d := pg_get_functiondef('public.nueva_partida(text)'::regprocedure);
  d := replace(d, 'order by random() limit 10', 'order by random() * (case when p_modulo is null and modulo = ''img'' then 3 else 1 end) limit 10');
  execute d;
  d := pg_get_functiondef('public._sala_empezar(uuid)'::regprocedure);
  d := replace(d, 'order by random() limit s.n', 'order by random() * (case when s.modulo is null and modulo = ''img'' then 3 else 1 end) limit s.n');
  execute d;
end $x$;
