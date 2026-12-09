-- ============================================================================
-- ALMACENAMIENTO DE LA BASE DE BONIFICACIONES
-- Se corre UNA vez en el SQL Editor del proyecto de BONIFICACIONES (tmcontrol-bonificaciones), NO en la base principal.
-- Crea la función que mide cuánto espacio usa esa base, cuánto ocupa cada tabla y a qué ritmo entran datos
-- (Auditoría → «Almacenamiento de Bonificaciones» y «¿Cuándo se llena la base de Bonificaciones?»).
-- Es seguro repetirlo. Solo la llave secreta del servidor (service_role) puede llamarla.
-- ============================================================================
create or replace function public.bon_almacenamiento()
returns jsonb
language plpgsql
security definer
stable
set search_path = public, pg_temp
as $$
declare
  usado  numeric := round(pg_database_size(current_database()) / 1024.0 / 1024.0, 2);
  r      record;
  col    text;
  total  bigint;
  nuevas bigint;
  antigua date;
  lista  jsonb := '[]'::jsonb;
begin
  -- v1.54.1: todas las tablas de esta base (bon_*, emp_*, ind_*) y, para el «¿Cuándo se llena?», cuántas filas entraron en los últimos 60 días
  -- (según su columna de fecha) y desde cuándo hay datos.
  for r in
    select c.oid, c.relname, pg_total_relation_size(c.oid) as bytes
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and (c.relname like 'bon\_%' or c.relname like 'emp\_%' or c.relname like 'ind\_%')
     order by pg_total_relation_size(c.oid) desc
  loop
    col := null; nuevas := null; antigua := null;
    select a.attname into col
      from pg_attribute a
     where a.attrelid = r.oid and a.attnum > 0 and not a.attisdropped
       and a.attname in ('fecha', 'fecha_inicio', 'creado_en', 'cargado_en', 'actualizado_en')
       and format_type(a.atttypid, a.atttypmod) in ('date', 'timestamp with time zone', 'timestamp without time zone')
     order by array_position(array['fecha', 'fecha_inicio', 'creado_en', 'cargado_en', 'actualizado_en'], a.attname::text)
     limit 1;
    if col is not null then
      execute format('select count(*), count(*) filter (where %1$I >= current_date - 60), min(%1$I)::date from %2$I', col, r.relname) into total, nuevas, antigua;
    else
      execute format('select count(*) from %I', r.relname) into total;
    end if;
    lista := lista || jsonb_build_object('tabla', r.relname, 'bytes', r.bytes, 'filas', total, 'columna', col, 'nuevas_60d', nuevas, 'antigua', antigua);
  end loop;
  return jsonb_build_object('usado_mb', usado, 'tablas', lista, 'hoy', current_date, 'version', 2);
end $$;

revoke all on function public.bon_almacenamiento() from public, anon, authenticated;
grant execute on function public.bon_almacenamiento() to service_role;
notify pgrst, 'reload schema';
