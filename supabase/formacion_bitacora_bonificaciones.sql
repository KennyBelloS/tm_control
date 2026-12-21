-- ============================================================================
-- v1.58.0 · BASE DE BONIFICACIONES (la segunda base: la de las tablas bon_* y emp_*). NO va en la base principal.
-- FORMACIÓN · BITÁCORA DIARIA: qué hizo cada persona en formación cada día desde que llegó.
--   · labor: bonchó o clasificó (o inducción / dojo / otra)
--   · flor: nacional (no se exporta) o exportación. Si se deja vacía, la app la deduce: con rendimiento = exportación.
--   · código temporal: el código con el que bonchó/clasificó ese día (cuando todavía no tiene el suyo).
--     El rendimiento y las devoluciones de ESE código en ESOS días se le cuentan a la persona en formación (solo en el módulo Formación).
--   · temas del plan de trabajo vistos ese día, ayuda frecuente (muestra revisada, defectos, ítems) y nota.
-- Solo entra el servidor (/api/bonificaciones). No borra nada. Se puede correr varias veces.
-- Requiere haber corrido antes supabase/formacion_bonificaciones.sql.
-- ============================================================================
create table if not exists bon_formacion_dia (
  id                bigint generated always as identity primary key,
  formacion_id      bigint not null references bon_formacion (id),
  fecha             date not null,
  asistio           boolean not null default true,
  labor             text check (labor in ('boncheo', 'clasificacion', 'induccion', 'dojo', 'otra')),
  flor              text check (flor in ('nacional', 'exportacion')),
  codigo_temporal   text,                       -- el código (mesa) tal como se escribió
  codigo_persona_id bigint,                     -- dueño de ese código (personas.id de la base principal)
  temas             jsonb not null default '[]'::jsonb,
  af_muestra        integer check (af_muestra is null or af_muestra between 0 and 1000),
  af_defectos       integer check (af_defectos is null or af_defectos between 0 and 1000),
  af_items          jsonb not null default '[]'::jsonb,
  nota              text,
  creado_por        uuid,
  creado_en         timestamptz not null default now(),
  actualizado_en    timestamptz not null default now(),
  unique (formacion_id, fecha)
);
create index if not exists idx_bon_formacion_dia_fecha on bon_formacion_dia (fecha);
create index if not exists idx_bon_formacion_dia_codigo on bon_formacion_dia (codigo_persona_id, fecha) where codigo_persona_id is not null;
alter table bon_formacion_dia enable row level security;
revoke all on bon_formacion_dia from anon, authenticated;

-- Misma protección que el resto de la base (si ya se corrió proteccion_bonificaciones.sql): papelera y sin borrados masivos.
do $$
begin
  if to_regprocedure('public.tm_guardar_papelera_bon()') is not null then
    drop trigger if exists tm_papelera on public.bon_formacion_dia;
    create trigger tm_papelera before update or delete on public.bon_formacion_dia for each row execute function tm_guardar_papelera_bon();
  end if;
  if to_regprocedure('public.tm_bloquear_borrado_masivo()') is not null then
    drop trigger if exists tm_sin_borrado_masivo on public.bon_formacion_dia;
    create trigger tm_sin_borrado_masivo after delete on public.bon_formacion_dia referencing old table as viejas for each statement execute function tm_bloquear_borrado_masivo('20');
  end if;
  if to_regprocedure('public.tm_bloquear_truncate()') is not null then
    drop trigger if exists tm_sin_truncate on public.bon_formacion_dia;
    create trigger tm_sin_truncate before truncate on public.bon_formacion_dia for each statement execute function tm_bloquear_truncate();
  end if;
end $$;

NOTIFY pgrst, 'reload schema';

-- Resultado: debe decir «bien»
select 'bitácora de formación' as que,
       case when to_regclass('public.bon_formacion_dia') is not null then 'bien' else 'FALTA' end as estado,
       (select count(*) from pg_trigger where tgrelid = 'public.bon_formacion_dia'::regclass and not tgisinternal) as protecciones;
