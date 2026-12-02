-- =====================================================================
-- MIGRACIÓN: CURVA DE APRENDIZAJE · lo que se ESPERA de cada persona (aparte de la meta general)
-- =====================================================================
-- Corre esto UNA vez en el SQL Editor de Supabase. No borra ni modifica ningún dato existente.
-- Guarda, por persona, cuántos tallos por hora se espera que tenga y (opcional) para qué fecha.
-- Todos los usuarios con sesión LEEN; solo quien puede editar guarda o quita.
-- =====================================================================
create table if not exists curva_esperado (
  clave          text primary key,                                    -- 'p:<Emp.Cod>' (catálogo) o 'n:<nombre en minúsculas>' (escrita a mano)
  persona_id     integer references personas(id) on delete cascade,
  nombre         text    not null,
  esperado       numeric(8,2) not null check (esperado > 0 and esperado <= 5000),   -- tallos por hora
  fecha_objetivo date,
  actualizado_por uuid default auth.uid(),
  actualizado_en  timestamptz not null default now()
);
alter table curva_esperado enable row level security;
do $$ declare pol record; begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'curva_esperado' loop
    execute format('drop policy %I on public.curva_esperado', pol.policyname);
  end loop;
end $$;
create policy "leer_curva_esperado"       on curva_esperado for select to authenticated using (true);
create policy "insertar_curva_esperado"   on curva_esperado for insert to authenticated with check (puede_editar());
create policy "actualizar_curva_esperado" on curva_esperado for update to authenticated using (puede_editar()) with check (puede_editar());
create policy "borrar_curva_esperado"     on curva_esperado for delete to authenticated using (puede_editar());
revoke all on curva_esperado from anon;
NOTIFY pgrst, 'reload schema';
