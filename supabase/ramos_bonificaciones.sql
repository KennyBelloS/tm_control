-- ============================================================================
-- BASE DE BONIFICACIONES (la segunda base: la que tiene las tablas bon_*, emp_* e ind_*). NO va en la base principal.
-- Módulo RECETAS DE RAMOS · «Mesa de armado»: la libreta de recetas de la finca (código B513, A40X…), cuántas rosas,
-- cuántos verdes, la distancia de cada verde, el orden de armado y las fotos.
-- Solo entra el servidor (/api/bonificaciones), como las demás tablas de esta base. Se puede correr varias veces sin dañar nada.
--
-- SEGURIDAD DE LOS DATOS
--  · Nada se borra: las tablas no dejan DELETE (ni siquiera con la llave del servidor). «Quitar» una línea la desactiva
--    (activo = false) y una receta se archiva (archivado = true).
--  · Cada vez que alguien guarda una receta queda una copia completa en ram_version (el respaldo de cada cambio).
--
-- Orden: 1) este archivo  2) ramos_bonificaciones_semilla.sql (las 89 recetas transcritas de la libreta).
-- ============================================================================
create extension if not exists pgcrypto;

-- Catálogo de verdes: helecho, spark, ruscus… tipo: follaje | flor (flor de relleno)
create table if not exists ram_catalogo (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null unique,
  tipo            text not null default 'flor' check (tipo in ('follaje', 'flor')),
  sigla           text,                                -- la sigla que usa la libreta (RS, LL, SZ…), si la tiene
  creado_en       timestamptz not null default now()
);
alter table ram_catalogo enable row level security;
revoke all on ram_catalogo from anon, authenticated;

-- Una receta = un armado de la libreta (un mismo código puede tener varias recetas: 1, 2, 3…)
create table if not exists ram_receta (
  id              uuid primary key default gen_random_uuid(),
  codigo          text not null,                       -- B513, A40X…
  variante        text,                                -- 1, 2, 3…
  cliente         text,                                -- C004, TAWA…
  grado           text,
  nota            text,
  libreta_pagina  integer,                             -- página de la libreta de donde salió
  confianza       text not null default 'media' check (confianza in ('alta', 'media', 'baja')),   -- media/baja = «por verificar»
  archivado       boolean not null default false,      -- nada se borra: se archiva
  creado_por      uuid,
  actualizado_por uuid,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);
create index if not exists idx_ram_receta_codigo on ram_receta (upper(codigo));
alter table ram_receta enable row level security;
revoke all on ram_receta from anon, authenticated;

create table if not exists ram_rosa (
  id              uuid primary key default gen_random_uuid(),
  receta_id       uuid not null references ram_receta(id),
  orden           integer not null default 0,
  cantidad        integer not null check (cantidad >= 0),
  color           text,                                -- YW, WH, RD, OR, PK, DP, LV… (leyenda de la libreta)
  activo          boolean not null default true
);
create index if not exists idx_ram_rosa_receta on ram_rosa (receta_id);
alter table ram_rosa enable row level security;
revoke all on ram_rosa from anon, authenticated;

create table if not exists ram_verde (
  id                 uuid primary key default gen_random_uuid(),
  receta_id          uuid not null references ram_receta(id),
  orden              integer not null default 0,
  catalogo_id        uuid not null references ram_catalogo(id),
  cantidad           integer not null check (cantidad >= 0),
  cantidad_inferida  boolean not null default false,   -- true si la libreta no traía cantidad y se dedujo de la distancia
  nombre_original    text,                             -- como lo escribió la libreta
  color              text,
  distancia          text,                             -- tal cual: 2-1-1-1, 1y2, 5y6 · 2-2
  posicion           text,                             -- encima, cama, esparcido…
  nota               text,
  activo             boolean not null default true
);
create index if not exists idx_ram_verde_receta on ram_verde (receta_id);
alter table ram_verde enable row level security;
revoke all on ram_verde from anon, authenticated;

