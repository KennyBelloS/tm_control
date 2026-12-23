-- =====================================================================
-- PROTECCIÓN DEL HISTÓRICO (v1.56.1) · BASE PRINCIPAL (la de personas, rendimiento, devoluciones…)
-- Se puede correr varias veces sin problema. NO borra nada.
--
-- Qué hace:
--  1. PAPELERA: cada fila de las tablas históricas que se EDITA o se BORRA queda copiada (como estaba antes)
--     en la tabla papelera_historial, con quién y cuándo. Nada se pierde aunque alguien borre.
--  2. BLOQUEO DE BORRADOS MASIVOS: la base RECHAZA borrar muchas filas de una sola vez (por ejemplo «vaciar
--     la tabla Histórico») y RECHAZA el TRUNCATE. Si pasa, sale un error y no se borra nada.
--  3. La papelera no se puede borrar ni vaciar desde la app.
--
-- Solo si algún día de verdad hiciera falta un borrado grande, se haría A MANO en el editor SQL, en la misma
-- consulta, con:   set local tm.permitir_borrado_masivo = 'si';   (la app nunca lo hace)
-- =====================================================================

create table if not exists papelera_historial (
  id       bigserial primary key,
  tabla    text        not null,
  accion   text        not null,            -- UPDATE (versión anterior) o DELETE (fila borrada)
  fila     jsonb       not null,
  usuario  uuid        default auth.uid(),
  en       timestamptz not null default now()
);
create index if not exists idx_papelera_tabla_en on papelera_historial (tabla, en desc);
alter table papelera_historial enable row level security;
drop policy if exists "leer_papelera" on papelera_historial;
create policy "leer_papelera" on papelera_historial for select to authenticated using (es_administrador());
revoke insert, update, delete, truncate on papelera_historial from anon, authenticated;

-- 1) Copia a la papelera la fila anterior (al editar) o la fila borrada
create or replace function tm_guardar_papelera() returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' then
    if to_jsonb(new) is distinct from to_jsonb(old) then
      insert into papelera_historial (tabla, accion, fila) values (tg_table_name, 'UPDATE', to_jsonb(old));
    end if;
    return new;
  end if;
  insert into papelera_historial (tabla, accion, fila) values (tg_table_name, 'DELETE', to_jsonb(old));
  return old;
end $$;

-- 2) Rechaza borrar más de N filas en una sola instrucción
create or replace function tm_bloquear_borrado_masivo() returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $$
declare n bigint; limite bigint := coalesce(nullif(tg_argv[0], '')::bigint, 20);
begin
  select count(*) into n from viejas;
  if n > limite and coalesce(current_setting('tm.permitir_borrado_masivo', true), '') <> 'si' then
    raise exception 'Protección del histórico: se intentó borrar % filas de «%» de una sola vez (el máximo permitido es %). No se borró nada.', n, tg_table_name, limite
      using errcode = '42501';
  end if;
  return null;
end $$;

-- 3) Rechaza el TRUNCATE (vaciar la tabla)
create or replace function tm_bloquear_truncate() returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if coalesce(current_setting('tm.permitir_borrado_masivo', true), '') <> 'si' then
    raise exception 'Protección del histórico: la tabla «%» no se puede vaciar. No se borró nada.', tg_table_name using errcode = '42501';
  end if;
  return null;
end $$;

