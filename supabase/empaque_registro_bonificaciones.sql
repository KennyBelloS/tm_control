-- ============================================================================
-- BASE DE BONIFICACIONES (la segunda base: la que tiene las tablas bon_* y emp_*). NO va en la base principal.
-- Empaque → «Registrar rendimiento»: cantidad + tiempo trabajado de una persona en Empaque (fules), Encapuche o UPC.
-- El rendimiento = cantidad ÷ horas de ese registro. Se pueden anotar varios en el mismo día (se suman).
-- Se puede correr varias veces sin problema.
-- ============================================================================
create table if not exists emp_registro (
  id         bigint generated always as identity primary key,
  fecha      date not null,
  persona_id bigint not null,
  nombre     text,
  tipo       text not null check (tipo in ('empaque', 'encapuche', 'upc')),
  cantidad   numeric not null check (cantidad > 0),
  minutos    numeric not null check (minutos > 0 and minutos <= 1440),
  desde      text,
  hasta      text,
  orden      text,
  creado     timestamptz default now()
);
create index if not exists idx_emp_registro_fecha on emp_registro (fecha, persona_id);
alter table emp_registro enable row level security;
NOTIFY pgrst, 'reload schema';
