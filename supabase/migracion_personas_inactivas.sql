-- =====================================================================
-- MIGRACIÓN: PERSONAS INACTIVAS · plazo de 7 meses y «no eliminar»
-- =====================================================================
-- Corre esto UNA vez en el SQL Editor de Supabase. No borra ni cambia a nadie.
--   inactivo_desde : desde qué día está inactiva la persona (arranca el plazo de 7 meses).
--   no_eliminar    : true = alguien canceló la eliminación; la persona se conserva aunque pase el plazo.
-- La app NUNCA borra sola: al pasar los 7 meses avisa y pide confirmación.
-- =====================================================================
alter table personas add column if not exists inactivo_desde date;
alter table personas add column if not exists no_eliminar boolean not null default false;
-- Las que ya estaban inactivas empiezan a contar desde hoy (no se sabe desde cuándo lo estaban).
update personas set inactivo_desde = current_date where activo = false and inactivo_desde is null;
create index if not exists idx_personas_inactivas on personas (inactivo_desde) where activo = false;
NOTIFY pgrst, 'reload schema';
