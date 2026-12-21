-- =====================================================================================================
-- v1.57.0 · BASE PRINCIPAL · CLAVE PARA ELIMINAR VARIAS COSAS A LA VEZ
-- Requiere haber corrido antes supabase/proteccion_historico.sql (clave_borrado, tm_clave_valida, registro_borrados).
--
-- 1) pedir_permiso_borrado(clave, qué): la app pide la clave, la base la revisa (con freno de 5 intentos), anota quién fue
--    y da permiso a ESE usuario por 2 minutos.
-- 2) tm_exigir_permiso_borrado: si desde la app se borran VARIAS filas de una vez sin permiso vigente, la base lo RECHAZA
--    (quitar una sola cosa no pide clave) (aunque alguien se salte la pantalla). Las funciones internas (unir personas, restaurar,
--    borrar_con_clave…) no se frenan porque ya tienen su propia revisión.
-- 3) borrar_personas_con_clave: elimina personas de OTRAS áreas (no manufactura/empaque) que NO tengan ningún registro.
--    A quien tenga historial la deja (inactiva): los históricos no se pierden.
-- Se puede correr las veces que se quiera.
-- =====================================================================================================

-- 1) Permisos de borrado (nadie los lee ni los escribe desde la app: solo las funciones)
create table if not exists permisos_borrado (
  usuario uuid primary key,
  hasta   timestamptz not null,
  que     text
);
alter table permisos_borrado enable row level security;
revoke all on permisos_borrado from anon, authenticated;

create or replace function pedir_permiso_borrado(p_clave text, p_que text default '') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_nombre text;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'Tienes que iniciar sesión.'); end if;
  if not tm_clave_valida(auth.uid(), p_clave) then return jsonb_build_object('ok', false, 'error', 'Clave equivocada: no se eliminó nada.'); end if;
  insert into permisos_borrado (usuario, hasta, que) values (auth.uid(), now() + interval '2 minutes', left(coalesce(p_que, ''), 200))
  on conflict (usuario) do update set hasta = excluded.hasta, que = excluded.que;
  select p.nombre into v_nombre from perfiles p where p.id = auth.uid();
  insert into registro_borrados (usuario, usuario_nombre, accion, detalle)
  values (auth.uid(), v_nombre, 'permiso', jsonb_build_object('que', left(coalesce(p_que, ''), 200)));
  return jsonb_build_object('ok', true, 'hasta', now() + interval '2 minutes');
end $$;
revoke all on function pedir_permiso_borrado(text, text) from public, anon;
grant execute on function pedir_permiso_borrado(text, text) to authenticated;

-- 2) La base exige el permiso en los borrados hechos directamente desde la app
create or replace function tm_tiene_permiso_borrado() returns boolean
language sql security definer set search_path = public, pg_temp stable as $$
  select exists (select 1 from permisos_borrado pb where pb.usuario = auth.uid() and pb.hasta > now());
$$;
revoke all on function tm_tiene_permiso_borrado() from public, anon;
grant execute on function tm_tiene_permiso_borrado() to authenticated;

-- OJO: esta corre como quien borra (no «security definer»): así distingue la app (authenticated) de las funciones internas (dueño).
-- Quitar UNA fila (una pareja, una asignación, un registro) no pide clave. Borrar VARIAS de una vez sí.
create or replace function tm_exigir_permiso_borrado() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if current_user not in ('authenticated', 'anon') then return null; end if;            -- funciones de la base, SQL del dueño, servidor
  if coalesce(current_setting('tm.permitir_borrado_masivo', true), '') = 'si' then return null; end if;
  if (select count(*) from viejas) <= 1 then return null; end if;
  if tm_tiene_permiso_borrado() then return null; end if;
  raise exception 'Para eliminar varias filas a la vez se necesita la clave. No se eliminó nada.' using errcode = '42501';
end $$;

