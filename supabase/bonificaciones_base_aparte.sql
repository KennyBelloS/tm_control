-- =====================================================================
-- BASE DE DATOS DE BONIFICACIONES (proyecto de Supabase APARTE) — v1.44.0
-- =====================================================================
-- Se corre en el SEGUNDO proyecto (el de Bonificaciones), NO en el principal:
--   Supabase → proyecto de Bonificaciones → SQL Editor → New query → pegar todo → Run.
-- Se puede volver a correr sin problema: no borra ni modifica datos que ya existan.
--
-- Seguridad: esta base NO se abre al navegador. Todas las tablas tienen RLS activo y NINGUNA política,
-- así que con la llave pública (anon) no se puede leer ni escribir nada. Solo entra la función del servidor
-- /api/bonificaciones (Vercel) con la llave service_role, después de comprobar la sesión y el rol del usuario
-- en la base PRINCIPAL (Administrador e Ingeniero; saber si hay temporada activa: cualquier usuario activo).
--
-- Tablas: bon_temporadas, bon_parametros, bon_personas, bon_dia_persona, bon_dia_linea, bon_dia, bon_cortes.
-- =====================================================================

-- Temporadas
create table if not exists bon_temporadas (
  id          bigint generated always as identity primary key,
  nombre      text not null check (char_length(nombre) between 1 and 80),
  inicio      date not null,
  fin         date not null,
  activa      boolean not null default false,
  creado_por  uuid default auth.uid(),
  creado_en   timestamptz not null default now(),
  cerrada_en  timestamptz,
  check (fin >= inicio and fin - inicio <= 120)
);
create unique index if not exists bon_una_activa on bon_temporadas (activa) where activa;

-- Parámetros editables (un JSON por temporada; la app trae los valores de Día de la Madre 2026 como punto de partida)
create table if not exists bon_parametros (
  temporada_id    bigint primary key references bon_temporadas(id) on delete cascade,
  parametros      jsonb not null default '{}'::jsonb,
  actualizado_por uuid default auth.uid(),
  actualizado_en  timestamptz not null default now()
);

-- Base de la temporada (no depende del catálogo de Personas: empaque, recepción, verdes… también entran)
create table if not exists bon_personas (
  temporada_id   bigint not null references bon_temporadas(id) on delete cascade,
  colaborador_id bigint not null,
  nombre         text   not null check (char_length(nombre) between 1 and 160),
  documento      text,
  fecha_ingreso  date,
  area           text,
  estado         text   not null default 'ANTIGUO' check (estado in ('ANTIGUO', 'NUEVO')),
  rol            text,
  linea          smallint check (linea between 0 and 99),
  restriccion    boolean not null default false,
  activo         boolean not null default true,
  fecha_retiro   date,
  nota           text,
  actualizado_en timestamptz not null default now(),
  primary key (temporada_id, colaborador_id)
);

-- Cada persona, cada día (solo se guarda lo que existe: ausencia, marcación, calidad, cambios)
create table if not exists bon_dia_persona (
  temporada_id   bigint   not null,
  fecha          date     not null,
  colaborador_id bigint   not null,
  asistencia     text     check (asistencia is null or char_length(asistencia) between 1 and 20),   -- null = sin novedad; AUS, INC, LIC, PERMISO, NO, RETIRO, PRESENTE (corrección a mano)
  marcacion      boolean,                                                                         -- true = aparece en la marcación de horas ese día
  horas          numeric(5,2) check (horas is null or horas between 0 and 24),
  calidad        numeric(5,4) check (calidad is null or calidad between 0 and 1),               -- 0,95 = 95 %
  rol            text,                                                                            -- cambio de rol solo ese día
  linea          smallint check (linea is null or linea between 0 and 99),                       -- cambio de línea solo ese día
  rend           numeric(8,2) check (rend is null or rend between 0 and 5000),                   -- rendimiento corregido a mano (tallos/h)
  nota           text,
  actualizado_en timestamptz not null default now(),
  primary key (temporada_id, fecha, colaborador_id),
  foreign key (temporada_id, colaborador_id) references bon_personas(temporada_id, colaborador_id) on delete cascade
);
create index if not exists bon_dia_persona_fecha on bon_dia_persona (temporada_id, fecha);
-- v1.46 · Parejas: en la fila del CLASIFICADOR, el código del bonchador con quien trabajó ese día (null = la de Líneas; 0 = ese día sin pareja)
alter table bon_dia_persona add column if not exists pareja bigint check (pareja is null or pareja >= 0);

