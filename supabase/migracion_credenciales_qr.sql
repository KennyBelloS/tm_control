-- =====================================================================
-- CREDENCIAL DIGITAL CON QR (TIC) · versión con TODO el tablero (v1.16)
-- =====================================================================
-- Corre esto completo en el SQL Editor de Supabase (después de migracion_autenticacion.sql). Se puede correr varias veces sin riesgo.
-- Guarda en cada credencial una «foto» del TIC (columna datos) que la app arma con el tablero ya cargado: nada se recalcula al escanear.
--
-- Cómo protege la información:
--  · El TOKEN (32 bytes aleatorios) solo existe dentro del QR/enlace. En la base se guarda únicamente su huella SHA-256: quien lea la tabla NO puede
--    reconstruir ningún enlace.
--  · Cada credencial caduca (máximo 31 días) y puede revocarse en cualquier momento. La base lo verifica en cada lectura: no depende de la pantalla.
--  · Solo quien puede editar (administrador / ingeniero) crea credenciales; cada quien ve y revoca las suyas; el administrador, todas.
--  · La lectura pública NO abre tablas: una única función (credencial_publica) devuelve los pocos campos autorizados y nada más.
--    Token inválido, vencido o revocado → misma respuesta vacía (no revela cuál de los tres es).
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

create table if not exists credenciales_qr (
  id            uuid primary key default gen_random_uuid(),
  persona_id    integer     not null references personas(id) on delete cascade,
  token_hash    text        not null unique check (char_length(token_hash) = 64),
  creado_por    uuid        not null default auth.uid() references perfiles(id) on delete cascade,
  creado_en     timestamptz not null default now(),
  expira_en     timestamptz not null,
  revocada_en   timestamptz,
  alcance       text[]      not null default '{}' check (alcance <@ array['rendimiento','equipo']),
  codigo_visible text       check (codigo_visible is null or char_length(codigo_visible) <= 12),   -- el código corto que ve el equipo (el del TIC)
  datos         jsonb       check (datos is null or pg_column_size(datos) <= 30000),   -- foto del TIC al emitir (rendimiento, devoluciones, presentismo, equipo, lectura)
  vistas        integer     not null default 0,
  ultima_vista  timestamptz,
  check (expira_en > creado_en and expira_en <= creado_en + interval '31 days')
);
-- Si la tabla ya existía de una versión anterior, se le agrega la columna nueva:
alter table credenciales_qr add column if not exists datos jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'credenciales_qr_datos_tam') then
    alter table credenciales_qr add constraint credenciales_qr_datos_tam check (datos is null or pg_column_size(datos) <= 30000);
  end if;
end $$;
create index if not exists idx_credenciales_persona on credenciales_qr (persona_id);
create index if not exists idx_credenciales_creador on credenciales_qr (creado_por, creado_en desc);

alter table credenciales_qr enable row level security;

drop policy if exists "credenciales_leer" on credenciales_qr;
create policy "credenciales_leer" on credenciales_qr for select
  using (puede_editar() and (creado_por = auth.uid() or es_administrador()));

drop policy if exists "credenciales_crear" on credenciales_qr;
create policy "credenciales_crear" on credenciales_qr for insert
  with check (puede_editar() and creado_por = auth.uid() and revocada_en is null and vistas = 0
              and expira_en > now() and expira_en <= now() + interval '31 days');
-- Sin políticas de UPDATE ni DELETE: lo único que se puede cambiar es revocar, y solo con la función de abajo.

create or replace function revocar_credencial(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  if not puede_editar() then return false; end if;
  update credenciales_qr set revocada_en = now()
   where id = p_id and revocada_en is null and (creado_por = auth.uid() or es_administrador());
  get diagnostics n = row_count;
  return n > 0;
end;
$$;
revoke all on function revocar_credencial(uuid) from public, anon;
grant execute on function revocar_credencial(uuid) to authenticated;

-- Lectura pública por token. Devuelve null si el token no existe, venció o fue revocado.
create or replace function credencial_publica(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text; c credenciales_qr; p personas; emisor text; res jsonb;
  ln text; fo text; rd jsonb := null; meta numeric;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then return null; end if;
  h := encode(digest(p_token, 'sha256'), 'hex');
  select * into c from credenciales_qr where token_hash = h and revocada_en is null and expira_en > now() for update;
  if not found then return null; end if;
  select * into p from personas where id = c.persona_id;
  if not found then return null; end if;
  update credenciales_qr set vistas = vistas + 1, ultima_vista = now() where id = c.id;
  select nombre into emisor from perfiles where id = c.creado_por;
  res := jsonb_build_object('nombre', p.nombre, 'codigo', coalesce(c.codigo_visible, p.codigo_empleado), 'cargo', coalesce(p.rol, 'bonchador'), 'activo', p.activo,
                            'emitida_en', c.creado_en, 'expira_en', c.expira_en, 'emitida_por', emisor, 'alcance', to_jsonb(c.alcance), 'ahora', now(), 'tic', c.datos);
  if 'equipo' = any (c.alcance) then
    select l.nombre, f.nombre into ln, fo from asignaciones_diarias a join lineas l on l.id = a.linea_id join formadoras f on f.id = a.formadora_id
     where a.colaborador_id = c.persona_id order by a.fecha desc limit 1;
    res := res || jsonb_build_object('linea', ln, 'formadora', fo);
  end if;
  if 'rendimiento' = any (c.alcance) then
    select meta_hora into meta from configuracion where id = 1;
    select jsonb_build_object('dias', count(*), 'tallos', coalesce(sum(total_tallos), 0), 'mejor_dia', coalesce(max(total_tallos), 0),
             'promedio_hora', case when coalesce(sum(tiempo_trabajado_min), 0) > 0 then round(sum(total_tallos) / (sum(tiempo_trabajado_min) / 60.0)) else 0 end,
             'meta_hora', meta)
      into rd from rendimiento_historico where colaborador_id = c.persona_id and fecha >= current_date - 30;
    res := res || jsonb_build_object('rendimiento', rd);
  end if;
  return res;
end;
$$;
revoke all on function credencial_publica(text) from public;
grant execute on function credencial_publica(text) to anon, authenticated;

-- Para que la API de Supabase vea los cambios al instante:
notify pgrst, 'reload schema';
