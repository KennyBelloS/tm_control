-- =====================================================================
-- MIGRACIÓN: CURVA DE APRENDIZAJE (TIC → Curva de aprendizaje) · puntos puestos A MANO
-- =====================================================================
-- Corre esto UNA vez en el SQL Editor de Supabase. No borra ni modifica ningún dato existente.
-- Guarda los puntos de rendimiento que se escriben a mano en el submódulo «Curva de aprendizaje» del TIC
-- (por ejemplo, de personas nuevas o de días anteriores que no están en el Histórico). Los datos con código
-- NO se copian aquí: se leen directamente de Personas y del Histórico de rendimientos.
-- Todos los usuarios con sesión LEEN; solo quien puede editar (Administrador, Ingeniero, Profesional, Digitador) agrega o borra.
-- =====================================================================
create table if not exists curva_manual (
  id          bigint generated always as identity primary key,
  persona_id  integer references personas(id) on delete set null,   -- vacío si la persona no está en el catálogo
  nombre      text    not null,
  fecha       date    not null,
  hora        time,                                                   -- vacío = punto del día; con hora = punto de esa hora
  tallos      integer check (tallos is null or tallos >= 0),
  horas       numeric(5,2) check (horas is null or horas > 0),
  rend        numeric(8,2) not null check (rend >= 0),                -- tallos por hora
  nota        text,
  creado_por  uuid default auth.uid(),
  creado_en   timestamptz not null default now()
);
create index if not exists idx_curva_manual_persona on curva_manual (persona_id, fecha);
create index if not exists idx_curva_manual_nombre  on curva_manual (lower(nombre), fecha);
alter table curva_manual enable row level security;
do $$ declare pol record; begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'curva_manual' loop
    execute format('drop policy %I on public.curva_manual', pol.policyname);
  end loop;
end $$;
create policy "leer_curva_manual"       on curva_manual for select to authenticated using (true);
create policy "insertar_curva_manual"   on curva_manual for insert to authenticated with check (puede_editar());
create policy "actualizar_curva_manual" on curva_manual for update to authenticated using (puede_editar()) with check (puede_editar());
create policy "borrar_curva_manual"     on curva_manual for delete to authenticated using (puede_editar());
revoke all on curva_manual from anon;
NOTIFY pgrst, 'reload schema';