-- Líneas por día
create table if not exists bon_dia_linea (
  temporada_id bigint   not null references bon_temporadas(id) on delete cascade,
  fecha        date     not null,
  linea        smallint not null check (linea between 0 and 99),
  meta         integer  check (meta is null or meta >= 0),
  dato         integer  check (dato is null or dato >= 0),        -- null = se toma de Clasificación
  meta_formadores integer check (meta_formadores is null or meta_formadores >= 0),   -- evaluación de formadores: null = la misma de la línea
  dato_formadores integer check (dato_formadores is null or dato_formadores >= 0),
  primary key (temporada_id, fecha, linea)
);

-- Datos generales del día
create table if not exists bon_dia (
  temporada_id  bigint not null references bon_temporadas(id) on delete cascade,
  fecha         date   not null,
  meta_global   integer check (meta_global is null or meta_global >= 0),     -- null = la meta del día de Rendimientos
  dato_global   integer check (dato_global is null or dato_global >= 0),     -- null = suma de Clasificación
  empaque_meta  numeric(10,2) check (empaque_meta is null or empaque_meta >= 0),   -- null = meta global ÷ divisor
  empaque_cajas numeric(10,2) check (empaque_cajas is null or empaque_cajas >= 0),
  rend_general  numeric(8,2)  check (rend_general is null or rend_general >= 0),
  nota          text,
  primary key (temporada_id, fecha)
);

-- Cortes de pago
create table if not exists bon_cortes (
  id           bigint generated always as identity primary key,
  temporada_id bigint not null references bon_temporadas(id) on delete cascade,
  nombre       text   not null check (char_length(nombre) between 1 and 80),
  hasta        date   not null,
  total        numeric(14,2) not null default 0,
  personas     integer not null default 0,
  detalle      jsonb  not null default '[]'::jsonb,    -- [{id, nombre, total, dias, …}] tal como se pagó
  creado_por   uuid default auth.uid(),
  creado_en    timestamptz not null default now()
);
alter table bon_dia_linea add column if not exists meta_formadores integer;
alter table bon_dia_linea add column if not exists dato_formadores integer;
create index if not exists bon_cortes_temporada on bon_cortes (temporada_id, hasta);

-- Seguridad: RLS activo y sin políticas → nadie entra con la llave pública; solo el servidor (service_role).
alter table bon_temporadas  enable row level security;
alter table bon_parametros  enable row level security;
alter table bon_personas    enable row level security;
alter table bon_dia_persona enable row level security;
alter table bon_dia_linea   enable row level security;
alter table bon_dia         enable row level security;
alter table bon_cortes      enable row level security;
do $$ declare pol record; begin
  for pol in select tablename, policyname from pg_policies where schemaname = 'public'
             and tablename in ('bon_temporadas','bon_parametros','bon_personas','bon_dia_persona','bon_dia_linea','bon_dia','bon_cortes') loop
    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;
revoke all on bon_temporadas, bon_parametros, bon_personas, bon_dia_persona, bon_dia_linea, bon_dia, bon_cortes from anon, authenticated;

-- Al guardar, se anota la hora del cambio
create or replace function bon_tocar() returns trigger language plpgsql set search_path = public, pg_temp
as $$ begin new.actualizado_en := now(); return new; end $$;
drop trigger if exists bon_personas_tocar on bon_personas;
create trigger bon_personas_tocar before update on bon_personas for each row execute function bon_tocar();
drop trigger if exists bon_dia_persona_tocar on bon_dia_persona;
create trigger bon_dia_persona_tocar before update on bon_dia_persona for each row execute function bon_tocar();
drop trigger if exists bon_parametros_tocar on bon_parametros;
create trigger bon_parametros_tocar before update on bon_parametros for each row execute function bon_tocar();

NOTIFY pgrst, 'reload schema';

-- Permisos de la llave secreta (service_role): es la única que usa el servidor de la app. Seguro de repetir.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
