-- =====================================================================
-- NOTIFICACIÓN AUTOMÁTICA AL CARGAR DEVOLUCIONES
-- =====================================================================
-- Corre esto en el SQL Editor de Supabase (después de migracion_autenticacion.sql).
-- Después de cada carga exitosa del Excel de devoluciones la app avisa al servidor (api/notificar): la campana de TODOS muestra «Devoluciones cargadas»
-- y, a quien el Administrador activó, también le llega al celular. Un aviso por fecha de datos: recargar lo mismo no lo duplica (clave única).
-- Sin esta migración la carga funciona igual; solo no se genera el aviso.
-- =====================================================================
alter table eventos_app drop constraint if exists eventos_app_tipo_check;
alter table eventos_app add constraint eventos_app_tipo_check
  check (tipo in ('turno', 'clasificacion', 'historico', 'devoluciones', 'resumen_semanal', 'resumen_mensual'));
alter table perfiles drop constraint if exists perfiles_push_eventos_validos;
alter table perfiles add constraint perfiles_push_eventos_validos
  check (push_eventos <@ array['turno', 'clasificacion', 'historico', 'devoluciones', 'resumen_semanal', 'resumen_mensual']::text[]);