-- Se aplica a cada tabla (la que no exista todavía se salta).
--   limite  = máximo de filas que se pueden borrar en una sola instrucción (0 = no se puede borrar nada)
--   cambios = si también se guarda la versión anterior cuando se EDITA una fila
do $$
declare r record;
begin
  for r in select * from (values
      ('rendimiento_historico',      20, true),   -- histórico de boncheo: la app solo borra de a una fila
      ('historico_bloques',      200000, false),  -- al volver a subir un día se reemplazan sus bloques: van a la papelera
      ('clasificacion_historico',     0, true),   -- histórico de clasificación: NUNCA se borra; queda la última carga del día
      ('clasificacion_hora',          0, false),  -- detalle hora a hora: ya no se borra
      ('clasificacion_cargas',        0, true),
      ('devoluciones_dia',          300, true),
      ('devoluciones_asistencia',   300, true),
      ('devoluciones_personas',      20, true),
      ('metas_diarias',              20, true),
      ('descansos_diarios',          20, true),
      ('asignaciones_diarias',       50, true),
      ('asignaciones_clasificador',  50, true),
      ('tablero_formadoras',         20, true),
      ('formadora_linea',            20, true),
      ('metas_linea_mes',            20, true),
      ('personas',                   20, true),
      ('lineas',                      5, true),
      ('formadoras',                  5, true),
      ('configuracion',               0, true),
      ('curva_manual',               20, true),
      ('curva_esperado',             20, true),
      ('notas_modulo',               20, true),
      ('respaldo_eventos',            0, false),
      ('eventos_app',                 0, false),
      ('papelera_historial',          0, false)   -- la papelera misma no se borra
    ) v(tabla, limite, cambios)
  loop
    if to_regclass('public.' || r.tabla) is null then continue; end if;
    execute format('drop trigger if exists tm_papelera on public.%I', r.tabla);
    execute format('drop trigger if exists tm_papelera_cambios on public.%I', r.tabla);
    if r.tabla <> 'papelera_historial' then
      execute format('create trigger tm_papelera before delete on public.%I for each row execute function tm_guardar_papelera()', r.tabla);
      if r.cambios then
        execute format('create trigger tm_papelera_cambios before update on public.%I for each row execute function tm_guardar_papelera()', r.tabla);
      end if;
    end if;
    execute format('drop trigger if exists tm_sin_borrado_masivo on public.%I', r.tabla);
    execute format('create trigger tm_sin_borrado_masivo after delete on public.%I referencing old table as viejas for each statement execute function tm_bloquear_borrado_masivo(%L)', r.tabla, r.limite::text);
    execute format('drop trigger if exists tm_sin_truncate on public.%I', r.tabla);
    execute format('create trigger tm_sin_truncate before truncate on public.%I for each statement execute function tm_bloquear_truncate()', r.tabla);
  end loop;
end $$;

