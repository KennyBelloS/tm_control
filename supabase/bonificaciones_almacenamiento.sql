-- ============================================================================
-- ALMACENAMIENTO DE LA BASE DE BONIFICACIONES
-- Se corre UNA vez en el SQL Editor del proyecto de BONIFICACIONES (tmcontrol-bonificaciones), NO en la base principal.
-- Crea la función que mide cuánto espacio usa esa base y cuánto ocupa cada tabla (Auditoría → «Almacenamiento de Bonificaciones»).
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
  usado numeric := round(pg_database_size(current_database()) / 1024.0 / 1024.0, 2);
  tablas jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('tabla', c.relname, 'bytes', pg_total_relation_size(c.oid), 'filas', greatest(c.reltuples, 0)::bigint)
                            order by pg_total_relation_size(c.oid) desc), '[]'::jsonb)
    into tablas
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'bon\_%';
  return jsonb_build_object('usado_mb', usado, 'tablas', tablas);
end $$;

revoke all on function public.bon_almacenamiento() from public, anon, authenticated;
grant execute on function public.bon_almacenamiento() to service_role;
notify pgrst, 'reload schema';