do $$
declare t text;
begin
  foreach t in array array['personas', 'rendimiento_historico', 'curva_manual', 'asignaciones_clasificador', 'formadoras', 'asignaciones_diarias'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('drop trigger if exists tm_exigir_clave on public.%I', t);
    execute format('create trigger tm_exigir_clave after delete on public.%I referencing old table as viejas for each statement execute function tm_exigir_permiso_borrado()', t);
  end loop;
end $$;

-- 3) Eliminar personas de otras áreas (solo las que no tienen NINGÚN registro)
create or replace function borrar_personas_con_clave(p_ids bigint[], p_clave text, p_motivo text default 'otra_area') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id bigint; v_tiene boolean; v_nombre text; v_tablas text[]; v_cols text[]; i int;
  v_elim bigint[] := '{}'; v_datos bigint[] := '{}';
begin
  if not es_administrador() then raise exception 'Solo un administrador puede eliminar personas.' using errcode = '42501'; end if;
  if coalesce(array_length(p_ids, 1), 0) = 0 then return jsonb_build_object('eliminadas', '[]'::jsonb, 'con_datos', '[]'::jsonb); end if;
  if array_length(p_ids, 1) > 500 then raise exception 'Demasiadas personas de una vez (máximo 500; la app las manda por partes).' using errcode = '22023'; end if;
  if not tm_clave_valida(auth.uid(), p_clave) then return jsonb_build_object('error', 'Clave equivocada: no se eliminó nada.'); end if;
  perform set_config('tm.permitir_borrado_masivo', 'si', true);

  -- Tablas y columnas donde puede haber datos de una persona (por llave foránea o por las columnas de persona que usa la app)
  select coalesce(array_agg(x.tabla), '{}'), coalesce(array_agg(x.col), '{}') into v_tablas, v_cols from (
    select distinct c.table_name::text as tabla, c.column_name::text as col
    from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
    where c.table_schema = 'public'
      and c.column_name in ('colaborador_id', 'persona_id', 'bonchador_id', 'clasificador_id')
      and c.table_name not in ('personas', 'papelera_historial', 'registro_borrados', 'permisos_borrado')
    union
    select cl.relname::text, a.attname::text
    from pg_constraint k
    join pg_class cl on cl.oid = k.conrelid
    join pg_namespace n on n.oid = cl.relnamespace and n.nspname = 'public'
    join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
    where k.contype = 'f' and k.confrelid = 'public.personas'::regclass and cl.relname <> 'personas'
  ) x;

  foreach v_id in array p_ids loop
    v_tiene := false;
    for i in 1 .. coalesce(array_length(v_tablas, 1), 0) loop
      execute format('select exists (select 1 from public.%I where %I = $1)', v_tablas[i], v_cols[i]) into v_tiene using v_id;
      exit when v_tiene;
    end loop;

    if v_tiene then
      v_datos := v_datos || v_id;
      begin
        update personas set activo = false where id = v_id and activo is distinct from false;
      exception when undefined_column then null;
      end;
    else
      delete from personas where id = v_id;
      if found then v_elim := v_elim || v_id; end if;
    end if;
  end loop;

  select p.nombre into v_nombre from perfiles p where p.id = auth.uid();
  insert into registro_borrados (usuario, usuario_nombre, accion, tabla, filas, detalle)
  values (auth.uid(), v_nombre, 'personas_' || coalesce(nullif(p_motivo, ''), 'otra_area'), 'personas', coalesce(array_length(v_elim, 1), 0),
          jsonb_build_object('que', 'Personas de otras áreas', 'eliminadas', to_jsonb(v_elim), 'con_datos', to_jsonb(v_datos)));
  return jsonb_build_object('eliminadas', to_jsonb(v_elim), 'con_datos', to_jsonb(v_datos));
end $$;
revoke all on function borrar_personas_con_clave(bigint[], text, text) from public, anon;
grant execute on function borrar_personas_con_clave(bigint[], text, text) to authenticated;

-- Resultado: debe decir «bien» en las tres filas
select 'permiso con clave' as que, case when to_regprocedure('public.pedir_permiso_borrado(text,text)') is not null then 'bien' else 'FALTA' end as estado
union all
select 'tablas que exigen la clave', (select count(*)::text || ' de 6 — bien' from pg_trigger where tgname = 'tm_exigir_clave' and not tgisinternal)
union all
select 'eliminar personas de otras áreas', case when to_regprocedure('public.borrar_personas_con_clave(bigint[],text,text)') is not null then 'bien' else 'FALTA' end;
