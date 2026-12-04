-- =====================================================================
-- EMPAQUE — corre este SQL en la base PRINCIPAL (la de la app), SQL Editor → Run.
-- Agrega los dos usuarios nuevos: «formador_empaque» y «super_empaque».
-- =====================================================================
alter table perfiles drop constraint if exists perfiles_rol_check;
alter table perfiles add constraint perfiles_rol_check
  check (rol in ('administrador','ingeniero','profesional','digitador','supervisor','formador','formador_empaque','super_empaque'));
