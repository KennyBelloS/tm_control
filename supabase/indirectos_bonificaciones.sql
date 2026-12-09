-- ============================================================================
-- BASE DE BONIFICACIONES (la segunda base: la que tiene las tablas bon_* y emp_*). NO va en la base principal.
-- Módulo INDIRECTOS · Aseguramiento: las auditorías (checklist Cumple / No Cumple) que hacen las supervisoras al personal indirecto
-- (patinador de flor, nacional, recepción, guillotina, hidratación, despacho…). Se llenan subiendo el Excel «Aseguramiento_Indirectos_TM».
-- Solo entra el servidor (/api/bonificaciones), como las demás tablas de esta base. Se puede correr varias veces sin dañar nada.
-- ============================================================================
create table if not exists ind_auditoria (
  id               text primary key,                    -- el ID de la auditoría que trae el Excel (ej. 91739759)
  fecha            date not null,
  semana           integer,                             -- la semana que trae el Excel
  supervisor       text,
  operario         text not null,
  colaborador_id   bigint,                              -- Emp.Cod de la persona si se reconoce (lista OPERARIOS del Excel o Personas de la app)
  labor            text not null,                       -- Patinador de flor, Nacional, Guillotina…
  items            jsonb not null default '{}'::jsonb,  -- {"Uso EPP":"Cumple","Posturas":"No Cumple",…} solo los ítems que se evaluaron
  muestra          jsonb not null default '{}'::jsonb,  -- conteos de producto cuando la auditoría trae muestra (conformes, no conformes, defectos)
  evaluados        integer not null default 0,
  incumplimientos  integer not null default 0,
  conf_proceso     numeric(6,4),                        -- % de conformidad del proceso tal como lo calcula el Excel (0 a 1)
  conf_producto    numeric(6,4),
  archivo          text,
  cargado_por      uuid,
  cargado_en       timestamptz not null default now()
);
create index if not exists idx_ind_auditoria_fecha on ind_auditoria (fecha);
create index if not exists idx_ind_auditoria_labor on ind_auditoria (labor, fecha);
create index if not exists idx_ind_auditoria_operario on ind_auditoria (operario, fecha);
alter table ind_auditoria enable row level security;
revoke all on ind_auditoria from anon, authenticated;

-- Listas del Excel: OPERARIOS y SUPERVISORES (para saber a quién no se ha auditado y reconocer su código).
create table if not exists ind_lista (
  tipo        text not null check (tipo in ('operario', 'supervisor')),
  nombre      text not null,
  codigo      bigint,
  cargado_en  timestamptz not null default now(),
  primary key (tipo, nombre)
);
alter table ind_lista enable row level security;
revoke all on ind_lista from anon, authenticated;

NOTIFY pgrst, 'reload schema';
