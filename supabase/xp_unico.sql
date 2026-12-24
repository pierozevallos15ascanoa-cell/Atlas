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
