-- ============================================================================
-- v1.66.0 · BASE DE BONIFICACIONES (la segunda base: la de las tablas bon_* y emp_*). NO va en la base principal.
-- FORMACIÓN · FECHA DE INGRESO Y ETAPA «FLOR NACIONAL»
--   · fecha_ingreso: el día en que la persona entró a la poscosecha.
--   · fecha_inicio (ya existía) = FECHA DE FORMACIÓN: desde ahí cuentan sus días de formación y su rendimiento (flor de exportación).
--   · estado 'nacional': la persona ya entró y trabaja con flor nacional, pero TODAVÍA NO CUENTA en Formación (solo información).
--     En esa etapa la fecha de formación puede ir vacía; al pasarla a exportación se le pone y queda 'formacion'.
-- Solo AGREGA: no borra ni cambia lo que ya está guardado. Se puede correr varias veces.
-- Requiere haber corrido antes supabase/formacion_bonificaciones.sql.
-- ============================================================================
alter table bon_formacion add column if not exists fecha_ingreso date;
alter table bon_formacion alter column fecha_inicio drop not null;

alter table bon_formacion drop constraint if exists bon_formacion_estado_check;
alter table bon_formacion add constraint bon_formacion_estado_check
  check (estado in ('nacional', 'formacion', 'aprobada', 'no_continua', 'cancelada'));

-- en formación siempre hay fecha de formación; en nacional siempre hay fecha de ingreso; el ingreso no puede ser después de la formación
alter table bon_formacion drop constraint if exists bon_formacion_fechas_check;
alter table bon_formacion add constraint bon_formacion_fechas_check check (
  (estado <> 'formacion' or fecha_inicio is not null)
  and (estado <> 'nacional' or fecha_ingreso is not null)
  and (fecha_ingreso is null or fecha_inicio is null or fecha_ingreso <= fecha_inicio)
);

-- una persona solo puede estar UNA vez abierta (en nacional o en formación)
drop index if exists uq_bon_formacion_abierta;
create unique index if not exists uq_bon_formacion_abierta on bon_formacion (persona_id) where estado in ('formacion', 'nacional');
create index if not exists idx_bon_formacion_ingreso on bon_formacion (fecha_ingreso);

NOTIFY pgrst, 'reload schema';
