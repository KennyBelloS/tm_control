-- ============================================================================
-- SOLO MODIFICACIONES · BASE PRINCIPAL (la primera base). NO va en la base de Bonificaciones.
-- v1.70.4 · Hora exacta de cada carga del Turno Actual (para «Datos actualizados» del Dashboard).
-- Agrega UNA columna a rendimiento_actual con la hora en que se subió cada fila. No borra ni cambia ningún dato.
-- Se puede correr más de una vez sin problema.
-- ============================================================================
alter table rendimiento_actual add column if not exists cargado_en timestamptz not null default now();
create index if not exists idx_actual_cargado_en on rendimiento_actual (cargado_en desc);
notify pgrst, 'reload schema';
