-- =====================================================================
-- PROTECCIÓN DE DATOS (v1.56.1) · BASE DE BONIFICACIONES (la de bon_*, emp_*, ind_*). Se puede correr varias veces. NO borra nada.
--  1. PAPELERA (papelera_bon): toda fila editada o borrada queda copiada como estaba antes, con la fecha.
--  2. La base RECHAZA borrar muchas filas de una vez (por ejemplo, toda una temporada) y RECHAZA vaciar tablas.
--  3. Almacenamiento privado «respaldos»: aquí el servidor guarda una SEGUNDA copia completa de toda la app cada 5 días
--     (si la base principal se pierde, la copia sigue aquí). Nadie desde la app puede leerla ni borrarla.
-- =====================================================================

create table if not exists papelera_bon (
  id     bigserial primary key,
  tabla  text        not null,
  accion text        not null,
  fila   jsonb       not null,
  en     timestamptz not null default now()
);
create index if not exists idx_papelera_bon_tabla_en on papelera_bon (tabla, en desc);
alter table papelera_bon enable row level security;   -- sin políticas: solo el servidor (llave de servicio) la ve
revoke all on papelera_bon from anon, authenticated;

create or replace function tm_guardar_papelera_bon() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' then
    if to_jsonb(new) is distinct from to_jsonb(old) then
      insert into papelera_bon (tabla, accion, fila) values (tg_table_name, 'UPDATE', to_jsonb(old));
    end if;
    return new;
  end if;
  insert into papelera_bon (tabla, accion, fila) values (tg_table_name, 'DELETE', to_jsonb(old));
  return old;
end $$;

create or replace function tm_bloquear_borrado_masivo() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare n bigint; limite bigint := coalesce(nullif(tg_argv[0], '')::bigint, 20);
begin
  select count(*) into n from viejas;
  if n > limite and coalesce(current_setting('tm.permitir_borrado_masivo', true), '') <> 'si' then
    raise exception 'Protección de datos: se intentó borrar % filas de «%» de una sola vez (máximo %). No se borró nada.', n, tg_table_name, limite using errcode = '42501';
  end if;
  return null;
end $$;

create or replace function tm_bloquear_truncate() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if coalesce(current_setting('tm.permitir_borrado_masivo', true), '') <> 'si' then
    raise exception 'Protección de datos: la tabla «%» no se puede vaciar. No se borró nada.', tg_table_name using errcode = '42501';
  end if;
  return null;
end $$;

do $$
declare r record;
begin
  for r in select * from (values
      ('bon_temporadas', 0), ('bon_parametros', 0), ('bon_personas', 20), ('bon_dia_persona', 20), ('bon_dia_linea', 20), ('bon_dia', 20),
      ('bon_cortes', 5), ('bon_formacion', 50),
      ('emp_config', 0), ('emp_persona', 20), ('emp_dia_persona', 50), ('emp_hora', 50), ('emp_tiempo_muerto', 50), ('emp_calidad', 50),
      ('emp_calidad_pendiente', 1000), ('emp_reporte', 2000), ('emp_reporte_pendiente', 1000), ('emp_registro', 50),
      ('ind_auditoria', 20), ('ind_lista', 50),
      ('papelera_bon', 0)
    ) v(tabla, limite)
  loop
    if to_regclass('public.' || r.tabla) is null then continue; end if;
    execute format('drop trigger if exists tm_papelera on public.%I', r.tabla);
    if r.tabla <> 'papelera_bon' then
      execute format('create trigger tm_papelera before update or delete on public.%I for each row execute function tm_guardar_papelera_bon()', r.tabla);
    end if;
    execute format('drop trigger if exists tm_sin_borrado_masivo on public.%I', r.tabla);
    execute format('create trigger tm_sin_borrado_masivo after delete on public.%I referencing old table as viejas for each statement execute function tm_bloquear_borrado_masivo(%L)', r.tabla, r.limite::text);
    execute format('drop trigger if exists tm_sin_truncate on public.%I', r.tabla);
    execute format('create trigger tm_sin_truncate before truncate on public.%I for each statement execute function tm_bloquear_truncate()', r.tabla);
  end loop;
end $$;

-- Almacenamiento privado para la segunda copia de seguridad (solo si este proyecto tiene Storage)
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('respaldos', 'respaldos', false) on conflict (id) do nothing;
  end if;
end $$;

select event_object_table as tabla, string_agg(distinct trigger_name, ', ') as protecciones
from information_schema.triggers where trigger_name in ('tm_papelera', 'tm_sin_borrado_masivo') group by 1 order by 1;

-- =====================================================================
-- v1.56.3 · BORRADO GRANDE CON PERMISO (una temporada o todo lo de una temporada). Solo lo usa el servidor,
-- DESPUÉS de revisar la clave en la base principal y de anotar quién lo hizo. Todo lo borrado va a la papelera.
-- =====================================================================
create or replace function tm_borrar_permitido(p_tabla text, p_col text, p_valor text) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare n bigint;
begin
  if p_tabla !~ '^(bon|emp|ind)_[a-z_]+$' or p_col !~ '^[a-z_]{1,40}$' or to_regclass('public.' || p_tabla) is null then
    raise exception 'Tabla o columna no permitida.' using errcode = '22023';
  end if;
  perform set_config('tm.permitir_borrado_masivo', 'si', true);   -- solo dentro de esta operación
  execute format('delete from public.%I where %I::text = $1', p_tabla, p_col) using p_valor;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function tm_borrar_permitido(text, text, text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function tm_borrar_permitido(text, text, text) to service_role'; end if; end $$;
