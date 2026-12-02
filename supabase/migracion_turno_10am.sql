-- TURNO ACTUAL: guarda las horas del día de cada persona y se reinicia a las 10:00 a. m. (hora de Colombia) del día siguiente.
-- Se puede correr varias veces sin problema. No toca el Histórico.
create table if not exists turno_actual_horas (
  fecha date not null,
  colaborador_id integer not null references personas(id) on delete cascade,
  hora_inicio time not null,
  hora_fin time not null,
  total_tallos integer not null default 0,
  tiempo_trabajado_min numeric,
  rend_tallos integer not null default 0,
  guardado_en timestamptz not null default now(),
  primary key (fecha, colaborador_id, hora_inicio)
);
create index if not exists idx_turno_horas_fecha on turno_actual_horas (fecha);
alter table turno_actual_horas enable row level security;
drop policy if exists "leer_turno_horas" on turno_actual_horas;
drop policy if exists "escribir_turno_horas" on turno_actual_horas;
drop policy if exists "actualizar_turno_horas" on turno_actual_horas;
drop policy if exists "borrar_turno_horas" on turno_actual_horas;
create policy "leer_turno_horas" on turno_actual_horas for select using (auth.role() = 'authenticated');
create policy "escribir_turno_horas" on turno_actual_horas for insert with check (puede_editar());
create policy "actualizar_turno_horas" on turno_actual_horas for update using (puede_editar());
create policy "borrar_turno_horas" on turno_actual_horas for delete using (puede_editar());

-- El "día del turno" cambia a las 10:00 a. m. (antes 6:00 a. m.)
create or replace function turno_fecha() returns date language sql stable
as $$ select ((now() at time zone 'America/Bogota') - interval '10 hours')::date $$;

create or replace function limpiar_turno_actual() returns integer language plpgsql security definer set search_path = public, pg_temp
as $$
declare a integer := 0; b integer := 0;
begin
  delete from rendimiento_actual where fecha < turno_fecha();   get diagnostics a = row_count;
  delete from turno_actual_horas where fecha < turno_fecha();   get diagnostics b = row_count;
  return a + b;
end;
$$;
revoke all on function limpiar_turno_actual() from public, anon;
grant execute on function limpiar_turno_actual() to authenticated;
