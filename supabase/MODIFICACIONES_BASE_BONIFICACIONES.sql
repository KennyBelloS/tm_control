-- ============================================================================
-- SOLO MODIFICACIONES · BASE DE BONIFICACIONES (la segunda base). NO va en la base principal.
-- Es lo único que cambió en la base desde la v1.65 (v1.66.0 · Formación: fecha de ingreso y etapa «flor nacional»).
-- De la v1.67 a la v1.69 no hubo cambios de base. En la base PRINCIPAL no hay nada que correr.
-- Si ya corrió formacion_ingreso_bonificaciones.sql, no hace falta correrlo otra vez (si lo corre, no daña ni borra nada).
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
