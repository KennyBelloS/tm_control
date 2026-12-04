-- =====================================================================
-- v1.48 · Unir a la misma persona: la que está «sin código» con la que tiene su Emp.Cod.
-- Mueve TODO lo que apunta a la persona sin código (asignaciones, parejas de clasificador, credenciales, curva, histórico…)
-- a la persona con código, completa en ella lo que le falte (rol, mesa) y borra la fila sin código.
-- Si algo ya existe en la persona con código (p. ej. la misma asignación ese día), se queda lo de ella y se descarta lo repetido.
-- IMPORTANTE: se corre en la base PRINCIPAL (la que tiene la tabla «personas»), no en la de Bonificaciones.
-- Solo para quien puede editar (puede_editar()). Seguro de volver a correr.
-- =====================================================================
create or replace function unir_personas(p_origen bigint, p_destino bigint)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o record; d record; r record; f record; movidos integer := 0; descartados integer := 0;
begin
  if not puede_editar() then raise exception 'Sin permiso para unir personas.' using errcode = '42501'; end if;
  if p_origen = p_destino then raise exception 'Es la misma persona.'; end if;
  select * into o from public.personas where id = p_origen for update;
  select * into d from public.personas where id = p_destino for update;
  if o.id is null or d.id is null then raise exception 'No encontré a una de las dos personas.'; end if;

  -- Cada tabla que apunta a personas(id), sea cual sea su nombre: se pasa fila por fila; si choca con algo que ya tiene la persona con código, se descarta.
  for r in
    select c.conrelid::regclass as tabla, a.attname as col
      from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f' and c.confrelid = 'public.personas'::regclass and array_length(c.conkey, 1) = 1
  loop
    for f in execute format('select ctid as k from %s where %I = $1', r.tabla, r.col) using p_origen loop
      begin
        execute format('update %s set %I = $1 where ctid = $2', r.tabla, r.col) using p_destino, f.k;
        movidos := movidos + 1;
      exception when unique_violation then
        execute format('delete from %s where ctid = $1', r.tabla) using f.k;
        descartados := descartados + 1;
      end;
    end loop;
  end loop;

  -- Completar en la persona con código lo que le falte, y dejarla activa si alguna de las dos lo estaba
  update public.personas set
    rol = coalesce(nullif(d.rol, ''), o.rol),
    activo = coalesce(d.activo, true) or coalesce(o.activo, false),
    codigo_empleado = coalesce(nullif(d.codigo_empleado, ''), d.id::text)
  where id = p_destino;
  begin                                                     -- la columna «mesa» puede no existir en bases viejas
    execute 'update public.personas set mesa = coalesce(mesa, $1) where id = $2' using (to_jsonb(o) ->> 'mesa')::integer, p_destino;
  exception when undefined_column then null;
  end;
  delete from public.personas where id = p_origen;
  return jsonb_build_object('movidos', movidos, 'descartados', descartados);
end; $$;
revoke all on function unir_personas(bigint, bigint) from public, anon;
grant execute on function unir_personas(bigint, bigint) to authenticated;
notify pgrst, 'reload schema';
