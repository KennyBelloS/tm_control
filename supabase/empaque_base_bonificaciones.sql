-- =====================================================================
-- EMPAQUE — corre este SQL en la base de BONIFICACIONES (la segunda), SQL Editor → Run.
-- Es seguro correrlo varias veces. No toca nada de Bonificaciones ni de la base principal.
-- =====================================================================
create table if not exists emp_config (
  clave text primary key,
  valor numeric not null,
  actualizado timestamptz default now()
);
insert into emp_config (clave, valor) values ('meta_empaque', 12), ('meta_encapuche', 140), ('meta_upc', 1000)
on conflict (clave) do nothing;

-- Rol habitual de cada persona (uno solo; se cambia en Personas o cada día en Empaque)
create table if not exists emp_persona (
  persona_id bigint primary key,
  nombre text,
  rol text not null,
  actualizado timestamptz default now()
);

-- Rol y horario de la persona en un día
create table if not exists emp_dia_persona (
  fecha date not null,
  persona_id bigint not null,
  nombre text,
  rol text,
  hora_inicio text,
  hora_fin text,
  primary key (fecha, persona_id)
);

-- Lo que hizo cada persona en cada hora: tipo = empaque (fules) | encapuche (encapuchados) | upc (UPC/LBON pegados)
create table if not exists emp_hora (
  id bigserial primary key,
  fecha date not null,
  persona_id bigint not null,
  nombre text,
  hora int not null check (hora between 0 and 23),
  tipo text not null check (tipo in ('empaque','encapuche','upc')),
  orden text,
  cantidad numeric not null default 0,
  creado_por uuid,
  creado timestamptz default now()
);
create index if not exists emp_hora_fecha on emp_hora (fecha, persona_id);

-- Tiempos muertos (en minutos), a cualquier hora o al final del día
create table if not exists emp_tiempo_muerto (
  id bigserial primary key,
  fecha date not null,
  persona_id bigint not null,
  nombre text,
  hora int,
  minutos int not null check (minutos > 0),
  creado_por uuid,
  creado timestamptz default now()
);
create index if not exists emp_tm_fecha on emp_tiempo_muerto (fecha, persona_id);

-- Calidad (del Excel BD_APP): una fila por fecha + persona + labor; si venían varias evaluaciones se promedian (n = cuántas)
create table if not exists emp_calidad (
  fecha date not null,
  persona_id bigint not null,
  nombre text,
  labor text not null,
  puntaje numeric not null,
  proceso numeric,
  producto numeric,
  n int not null default 1,
  primary key (fecha, persona_id, labor)
);
-- Evaluaciones cuyo nombre no se encontró en Personas: se asignan a mano
create table if not exists emp_calidad_pendiente (
  fecha date not null,
  nombre text not null,
  labor text not null,
  puntaje numeric not null,
  proceso numeric,
  producto numeric,
  n int not null default 1,
  primary key (fecha, nombre, labor)
);
alter table emp_config enable row level security;
alter table emp_persona enable row level security;
alter table emp_dia_persona enable row level security;
alter table emp_hora enable row level security;
alter table emp_tiempo_muerto enable row level security;
alter table emp_calidad enable row level security;
alter table emp_calidad_pendiente enable row level security;