-- Fotos del ramo: el archivo va en el almacenamiento privado «ramos-fotos» de esta base; aquí queda su ruta.
create table if not exists ram_foto (
  id              uuid primary key default gen_random_uuid(),
  receta_id       uuid not null references ram_receta(id),
  ruta            text not null,                       -- <receta_id>/<id>.jpg dentro del almacenamiento «ramos-fotos»
  tipo            text not null default 'ramo' check (tipo in ('ramo', 'paso', 'libreta')),
  activo          boolean not null default true,       -- «quitar» una foto la oculta; el archivo se conserva
  creado_por      uuid,
  creado_en       timestamptz not null default now()
);
create index if not exists idx_ram_foto_receta on ram_foto (receta_id);
alter table ram_foto enable row level security;
revoke all on ram_foto from anon, authenticated;

-- Respaldo de cada cambio: la receta completa (con rosas y verdes) tal como quedó al guardar.
create table if not exists ram_version (
  id              bigint generated always as identity primary key,
  receta_id       uuid not null references ram_receta(id),
  datos           jsonb not null,
  motivo          text,                                -- 'crear', 'corregir', 'archivar', 'restaurar'
  creado_por      uuid,
  creado_en       timestamptz not null default now()
);
create index if not exists idx_ram_version_receta on ram_version (receta_id, creado_en desc);
alter table ram_version enable row level security;
revoke all on ram_version from anon, authenticated;

-- actualizado_en automático en la receta, y también cuando cambian sus líneas o fotos
create or replace function ram_tocar() returns trigger language plpgsql as $$
begin
  new.actualizado_en = now();
  new.creado_en = old.creado_en;                              -- quién y cuándo la creó no cambia al corregirla
  new.creado_por = coalesce(old.creado_por, new.creado_por);
  return new;
end $$;
drop trigger if exists ram_receta_tocar on ram_receta;
create trigger ram_receta_tocar before update on ram_receta for each row execute function ram_tocar();

create or replace function ram_tocar_padre() returns trigger language plpgsql as $$
begin update ram_receta set actualizado_en = now() where id = new.receta_id; return null; end $$;
drop trigger if exists ram_rosa_toca on ram_rosa;   create trigger ram_rosa_toca  after insert or update on ram_rosa  for each row execute function ram_tocar_padre();
drop trigger if exists ram_verde_toca on ram_verde; create trigger ram_verde_toca after insert or update on ram_verde for each row execute function ram_tocar_padre();
drop trigger if exists ram_foto_toca on ram_foto;   create trigger ram_foto_toca  after insert or update on ram_foto  for each row execute function ram_tocar_padre();

-- NADA SE BORRA: cualquier DELETE en estas tablas se rechaza (también con la llave del servidor).
create or replace function ram_no_borrar() returns trigger language plpgsql as $$
begin raise exception 'En Recetas de ramos no se borra nada: se desactiva o se archiva (tabla %).', tg_table_name using errcode = '42501'; end $$;
do $$ declare t text; begin
  foreach t in array array['ram_catalogo', 'ram_receta', 'ram_rosa', 'ram_verde', 'ram_foto', 'ram_version'] loop
    execute format('drop trigger if exists %1$s_no_borrar on %1$s', t);
    execute format('create trigger %1$s_no_borrar before delete on %1$s for each row execute function ram_no_borrar()', t);
    execute format('drop trigger if exists %1$s_no_vaciar on %1$s', t);
    execute format('create trigger %1$s_no_vaciar before truncate on %1$s for each statement execute function ram_no_borrar()', t);
  end loop;
end $$;
-- El respaldo tampoco se puede cambiar después de escrito.
create or replace function ram_version_fija() returns trigger language plpgsql as $$
begin raise exception 'El respaldo de Recetas de ramos no se modifica.' using errcode = '42501'; end $$;
drop trigger if exists ram_version_fija on ram_version;
create trigger ram_version_fija before update on ram_version for each row execute function ram_version_fija();

-- Almacenamiento privado para las fotos (solo lo usa el servidor con su llave; no hay acceso público).
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('ramos-fotos', 'ramos-fotos', false, 3145728, array['image/jpeg', 'image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;

NOTIFY pgrst, 'reload schema';
