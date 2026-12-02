-- =====================================================================
-- PUESTO DE CONSULTA (QR GENERAL) · la persona escanea, escribe su nombre y ve su TIC
-- =====================================================================
-- Corre esto completo en el SQL Editor de Supabase, DESPUÉS de migracion_credenciales_qr.sql. Se puede correr varias veces sin riesgo.
--  · Igual que la credencial: el token solo vive en el QR; en la base queda su huella SHA-256. Vence (máx. 31 días) y se retira cuando quieras.
--  · Los tableros se guardan como «foto» al generar el QR. Nadie lee estas tablas desde la app: solo la función consulta_tic_buscar.
--  · La función limita los intentos (40 por minuto por QR) y exige nombre + apellido (o nombre + código si se activó «pedir código»).
create or replace function tm_norm(t text) returns text language sql immutable as $$
  select regexp_replace(translate(lower(coalesce(t, '')), 'áéíóúüñàèìòù', 'aeiouunaeiou'), '\s+', ' ', 'g')
$$;

create table if not exists consultas_tic (
  id           uuid primary key default gen_random_uuid(),
  token_hash   text        not null unique check (char_length(token_hash) = 64),
  creado_por   uuid        not null default auth.uid() references perfiles(id) on delete cascade,
  creado_en    timestamptz not null default now(),
  expira_en    timestamptz not null,
  revocada_en  timestamptz,
  exige_codigo boolean     not null default false,
  periodo      jsonb,
  vistas       integer     not null default 0,
  ultima_vista timestamptz,
  check (expira_en > creado_en and expira_en <= creado_en + interval '31 days')
);
create table if not exists consultas_tic_personas (
  consulta_id uuid    not null references consultas_tic(id) on delete cascade,
  persona_id  integer not null,
  nombre      text    not null,
  codigo      text,
  datos       jsonb   not null check (pg_column_size(datos) <= 30000),
  primary key (consulta_id, persona_id)
);
create table if not exists consultas_tic_intentos (
  consulta_id uuid        not null references consultas_tic(id) on delete cascade,
  en          timestamptz not null default now()
);
create index if not exists idx_ctic_intentos on consultas_tic_intentos (consulta_id, en desc);

alter table consultas_tic enable row level security;
alter table consultas_tic_personas enable row level security;
alter table consultas_tic_intentos enable row level security;

drop policy if exists "consultas_leer" on consultas_tic;
create policy "consultas_leer" on consultas_tic for select
  using (puede_editar() and (creado_por = auth.uid() or es_administrador()));
drop policy if exists "consultas_crear" on consultas_tic;
create policy "consultas_crear" on consultas_tic for insert
  with check (puede_editar() and creado_por = auth.uid() and revocada_en is null and vistas = 0
              and expira_en > now() and expira_en <= now() + interval '31 days');
drop policy if exists "consultas_personas_crear" on consultas_tic_personas;
create policy "consultas_personas_crear" on consultas_tic_personas for insert
  with check (puede_editar() and exists (select 1 from consultas_tic c where c.id = consulta_id and c.creado_por = auth.uid() and c.revocada_en is null));
-- consultas_tic_personas y consultas_tic_intentos no tienen política de lectura: solo se leen con la función de abajo.

create or replace function revocar_consulta_tic(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not puede_editar() then return false; end if;
  update consultas_tic set revocada_en = now()
   where id = p_id and revocada_en is null and (creado_por = auth.uid() or es_administrador());
  get diagnostics n = row_count;
  return n > 0;
end; $$;
revoke all on function revocar_consulta_tic(uuid) from public, anon;
grant execute on function revocar_consulta_tic(uuid) to authenticated;

create or replace function consulta_tic_buscar(p_token text, p_nombre text default null, p_codigo text default null, p_persona integer default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  h text; c consultas_tic; toks text[]; coincid jsonb; cnt integer; f consultas_tic_personas; recientes integer;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then return null; end if;
  h := encode(digest(p_token, 'sha256'), 'hex');
  select * into c from consultas_tic where token_hash = h and revocada_en is null and expira_en > now() for update;
  if not found then return null; end if;

  select count(*) into recientes from consultas_tic_intentos where consulta_id = c.id and en > now() - interval '1 minute';
  if recientes >= 40 then return jsonb_build_object('limite', true); end if;
  insert into consultas_tic_intentos (consulta_id) values (c.id);
  delete from consultas_tic_intentos where consulta_id = c.id and en < now() - interval '1 hour';

  if p_nombre is null and p_persona is null then      -- solo comprobar que el QR sirve
    return jsonb_build_object('valida', true, 'exige_codigo', c.exige_codigo, 'expira_en', c.expira_en, 'ahora', now());
  end if;

  toks := array(select regexp_replace(x, '[^a-z0-9]', '', 'g') from unnest(string_to_array(tm_norm(p_nombre), ' ')) x where char_length(regexp_replace(x, '[^a-z0-9]', '', 'g')) >= 2);
  if coalesce(array_length(toks, 1), 0) < 2 then return jsonb_build_object('error', 'nombre_corto'); end if;
  if c.exige_codigo and coalesce(trim(p_codigo), '') = '' then return jsonb_build_object('requiere_codigo', true); end if;

  select jsonb_agg(jsonb_build_object('id', q.persona_id, 'nombre', q.nombre) order by q.nombre), count(*) into coincid, cnt
    from (select p.persona_id, p.nombre from consultas_tic_personas p
           where p.consulta_id = c.id
             and not exists (select 1 from unnest(toks) t where (' ' || tm_norm(p.nombre)) not like '% ' || t || '%')
             and (not c.exige_codigo or p.codigo = trim(p_codigo))
             and (p_persona is null or p.persona_id = p_persona)
           limit 6) q;
  if cnt = 0 then return jsonb_build_object('sin_resultado', true); end if;
  if cnt > 1 then return jsonb_build_object('coincidencias', coincid); end if;

  select * into f from consultas_tic_personas where consulta_id = c.id and persona_id = (coincid -> 0 ->> 'id')::integer;
  update consultas_tic set vistas = vistas + 1, ultima_vista = now() where id = c.id;
  return jsonb_build_object('nombre', f.nombre, 'codigo', f.codigo, 'tic', f.datos, 'emitida_en', c.creado_en, 'expira_en', c.expira_en, 'ahora', now());
end; $$;
revoke all on function consulta_tic_buscar(text, text, text, integer) from public;
grant execute on function consulta_tic_buscar(text, text, text, integer) to anon, authenticated;

notify pgrst, 'reload schema';
