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
