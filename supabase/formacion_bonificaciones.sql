-- ============================================================================
-- BASE DE BONIFICACIONES (la segunda base: la que tiene las tablas bon_* y emp_*). NO va en la base principal.
-- Módulo FORMACIÓN (temporada): personas en sus días de formación (10 por defecto) con su formadora, línea y proceso.
-- Solo entra el servidor (/api/bonificaciones), como las demás tablas de esta base. Se puede correr varias veces.
-- ============================================================================
create table if not exists bon_formacion (
  id             bigint generated always as identity primary key,
  persona_id     bigint not null,                -- código de la persona (personas.id de la base principal)
  formadora_id   bigint,                         -- formadoras.id de la base principal
  linea_id       bigint,                         -- lineas.id de la base principal
  proceso        text not null default 'boncheo' check (proceso in ('boncheo', 'clasificacion')),
  fecha_inicio   date not null,
  dias           integer not null default 10 check (dias between 1 and 60),
  estado         text not null default 'formacion' check (estado in ('formacion', 'aprobada', 'no_continua', 'cancelada')),
  fecha_cierre   date,
  nota           text,
  creado_por     uuid,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists idx_bon_formacion_persona on bon_formacion (persona_id, fecha_inicio);
create index if not exists idx_bon_formacion_estado on bon_formacion (estado, fecha_inicio);
-- una persona solo puede tener UNA formación abierta a la vez
create unique index if not exists uq_bon_formacion_abierta on bon_formacion (persona_id) where estado = 'formacion';
alter table bon_formacion enable row level security;
revoke all on bon_formacion from anon, authenticated;
NOTIFY pgrst, 'reload schema';
