-- =====================================================================
-- TMControl · v1.42.0 — CONTROL DE ACCESOS
-- Quién entra, desde dónde y con qué dispositivo; y a quién se le deniega la entrada.
-- Corre este archivo UNA vez en Supabase → SQL Editor. No toca ninguna tabla existente.
-- Las escrituras las hace SOLO el servidor (llave de servicio): las personas no pueden tocar estas tablas.
-- =====================================================================

create table if not exists public.accesos_dispositivos (
  id              bigint generated always as identity primary key,
  dispositivo_id  text        not null,                                   -- código aleatorio que se guarda en el equipo
  usuario_id      uuid        not null references auth.users(id) on delete cascade,
  usuario_nombre  text,
  ip              text,
  ciudad          text,
  region          text,
  pais            text,
  tipo            text,                                                   -- celular | tablet | computador
  sistema         text,                                                   -- Android 14, Windows, iOS 17…
  navegador       text,                                                   -- Chrome 126, Safari 17…
  entradas        integer     not null default 1,
  primera_vez     timestamptz not null default now(),
  ultima_vez      timestamptz not null default now(),
  unique (dispositivo_id, usuario_id)
);
create index if not exists accesos_dispositivos_ultima_idx on public.accesos_dispositivos (ultima_vez desc);

create table if not exists public.dispositivos_bloqueados (
  dispositivo_id  text primary key,
  usuario_id      uuid,
  motivo          text,
  bloqueado_en    timestamptz not null default now(),
  bloqueado_por   uuid
);

alter table public.accesos_dispositivos   enable row level security;
alter table public.dispositivos_bloqueados enable row level security;

-- Solo un administrador puede LEER. Nadie escribe desde el navegador (el servidor usa la llave de servicio).
drop policy if exists "leer_accesos_dispositivos" on public.accesos_dispositivos;
create policy "leer_accesos_dispositivos" on public.accesos_dispositivos for select to authenticated using (es_administrador());
drop policy if exists "leer_dispositivos_bloqueados" on public.dispositivos_bloqueados;
create policy "leer_dispositivos_bloqueados" on public.dispositivos_bloqueados for select to authenticated using (es_administrador());

revoke all on public.accesos_dispositivos    from anon;
revoke all on public.dispositivos_bloqueados from anon;
