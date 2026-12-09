-- ============================================================================
-- BASE DE BONIFICACIONES (la segunda base: la que tiene las tablas bon_* y emp_*).
-- NO va en la base principal.
-- Empaque desde el Excel «PackingReport»: por persona y día, fules (FEB), minutos trabajados y rendimiento.
-- Se puede correr varias veces sin problema.
-- ============================================================================
create table if not exists emp_reporte (
  fecha date not null,
  persona_id bigint not null,
  nombre text,
  fules numeric not null default 0,
  minutos numeric not null default 0,
  rendimiento numeric,
  archivo text,
  cargado timestamptz default now(),
  primary key (fecha, persona_id)
);
create table if not exists emp_reporte_pendiente (
  fecha date not null,
  nombre text not null,
  fules numeric not null default 0,
  minutos numeric not null default 0,
  rendimiento numeric,
  archivo text,
  cargado timestamptz default now(),
  primary key (fecha, nombre)
);
alter table emp_reporte enable row level security;
alter table emp_reporte_pendiente enable row level security;
NOTIFY pgrst, 'reload schema';
