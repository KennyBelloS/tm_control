-- Tablas de curva de aprendizaje (Boncheo y Clasificación) editables en Configuración → «Curva de aprendizaje: rendimiento mínimo por día».
-- Se guardan en la fila única de configuracion como JSON. Correr una sola vez en Supabase → SQL Editor.
alter table public.configuracion add column if not exists curva_aprendizaje jsonb;