-- Las funciones que vaciaban o depuraban la base quedan inutilizadas (ya no borran nada)
create or replace function vaciar_datos_operativos(p_confirmacion text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin raise exception 'Protección del histórico: vaciar la base de datos está desactivado. No se borró nada.' using errcode = '42501'; end $$;
create or replace function depurar_datos_anteriores(p_corte date, p_confirmacion text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin raise exception 'Protección del histórico: la depuración está desactivada. No se borró nada.' using errcode = '42501'; end $$;

-- Las copias de seguridad guardadas no se pueden borrar desde la app
do $$ begin
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists "respaldos_admin_borrar" on storage.objects';
  end if;
end $$;

-- Restaurar una copia: ahora acepta TODAS las tablas que lleva la copia completa (siempre agrega lo que falta, nunca pisa)
create or replace function restaurar_tabla(p_tabla text, p_filas jsonb)
returns integer
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  permitidas text[] := array['configuracion', 'personas', 'lineas', 'formadoras', 'devoluciones_personas', 'devoluciones_meta', 'devoluciones_ajustes',
    'rendimiento_historico', 'historico_bloques', 'rendimiento_actual', 'metas_diarias', 'descansos_diarios', 'clasificacion_cargas', 'clasificacion_hora',
    'clasificacion_historico', 'devoluciones_dia', 'devoluciones_asistencia', 'asignaciones_diarias', 'asignaciones_clasificador', 'tablero_formadoras',
    'lineas_dia', 'formadora_linea', 'metas_linea_mes', 'turno_actual_horas', 'curva_manual', 'curva_esperado', 'notas_modulo', 'credenciales_qr',
    'consultas_tic', 'consultas_tic_personas', 'consultas_tic_intentos', 'respaldo_eventos', 'eventos_app', 'errores_app', 'accesos', 'accesos_dispositivos',
    'dispositivos_bloqueados', 'resumen_config', 'resumen_destinos', 'resumen_envios', 'papelera_historial'];
  n integer := 0;
begin
  if not es_administrador() then raise exception 'Solo un administrador puede restaurar una copia de seguridad.' using errcode = '42501'; end if;
  if not (p_tabla = any(permitidas)) then raise exception 'La tabla "%" no se puede restaurar.', p_tabla using errcode = '22023'; end if;
  if to_regclass('public.' || p_tabla) is null then raise exception 'La tabla "%" no existe en esta base de datos.', p_tabla using errcode = '42P01'; end if;
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' or jsonb_array_length(p_filas) = 0 then return 0; end if;
  execute format('insert into public.%I overriding system value select * from jsonb_populate_recordset(null::public.%I, $1) on conflict do nothing', p_tabla, p_tabla) using p_filas;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function restaurar_tabla(text, jsonb) from public, anon;
grant execute on function restaurar_tabla(text, jsonb) to authenticated;

-- Para ver qué tablas quedaron protegidas:
select event_object_table as tabla, string_agg(distinct trigger_name, ', ') as protecciones
from information_schema.triggers
where trigger_name in ('tm_papelera', 'tm_papelera_cambios', 'tm_sin_borrado_masivo')
group by 1 order by 1;

-- =====================================================================
-- ELIMINAR CON CLAVE Y REGISTRO DE QUIÉN LO HIZO (v1.56.3) · BASE PRINCIPAL
--  · Los botones de eliminar de la app funcionan otra vez, pero SOLO con la clave (se revisa aquí, en la base;
--    la app nunca la conoce). 5 intentos fallidos seguidos bloquean al usuario 15 minutos.
--  · Cada eliminación queda en «registro_borrados»: quién, cuándo, qué, cuántas filas. Lo borrado sigue en la
--    papelera y se puede RECUPERAR con un botón (recuperar_de_papelera).
--  · Para cambiar la clave (en el editor SQL):  update clave_borrado set hash = extensions.crypt('NUEVA', extensions.gen_salt('bf')) where id = 1;
-- =====================================================================
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists clave_borrado (id int primary key default 1 check (id = 1), hash text not null);
alter table clave_borrado enable row level security;               -- sin políticas: nadie la lee desde la app
revoke all on clave_borrado from anon, authenticated;
-- v1.68.1 · la clave NO va escrita: solo su huella (bcrypt), ya calculada. La base la compara con crypt() y nunca la guarda en claro.
-- Para cambiar la clave: update clave_borrado set hash = extensions.crypt('<nueva>', extensions.gen_salt('bf')) where id = 1;  (escríbela solo en el editor de Supabase, no en un archivo)
insert into clave_borrado (id, hash) values (1, '$2a$06$Irixh8DBI0WmG3DGAD2.0OwRq675p40/OZOXsPO13i5/RNtFvI5yW') on conflict (id) do nothing;

create table if not exists clave_intentos (usuario uuid, en timestamptz not null default now(), ok boolean not null);
create index if not exists idx_clave_intentos on clave_intentos (usuario, en desc);
alter table clave_intentos enable row level security;
revoke all on clave_intentos from anon, authenticated;

create table if not exists registro_borrados (
  id             bigserial primary key,
  en             timestamptz not null default now(),
  usuario        uuid default auth.uid(),
  usuario_nombre text,
  accion         text not null,      -- historico, actual, vaciar, depurar, temporada, copia, recuperar, clave_errada…
  tabla          text,
  filas          bigint,
  detalle        jsonb not null default '{}'::jsonb
);
create index if not exists idx_registro_borrados_en on registro_borrados (en desc);
alter table registro_borrados enable row level security;
drop policy if exists "leer_registro_borrados" on registro_borrados;
create policy "leer_registro_borrados" on registro_borrados for select to authenticated using (es_administrador());
revoke insert, update, delete, truncate on registro_borrados from anon, authenticated;
do $$ begin
  if to_regclass('public.registro_borrados') is not null then
    execute 'drop trigger if exists tm_sin_borrado_masivo on public.registro_borrados';
    execute 'create trigger tm_sin_borrado_masivo after delete on public.registro_borrados referencing old table as viejas for each statement execute function tm_bloquear_borrado_masivo(''0'')';
    execute 'drop trigger if exists tm_sin_truncate on public.registro_borrados';
    execute 'create trigger tm_sin_truncate before truncate on public.registro_borrados for each statement execute function tm_bloquear_truncate()';
  end if;
end $$;

-- Revisa la clave de un usuario (con freno a los intentos). Uso interno y del servidor.
create or replace function tm_clave_valida(p_usuario uuid, p_clave text) returns boolean
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_fallos int; v_ok boolean; v_nombre text;
begin
  select count(*) into v_fallos from clave_intentos ci
   where ci.usuario is not distinct from p_usuario and not ci.ok and ci.en > now() - interval '15 minutes'
     and ci.en > coalesce((select max(c2.en) from clave_intentos c2 where c2.usuario is not distinct from p_usuario and c2.ok), '-infinity');
  if v_fallos >= 5 then raise exception 'Demasiados intentos con la clave equivocada. Espera 15 minutos.' using errcode = '42501'; end if;
  select (cb.hash = extensions.crypt(coalesce(p_clave, ''), cb.hash)) into v_ok from clave_borrado cb where cb.id = 1;
  v_ok := coalesce(v_ok, false);
  insert into clave_intentos (usuario, ok) values (p_usuario, v_ok);
  if not v_ok then
    select p.nombre into v_nombre from perfiles p where p.id = p_usuario;
    insert into registro_borrados (usuario, usuario_nombre, accion, detalle) values (p_usuario, v_nombre, 'clave_errada', '{}'::jsonb);
  end if;
  return v_ok;
end $$;
revoke all on function tm_clave_valida(uuid, text) from public, anon, authenticated;
grant execute on function tm_clave_valida(uuid, text) to service_role;

-- Anota en el registro (lo usa el servidor para lo que se borra en la base de Bonificaciones)
create or replace function tm_anotar_borrado(p_usuario uuid, p_accion text, p_tabla text, p_filas bigint, p_detalle jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into registro_borrados (usuario, usuario_nombre, accion, tabla, filas, detalle)
  values (p_usuario, (select nombre from perfiles where id = p_usuario), p_accion, p_tabla, p_filas, coalesce(p_detalle, '{}'::jsonb));
end $$;
revoke all on function tm_anotar_borrado(uuid, text, text, bigint, jsonb) from public, anon, authenticated;
grant execute on function tm_anotar_borrado(uuid, text, text, bigint, jsonb) to service_role;

-- Los botones grandes de eliminar de la app (Administrador + clave). Todo va a la papelera y queda anotado.
create or replace function borrar_con_clave(p_accion text, p_clave text, p_detalle jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  operativas text[] := array['rendimiento_historico', 'historico_bloques', 'rendimiento_actual', 'metas_diarias', 'descansos_diarios',
    'clasificacion_cargas', 'clasificacion_hora', 'clasificacion_historico', 'devoluciones_dia', 'devoluciones_asistencia',
    'asignaciones_diarias', 'asignaciones_clasificador', 'tablero_formadoras', 'lineas_dia', 'formadora_linea', 'metas_linea_mes'];
  con_fecha text[] := array['rendimiento_historico', 'historico_bloques', 'rendimiento_actual', 'metas_diarias', 'descansos_diarios', 'clasificacion_cargas',
    'clasificacion_hora', 'clasificacion_historico', 'devoluciones_dia', 'asignaciones_diarias', 'asignaciones_clasificador', 'tablero_formadoras', 'lineas_dia', 'formadora_linea'];
  t text; n bigint; total bigint := 0; conteos jsonb := '{}'::jsonb; corte date; nombre text;
begin
  if not es_administrador() then raise exception 'Solo un administrador puede eliminar.' using errcode = '42501'; end if;
  if not tm_clave_valida(auth.uid(), p_clave) then return jsonb_build_object('error', 'Clave equivocada: no se eliminó nada.'); end if;
  perform set_config('tm.permitir_borrado_masivo', 'si', true);      -- solo dentro de esta operación
  if p_accion = 'historico' then
    delete from rendimiento_historico; get diagnostics n = row_count; total := n; conteos := jsonb_build_object('rendimiento_historico', n);
  elsif p_accion = 'actual' then
    delete from rendimiento_actual; get diagnostics n = row_count; total := n; conteos := jsonb_build_object('rendimiento_actual', n);
  elsif p_accion = 'vaciar' then
    foreach t in array operativas loop
      if to_regclass('public.' || t) is null then continue; end if;
      execute format('delete from public.%I', t); get diagnostics n = row_count;
      conteos := conteos || jsonb_build_object(t, n); total := total + n;
    end loop;
    if to_regclass('public.devoluciones_meta') is not null then
      update devoluciones_meta set ultima_fecha_registro = null, ultima_fecha_asistencia = null, actualizado_en = now() where id = 1;
    end if;
  elsif p_accion = 'depurar' then
    corte := (p_detalle->>'corte')::date;
    if corte is null or corte > (current_date - interval '6 months')::date then raise exception 'La fecha de corte debe tener al menos 6 meses.' using errcode = '22023'; end if;
    foreach t in array con_fecha loop
      if to_regclass('public.' || t) is null then continue; end if;
      execute format('delete from public.%I where fecha < $1', t) using corte; get diagnostics n = row_count;
      conteos := conteos || jsonb_build_object(t, n); total := total + n;
    end loop;
    if to_regclass('public.devoluciones_asistencia') is not null then
      delete from devoluciones_asistencia where mes < date_trunc('month', corte)::date; get diagnostics n = row_count;
      conteos := conteos || jsonb_build_object('devoluciones_asistencia', n); total := total + n;
    end if;
  else
    raise exception 'Acción desconocida: %', p_accion using errcode = '22023';
  end if;
  select p.nombre into nombre from perfiles p where p.id = auth.uid();
  insert into registro_borrados (usuario, usuario_nombre, accion, filas, detalle) values (auth.uid(), nombre, p_accion, total, coalesce(p_detalle, '{}'::jsonb) || jsonb_build_object('tablas', conteos));
  return jsonb_build_object('filas', total, 'tablas', conteos);
end $$;
revoke all on function borrar_con_clave(text, text, jsonb) from public, anon;
grant execute on function borrar_con_clave(text, text, jsonb) to authenticated;

-- Borrar una copia de seguridad guardada: la clave da permiso por 2 minutos para ESA copia; queda anotado.
create table if not exists permisos_copia (nombre text not null, usuario uuid not null, hasta timestamptz not null);
alter table permisos_copia enable row level security;
revoke all on permisos_copia from anon, authenticated;
create or replace function permitir_borrar_copia(p_ruta text, p_clave text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not es_administrador() then raise exception 'Solo un administrador puede eliminar copias.' using errcode = '42501'; end if;
  if not tm_clave_valida(auth.uid(), p_clave) then return false; end if;
  insert into permisos_copia (nombre, usuario, hasta) values (p_ruta, auth.uid(), now() + interval '2 minutes');
  insert into registro_borrados (usuario, usuario_nombre, accion, tabla, filas, detalle)
  values (auth.uid(), (select nombre from perfiles where id = auth.uid()), 'copia', 'respaldos', 1, jsonb_build_object('copia', p_ruta));
  return true;
end $$;
revoke all on function permitir_borrar_copia(text, text) from public, anon;
grant execute on function permitir_borrar_copia(text, text) to authenticated;
do $$ begin
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists "respaldos_admin_borrar" on storage.objects';
    execute 'drop policy if exists "respaldos_borrar_con_clave" on storage.objects';
    execute $p$create policy "respaldos_borrar_con_clave" on storage.objects for delete to authenticated using (
      bucket_id = 'respaldos' and public.es_administrador()
      and exists (select 1 from public.permisos_copia pc where pc.nombre = storage.objects.name and pc.usuario = auth.uid() and pc.hasta > now()))$p$;
  end if;
end $$;

-- Recuperar lo borrado: devuelve a su tabla las filas que la papelera guardó en ese rato (no pisa nada que ya exista)
create or replace function recuperar_de_papelera(p_tabla text, p_desde timestamptz, p_hasta timestamptz) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare n bigint;
begin
  if not es_administrador() then raise exception 'Solo un administrador puede recuperar.' using errcode = '42501'; end if;
  if to_regclass('public.' || p_tabla) is null or p_tabla in ('papelera_historial', 'registro_borrados', 'clave_borrado', 'perfiles') then raise exception 'La tabla «%» no se puede recuperar.', p_tabla using errcode = '22023'; end if;
  execute format('insert into public.%I overriding system value select (jsonb_populate_record(null::public.%I, fila)).* from papelera_historial where tabla = $1 and accion = ''DELETE'' and en between $2 and $3 on conflict do nothing', p_tabla, p_tabla)
    using p_tabla, p_desde, p_hasta;
  get diagnostics n = row_count;
  insert into registro_borrados (usuario, usuario_nombre, accion, tabla, filas, detalle)
  values (auth.uid(), (select nombre from perfiles where id = auth.uid()), 'recuperar', p_tabla, n, jsonb_build_object('desde', p_desde, 'hasta', p_hasta));
  return n;
end $$;
revoke all on function recuperar_de_papelera(text, timestamptz, timestamptz) from public, anon;
grant execute on function recuperar_de_papelera(text, timestamptz, timestamptz) to authenticated;

-- Para la pantalla de Auditoría: lo borrado agrupado (quién, cuándo, qué tabla, cuántas filas), del registro y de la papelera
create or replace function registro_de_borrados(p_limite int default 200) returns table (
  en timestamptz, usuario_nombre text, accion text, tabla text, filas bigint, detalle jsonb, desde timestamptz, hasta timestamptz, origen text)
language sql security definer set search_path = public, pg_temp stable as $$
  select * from (
    select r.en, coalesce(r.usuario_nombre, 'Sin usuario (servidor o SQL)'), r.accion, r.tabla, r.filas, r.detalle, null::timestamptz, null::timestamptz, 'registro'
    from registro_borrados r
    union all
    select min(p.en), coalesce(pf.nombre, 'Sin usuario (servidor o SQL)'), 'borrado', p.tabla, count(*), '{}'::jsonb, min(p.en), max(p.en), 'papelera'
    from papelera_historial p left join perfiles pf on pf.id = p.usuario
    where p.accion = 'DELETE'
    group by date_trunc('minute', p.en), p.usuario, pf.nombre, p.tabla
  ) x where es_administrador() order by 1 desc limit greatest(1, least(p_limite, 1000));
$$;
revoke all on function registro_de_borrados(int) from public, anon;
grant execute on function registro_de_borrados(int) to authenticated;
