-- ============================================================================
-- BASE DE BONIFICACIONES (la segunda base: la que tiene las tablas bon_*, emp_* e ind_*). NO va en la base principal.
-- Módulo RECETAS DE RAMOS · «Mesa de armado»: la libreta de recetas de la finca (código B513, A40X…), cuántas rosas,
-- cuántos verdes, la distancia de cada verde, el orden de armado y las fotos.
-- Solo entra el servidor (/api/bonificaciones), como las demás tablas de esta base. Se puede correr varias veces sin dañar nada.
--
-- SEGURIDAD DE LOS DATOS
--  · Nada se borra: las tablas no dejan DELETE (ni siquiera con la llave del servidor). «Quitar» una línea la desactiva
--    (activo = false) y una receta se archiva (archivado = true).
--  · Cada vez que alguien guarda una receta queda una copia completa en ram_version (el respaldo de cada cambio).
--
-- Orden: 1) este archivo  2) ramos_bonificaciones_semilla.sql (las 89 recetas transcritas de la libreta).
-- ============================================================================
create extension if not exists pgcrypto;

-- Catálogo de verdes: helecho, spark, ruscus… tipo: follaje | flor (flor de relleno)
create table if not exists ram_catalogo (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null unique,
  tipo            text not null default 'flor' check (tipo in ('follaje', 'flor')),
  sigla           text,                                -- la sigla que usa la libreta (RS, LL, SZ…), si la tiene
  creado_en       timestamptz not null default now()
);
alter table ram_catalogo enable row level security;
revoke all on ram_catalogo from anon, authenticated;

-- Una receta = un armado de la libreta (un mismo código puede tener varias recetas: 1, 2, 3…)
create table if not exists ram_receta (
  id              uuid primary key default gen_random_uuid(),
  codigo          text not null,                       -- B513, A40X…
  variante        text,                                -- 1, 2, 3…
  cliente         text,                                -- C004, TAWA…
  grado           text,
  nota            text,
  libreta_pagina  integer,                             -- página de la libreta de donde salió
  confianza       text not null default 'media' check (confianza in ('alta', 'media', 'baja')),   -- media/baja = «por verificar»
  archivado       boolean not null default false,      -- nada se borra: se archiva
  creado_por      uuid,
  actualizado_por uuid,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);
create index if not exists idx_ram_receta_codigo on ram_receta (upper(codigo));
alter table ram_receta enable row level security;
revoke all on ram_receta from anon, authenticated;

create table if not exists ram_rosa (
  id              uuid primary key default gen_random_uuid(),
  receta_id       uuid not null references ram_receta(id),
  orden           integer not null default 0,
  cantidad        integer not null check (cantidad >= 0),
  color           text,                                -- YW, WH, RD, OR, PK, DP, LV… (leyenda de la libreta)
  activo          boolean not null default true
);
create index if not exists idx_ram_rosa_receta on ram_rosa (receta_id);
alter table ram_rosa enable row level security;
revoke all on ram_rosa from anon, authenticated;

create table if not exists ram_verde (
  id                 uuid primary key default gen_random_uuid(),
  receta_id          uuid not null references ram_receta(id),
  orden              integer not null default 0,
  catalogo_id        uuid not null references ram_catalogo(id),
  cantidad           integer not null check (cantidad >= 0),
  cantidad_inferida  boolean not null default false,   -- true si la libreta no traía cantidad y se dedujo de la distancia
  nombre_original    text,                             -- como lo escribió la libreta
  color              text,
  distancia          text,                             -- tal cual: 2-1-1-1, 1y2, 5y6 · 2-2
  posicion           text,                             -- encima, cama, esparcido…
  nota               text,
  activo             boolean not null default true
);
create index if not exists idx_ram_verde_receta on ram_verde (receta_id);
alter table ram_verde enable row level security;
revoke all on ram_verde from anon, authenticated;

-- Fotos del ramo: el archivo va en el almacenamiento privado «ramos-fotos» de esta base; aquí queda su ruta.
create table if not exists ram_foto (
  id              uuid primary key default gen_random_uuid(),
  receta_id       uuid not null references ram_receta(id),
  ruta            text not null,                       -- <receta_id>/<id>.jpg dentro del almacenamiento «ramos-fotos»
  tipo            text not null default 'ramo' check (tipo in ('ramo', 'paso', 'libreta')),
  activo          boolean not null default true,       -- «quitar» una foto la oculta; el archivo se conserva
  creado_por      uuid,
  creado_en       timestamptz not null default now()
);
create index if not exists idx_ram_foto_receta on ram_foto (receta_id);
alter table ram_foto enable row level security;
revoke all on ram_foto from anon, authenticated;

-- Respaldo de cada cambio: la receta completa (con rosas y verdes) tal como quedó al guardar.
create table if not exists ram_version (
  id              bigint generated always as identity primary key,
  receta_id       uuid not null references ram_receta(id),
  datos           jsonb not null,
  motivo          text,                                -- 'crear', 'corregir', 'archivar', 'restaurar'
  creado_por      uuid,
  creado_en       timestamptz not null default now()
);
create index if not exists idx_ram_version_receta on ram_version (receta_id, creado_en desc);
alter table ram_version enable row level security;
revoke all on ram_version from anon, authenticated;

-- actualizado_en automático en la receta, y también cuando cambian sus líneas o fotos
create or replace function ram_tocar() returns trigger language plpgsql as $$
begin
  new.actualizado_en = now();
  new.creado_en = old.creado_en;                              -- quién y cuándo la creó no cambia al corregirla
  new.creado_por = coalesce(old.creado_por, new.creado_por);
  return new;
end $$;
drop trigger if exists ram_receta_tocar on ram_receta;
create trigger ram_receta_tocar before update on ram_receta for each row execute function ram_tocar();

create or replace function ram_tocar_padre() returns trigger language plpgsql as $$
begin update ram_receta set actualizado_en = now() where id = new.receta_id; return null; end $$;
drop trigger if exists ram_rosa_toca on ram_rosa;   create trigger ram_rosa_toca  after insert or update on ram_rosa  for each row execute function ram_tocar_padre();
drop trigger if exists ram_verde_toca on ram_verde; create trigger ram_verde_toca after insert or update on ram_verde for each row execute function ram_tocar_padre();
drop trigger if exists ram_foto_toca on ram_foto;   create trigger ram_foto_toca  after insert or update on ram_foto  for each row execute function ram_tocar_padre();

-- NADA SE BORRA: cualquier DELETE en estas tablas se rechaza (también con la llave del servidor).
create or replace function ram_no_borrar() returns trigger language plpgsql as $$
begin raise exception 'En Recetas de ramos no se borra nada: se desactiva o se archiva (tabla %).', tg_table_name using errcode = '42501'; end $$;
do $$ declare t text; begin
  foreach t in array array['ram_catalogo', 'ram_receta', 'ram_rosa', 'ram_verde', 'ram_foto', 'ram_version'] loop
    execute format('drop trigger if exists %1$s_no_borrar on %1$s', t);
    execute format('create trigger %1$s_no_borrar before delete on %1$s for each row execute function ram_no_borrar()', t);
    execute format('drop trigger if exists %1$s_no_vaciar on %1$s', t);
    execute format('create trigger %1$s_no_vaciar before truncate on %1$s for each statement execute function ram_no_borrar()', t);
  end loop;
end $$;
-- El respaldo tampoco se puede cambiar después de escrito.
create or replace function ram_version_fija() returns trigger language plpgsql as $$
begin raise exception 'El respaldo de Recetas de ramos no se modifica.' using errcode = '42501'; end $$;
drop trigger if exists ram_version_fija on ram_version;
create trigger ram_version_fija before update on ram_version for each row execute function ram_version_fija();

-- Almacenamiento privado para las fotos (solo lo usa el servidor con su llave; no hay acceso público).
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('ramos-fotos', 'ramos-fotos', false, 3145728, array['image/jpeg', 'image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;

NOTIFY pgrst, 'reload schema';

-- ===================== RECETAS DE LA LIBRETA =====================
-- ============================================================================
-- BASE DE BONIFICACIONES · Recetas de ramos: las recetas transcritas de la libreta (34 páginas).
-- Correr DESPUÉS de ramos_bonificaciones.sql. Se puede correr varias veces: lo que ya existe NO se toca
-- (si alguien ya corrigió una receta en la app, su corrección se queda).
-- 89 recetas · 51 verdes en el catálogo.
-- ============================================================================
begin;

insert into ram_catalogo (id, nombre, tipo, sigla) values
  ('713bf419-dee6-5fe2-ac86-ea30fb912163', 'Astromelia', 'flor', null),
  ('ca4c1a8e-4473-55c7-aeda-f4fc8a6b9ed9', 'Astromelia o leucadendro', 'flor', null),
  ('13df8b8c-4fae-5b5b-9e76-71b88d341e07', 'Brillantina', 'follaje', 'BB'),
  ('b9541e30-1bf3-5e99-877b-8d2ad2a683b2', 'Clavel', 'flor', 'S2'),
  ('1727f754-0939-57d1-b5bb-55ef9c2c2063', 'Cocculus / eucalipto baby', 'follaje', null),
  ('058ffed6-fcb5-5c4e-9054-af0d162a0cfd', 'Cremón', 'flor', null),
  ('60a76f56-5c38-5a02-af65-354fd1e94d0f', 'Delphinium', 'flor', null),
  ('d270acaf-edd6-5c77-8886-e7fb9ac72234', 'Dianthus', 'flor', null),
  ('83d1925d-35d2-5935-a28b-7835d64510d4', 'Eryngium', 'flor', null),
  ('88d15f47-69be-541c-b365-ea8eb2b1b135', 'Eucalipto', 'follaje', null),
  ('1b93bfd9-b625-5bb4-ba78-9ccec3ccc907', 'Eucalipto + sinesis', 'follaje', null),
  ('31b400fd-e203-561d-8b46-6bedc8ea8675', 'Eucalipto baby', 'follaje', 'E2'),
  ('11f84fbc-81cd-5fb9-acc5-a020fb6bb7b4', 'Eucalipto parvifolia', 'follaje', null),
  ('f62f774d-40e7-54f9-abfa-c5dc98e1f01b', 'Eucalipto silver', 'follaje', null),
  ('6acda4d5-a3f8-5914-8403-c237b9347875', 'Eucalipto silver baby', 'follaje', null),
  ('cfe0b83e-61ea-510f-96b0-1c47c1090cfe', 'Girasol', 'flor', 'SU'),
  ('1d6fe5f3-3106-5ae7-9acc-138d175f70fe', 'Green bell', 'follaje', null),
  ('0decfc89-a5de-5eff-843e-329735ce25bc', 'Gypso', 'flor', null),
  ('0942c41f-9c5d-5ff6-92ae-670a6b10e3da', 'Helecho', 'follaje', 'LL'),
  ('23cb8d5c-148c-5709-988c-5d5e4d7eed91', 'Hypericum', 'flor', null),
  ('e9aaa8f7-a366-5f87-8306-b957a9649d32', 'Kala (?)', 'flor', null),
  ('2286872c-ac18-5af0-a243-29a6fe2988c6', 'Leucadendro', 'follaje', 'RD'),
  ('2107b904-2935-5058-8985-0ab84c8bc309', 'Limonium', 'flor', 'LM'),
  ('14a91929-e0d7-5880-86db-66df4954d6e8', 'Limpidium', 'flor', '6R'),
  ('edf3414c-4bf5-5908-ac8c-e5af82da0c84', 'Limpidium o sinesis', 'flor', null),
  ('6f7f557c-d43b-553a-abfb-5eb45702b9d4', 'Lirio', 'flor', null),
  ('a6ef1133-a166-5d9a-8de6-58b930b7f9c3', 'Lirio asiático', 'flor', null),
  ('de8bfeea-9c77-5de3-bd64-b37865e897a2', 'Lirope', 'follaje', 'LP'),
  ('db026c10-3856-5533-9d5f-fc92fb9c565d', 'Matsumoto', 'flor', null),
  ('87f0eb58-58af-580c-aedd-6edd81deaf80', 'Micropompon', 'flor', null),
  ('143d2e61-fbd0-5601-9534-ba586027f855', 'Minicavel', 'flor', 'MC'),
  ('86a2fdf8-0d8e-5c5d-8ed0-b263583fd4d0', 'Minicavel o spark', 'flor', null),
  ('26b55e37-3848-5bde-bbf4-76b8b252665e', 'Mirto', 'follaje', 'MM'),
  ('6f77c44a-b1fa-5b0b-ad46-001cfc0f5dbb', 'Palma', 'follaje', null),
  ('0ce88714-3764-5bc6-9df6-838a462eddce', 'Palma o brillantina', 'follaje', null),
  ('1b8d8c52-1a30-55e4-b89d-861ed26eb9f3', 'Pino', 'follaje', null),
  ('bc69f975-e684-520e-ba68-365aca1272e3', 'Pompon', 'flor', null),
  ('919bd9b1-6e4a-55f3-868d-c1b3025b4214', 'Pompon confetti', 'flor', 'CF'),
  ('1f14a6f6-1bf8-53c4-bdab-24428a4514db', 'Pompon cushion', 'flor', 'CU'),
  ('81a301b0-9ff6-5a70-a7f9-0a824547c5bd', 'Pompon daisy', 'flor', 'OA'),
  ('07b9890c-a0a9-5aa0-b7e9-a9a3e0ed706a', 'Pompon daisy o cushion', 'flor', null),
  ('4d9bc28b-eeec-5e6f-af09-8d69bedf309e', 'Pompon novedad', 'flor', null),
  ('7e1beaad-b1b2-5ee1-ab58-7eb30d553ee7', 'Ruscus', 'follaje', 'RS'),
  ('c018aacd-9e51-5f48-82f5-154ee32f9bf5', 'Sinesis', 'flor', 'SE'),
  ('681f4d55-c4d1-5cf6-8dab-67ebac2d8300', 'Snapdragon', 'flor', 'SN'),
  ('e6d91b7e-9c16-5f58-ad43-a846d89394af', 'Solidago', 'flor', null),
  ('0d1c1939-c236-5081-9212-bb84731571f3', 'Spark', 'flor', 'SZ'),
  ('2d4ba5ce-3626-5de7-a8a5-6ef966080f2b', 'Statice', 'flor', 'JA'),
  ('30b6ca2e-71b1-57f9-9237-37a4dbb7195e', 'Stock', 'flor', null),
  ('de536643-d301-5045-8629-e13839a5c243', 'Trifer', 'follaje', null),
  ('a4451290-f24b-541c-9fd4-f40bd466f9fa', 'Verónica', 'flor', null)
on conflict do nothing;

insert into ram_receta (id, codigo, variante, cliente, grado, nota, libreta_pagina, confianza) values
  ('fd9dbfd9-3140-5240-88c2-421f7845fb82', 'B55X', null, null, null, null, 1, 'media'),
  ('b9d991d1-5826-5541-9b15-5005d87b9c85', 'BQRL', null, null, null, null, 1, 'baja'),
  ('0d70880f-303a-50d5-9ada-ca614cfa0942', 'A40X', null, null, null, null, 1, 'alta'),
  ('b15d45fe-4ea7-5165-9ebb-630946a8471b', 'A43X', null, null, null, null, 2, 'media'),
  ('83888d54-6417-52db-bc78-f701400520b0', 'A40X', '5', null, null, null, 2, 'media'),
  ('168a83b7-dc1b-5b5f-a0ee-9752e58c6adc', 'BQRL', null, null, null, null, 3, 'baja'),
  ('7d44ab31-029b-5a55-b26e-5115a402876c', 'B50X', null, 'TAWA', null, null, 3, 'media'),
  ('89a71d31-5923-53cb-a5ba-1c8caa479b7b', 'B55R', null, null, null, null, 3, 'media'),
  ('1e97ee68-702d-5d90-92ee-cc4f784c898f', 'A40X', null, null, null, null, 3, 'media'),
  ('54aa3d37-157e-5352-8168-87ac16753adb', 'B55X', '2', null, null, 'Solo anotó "4 = 2-1-1"; faltan rosas y nombre del verde', 4, 'baja'),
  ('f1a119e0-7827-51ae-bb76-75c9f643eb58', 'A5MX', null, null, '55', null, 4, 'media'),
  ('286f48fb-e1a5-54d5-8bcb-a5df4186b1b8', 'A5MX', '2', null, '55', 'Debajo de la 3ª rosa intercalado pino-helecho en cuna', 4, 'media'),
  ('f8e62a45-a6c0-5433-9635-d43f670b0867', 'A40X', null, null, null, null, 5, 'media'),
  ('92da3172-4ec1-57c7-91ed-c0416883f338', 'B50W', null, null, null, null, 5, 'media'),
  ('2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 'A5MX', null, null, '55', null, 6, 'media'),
  ('04da5e5d-2012-55eb-8332-e4fb84a79344', 'A5MX', '2', null, null, null, 6, 'media'),
  ('0ef10de7-e795-5a16-95ee-bdfdd8efd145', 'B515', null, null, null, null, 7, 'baja'),
  ('927a4a2f-3d6e-5180-879f-f246489191e6', 'A60R', null, null, null, null, 7, 'media'),
  ('691777aa-2a59-592c-9a8b-186f9a63e8d9', 'A50R', null, null, null, null, 7, 'media'),
  ('b0e14e84-0aea-5b4d-8a53-7c31fdc8dc84', 'B53X', null, null, null, null, 8, 'media'),
  ('2fb48ba8-5006-57ff-a556-cdd7c6d4644b', 'B46X', null, null, null, null, 8, 'media'),
  ('015644f0-0143-57ca-9e7e-1313e72836f7', 'A60R', null, null, '60', 'Cabeza grande', 8, 'media'),
  ('d5df569e-a48a-534e-8cef-38583bee91f8', 'A40A', null, null, null, null, 9, 'baja'),
  ('093c4e75-3b7f-5a62-a8c0-5fb134a7d79d', 'B53X', null, null, '54', null, 9, 'media'),
  ('b338f156-152d-5dd1-8d1e-08b06404fd65', 'B53X', '30B', null, null, 'No trae línea de rosas', 9, 'baja'),
  ('1ffbf239-ac2e-51ea-859b-6a9b5037db65', 'A60W', null, null, null, null, 10, 'media'),
  ('7caba059-0a90-5164-b01a-c05b74321103', 'B43X', '2', null, null, null, 10, 'media'),
  ('14ef1a19-9c7d-5b01-9464-7e22c73b02fc', 'B44X', null, null, null, null, 10, 'media'),
  ('72cde8a5-5ea6-593a-8f54-852062ef5c52', 'A60R', '1', null, null, null, 11, 'media'),
  ('4af154a6-7eb8-52f0-b217-614818e7bd47', 'B50X', '8', null, null, null, 11, 'media'),
  ('b1685572-c736-5e94-8ee2-eb013284334d', 'B513', '3', null, null, null, 11, 'media'),
  ('c7b4acd8-359a-552c-b6b0-0e3d74e0ecc8', 'B513', '8', null, null, null, 12, 'baja'),
  ('d9160d71-5284-52b8-9165-18bfb957eeab', 'B46X', '1', null, null, null, 12, 'media'),
  ('9fc2c7e8-9620-545d-8969-e4ab88830ab2', 'B50X', '1', 'C016', null, null, 12, 'media'),
  ('049c8fb2-1ac4-508b-8571-e91e709759c1', 'B50X', '2', 'L001', null, null, 13, 'media'),
  ('ae2b44b8-bafc-5c79-8f43-149b1ea01cc8', 'B55R', '1', null, null, null, 13, 'media'),
  ('eb5efe28-9f3b-5a31-a9eb-34a0da0c4414', 'B50R', null, 'C008', null, null, 13, 'media'),
  ('79bd7126-3cd6-5d14-b0ca-45b9af926813', 'B57W', null, 'C001', null, 'Banderas · cuadrado', 14, 'media'),
  ('38dc56f0-ef41-5c5c-8756-f52811975fb5', 'B46X', null, null, null, 'Anotó también 2-1-2', 14, 'media'),
  ('6088deb2-3a67-50e5-9f30-cd4cc08e604c', 'B50X', null, 'TAWA', null, null, 14, 'media'),
  ('ac03b974-a507-5133-8fe4-6013bbee8abb', 'BR6X', null, null, null, null, 14, 'baja'),
  ('ab9c5fb0-112b-5092-9c46-29dfe450fe5b', 'B44X', '2', null, null, null, 15, 'media'),
  ('37bf5d09-b423-5185-8200-632acf22ce77', 'B50X', null, 'TAWA', null, 'No trae cantidades de pompon ni astromelia; ~ = deducido de la distancia', 15, 'media'),
  ('744a46aa-f806-5ec6-9108-2d6a172f389b', 'A60R', '1', 'C007', null, null, 15, 'media'),
  ('86f08a99-dceb-5f47-b75e-3306a4efc69c', 'B513', '1', null, null, null, 16, 'alta'),
  ('f1b97266-eef8-57ad-ab37-e13e09fbc47c', 'B513', '2', null, null, null, 16, 'alta'),
  ('15754b9d-dade-5d1c-b90a-791e6e3e6a75', 'B45R', '1', 'C004', null, null, 16, 'media'),
  ('c7918b50-dc6d-57ae-90e6-4e75ccfb12bf', 'B50X', '1', null, null, 'Inglesh', 17, 'media'),
  ('4bb021c1-3781-5f1c-b457-f26b7712744e', 'B50R', null, 'C008', null, null, 17, 'media'),
  ('82302bba-6abf-5833-bad2-a1c2f8165d77', 'B43X', null, null, null, 'Rosa a 1 cm; encabezado con una palabra ilegible', 17, 'media'),
  ('602e3d40-53e4-5148-bf72-1f8bd083e24f', 'B50X', '6', null, null, 'sprouts', 18, 'media'),
  ('28527716-8d81-554f-b091-503cb7e86c90', 'B40A', null, null, null, 'Si faltan astromelias, 4-3-3', 18, 'media'),
  ('2853745b-1e6b-53f1-9eb5-6c9345cc2c84', 'B543', '3', null, null, null, 18, 'baja'),
  ('81b6762e-c0e3-5057-a335-1395ead5a84e', 'A50R', '3', null, null, null, 19, 'media'),
  ('e1dcb10d-75b4-517d-a640-6b388b6b22d1', 'B40A', null, null, null, 'No trae línea de rosas', 19, 'baja'),
  ('ae293045-6347-5a56-a0b6-6b82a1ddce67', 'B515', '1', null, null, null, 21, 'media'),
  ('96d6b334-5a13-50ab-9946-d69d3b0537bf', 'B56X', null, null, null, null, 21, 'media'),
  ('92f94e85-0816-575e-9de7-a6c429acc890', 'B50F', '1', 'C003', null, null, 21, 'media'),
  ('4beaeab9-62e6-5172-a4f0-9f368449b08d', 'B43X', '3', null, null, null, 22, 'media'),
  ('43d9d60a-c351-5480-9f01-fe4336c319b7', 'A60R', '2', null, null, null, 22, 'media'),
  ('2f175ff8-350a-518f-a40f-0b582fdcfa94', 'A43X', null, null, null, 'Capuchón escalonado', 22, 'media'),
  ('55d61f36-287f-5c0d-b526-51c63d0b35a7', 'B55R', '4', null, null, null, 22, 'media'),
  ('14e43ea7-1a1b-5c79-a930-5e688f6df49c', 'A50R', '2', null, null, null, 23, 'media'),
  ('6a9151b3-b519-5144-b427-67d156e17efc', 'A50R', '1', null, null, null, 23, 'media'),
  ('bef0017d-1ccb-52fb-9c07-68ce78f9c9b3', 'B46W', null, null, null, null, 24, 'media'),
  ('b88ec346-9582-5c43-b381-da9f25eabe3f', 'B50X', '1', null, null, 'sprouts', 24, 'media'),
  ('72585c60-024e-54aa-bf0e-835d1af82bcb', 'B50X', '4', null, null, null, 24, 'media'),
  ('1bdde5b6-dd0f-5873-b91b-6eda98b227c1', 'B50X', '0', null, null, 'Inglesh', 25, 'media'),
  ('7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 'A6MX', '1', 'C003', null, null, 25, 'media'),
  ('2e2744d2-5c7c-53af-b96d-61adf44b6a38', 'A6MX', '2', 'C003', null, null, 26, 'media'),
  ('ec9d04b1-fe64-5c11-a312-1e5890c9bb48', 'B50X', '1', null, null, 'sprouts', 26, 'media'),
  ('f0a63bed-051b-5de4-bd3c-78d33366a4c1', 'B50X', '7', null, null, 'sprouts', 26, 'media'),
  ('e1be0224-87bc-5f94-8f25-9dc43bc70e5a', 'B40X', '3', null, null, null, 27, 'media'),
  ('530bb244-1782-5139-aeab-6a6b2b0a38ef', 'B40X', '4', null, null, null, 27, 'media'),
  ('77a9f355-e23c-5253-a55a-f9d69707eef2', 'B40X', '1', null, null, null, 27, 'media'),
  ('2555654d-848a-52a6-88cd-ea7c68a88dbe', 'B50X', '0', null, null, 'Inglesh', 28, 'media'),
  ('a387db3e-f87e-5a12-8c20-6655a57e2f0d', 'A50R', '0', null, null, null, 28, 'media'),
  ('67a7872e-61ac-5595-aa27-dddb62cfd278', 'A40X', '4', null, null, null, 29, 'media'),
  ('d1223eaa-86cb-5b1c-bc77-9486cb224030', 'B516', null, null, null, null, 29, 'media'),
  ('07fe6cd0-cffe-5b08-8fa6-bc5a0dd5cb4d', 'B50X', '3', null, null, 'sprouts', 29, 'media'),
  ('855764a1-1a83-5ecf-8899-5d54ab4bf941', 'B513', '1', null, null, null, 32, 'alta'),
  ('9315646a-d4f4-5b40-8ff3-3be27a4808f2', 'B513', '3', null, null, null, 32, 'alta'),
  ('d3b7bc06-8973-5271-9b85-74bdcc52084b', 'B513', '2', null, null, null, 32, 'alta'),
  ('e9f022b5-bf27-5133-ae28-678b0dee3c0c', 'B50X', '9', null, null, 'Sprouts; número de variante dudoso', 33, 'baja'),
  ('6c801ac2-bf47-5309-ae61-92dd742ced51', 'B50X', '2', null, null, null, 33, 'media'),
  ('644c5051-fa43-5279-9790-1c75576bfe33', 'B50X', '5', null, null, 'Color de rosa dudoso (anotó "demen fina")', 33, 'baja'),
  ('29c9357b-eaf1-53a4-adc2-78672874404c', 'A50R', '4', null, null, 'Anotó 10 R OR', 34, 'media'),
  ('f1905342-6aa0-51a1-88a0-794d187576f8', 'A50R', '3', null, null, null, 34, 'media'),
  ('0d3353de-9641-5f4f-9a08-e52c32b69d4e', 'A50R', '5', null, null, 'Solo anotó el mirto', 34, 'baja')
on conflict (id) do nothing;

insert into ram_rosa (id, receta_id, orden, cantidad, color, activo) values
  ('e155a333-28e7-5a74-b463-34202df4dfb3', 'fd9dbfd9-3140-5240-88c2-421f7845fb82', 0, 5, null, true),
  ('83a2db61-0b94-5372-8fb2-a3322dbab2f1', 'b9d991d1-5826-5541-9b15-5005d87b9c85', 0, 6, 'Rojo', true),
  ('db0484c4-bce4-5aed-8820-497b63bc8ed0', '0d70880f-303a-50d5-9ada-ca614cfa0942', 0, 12, 'YW', true),
  ('d4c5a1a1-7215-535a-bebb-1efc39a6ca11', 'b15d45fe-4ea7-5165-9ebb-630946a8471b', 0, 3, 'DP', true),
  ('b683e773-dcdb-5ee9-b230-11ba002d0234', '83888d54-6417-52db-bc78-f701400520b0', 0, 12, 'OR', true),
  ('3c45163c-e94c-5898-bc87-0dd5902e6f7a', '168a83b7-dc1b-5b5f-a0ee-9752e58c6adc', 0, 5, 'YW', true),
  ('df028cdc-5be3-5f67-9988-877493867486', '7d44ab31-029b-5a55-b26e-5115a402876c', 0, 12, 'WH', true),
  ('1474e717-baa2-5561-944c-4a47d4409f68', '89a71d31-5923-53cb-a5ba-1c8caa479b7b', 0, 5, null, true),
  ('bb5d1246-2dcf-505b-b60b-001d18b21e44', '1e97ee68-702d-5d90-92ee-cc4f784c898f', 0, 12, 'Rojo', true),
  ('2cd945c3-5121-56a7-bafe-f5a567e7a09c', 'f1a119e0-7827-51ae-bb76-75c9f643eb58', 0, 7, null, true),
  ('0f5f2a11-e7e2-5d61-abc2-8d10b2adf41a', '286f48fb-e1a5-54d5-8bcb-a5df4186b1b8', 0, 6, null, true),
  ('4107eab9-4040-5ae4-8e64-01ef5ee739ea', 'f8e62a45-a6c0-5433-9635-d43f670b0867', 0, 6, 'Rojo', true),
  ('72cb7894-da4c-5878-89c2-303329b88962', 'f8e62a45-a6c0-5433-9635-d43f670b0867', 1, 6, 'FU', true),
  ('0b1e66a6-cf84-56b5-b231-1756aadfcb97', '92da3172-4ec1-57c7-91ed-c0416883f338', 0, 6, 'WH', true),
  ('7f564a77-7d38-5329-bc0c-6d5be86aafcb', '92da3172-4ec1-57c7-91ed-c0416883f338', 1, 6, 'RD', true),
  ('f4b30dd9-12ce-51d0-bdb3-734f56603f49', '2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 0, 5, null, true),
  ('b983d370-9fab-558f-9692-993616bb34e5', '04da5e5d-2012-55eb-8332-e4fb84a79344', 0, 10, null, true),
  ('f6c00467-8ab3-5493-9977-32d4e530e58c', '0ef10de7-e795-5a16-95ee-bdfdd8efd145', 0, 15, 'DP', true),
  ('787cd74b-0ccf-5431-bc7b-fe1e0a9418a6', '927a4a2f-3d6e-5180-879f-f246489191e6', 0, 12, null, true),
  ('259a49c5-d5f6-5479-9112-d0bc350e6a8e', '691777aa-2a59-592c-9a8b-186f9a63e8d9', 0, 12, 'WH', true),
  ('6b931ef4-e329-5ff6-a9f2-750d54969293', 'b0e14e84-0aea-5b4d-8a53-7c31fdc8dc84', 0, 3, 'YW', true),
  ('9f0a37c4-cbc9-551d-82de-db19910a9843', '2fb48ba8-5006-57ff-a556-cdd7c6d4644b', 0, 6, 'YW', true),
  ('a6dc039b-35e5-5ad5-82f2-618bd56aaba8', '015644f0-0143-57ca-9e7e-1313e72836f7', 0, 6, 'WH', true),
  ('d649ee57-3770-5ac7-8fdc-e112f12e96ee', '015644f0-0143-57ca-9e7e-1313e72836f7', 1, 6, 'YW', true),
  ('c890ba04-5e28-5c00-9ca1-6cdcb51557c9', 'd5df569e-a48a-534e-8cef-38583bee91f8', 0, 10, null, true),
  ('1752329b-b09d-55a8-bd5c-e88e5ead1a4b', '093c4e75-3b7f-5a62-a8c0-5fb134a7d79d', 0, 3, 'DP', true),
  ('a5f49418-40b2-557a-b8ec-a24ba73903f6', '1ffbf239-ac2e-51ea-859b-6a9b5037db65', 0, 12, null, true),
  ('c4e5c963-27bc-5cc2-a465-f4995aa4f4fa', '7caba059-0a90-5164-b01a-c05b74321103', 0, 3, 'YW', true),
  ('540af56e-3393-5c0a-a6e9-2c2defac7d25', '14ef1a19-9c7d-5b01-9464-7e22c73b02fc', 0, 4, 'Rojo', true),
  ('5e8c087f-4ef5-55d3-81f6-e254c300f9c5', '72cde8a5-5ea6-593a-8f54-852062ef5c52', 0, 6, 'OR', true),
  ('9cc0b49e-06f3-561f-8f85-86bd424f9037', '72cde8a5-5ea6-593a-8f54-852062ef5c52', 1, 6, 'DP', true),
  ('ddf92a4e-69da-5c9b-90d1-c0e586a5884c', '4af154a6-7eb8-52f0-b217-614818e7bd47', 0, 12, 'LV', true),
  ('74962cc3-91f6-5e33-8363-ef204e909cba', 'b1685572-c736-5e94-8ee2-eb013284334d', 0, 7, 'YW', true),
  ('a72dc5c8-8cbd-5069-82a6-747e2b67f6ec', 'b1685572-c736-5e94-8ee2-eb013284334d', 1, 6, 'OR', true),
  ('2d271ca7-f983-568f-ba77-fb705a3f4990', 'c7b4acd8-359a-552c-b6b0-0e3d74e0ecc8', 0, 7, 'DP', true),
  ('793210d8-250c-59f3-a3c1-2dc850ac17f1', 'c7b4acd8-359a-552c-b6b0-0e3d74e0ecc8', 1, 6, 'OR', true),
  ('c725b55c-0d4c-50dd-b7a6-f72db71797e7', 'd9160d71-5284-52b8-9165-18bfb957eeab', 0, 6, 'Rojo', true),
  ('8a57611d-4035-5283-a2cc-be73ef1937e4', '9fc2c7e8-9620-545d-8969-e4ab88830ab2', 0, 12, 'Rojo', true),
  ('5fa840a5-16de-5d55-9967-a55c07e37435', '049c8fb2-1ac4-508b-8571-e91e709759c1', 0, 12, 'OR', true),
  ('d1bbfac4-024b-5a51-ba28-68d868730d8a', 'ae2b44b8-bafc-5c79-8f43-149b1ea01cc8', 0, 5, 'OR', true),
  ('4ffdeb19-3717-56d6-8746-dd7accc993cb', 'eb5efe28-9f3b-5a31-a9eb-34a0da0c4414', 0, 12, 'YW', true),
  ('24f045b1-6114-5cb9-af11-1e6ffc6b4c95', '79bd7126-3cd6-5d14-b0ca-45b9af926813', 0, 3, 'Naranja', true),
  ('6cf42f43-293f-5e79-b2af-e76d8027a0d8', '79bd7126-3cd6-5d14-b0ca-45b9af926813', 1, 2, 'WH', true),
  ('b7b9938f-f767-5a4b-ba08-09f490cfd674', '79bd7126-3cd6-5d14-b0ca-45b9af926813', 2, 2, 'PK', true),
  ('c7e2841e-1b02-5fe6-b9e7-ff12a1a31add', '38dc56f0-ef41-5c5c-8756-f52811975fb5', 0, 6, null, true),
  ('3d0db41a-09ab-564a-a971-2b16530db99d', '6088deb2-3a67-50e5-9f30-cd4cc08e604c', 0, 12, null, true),
  ('69afd222-e746-582c-a4d0-ed548a4520e3', 'ac03b974-a507-5133-8fe4-6013bbee8abb', 0, 6, 'PK', true),
  ('67265923-ed14-5ab0-89da-4b225c25a431', 'ab9c5fb0-112b-5092-9c46-29dfe450fe5b', 0, 4, 'YW', true),
  ('fa87ca11-5b9d-5bc9-8dc0-cf37396fbf65', '37bf5d09-b423-5185-8200-632acf22ce77', 0, 12, null, true),
  ('8c220b94-75d4-5e1f-b715-8513b4dcebf0', '744a46aa-f806-5ec6-9108-2d6a172f389b', 0, 6, 'OR', true),
  ('126023b8-33b0-5bb9-a9b6-bdf4a77b694a', '744a46aa-f806-5ec6-9108-2d6a172f389b', 1, 6, 'DP', true),
  ('ae36b05c-814e-56d3-87f2-9a78d18c2b36', '86f08a99-dceb-5f47-b75e-3306a4efc69c', 0, 7, 'Rojo', true),
  ('4247e7e2-1dad-5104-a512-b272ac271b89', '86f08a99-dceb-5f47-b75e-3306a4efc69c', 1, 6, 'WH', true),
  ('9ba69b07-c287-5aed-9a81-e561d556add0', 'f1b97266-eef8-57ad-ab37-e13e09fbc47c', 0, 7, 'Rojo', true),
  ('a0a70d6a-d49d-5af1-b3b8-0d294305c831', 'f1b97266-eef8-57ad-ab37-e13e09fbc47c', 1, 6, 'PK', true),
  ('d8ed8228-9b9f-5d34-926f-c98b7d4a7e11', '15754b9d-dade-5d1c-b90a-791e6e3e6a75', 0, 5, 'YW', true),
  ('0af5609f-6ac4-5f6e-a5be-272b02f49933', 'c7918b50-dc6d-57ae-90e6-4e75ccfb12bf', 0, 12, 'Rojo', true),
  ('862f89b9-6bf1-5f13-b06c-ebcc526a6431', '4bb021c1-3781-5f1c-b457-f26b7712744e', 0, 12, 'PK', true),
  ('c54ac8a3-340f-5a85-8c5a-249a5daaf152', '82302bba-6abf-5833-bad2-a1c2f8165d77', 0, 3, null, true),
  ('f55dd38f-2fa8-592a-bbbc-fa8120425fc9', '602e3d40-53e4-5148-bf72-1f8bd083e24f', 0, 12, 'OR', true),
  ('ad7d3af8-7815-55aa-8c5f-afa101506a2c', '28527716-8d81-554f-b091-503cb7e86c90', 0, 12, null, true),
  ('c00e47f0-5bb6-5545-9fe0-60138cf65a95', '2853745b-1e6b-53f1-9eb5-6c9345cc2c84', 0, 6, 'LV', true),
  ('beb4b652-6325-542e-b9e0-98e7c4f5bfa6', '2853745b-1e6b-53f1-9eb5-6c9345cc2c84', 1, 7, 'RD', true),
  ('f9dbd997-cf82-5e57-955d-7d9092ee0640', '81b6762e-c0e3-5057-a335-1395ead5a84e', 0, 12, 'YW', true),
  ('4f4e5089-ff2b-558e-a810-dd09b8b5e291', 'ae293045-6347-5a56-a0b6-6b82a1ddce67', 0, 7, 'PK', true),
  ('d7736ea3-76f3-51a3-a186-edb89e5fdbfe', 'ae293045-6347-5a56-a0b6-6b82a1ddce67', 1, 8, 'OR', true),
  ('6de878ef-02c3-54c2-af0c-91475c1fde09', '96d6b334-5a13-50ab-9946-d69d3b0537bf', 0, 6, 'LV', true),
  ('d980c71c-2d8b-54f4-af5d-ef3aa9e1e261', '92f94e85-0816-575e-9de7-a6c429acc890', 0, 12, 'Rojo', true),
  ('74fd7f65-863f-56f6-8d7e-ec4dcebe0e3e', '4beaeab9-62e6-5172-a4f0-9f368449b08d', 0, 3, 'YW', true),
  ('3550de25-4a11-5cbc-9dce-8d75de557da2', '43d9d60a-c351-5480-9f01-fe4336c319b7', 0, 12, 'DP', true),
  ('788a0975-f39e-5377-aba6-181689f57c38', '2f175ff8-350a-518f-a40f-0b582fdcfa94', 0, 3, null, true),
  ('038354ed-1a70-5ca5-8ffe-019f3b097526', '55d61f36-287f-5c0d-b526-51c63d0b35a7', 0, 5, 'DP', true),
  ('2068bfa4-acca-5a5c-880c-ba89dee836c6', '14e43ea7-1a1b-5c79-a930-5e688f6df49c', 0, 10, 'WH', true),
  ('98ed9143-0d9d-5db0-ab28-4599921c1103', '6a9151b3-b519-5144-b427-67d156e17efc', 0, 10, 'PK', true),
  ('b8d6795a-3f0a-5b9e-af43-96d4317f5e9b', 'bef0017d-1ccb-52fb-9c07-68ce78f9c9b3', 0, 3, 'DP', true),
  ('008d87cf-ec5b-5ddc-915b-cdeb7a90539e', 'bef0017d-1ccb-52fb-9c07-68ce78f9c9b3', 1, 3, 'YW', true),
  ('4c322a32-1326-5d0c-92a1-a1e1faa159a3', 'b88ec346-9582-5c43-b381-da9f25eabe3f', 0, 12, 'YW', true),
  ('6825a6e1-a6f0-5643-ba22-9a33a5cacc18', '72585c60-024e-54aa-bf0e-835d1af82bcb', 0, 12, 'Rojo', true),
  ('9987c4f8-f118-502a-b74b-c277f4fa4a7a', '1bdde5b6-dd0f-5873-b91b-6eda98b227c1', 0, 12, 'PK', true),
  ('0012befc-df0a-5969-ba61-ac4d46ac4c15', '7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 0, 10, 'Rojo', true),
  ('7978e97b-4d16-58ff-8a18-e69cb7539bea', '2e2744d2-5c7c-53af-b96d-61adf44b6a38', 0, 12, 'Jacaranda', true),
  ('1f12d563-8ba3-5ec2-ac3c-613143d7de86', 'ec9d04b1-fe64-5c11-a312-1e5890c9bb48', 0, 12, 'WH', true),
  ('4d201914-2f8d-500e-be0b-3508a63571a8', 'f0a63bed-051b-5de4-bd3c-78d33366a4c1', 0, 12, 'DP', true),
  ('7faa9bd7-5a52-53e3-96e2-33b88bafeae0', 'e1be0224-87bc-5f94-8f25-9dc43bc70e5a', 0, 6, 'PK', true),
  ('12f2c875-5dd1-5d0e-9d42-195c4d16f239', 'e1be0224-87bc-5f94-8f25-9dc43bc70e5a', 1, 6, 'Rojo', true),
  ('1fb97c1e-8d0e-57e9-a8b1-f461dd82dbf8', '530bb244-1782-5139-aeab-6a6b2b0a38ef', 0, 12, 'OR', true),
  ('ad8ba744-1fb4-550c-9ef2-45e8502668f2', '77a9f355-e23c-5253-a55a-f9d69707eef2', 0, 6, 'RD', true),
  ('275f974c-2b3a-5ef6-bc8b-346fe475712d', '77a9f355-e23c-5253-a55a-f9d69707eef2', 1, 6, 'WH', true),
  ('766e0a27-5fe2-5b4f-922c-b0e0b5cd6431', '2555654d-848a-52a6-88cd-ea7c68a88dbe', 0, 12, 'RD', true),
  ('be56ad66-bfb6-546f-b56e-a72cfc764c17', 'a387db3e-f87e-5a12-8c20-6655a57e2f0d', 0, 10, 'YW', true),
  ('071b971d-44e7-578b-ae51-6a72efce1aca', '67a7872e-61ac-5595-aa27-dddb62cfd278', 0, 12, 'RD', true),
  ('e65abb16-ece9-5330-a11d-b7272b97a465', 'd1223eaa-86cb-5b1c-bc77-9486cb224030', 0, 16, 'DP', true),
  ('f0465743-92ee-54cb-8941-aaec310b9eb7', '07fe6cd0-cffe-5b08-8fa6-bc5a0dd5cb4d', 0, 12, 'PC Marilyn', true),
  ('16f98336-c338-541c-a69c-1de205ec7209', '855764a1-1a83-5ecf-8899-5d54ab4bf941', 0, 7, 'RD', true),
  ('a2ba988c-fdb6-5932-b30c-d75ba8c97faa', '855764a1-1a83-5ecf-8899-5d54ab4bf941', 1, 6, 'WH', true),
  ('c267700d-8e9f-50df-9e7c-8edfed9cbd1b', '9315646a-d4f4-5b40-8ff3-3be27a4808f2', 0, 7, 'DP-LV', true),
  ('a5692be3-353a-5047-9c1d-1ba4d8d850de', '9315646a-d4f4-5b40-8ff3-3be27a4808f2', 1, 6, 'Marilyn', true),
  ('f970d564-cccc-56c2-81e4-5f857e7bb9cd', 'd3b7bc06-8973-5271-9b85-74bdcc52084b', 0, 7, 'Roja', true),
  ('732d2d7a-ea6c-58c7-828b-49fc2e1a5ada', 'd3b7bc06-8973-5271-9b85-74bdcc52084b', 1, 6, 'YW', true),
  ('75c0b277-7f15-521a-b2e2-d0b3923089e5', 'e9f022b5-bf27-5133-ae28-678b0dee3c0c', 0, 12, 'Rojo', true),
  ('4716e97e-07e3-52a1-9897-eda3d751fc76', '6c801ac2-bf47-5309-ae61-92dd742ced51', 0, 12, 'Marilyn', true),
  ('6514b66b-69f8-57f3-b9ed-3ebdf15392d3', '644c5051-fa43-5279-9790-1c75576bfe33', 0, 12, null, true),
  ('232f268f-0d0a-5fc7-b9e2-84f60de9ee73', '29c9357b-eaf1-53a4-adc2-78672874404c', 0, 10, 'OR', true),
  ('0f45a941-fb9d-5ca5-8647-f67955239c0e', 'f1905342-6aa0-51a1-88a0-794d187576f8', 0, 10, 'RLV', true)
on conflict (id) do nothing;

insert into ram_verde (id, receta_id, orden, catalogo_id, cantidad, cantidad_inferida, nombre_original, color, distancia, posicion, nota, activo)
select v.id::uuid, v.receta_id::uuid, v.orden, c.id, v.cantidad, v.inferida, v.original, v.color, v.distancia, v.posicion, v.nota, v.activo from (values
  ('e8316fa4-e49c-577e-b918-842d540d60ec', 'fd9dbfd9-3140-5240-88c2-421f7845fb82', 0, 'Clavel', 4, false, 'clavel', null, '2-1-1-1', null, null, true),
  ('c0f75738-e076-59c9-baed-0bc1a9f9edc1', 'fd9dbfd9-3140-5240-88c2-421f7845fb82', 1, 'Minicavel', 4, false, 'minicavel', null, null, 'encima', null, true),
  ('0fce0fb7-68c4-5961-a871-dd1d6633f689', 'b9d991d1-5826-5541-9b15-5005d87b9c85', 0, 'Astromelia', 5, false, 'astromelia', null, null, 'encima, esparcido', null, true),
  ('9f4f71b4-39fb-506c-8281-5aa70de52598', 'b9d991d1-5826-5541-9b15-5005d87b9c85', 1, 'Minicavel', 4, false, 'minicavel', null, '2-1-1', null, null, true),
  ('115d031c-de25-56c2-b371-3bc44436704e', '0d70880f-303a-50d5-9ada-ca614cfa0942', 0, 'Clavel', 4, false, 'clavel', null, '4-2-2-2', null, null, true),
  ('cde9f3b1-146b-5f82-8a34-2bee45c0bc57', '0d70880f-303a-50d5-9ada-ca614cfa0942', 1, 'Verónica', 2, false, 'veronica', null, null, 'encima', null, true),
  ('df90488f-399f-5d5d-b325-f2a008873e84', '0d70880f-303a-50d5-9ada-ca614cfa0942', 2, 'Brillantina', 2, false, 'brillantina', null, '5-4', null, null, true),
  ('aec6030a-f031-5ea7-94c0-72717140d327', '0d70880f-303a-50d5-9ada-ca614cfa0942', 3, 'Gypso', 1, false, 'gypso', null, null, null, null, true),
  ('682ac387-00b2-5e8c-b394-36ac5e2e7ecc', 'b15d45fe-4ea7-5165-9ebb-630946a8471b', 0, 'Pino', 3, false, 'pino', null, null, null, 'escalonado', true),
  ('9a9ca8ff-07df-56bf-8b22-3da217e514f5', 'b15d45fe-4ea7-5165-9ebb-630946a8471b', 1, 'Helecho', 2, false, 'helecho', null, null, null, 'encapuchado', true),
  ('ebc60c0e-f932-596b-bd3f-383051e0b550', 'b15d45fe-4ea7-5165-9ebb-630946a8471b', 2, 'Hypericum', 1, false, 'hypericum', null, null, null, null, true),
  ('cb95d54b-17c0-51d1-a3f1-97cc6b9a2de9', '83888d54-6417-52db-bc78-f701400520b0', 0, 'Limonium', 1, false, 'limonium', null, null, null, null, true),
  ('8aeaac8e-2a7c-51b3-8e72-b1fa9ac3796f', '83888d54-6417-52db-bc78-f701400520b0', 1, 'Stock', 2, false, 'stock', null, null, null, '2 rosas', true),
  ('fefe681e-5b8c-5391-a6af-b98efefe97c6', '83888d54-6417-52db-bc78-f701400520b0', 2, 'Minicavel', 2, false, 'minicavel', null, null, 'encima', null, true),
  ('6a0f4955-eb5f-5a46-b824-ecbbbbfa4e59', '83888d54-6417-52db-bc78-f701400520b0', 3, 'Brillantina', 2, false, 'brillantina', null, '4-4', null, 'después de las 2 rosas', true),
  ('830916b0-9d55-5865-8f5f-dbf3412b8507', '168a83b7-dc1b-5b5f-a0ee-9752e58c6adc', 0, 'Astromelia', 5, false, 'astromelia', null, '1-1-1', null, null, true),
  ('4ec98512-1136-5f6a-baa8-ad18a64cd18d', '7d44ab31-029b-5a55-b26e-5115a402876c', 0, 'Lirio', 1, false, 'lirio', 'YW', '1-2', null, null, true),
  ('991143db-116f-5dc2-bae2-401c7a7e9894', '7d44ab31-029b-5a55-b26e-5115a402876c', 1, 'Pompon', 2, false, 'pompon', 'YW', '4-4', null, null, true),
  ('463cfcf7-26df-5290-be11-37c4ba3659d8', '7d44ab31-029b-5a55-b26e-5115a402876c', 2, 'Minicavel', 2, false, 'minicavel', null, '6-7 y 10-11', null, null, true),
  ('62a39c69-5f87-5a3b-a43c-a7841780565c', '89a71d31-5923-53cb-a5ba-1c8caa479b7b', 0, 'Lirio', 3, false, 'lirio', null, '2-1-1', null, null, true),
  ('4fb1b3c1-ca35-5e4b-a195-0e072a387c6b', '1e97ee68-702d-5d90-92ee-cc4f784c898f', 0, 'Pino', 2, false, 'pino', null, null, 'cama en la 4ª', null, true),
  ('1f454d94-d26e-5612-a35f-b74a4297af8d', '1e97ee68-702d-5d90-92ee-cc4f784c898f', 1, 'Minicavel', 2, false, 'minicavel', null, '4-4', null, null, true),
  ('2f9141cb-8768-51d3-be49-2b738471ec1f', '1e97ee68-702d-5d90-92ee-cc4f784c898f', 2, 'Stock', 2, false, 'stock', 'WH', '6 y 7', null, null, true),
  ('7cbb6114-19c2-5915-8a02-79cc9b31894f', '1e97ee68-702d-5d90-92ee-cc4f784c898f', 3, 'Gypso', 1, false, 'gypso', null, null, 'encima', null, true),
  ('c8e71768-c752-5c68-9bb1-6156db5025de', '54aa3d37-157e-5352-8168-87ac16753adb', 0, 'Minicavel', 4, false, 'minicavel', null, '2-1-1', null, null, true),
  ('eb36cefb-ddfe-50c4-a1ea-444c1684ad83', 'f1a119e0-7827-51ae-bb76-75c9f643eb58', 0, 'Helecho', 2, false, 'helecho', null, null, null, null, true),
  ('a1ae8d2a-a3ca-5feb-a108-9695bb272efc', 'f1a119e0-7827-51ae-bb76-75c9f643eb58', 1, 'Minicavel', 3, false, 'minicavel', 'RO', '2 y 3 cada 2', null, null, true),
  ('0320e037-7a6f-5f43-a2c6-6a229f84a48c', 'f1a119e0-7827-51ae-bb76-75c9f643eb58', 2, 'Clavel', 3, false, 'clavel', 'RO', '3 y 4 cada 2', null, 'termina', true),
  ('b65b4980-e83d-53cd-917a-58ef058bfc06', 'f1a119e0-7827-51ae-bb76-75c9f643eb58', 3, 'Lirio asiático', 3, false, 'lirio asiatico', null, '1y2 · 4y5 · 6y7', null, null, true),
  ('81efa6c8-020b-5cf0-8560-bc3eff7f44c0', 'f1a119e0-7827-51ae-bb76-75c9f643eb58', 4, 'Hypericum', 5, false, 'hypericum', null, null, 'encima', null, true),
  ('87acaa63-9540-5d32-b5d2-b7bea4d02eb6', 'f1a119e0-7827-51ae-bb76-75c9f643eb58', 5, 'Pino', 2, false, 'pino', null, null, 'cama en la 3ª, intercalado', null, true),
  ('3609a60f-5d70-5a0d-8b8f-e1a649e8e716', '286f48fb-e1a5-54d5-8bcb-a5df4186b1b8', 0, 'Helecho', 2, false, 'helecho', null, null, null, null, true),
  ('07a6074b-cde3-5265-b04e-034101c8cef9', '286f48fb-e1a5-54d5-8bcb-a5df4186b1b8', 1, 'Pino', 2, false, 'pino', null, null, null, null, true),
  ('c396435a-9c70-5c1b-979b-3bc97d1a4d39', '286f48fb-e1a5-54d5-8bcb-a5df4186b1b8', 2, 'Cremón', 4, false, 'cremon', null, '2-1-1', null, null, true),
  ('7c2d0164-f241-5f8a-93aa-67218ad49b48', '286f48fb-e1a5-54d5-8bcb-a5df4186b1b8', 3, 'Astromelia', 5, false, 'astromelia', null, null, 'encima', null, true),
  ('16569dc7-b771-5f42-ad10-d5a1a7936beb', '286f48fb-e1a5-54d5-8bcb-a5df4186b1b8', 4, 'Sinesis', 2, false, 'sinesis', null, null, 'encima', null, true),
  ('657a0011-6901-5737-8bbe-4182b0fbb89b', 'f8e62a45-a6c0-5433-9635-d43f670b0867', 0, 'Eucalipto baby', 2, false, 'eucalipto baby', null, '4-4', null, null, true),
  ('d2df30db-c950-5adf-bf6d-0cb1ee0a7ebc', 'f8e62a45-a6c0-5433-9635-d43f670b0867', 1, 'Limonium', 1, false, 'limonium', 'BL', null, 'encima de las primeras', null, true),
  ('6a585d11-510e-573e-aa73-affee84bf8dd', 'f8e62a45-a6c0-5433-9635-d43f670b0867', 2, 'Astromelia', 2, false, 'astromelia', null, null, 'encima', null, true),
  ('c57a033f-f76b-5952-a18b-f9a8973a6155', 'f8e62a45-a6c0-5433-9635-d43f670b0867', 3, 'Stock', 2, false, 'stock', 'YW', null, null, '2 rosas después del eucalipto baby', true),
  ('3cb83963-cfc4-5b03-8df6-ecbedcd1ff55', '92da3172-4ec1-57c7-91ed-c0416883f338', 0, 'Stock', 6, false, 'stock', 'YW', '1 y 2 cada 2', null, null, true),
  ('b79308c4-d742-5377-b309-84e64c27de1f', '92da3172-4ec1-57c7-91ed-c0416883f338', 1, 'Pino', 4, false, 'pino', null, null, 'cama en la 4ª', null, true),
  ('7ebf035d-462e-5a4b-952f-d7f391710957', '92da3172-4ec1-57c7-91ed-c0416883f338', 2, 'Eucalipto baby', 6, false, 'eucalipto baby', null, '2-2-2', null, 'termina', true),
  ('8df7b342-c3a5-55d7-9870-0bd9c5d4e63c', '92da3172-4ec1-57c7-91ed-c0416883f338', 3, 'Limonium', 5, false, 'limonium', 'BL', null, 'encima, esparcido', null, true),
  ('104fbb4b-ce51-50b7-a3cb-f439f2d48641', '2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 0, 'Minicavel', 3, false, 'minicavel', null, null, null, null, true),
  ('f165f1bd-4025-5ca2-92f9-a7368706cbf6', '2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 1, 'Clavel', 3, false, 'clavel', null, null, 'intercalado con la mini', null, true),
  ('35443e7d-e983-574c-a606-0f2929e4e45b', '2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 2, 'Helecho', 2, false, 'helecho', null, null, null, null, true),
  ('12652aff-85a2-5986-884d-ddc40f401200', '2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 3, 'Lirio', 2, false, 'lirio', null, '1y2 · 4y5', null, null, true),
  ('b97ab925-3fc1-5d84-bb78-e6c631fda246', '2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 4, 'Hypericum', 3, false, 'hypericum', null, null, null, null, true),
  ('58fb6dcb-5b1e-52ad-a6c4-35ca55389b97', '2fa57bb0-6e63-5223-95ed-f4ab20d99b88', 5, 'Pino', 2, false, 'pino', null, null, 'intercalado en la 3ª/4ª, después del helecho', null, true),
  ('8fe2ce9d-07e2-5531-b164-00b19b48108a', '04da5e5d-2012-55eb-8332-e4fb84a79344', 0, 'Helecho', 2, false, 'helecho', null, null, 'intercalado', null, true),
  ('47b91bb6-5921-5504-98e7-a4408d80f4d4', '04da5e5d-2012-55eb-8332-e4fb84a79344', 1, 'Pino', 2, false, 'pino', null, null, '3ª', null, true),
  ('8272ffad-8297-5a42-b9e2-fb9fa2165ca4', '04da5e5d-2012-55eb-8332-e4fb84a79344', 2, 'Cremón', 4, false, 'cremon', null, '3 y 4 cada 2', null, null, true),
  ('6542fe72-13d5-5d58-b753-824fa4c82554', '04da5e5d-2012-55eb-8332-e4fb84a79344', 3, 'Astromelia', 6, false, 'astromelia', null, null, 'encima', null, true),
  ('e47b7f78-e27f-5494-bc05-278d2e9d1da0', '04da5e5d-2012-55eb-8332-e4fb84a79344', 4, 'Sinesis', 2, false, 'sinesis', null, null, 'encima', 'teñido', true),
  ('186bb8e6-174a-5d9c-a6a3-0b4c9f9a8eba', '0ef10de7-e795-5a16-95ee-bdfdd8efd145', 0, 'Ruscus', 2, false, 'ruscus', null, '7-5', null, null, true),
  ('da7afa0d-7ec9-5034-9439-cb9c793fd489', '927a4a2f-3d6e-5180-879f-f246489191e6', 0, 'Minicavel', 3, false, 'minicavel', null, '3-2-4', null, null, true),
  ('befcd899-0db1-5439-8eca-4f4277e945fb', '927a4a2f-3d6e-5180-879f-f246489191e6', 1, 'Eucalipto + sinesis', 3, false, 'eucalipto sinesis', null, '4-4', null, null, true),
  ('627b96c0-1705-5a51-8173-ccb2eef9957b', '927a4a2f-3d6e-5180-879f-f246489191e6', 2, 'Solidago', 1, false, 'solidago', null, null, null, null, true),
  ('1d5d4142-605f-5ef5-8864-82f20a44b7e3', '927a4a2f-3d6e-5180-879f-f246489191e6', 3, 'Pompon', 4, false, 'pompon', null, '4-2-3', null, null, true),
  ('d58fbb26-8c13-5c79-ae31-3ba14c3bbae2', '691777aa-2a59-592c-9a8b-186f9a63e8d9', 0, 'Pompon daisy', 2, false, 'pompon daisy', null, '5y6 · 10y11', null, null, true),
  ('1bfcad3b-9011-556e-b202-b17479f2d646', '691777aa-2a59-592c-9a8b-186f9a63e8d9', 1, 'Pompon cushion', 2, false, 'cushion daisy', null, '6y7 · 10y12', null, null, true),
  ('32bc4f73-e7d8-5ada-84f6-0e70f1ea3a4e', '691777aa-2a59-592c-9a8b-186f9a63e8d9', 2, 'Minicavel o spark', 2, false, 'minicavel o spark', null, '7y8 · 10y11', null, null, true),
  ('90c7a7cb-4b6a-594a-b89a-2afeb2a11548', '691777aa-2a59-592c-9a8b-186f9a63e8d9', 3, 'Astromelia o leucadendro', 2, false, 'astromelia o leucadendro', null, '4-4', null, null, true),
  ('6fc4944d-3957-5659-9ba8-1a6ef37f5a81', '691777aa-2a59-592c-9a8b-186f9a63e8d9', 4, 'Palma o brillantina', 2, false, 'palmas o brillantina', null, '4-4', null, null, true),
  ('0d9a33e8-37a2-5970-b5f4-263ebb671959', '691777aa-2a59-592c-9a8b-186f9a63e8d9', 5, 'Limpidium o sinesis', 1, false, 'limpidium o sinesis', null, null, 'esparcido', null, true),
  ('06e864a9-bedf-5f9f-a3cc-26f58d9abe1e', 'b0e14e84-0aea-5b4d-8a53-7c31fdc8dc84', 0, 'Lirope', 1, false, 'lirope', null, null, 'encima', null, true),
  ('b2ee30bd-7b43-5856-9ed9-636854211fa5', 'b0e14e84-0aea-5b4d-8a53-7c31fdc8dc84', 1, 'Micropompon', 3, false, 'micropompon', null, null, 'encima', null, true),
  ('af48b28a-5a25-5514-991d-00e7dbbc0555', 'b0e14e84-0aea-5b4d-8a53-7c31fdc8dc84', 2, 'Eucalipto', 2, false, 'eucalipto', null, null, 'encima', null, true),
  ('3c4da6e2-a994-5ca1-9338-8285c9b44854', '2fb48ba8-5006-57ff-a556-cdd7c6d4644b', 0, 'Astromelia', 5, false, 'astromelia', null, null, 'encima', null, true),
  ('d578b76f-ee15-5d0b-9f5e-d691082c576b', '2fb48ba8-5006-57ff-a556-cdd7c6d4644b', 1, 'Spark', 4, false, 'spark', null, '2-1-1', null, null, true),
  ('e060ed4e-97d4-5b98-b0bd-4213215bdc6a', '015644f0-0143-57ca-9e7e-1313e72836f7', 0, 'Pompon daisy', 4, false, 'daisy', null, '4-2-2-2', null, null, true),
  ('8f0bbbd4-fd48-5673-b911-a38d84413ded', '015644f0-0143-57ca-9e7e-1313e72836f7', 1, 'Solidago', 2, false, 'solidago', null, '5-4', null, null, true),
  ('f44ec4aa-322d-579c-a12a-28ca7fa1fc90', '015644f0-0143-57ca-9e7e-1313e72836f7', 2, 'Matsumoto', 2, false, 'matsumoto', null, null, 'encima, esparcido', null, true),
  ('03e4d947-c536-5164-8abc-2c1e678f5fe0', '015644f0-0143-57ca-9e7e-1313e72836f7', 3, 'Leucadendro', 2, false, 'leucadendro', null, '4-4', null, null, true),
  ('414ff893-66ed-5ba8-a971-0b41def5ba55', 'd5df569e-a48a-534e-8cef-38583bee91f8', 0, 'Brillantina', 3, false, 'brillantina', null, '3-3-3', 'encima', null, true),
  ('057036a1-f7b9-5b3e-9c4c-c490fa443acc', 'd5df569e-a48a-534e-8cef-38583bee91f8', 1, 'Stock', 2, false, 'stock', null, '4-5 · 9y10', 'encima', null, true),
  ('5fbe5477-6520-5079-ad92-960de02a410e', 'd5df569e-a48a-534e-8cef-38583bee91f8', 2, 'Statice', 1, false, 'statice', null, '6y7', 'encima', null, true),
  ('f6e8712c-adca-52c2-ac4f-de4b69924520', 'd5df569e-a48a-534e-8cef-38583bee91f8', 3, 'Pompon', 3, false, 'pompon', null, null, 'encima', null, true),
  ('b401ddd7-1df2-53e0-b439-5ec9064d903c', 'd5df569e-a48a-534e-8cef-38583bee91f8', 4, 'Palma', 2, false, 'palmas', null, null, '3ª, encima', null, true),
  ('d3728167-8fd3-511a-9c32-fbab85a3b01e', '093c4e75-3b7f-5a62-a8c0-5fb134a7d79d', 0, 'Trifer', 1, false, 'trifer', null, null, 'encima de 2 rosas', null, true),
  ('8da1d219-0a25-514d-bbef-01c45f8e94a6', '093c4e75-3b7f-5a62-a8c0-5fb134a7d79d', 1, 'Ruscus', 1, false, 'ruscus', null, null, 'encima de la 1 y 2', null, true),
  ('104e8c2f-59b2-54f5-bca5-9dd40f8e19b0', '093c4e75-3b7f-5a62-a8c0-5fb134a7d79d', 2, 'Eucalipto baby', 1, false, 'eucalipto baby', null, null, 'al final', null, true),
  ('f78e6708-a2b3-5197-b0d9-4a0822b6d672', '093c4e75-3b7f-5a62-a8c0-5fb134a7d79d', 3, 'Pompon confetti', 3, false, 'confetti', null, null, 'cama', null, true),
  ('cc71be21-62dc-59a7-986b-f4bf476e7f71', 'b338f156-152d-5dd1-8d1e-08b06404fd65', 0, 'Limpidium', 1, false, 'limpidium', null, null, 'esparcido', null, true),
  ('1cf7d8b2-15cb-5e9f-a990-6c77e69ff6b5', 'b338f156-152d-5dd1-8d1e-08b06404fd65', 1, 'Eucalipto', 2, false, 'eucalipto', null, '1y2', 'entre la forma del eucalipto', null, true),
  ('56ce89cd-969d-5c63-9044-9d4374d8f7c1', 'b338f156-152d-5dd1-8d1e-08b06404fd65', 2, 'Minicavel', 3, false, 'minicavel', null, null, 'cama', null, true),
  ('b0f20cd2-e3b8-5047-88b4-df80814abf20', '1ffbf239-ac2e-51ea-859b-6a9b5037db65', 0, 'Pompon daisy', 4, false, 'pompon daisy', null, '4y5 cada 2', null, null, true),
  ('896b0115-b4eb-593c-89f7-0d00bb10a87b', '1ffbf239-ac2e-51ea-859b-6a9b5037db65', 1, 'Pompon novedad', 2, false, 'pompon NV', null, '5y6 · 9y10', null, null, true),
  ('b76d9b5e-0f2c-5c5d-98e1-8510813d87e3', '1ffbf239-ac2e-51ea-859b-6a9b5037db65', 2, 'Hypericum', 2, false, 'hypericum', 'RO', null, 'encima, 7y8', null, true),
  ('8846bcbe-2bab-5c0b-a104-88c0ecb6ccc6', '1ffbf239-ac2e-51ea-859b-6a9b5037db65', 3, 'Leucadendro', 2, false, 'leucadendro', null, null, 'entre la 4ª y 4', null, true),
  ('fd58c0d7-2f1a-592b-b213-a7cb3e3d2a80', '7caba059-0a90-5164-b01a-c05b74321103', 0, 'Pompon daisy o cushion', 3, false, 'pompon daisy o cushion', 'RO', '1-1-1', 'entre', null, true),
  ('f547bcf6-cb6b-52e0-93e4-fb18ecf928e2', '14ef1a19-9c7d-5b01-9464-7e22c73b02fc', 0, 'Ruscus', 1, false, 'ruscus', null, '1y2', null, null, true),
  ('6fc482e1-75f6-5147-ae5b-559e04d30ba6', '14ef1a19-9c7d-5b01-9464-7e22c73b02fc', 1, 'Astromelia', 3, false, 'astromelia', null, null, 'esparcido, a 1 cm de la cabeza de la flor', null, true),
  ('da886acd-4257-5777-b781-e55f9a1f892a', '72cde8a5-5ea6-593a-8f54-852062ef5c52', 0, 'Solidago', 2, false, 'solidago', 'YW', '4-4', 'encima', null, true),
  ('f9b6d5ea-9f80-5907-a01e-e837575ec774', '72cde8a5-5ea6-593a-8f54-852062ef5c52', 1, 'Pompon cushion', 3, false, 'pompon cushion', null, '5y6 · 3-3', null, null, true),
  ('a12eae0a-9d79-5483-b051-a0f3cc771428', '72cde8a5-5ea6-593a-8f54-852062ef5c52', 2, 'Minicavel', 3, false, 'minicavel', null, '4y5 · 3-3', null, null, true),
  ('e7fe0921-a6cf-597b-9e78-c0e7a2af48b7', '72cde8a5-5ea6-593a-8f54-852062ef5c52', 3, 'Micropompon', 4, false, 'micropompon', null, '3y4 · 3-3-3', null, null, true),
  ('60ffc303-8e64-5682-9fb3-d9333c048cc1', '4af154a6-7eb8-52f0-b217-614818e7bd47', 0, 'Limpidium', 4, false, 'limpidium', null, null, 'encima', 'teñido', true),
  ('de9ab65b-80ce-5bf2-bd8a-ff6ee6744a65', '4af154a6-7eb8-52f0-b217-614818e7bd47', 1, 'Solidago', 3, false, 'solidago', 'YW', '4-3-3', null, null, true),
  ('4875f083-3750-5aee-8ede-142dea8b7b37', '4af154a6-7eb8-52f0-b217-614818e7bd47', 2, 'Eucalipto baby', 2, false, 'eucalipto baby', null, '4-4', null, null, true),
  ('7da3edfd-0e1a-56fd-9c14-a1a0714fd841', 'b1685572-c736-5e94-8ee2-eb013284334d', 0, 'Pompon cushion', 2, false, 'cushion', null, '5-4', null, null, true),
  ('f6504c62-8a3e-580e-b959-e070088fb3da', 'b1685572-c736-5e94-8ee2-eb013284334d', 1, 'Cremón', 2, false, 'cremon', null, '7-4', null, 'dianthus', true),
  ('018c5f54-d1ac-52f0-8624-9d9ea3bcc28a', 'b1685572-c736-5e94-8ee2-eb013284334d', 2, 'Statice', 1, false, 'statice', null, '1y2', 'encima', null, true),
  ('5fe091b0-4b2a-572c-8521-6de3eaca023b', 'b1685572-c736-5e94-8ee2-eb013284334d', 3, 'Astromelia', 2, false, 'astromelia', null, null, null, null, true),
  ('f7e30a35-a7b5-58c1-a864-a2c1a48fdd41', 'c7b4acd8-359a-552c-b6b0-0e3d74e0ecc8', 0, 'Kala (?)', 1, false, 'kala', null, '1y2', null, 'nombre dudoso', true),
  ('3a5867ac-605b-52e0-88a8-b26451597d52', 'c7b4acd8-359a-552c-b6b0-0e3d74e0ecc8', 1, 'Astromelia', 2, false, 'astromelia', 'PP', null, 'espacios vacíos', null, true),
  ('e7d99d19-b75b-5d52-b713-88ccf664684a', 'c7b4acd8-359a-552c-b6b0-0e3d74e0ecc8', 2, 'Pompon', 3, false, 'pompon', null, '5-3-3', null, null, true),
  ('bf45b8ee-6b8e-5def-ad57-67ecb10f9497', 'd9160d71-5284-52b8-9165-18bfb957eeab', 0, 'Spark', 4, false, 'spark', 'VS', '2-1-1-1', null, null, true),
  ('d1c2ff06-42f3-553f-b6f1-1c72e64eaeac', '9fc2c7e8-9620-545d-8969-e4ab88830ab2', 0, 'Spark', 5, false, 'spark', 'NB', '1y2 · 3-2-2', null, null, true),
  ('6634cff5-7122-53d3-8a1e-002ff3e306ec', '9fc2c7e8-9620-545d-8969-e4ab88830ab2', 1, 'Astromelia', 4, false, 'astromelia', null, null, null, null, true),
  ('69fde4b1-0256-53a0-bd17-3209bf27633d', '9fc2c7e8-9620-545d-8969-e4ab88830ab2', 2, 'Green bell', 3, false, 'green bell', 'GR', '5y6 · 2-2', null, null, true),
  ('9f9f7ad4-56dd-5d52-8725-8a199bacdd76', '9fc2c7e8-9620-545d-8969-e4ab88830ab2', 3, 'Mirto', 2, false, 'mirto', null, '5y6 · 4', null, null, true),
  ('3fd88649-79af-5f40-989e-984cdb60f82b', '9fc2c7e8-9620-545d-8969-e4ab88830ab2', 4, 'Eucalipto silver', 2, false, 'eucalipto silver', null, null, 'cama en la 4ª', null, true),
  ('6a683719-d8c8-5bb8-a402-cf31ff68c33a', '049c8fb2-1ac4-508b-8571-e91e709759c1', 0, 'Spark', 2, false, 'spark', 'NV', '4-4', null, null, true),
  ('de6dfecd-b7af-577c-81ac-96a0ea1278a4', '049c8fb2-1ac4-508b-8571-e91e709759c1', 1, 'Pompon confetti', 2, false, 'confetti', 'YW', '6 · 10y11', null, null, true),
  ('f052b4fb-b977-5b5f-9221-2ca38c94f6f5', '049c8fb2-1ac4-508b-8571-e91e709759c1', 2, 'Lirio', 1, false, 'lirio', null, '1y2', null, null, true),
  ('2c088ac7-6c04-5cd8-a98b-5bfbaf209715', 'ae2b44b8-bafc-5c79-8f43-149b1ea01cc8', 0, 'Brillantina', 1, false, 'brillantina', null, '1y2', 'primera', null, true),
  ('5872c5f6-4bbd-56ce-a62e-5cb148b6eb05', 'ae2b44b8-bafc-5c79-8f43-149b1ea01cc8', 1, 'Lirio', 1, false, 'lirio', null, '1y2', null, null, true),
  ('acacdc7c-6d76-577c-b9cb-03904a079ec3', 'ae2b44b8-bafc-5c79-8f43-149b1ea01cc8', 2, 'Minicavel', 3, false, 'minicavel', null, '2-1-1', null, null, true),
  ('da83438a-e69f-54ef-b93d-7e9f4f213c04', 'eb5efe28-9f3b-5a31-a9eb-34a0da0c4414', 0, 'Helecho', 1, false, 'helecho', '6FLL', '7y8', 'cama', null, true),
  ('69db4196-4133-59d0-8339-fa2769d3dfa0', 'eb5efe28-9f3b-5a31-a9eb-34a0da0c4414', 1, 'Gypso', 1, false, 'gypso', '6YWH', null, 'esparcido en las cuatro rosas, 1 cm', null, true),
  ('73432df7-c51c-5f2f-b8f0-7fe0f8c1b146', '79bd7126-3cd6-5d14-b0ca-45b9af926813', 0, 'Lirope', 1, false, 'lirope', null, null, null, null, true),
  ('911dea0c-e0fb-5b25-b458-fa7ff846155a', '38dc56f0-ef41-5c5c-8756-f52811975fb5', 0, 'Spark', 3, false, 'spark', null, '1y2 cada 2 rosas', null, null, true),
  ('4a32ed73-0808-5066-943b-771f11253a92', '6088deb2-3a67-50e5-9f30-cd4cc08e604c', 0, 'Spark', 2, false, 'spark', null, '4-4', null, null, true),
  ('2bdf5e51-46b6-5f34-9642-4beff2e8b600', '6088deb2-3a67-50e5-9f30-cd4cc08e604c', 1, 'Micropompon', 2, false, 'micropompon', null, '6y7 · 10y11', null, null, true),
  ('6463f261-8ee7-5f7f-9f08-50451283d26f', '6088deb2-3a67-50e5-9f30-cd4cc08e604c', 2, 'Lirio', 1, false, 'lirio', null, null, null, null, true),
  ('b0d14204-6920-5094-bd4f-29569dd9d194', 'ac03b974-a507-5133-8fe4-6013bbee8abb', 0, 'Ruscus', 1, false, 'ruscus', null, '1y2', null, null, true),
  ('145c1ac7-0af4-5ed8-a9ca-7e382240c92d', 'ac03b974-a507-5133-8fe4-6013bbee8abb', 1, 'Gypso', 1, false, 'gypso', null, null, 'esparcido', null, true),
  ('fda1e252-5d65-5ff0-bdd3-307a4c6d3ec7', 'ab9c5fb0-112b-5092-9c46-29dfe450fe5b', 0, 'Clavel', 3, false, 'clavel', null, '2-1-1', null, null, true),
  ('e7d8e47c-beff-5472-bd17-0ae935ad3d48', 'ab9c5fb0-112b-5092-9c46-29dfe450fe5b', 1, 'Ruscus', 1, false, 'ruscus', null, '1y2', null, null, true),
  ('fc01ffd0-1fa5-5c05-88b5-3d54f5f15e6e', '37bf5d09-b423-5185-8200-632acf22ce77', 0, 'Pompon', 2, true, 'pompon', null, '4-4', null, null, true),
  ('a704e719-7951-58bf-a2d2-cf712a3bfb16', '37bf5d09-b423-5185-8200-632acf22ce77', 1, 'Astromelia', 2, true, 'astromelia', null, null, 'después de cada pompon', null, true),
  ('adbe0baa-ced2-5780-960c-3c428e2df40f', '37bf5d09-b423-5185-8200-632acf22ce77', 2, 'Lirio', 1, false, 'lirio', null, '1y2', null, null, true),
  ('bb91b66f-18a0-58b4-bbbe-af268503ec5f', '744a46aa-f806-5ec6-9108-2d6a172f389b', 0, 'Solidago', 2, false, 'solidago', 'YW', null, 'encima de la 4ª rosa', null, true),
  ('a96c0077-4659-5347-b03c-d72d373f1c78', '744a46aa-f806-5ec6-9108-2d6a172f389b', 1, 'Pompon cushion', 3, false, 'pompon cushion', null, '5y6 cada 3', null, null, true),
  ('f4d0cc16-3401-5ef4-9a73-f3c222fc5d9e', '744a46aa-f806-5ec6-9108-2d6a172f389b', 2, 'Minicavel', 3, false, 'minicavel', 'NV', '4y5 cada 3', null, null, true),
  ('0f65e969-9656-571a-88a1-5d033462aa49', '744a46aa-f806-5ec6-9108-2d6a172f389b', 3, 'Micropompon', 4, false, 'micropompon', null, '3y4 cada 3', null, null, true),
  ('a061e5f3-3993-531e-8378-f3f4466aa73b', '86f08a99-dceb-5f47-b75e-3306a4efc69c', 0, 'Lirio', 1, false, 'lirio', null, '1y2', null, null, true),
  ('73bcd58d-d2cb-5b25-a2c8-7c726cf00d0d', '86f08a99-dceb-5f47-b75e-3306a4efc69c', 1, 'Pompon cushion', 3, false, 'pompon cushion', null, '4-3-3', null, null, true),
  ('45631a8f-65fe-560a-b48b-6185192dfc26', '86f08a99-dceb-5f47-b75e-3306a4efc69c', 2, 'Astromelia', 2, false, 'astromelia', null, '5y6', '1 cm abajo de la flor', null, true),
  ('8c73d7dc-6be0-579b-9b21-2811306df267', 'f1b97266-eef8-57ad-ab37-e13e09fbc47c', 0, 'Dianthus', 1, false, 'dianthus', null, null, null, null, true),
  ('7194c99c-49d4-57f2-909a-f5565bd498c4', 'f1b97266-eef8-57ad-ab37-e13e09fbc47c', 1, 'Astromelia', 2, false, 'astromelia', null, null, 'en medio del pompon', null, true),
  ('18211597-667d-5827-bcfc-d5e869179cd0', 'f1b97266-eef8-57ad-ab37-e13e09fbc47c', 2, 'Micropompon', 2, false, 'micropompon', 'YW', '5-4', null, null, true),
  ('e3b71083-d506-5081-bdf4-f95bc356f102', 'f1b97266-eef8-57ad-ab37-e13e09fbc47c', 3, 'Solidago', 1, false, 'solidago', null, '1y2', null, null, true),
  ('33be028f-e4d1-5957-b300-7b33519a23f8', '15754b9d-dade-5d1c-b90a-791e6e3e6a75', 0, 'Stock', 3, false, 'stock', 'DP-PU', '2-1-1', null, '3 cm', true),
  ('454240c4-0267-59f5-8b05-dc4d75f2ff59', '15754b9d-dade-5d1c-b90a-791e6e3e6a75', 1, 'Sinesis', 1, false, 'sinesis', 'TP', null, 'encima, esparcido 1 cm sobre las rosas', null, true),
  ('7be78e54-3c34-502a-b567-952dee7af824', 'c7918b50-dc6d-57ae-90e6-4e75ccfb12bf', 0, 'Spark', 5, false, 'spark', 'NB', '1y2 cada 2 después de la 3ª', null, null, true),
  ('211b068b-3871-5185-bd55-f1aec02908d9', 'c7918b50-dc6d-57ae-90e6-4e75ccfb12bf', 1, 'Astromelia', 4, false, 'astromelia', 'RO', null, null, null, true),
  ('3c26ce9a-1a76-5bfe-82fd-9920eb79587d', 'c7918b50-dc6d-57ae-90e6-4e75ccfb12bf', 2, 'Green bell', 3, false, 'green bell', 'GR', '5y6 · 2-2', null, null, true),
  ('e63ae958-a176-5667-8c5f-c5fda7c62ef5', 'c7918b50-dc6d-57ae-90e6-4e75ccfb12bf', 3, 'Mirto', 2, false, 'mirto', null, '5-4', 'entre', null, true),
  ('de247c64-6bfb-51d3-b2db-8061c0fc61d3', 'c7918b50-dc6d-57ae-90e6-4e75ccfb12bf', 4, 'Eucalipto silver', 2, false, 'eucalipto silver', null, null, 'cama', null, true),
  ('53ce9f6d-d311-54d8-b4c0-3008111ac6b4', '4bb021c1-3781-5f1c-b457-f26b7712744e', 0, 'Helecho', 1, false, 'helecho', null, '7y8', 'cama', null, true),
  ('32324005-0083-535d-8cea-ca7ef5800bb3', '4bb021c1-3781-5f1c-b457-f26b7712744e', 1, 'Gypso', 1, false, 'gypso', null, null, null, null, true),
  ('6896a3fd-a341-5590-909d-7ba41aee1a8e', '82302bba-6abf-5833-bad2-a1c2f8165d77', 0, 'Astromelia', 3, false, 'astromelia', null, '1y2', 'entre', null, true),
  ('47e980a5-41c0-586c-a2ff-eb6e4d316c2f', '82302bba-6abf-5833-bad2-a1c2f8165d77', 1, 'Ruscus', 1, false, 'ruscus', null, '1y2', 'debajo de la astromelia', null, true),
  ('74cbccfe-c48e-5605-b5a9-adb96e626451', '602e3d40-53e4-5148-bf72-1f8bd083e24f', 0, 'Dianthus', 3, false, 'dianthus', 'PK/DP', '4-3-3', null, null, true),
  ('2791f057-8632-538d-bb95-77c3c37cf121', '602e3d40-53e4-5148-bf72-1f8bd083e24f', 1, 'Helecho', 2, false, 'helecho', null, null, 'cama', null, true),
  ('26f2b567-1ec1-5c2e-b993-069769254f86', '602e3d40-53e4-5148-bf72-1f8bd083e24f', 2, 'Statice', 4, false, 'statice', null, null, 'esparcido', null, true),
  ('8b604ac2-96f5-5dbb-9455-fc18b1138326', '28527716-8d81-554f-b091-503cb7e86c90', 0, 'Minicavel', 4, false, 'minicavel', null, '4-3-3-3', null, null, true),
  ('ad72dc49-f713-531d-a82e-879035b1f35d', '28527716-8d81-554f-b091-503cb7e86c90', 1, 'Astromelia', 3, false, 'astromelia', null, '5y6 · 3-3', null, null, true),
  ('e76632b0-0cea-5dc2-991f-c618ee824fad', '28527716-8d81-554f-b091-503cb7e86c90', 2, 'Gypso', 1, false, 'gypso', null, null, 'entre, encima 1 cm de la rosa', null, true),
  ('4b1ec920-ad62-530f-bc62-a7e5c197c6d3', '2853745b-1e6b-53f1-9eb5-6c9345cc2c84', 0, 'Pompon', 3, false, 'pompon', null, '4-3-3', 'entre', null, true),
  ('943c9c34-1ca8-5fb9-9dbb-12fb2f085502', '2853745b-1e6b-53f1-9eb5-6c9345cc2c84', 1, 'Astromelia', 2, false, 'astromelia', null, '5y6 · 9y10', null, null, true),
  ('df8ce420-dca5-5133-919b-b6f90a21a94f', '2853745b-1e6b-53f1-9eb5-6c9345cc2c84', 2, 'Girasol', 1, false, 'girasol', null, '1y2', null, null, true),
  ('ed2d8412-929f-58cf-be53-5fffe135e468', '81b6762e-c0e3-5057-a335-1395ead5a84e', 0, 'Lirio asiático', 1, false, 'lirio asiatico', null, '1y2', null, null, true),
  ('5f5eebbc-0e3b-51e1-95c7-39be15827c19', '81b6762e-c0e3-5057-a335-1395ead5a84e', 1, 'Girasol', 2, false, 'girasol', null, '4-4', 'encima del eucalipto', null, true),
  ('51413608-f98d-5a21-9552-49bd53fadd30', '81b6762e-c0e3-5057-a335-1395ead5a84e', 2, 'Snapdragon', 3, false, 'snap', null, '3-3-3', 'encima del eucalipto', null, true),
  ('0a6e9bd0-734e-529b-a04c-a0bd7f0cfb6e', '81b6762e-c0e3-5057-a335-1395ead5a84e', 3, 'Spark', 3, false, 'spark', null, '3-3-3', null, null, true),
  ('b37e42b4-bcc5-564c-9446-417143cb3b82', '81b6762e-c0e3-5057-a335-1395ead5a84e', 4, 'Solidago', 2, false, 'solidago', null, null, '1 antes de cada girasol', null, true),
  ('b766ff98-e95c-5e50-b465-31858d6fa483', '81b6762e-c0e3-5057-a335-1395ead5a84e', 5, 'Eucalipto baby', 3, false, 'eucalipto baby', null, '4-4-3', null, null, true),
  ('aaa8652a-b06e-5b6f-875c-a5b425261545', 'e1dcb10d-75b4-517d-a640-6b388b6b22d1', 0, 'Hypericum', 3, false, 'hypericum', null, '4-3-3', null, null, true),
  ('2111ef07-e5af-5866-9c19-4e84f8c7f33f', 'ae293045-6347-5a56-a0b6-6b82a1ddce67', 0, 'Helecho', 2, false, 'helecho', null, '7-5', 'cama', null, true),
  ('b3604734-50cc-58d4-ad14-697944ec699f', '96d6b334-5a13-50ab-9946-d69d3b0537bf', 0, 'Spark', 4, false, 'spark', null, '2-1-1', 'entre', null, true),
  ('48020824-12f8-5a7e-8c2d-70b322fcd728', '92f94e85-0816-575e-9de7-a6c429acc890', 0, 'Gypso', 4, false, 'gypso', null, null, 'esparcido', null, true),
  ('2b381e07-512a-533e-9f3e-25cbc0d232f3', '92f94e85-0816-575e-9de7-a6c429acc890', 1, 'Helecho', 1, false, 'helecho', null, '7y8', 'cama', null, true),
  ('3c3cba6b-9ef4-5ed0-9b33-39b68a7ddd8d', '4beaeab9-62e6-5172-a4f0-9f368449b08d', 0, 'Ruscus', 2, false, 'ruscus', null, '1y2', null, 'termina ruscus', true),
  ('57a7576d-c721-5abe-bcf9-1ae6c11500fe', '4beaeab9-62e6-5172-a4f0-9f368449b08d', 1, 'Lirope', 1, false, 'lirope', null, null, 'encima o limpidium', null, true),
  ('73adfac1-b523-5530-ae65-c14ca7a7b442', '4beaeab9-62e6-5172-a4f0-9f368449b08d', 2, 'Micropompon', 3, false, 'micropompon', 'YW', null, 'cerca', null, true),
  ('0bc33de3-d08a-56da-b075-0fb507c5b8ad', '43d9d60a-c351-5480-9f01-fe4336c319b7', 0, 'Limpidium', 1, false, 'limpidium', null, null, null, null, true),
  ('0fc32e4f-8a28-5a7f-9afe-60bc35cc7039', '43d9d60a-c351-5480-9f01-fe4336c319b7', 1, 'Micropompon', 5, false, 'micropompon', 'YW', '3y4 cada 2', null, null, true),
  ('9eff98e4-105d-5338-8a23-efde5b2007aa', '43d9d60a-c351-5480-9f01-fe4336c319b7', 2, 'Minicavel', 4, false, 'minicavel', 'OR', '4y5 cada 2', null, null, true),
  ('bfdd80ae-45fa-5fd5-a3a7-15cd1b8f53fb', '2f175ff8-350a-518f-a40f-0b582fdcfa94', 0, 'Ruscus', 2, false, 'ruscus', null, null, '1 rosa encima', null, true),
  ('af165809-b2fa-56d8-ad03-c5746d1c057c', '2f175ff8-350a-518f-a40f-0b582fdcfa94', 1, 'Gypso', 2, false, 'gypso', null, null, null, null, true),
  ('2b59703d-bdd6-52b3-af3a-f0944776ca35', '55d61f36-287f-5c0d-b526-51c63d0b35a7', 0, 'Clavel', 4, false, 'clavel', 'OR', '1-1-1', null, null, true),
  ('c404ba0f-1c49-5e47-a4a6-cfae118f0c9f', '55d61f36-287f-5c0d-b526-51c63d0b35a7', 1, 'Minicavel', 4, false, 'minicavel', 'YW', null, 'encima, esparcido', null, true),
  ('4b888d2f-4d84-534b-b3a0-6cee5523a128', '14e43ea7-1a1b-5c79-a930-5e688f6df49c', 0, 'Green bell', 2, false, 'green bell', 'GR', '4-4', null, null, true),
  ('c7516530-fef9-5b6b-beb0-7c8aa1af7361', '14e43ea7-1a1b-5c79-a930-5e688f6df49c', 1, 'Eryngium', 3, false, 'eryngium', 'BL', null, 'encima', null, true),
  ('a0173127-1aa0-5439-a9fc-d4bf2fea8394', '14e43ea7-1a1b-5c79-a930-5e688f6df49c', 2, 'Astromelia', 3, false, 'astromelia', 'WH', null, 'encima, esparcido', null, true),
  ('5b6822c7-caa9-5e25-8f14-c4bb82b3f5ba', '14e43ea7-1a1b-5c79-a930-5e688f6df49c', 3, 'Gypso', 3, false, 'gypso', null, null, 'encima, esparcido', null, true),
  ('b4d3b922-ef8b-5d52-acea-ff857bb379fa', '14e43ea7-1a1b-5c79-a930-5e688f6df49c', 4, 'Eucalipto silver baby', 3, false, 'eucalipto silver baby', null, '3-3-3', null, null, true),
  ('85e2a9d4-fa07-5ce1-8531-e97d2d8dc8cb', '14e43ea7-1a1b-5c79-a930-5e688f6df49c', 5, 'Lirio', 1, false, 'lirio', null, '1y2', null, null, true),
  ('d173f0aa-0f14-518a-91b6-c068e642b887', '6a9151b3-b519-5144-b427-67d156e17efc', 0, 'Lirio', 1, false, 'lirio', 'PK', '1y2', null, null, true),
  ('bcdd5f64-ac8a-5200-bd71-b07180655368', '6a9151b3-b519-5144-b427-67d156e17efc', 1, 'Dianthus', 2, false, 'dianthus', null, '4-4', null, null, true),
  ('5d91a54c-bff4-550f-a79e-ae49cc711b38', '6a9151b3-b519-5144-b427-67d156e17efc', 2, 'Stock', 2, false, 'stock', 'PU', null, 'cada 3', null, true),
  ('831b5e2d-8292-5f3b-b531-f06857ca03e1', '6a9151b3-b519-5144-b427-67d156e17efc', 3, 'Clavel', 3, false, 'clavel', 'NP', '2-3-2', null, null, true),
  ('98c1a9e5-800c-566b-8f6d-7bac37998277', '6a9151b3-b519-5144-b427-67d156e17efc', 4, 'Limpidium', 3, false, 'limpidium', null, null, 'esparcido', null, true),
  ('4059bda2-f55b-514c-a439-4ba9ac0de6db', '6a9151b3-b519-5144-b427-67d156e17efc', 5, 'Eucalipto parvifolia', 3, false, 'eucalipto parvifolia', null, null, 'cama, después', null, true),
  ('834408af-401b-585f-8e4b-a8f62d77196f', 'bef0017d-1ccb-52fb-9c07-68ce78f9c9b3', 0, 'Lirope', 1, false, 'lirope', null, '1y2', null, null, true),
  ('1f8bb4ff-48ff-5f17-bf42-b0768a578201', 'bef0017d-1ccb-52fb-9c07-68ce78f9c9b3', 1, 'Clavel', 3, false, 'clavel', null, '2-1-2', null, null, true),
  ('df202325-dd63-5b80-9f72-55f7be7adbe2', 'b88ec346-9582-5c43-b381-da9f25eabe3f', 0, 'Sinesis', 3, false, 'sinesis', 'WH', null, 'esparcido, 1 cm', null, true),
  ('84e4f5d5-18cf-55b2-9e3d-3def89852d49', 'b88ec346-9582-5c43-b381-da9f25eabe3f', 1, 'Limpidium', 3, false, 'limpidium', null, null, 'a nivel de la rosa', null, true),
  ('4f27efad-20cb-582f-8109-b16413d4c7a9', 'b88ec346-9582-5c43-b381-da9f25eabe3f', 2, 'Ruscus', 5, false, 'ruscus', null, '3-2-2-2-2', null, null, true),
  ('680c0300-2fbf-549d-a965-3115da8ea509', '72585c60-024e-54aa-bf0e-835d1af82bcb', 0, 'Gypso', 4, false, 'gypso', null, null, 'esparcido, 1 cm', null, true),
  ('5a8897f0-f75b-5660-b13c-4c59735c19e5', '72585c60-024e-54aa-bf0e-835d1af82bcb', 1, 'Limpidium', 3, false, 'limpidium', 'GR', null, 'esparcido, encima', null, true),
  ('1485ff9b-1681-53cb-8719-57d2ce56efe4', '72585c60-024e-54aa-bf0e-835d1af82bcb', 2, 'Eucalipto baby', 4, false, 'eucalipto baby', null, '4-2-2-2', null, null, true),
  ('be3a8de1-c5a2-5495-8837-a7e5337fcaed', '1bdde5b6-dd0f-5873-b91b-6eda98b227c1', 0, 'Spark', 6, false, 'spark', 'NP', '1y2 después de la 3ª · 2-2', null, null, true),
  ('51b8e312-661e-5962-a486-f608387dcbfb', '1bdde5b6-dd0f-5873-b91b-6eda98b227c1', 1, 'Astromelia', 4, false, 'astromelia', 'PK', null, 'encima de la 3ª, esparcida', null, true),
  ('3518abed-4373-5d03-9e46-ad008deaa69f', '1bdde5b6-dd0f-5873-b91b-6eda98b227c1', 2, 'Green bell', 3, false, 'green bell', 'GR', '5y6 · 2-2', null, null, true),
  ('927b543d-b7cf-52e0-8c54-be7faa5ea043', '1bdde5b6-dd0f-5873-b91b-6eda98b227c1', 3, 'Mirto', 2, false, 'mirto', null, '5y6 · 4', 'primero', null, true),
  ('f24341b2-a495-586d-b605-b233d0a7417f', '1bdde5b6-dd0f-5873-b91b-6eda98b227c1', 4, 'Eucalipto silver', 2, false, 'eucalipto silver', null, null, 'cama después de la cuarta', null, true),
  ('77ea72e9-c6e5-5242-9e22-ae3965da270d', '7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 0, 'Pompon novedad', 3, false, 'pompon novedad', 'BW', null, 'encima', null, true),
  ('6a8a8338-d371-574a-8325-d7d5871ae1d4', '7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 1, 'Minicavel', 3, false, 'minicavel', 'WH', '3y4 · 5y6 · 7y8', null, null, true),
  ('103738fb-7d7b-5d6b-ae82-d16998e5e021', '7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 2, 'Delphinium', 2, false, 'delphinium', 'BL', null, 'esparcido, encima', null, true),
  ('c165d9a9-a1a7-5046-bd84-e7ee54c8a79f', '7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 3, 'Lirio', 1, false, 'lirio', 'WH', '1y2', null, null, true),
  ('7bccb5c0-9f82-521a-8d39-a85da56a78ee', '7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 4, 'Limonium', 2, false, 'limonium', 'Blue', null, 'esparcido', null, true),
  ('9aa2a1f0-6b15-525e-83b2-8e323e3376e8', '7d75d8ca-7dbe-57bc-bfdb-7d3d4adb186c', 5, 'Astromelia', 2, false, 'astromelia', 'RD', null, 'encima de la 3ª, esparcida', null, true),
  ('109dbc7d-81e5-5f12-956e-21b34db51f39', '2e2744d2-5c7c-53af-b96d-61adf44b6a38', 0, 'Limpidium', 1, false, 'limpidium', null, null, 'a nivel', null, true),
  ('b8c087b4-a23e-5ce2-ae0b-864f150181a9', '2e2744d2-5c7c-53af-b96d-61adf44b6a38', 1, 'Micropompon', 5, false, 'micropompon', 'YW', '3-2-2-2', null, null, true),
  ('a9eef2ea-fd72-5e24-949e-30a763f46195', '2e2744d2-5c7c-53af-b96d-61adf44b6a38', 2, 'Minicavel', 4, false, 'minicavel', 'OR', '4y5 cada 2', null, null, true),
  ('9127522a-cd0b-5462-bbd9-8776c048e20a', 'ec9d04b1-fe64-5c11-a312-1e5890c9bb48', 0, 'Stock', 4, false, 'stock', 'PK/LV', '4-2-2', null, null, true),
  ('170b74e0-161b-515e-960c-9df956aa2b50', 'ec9d04b1-fe64-5c11-a312-1e5890c9bb48', 1, 'Ruscus', 2, false, 'ruscus', null, '4-4', null, null, true),
  ('882e86a6-30c2-5629-90b3-65a6f2eefdfd', 'ec9d04b1-fe64-5c11-a312-1e5890c9bb48', 2, 'Statice', 3, false, 'statice', 'PU', null, 'esparcido', null, true),
  ('374ef9d2-8d33-5faa-8cf4-00ff2a651bdf', 'f0a63bed-051b-5de4-bd3c-78d33366a4c1', 0, 'Cocculus / eucalipto baby', 2, false, 'cocculus o eucalipto baby', null, '4-4', null, null, true),
  ('2b86c876-fd3d-5edf-9b69-92fac9bd7ea3', 'f0a63bed-051b-5de4-bd3c-78d33366a4c1', 1, 'Sinesis', 4, false, 'sinesis', null, null, null, null, true),
  ('a7ce4abc-c5a9-5a38-b227-0139fedd3d7d', 'f0a63bed-051b-5de4-bd3c-78d33366a4c1', 2, 'Dianthus', 3, false, 'dianthus', null, '4-3-3', null, null, true),
  ('95410eea-e4d1-5700-9189-988e62a09176', 'e1be0224-87bc-5f94-8f25-9dc43bc70e5a', 0, 'Gypso', 1, false, 'gypso', null, null, 'esparcido', null, true),
  ('a12be0aa-1994-5087-92f2-a4e6cd01c536', 'e1be0224-87bc-5f94-8f25-9dc43bc70e5a', 1, 'Astromelia', 4, false, 'astromelia', null, null, 'esparcido, 1 cm abajo de la flor', null, true),
  ('50b92949-986b-596f-829e-b70bfd828ab0', 'e1be0224-87bc-5f94-8f25-9dc43bc70e5a', 2, 'Minicavel', 3, false, 'minicavel', null, '4-4-2', null, null, true),
  ('362c1bc3-f48e-5ac7-b851-b227e2b0c4fb', 'e1be0224-87bc-5f94-8f25-9dc43bc70e5a', 3, 'Pino', 1, false, 'pin', null, null, null, null, true),
  ('e6f37e62-2a00-50ad-a0f1-c3f6bdf1a4ec', '530bb244-1782-5139-aeab-6a6b2b0a38ef', 0, 'Gypso', 1, false, 'gypso', null, null, 'esparcido', null, true),
  ('761c5248-ca6c-50ff-9858-2371e7e6b744', '530bb244-1782-5139-aeab-6a6b2b0a38ef', 1, 'Clavel', 4, false, 'clavel', 'LV', '5-2-2', null, null, true),
  ('10786f61-bd72-52e6-a293-5d096612f712', '530bb244-1782-5139-aeab-6a6b2b0a38ef', 2, 'Spark', 3, false, 'spark', 'NB', '4-4-2', null, null, true),
  ('c2c5fc2a-0870-5fc0-95c3-5a2ab09097aa', '77a9f355-e23c-5253-a55a-f9d69707eef2', 0, 'Gypso', 1, false, 'gypso', null, null, 'esparcido en las primeras rosas', null, true),
  ('1e6e7fa9-7956-5bc3-99d0-cbe2f7d046fe', '77a9f355-e23c-5253-a55a-f9d69707eef2', 1, 'Astromelia', 4, false, 'astromelia', 'PK/DP', '5-2-2', 'encima', null, true),
  ('25cb1513-6203-556b-abce-a88e620ab84c', '77a9f355-e23c-5253-a55a-f9d69707eef2', 2, 'Clavel', 3, false, 'clavel', 'NV', '4-4-2', null, null, true),
  ('75261f4b-e074-5d8a-aa5d-2e54450e57b2', '77a9f355-e23c-5253-a55a-f9d69707eef2', 3, 'Pino', 1, false, 'pin', null, '1y2', null, null, true),
  ('a7ae88e3-0d04-5fdc-90f8-4c36cea9df5d', '2555654d-848a-52a6-88cd-ea7c68a88dbe', 0, 'Spark', 5, false, 'spark', 'NB', '1y2 después de la 3ª, cada 2 rosas', null, null, true),
  ('c1d12d36-7253-54e2-95d5-ae96ce83599d', '2555654d-848a-52a6-88cd-ea7c68a88dbe', 1, 'Astromelia', 4, false, 'astromelia', 'RD', null, null, null, true),
  ('54091768-36ca-51bb-9a29-bcc5391c630d', '2555654d-848a-52a6-88cd-ea7c68a88dbe', 2, 'Green bell', 3, false, 'green bell', null, '5y6 · 2-2', null, null, true),
  ('0ad983c5-3f3d-5c04-be25-a744f90fcd25', '2555654d-848a-52a6-88cd-ea7c68a88dbe', 3, 'Mirto', 2, false, 'mirto', null, '5-4', 'entre', null, true),
  ('84acacb3-574d-5be6-837f-b15124325e1e', '2555654d-848a-52a6-88cd-ea7c68a88dbe', 4, 'Eucalipto', 2, false, 'eucalipto', null, null, 'cama después de la 4ª', null, true),
  ('14b06193-b9d2-5349-a7f4-88da09270b59', 'a387db3e-f87e-5a12-8c20-6655a57e2f0d', 0, 'Lirio asiático', 1, false, 'lirio asiatico', 'YW', '1y2', null, null, true),
  ('a1f3bb0d-f859-5e4a-b9cb-8c436c13ca91', 'a387db3e-f87e-5a12-8c20-6655a57e2f0d', 1, 'Girasol', 2, false, 'girasol', 'YW', '4-4', null, null, true),
  ('8db1d04a-eecc-5066-ad0b-2670d47bf030', 'a387db3e-f87e-5a12-8c20-6655a57e2f0d', 2, 'Snapdragon', 3, false, 'snap', 'YW', '3-3-3', null, null, true),
  ('d7e67391-946d-5c77-b270-ea5d7fd8ac93', 'a387db3e-f87e-5a12-8c20-6655a57e2f0d', 3, 'Solidago', 2, false, 'solidago', 'YW', null, 'detrás del girasol, encima de la 3ª y de la 9ª', null, true),
  ('a220c286-dd3e-505a-a3a5-ecbb1dc2631c', 'a387db3e-f87e-5a12-8c20-6655a57e2f0d', 4, 'Eucalipto', 3, false, 'eucalipto', null, null, 'cama después de la 4ª', null, true),
  ('e571f753-e762-56f6-8917-dc8d40478cf5', '67a7872e-61ac-5595-aa27-dddb62cfd278', 0, 'Gypso', 2, false, 'gypso', null, null, null, null, true),
  ('e03e275d-5f4b-564c-b489-42725d3a3d6c', '67a7872e-61ac-5595-aa27-dddb62cfd278', 1, 'Ruscus', 3, false, 'ruscus', null, '4-3-3', null, null, true),
  ('5812f6be-8ccd-5fd0-a489-3061d7470723', 'd1223eaa-86cb-5b1c-bc77-9486cb224030', 0, 'Ruscus', 5, false, 'ruscus', null, '5y6 cada 2', null, null, true),
  ('d6e6a2e3-7db0-5c2f-871b-a6959a8bb0b4', 'd1223eaa-86cb-5b1c-bc77-9486cb224030', 1, 'Eucalipto', 3, false, 'eucalipto', null, '4-4-4', null, null, true),
  ('7af82141-bb81-520b-8a52-26564eda4aeb', 'd1223eaa-86cb-5b1c-bc77-9486cb224030', 2, 'Solidago', 3, false, 'solidago', null, '5y6 cada 4', null, null, true),
  ('f148b5bf-e7d4-5573-8492-0c2615a72f54', 'd1223eaa-86cb-5b1c-bc77-9486cb224030', 3, 'Gypso', 3, false, 'gypso', null, null, 'esparcido', null, true),
  ('14096bed-5cc7-59bd-9fe3-b32f4fcc84fb', 'd1223eaa-86cb-5b1c-bc77-9486cb224030', 4, 'Hypericum', 3, false, 'hypericum', null, null, 'encima de la rosa, a 1 cm', null, true),
  ('7123bb98-817b-5697-a424-3312aab3c87e', 'd1223eaa-86cb-5b1c-bc77-9486cb224030', 5, 'Limonium', 3, false, 'limonium', null, null, 'esparcido, a 1 cm de la rosa', null, true),
  ('51ae56d1-d7e1-538e-b005-dba6f0cc617a', '07fe6cd0-cffe-5b08-8fa6-bc5a0dd5cb4d', 0, 'Ruscus', 4, false, 'ruscus', null, '4-2-2-2', null, null, true),
  ('327dfea4-2cee-59f3-ba7a-37419eafac4f', '07fe6cd0-cffe-5b08-8fa6-bc5a0dd5cb4d', 1, 'Eryngium', 3, false, 'eryngium', 'BL', null, 'esparcido', null, true),
  ('65e89a6e-14fa-5188-a43c-1aa5e25580e9', '07fe6cd0-cffe-5b08-8fa6-bc5a0dd5cb4d', 2, 'Limonium', 4, false, 'limonium', 'BL', null, 'esparcido, a 1 cm de la rosa', null, true),
  ('b8f9e4b2-144c-522c-9215-24eb69c7572a', '855764a1-1a83-5ecf-8899-5d54ab4bf941', 0, 'Sinesis', 1, false, 'sinesis', 'TY', null, 'encima de las primeras', null, true),
  ('fcf96049-7ea2-5756-b2f8-4134b3dd7d85', '855764a1-1a83-5ecf-8899-5d54ab4bf941', 1, 'Spark', 2, false, 'spark', 'NB', '5-4', null, null, true),
  ('c3d06ed1-243b-5cbe-811c-2edcb5c5907c', '855764a1-1a83-5ecf-8899-5d54ab4bf941', 2, 'Astromelia', 2, false, 'astromelia', 'YW', '5-6-7-8', 'encima', null, true),
  ('ae71ad45-f9e5-5195-a4c4-34724ba6bcd8', '855764a1-1a83-5ecf-8899-5d54ab4bf941', 3, 'Dianthus', 1, false, 'dianthus', 'NB/NV', '1y2', null, null, true),
  ('e98fc766-af9f-5282-ae68-bc67816eaca5', '9315646a-d4f4-5b40-8ff3-3be27a4808f2', 0, 'Statice', 1, false, 'statice', null, '1y2', null, null, true),
  ('c96eddf1-a1e0-55bb-b313-97a10cee1fbb', '9315646a-d4f4-5b40-8ff3-3be27a4808f2', 1, 'Minicavel', 2, false, 'minicavel', 'OR', '5-4', null, null, true),
  ('43299334-37da-5ba9-8eaa-11917ea7d537', '9315646a-d4f4-5b40-8ff3-3be27a4808f2', 2, 'Verónica', 2, false, 'veronica', null, null, 'después de la 5ª rosa', null, true),
  ('945414eb-95d2-5045-9c02-2a746aa3b4f9', '9315646a-d4f4-5b40-8ff3-3be27a4808f2', 3, 'Lirio', 1, false, 'lirio', null, '1y2', null, null, true),
  ('4b8c9e8a-37b9-58aa-bd43-f7faf31f9cec', 'd3b7bc06-8973-5271-9b85-74bdcc52084b', 0, 'Lirio asiático', 1, false, 'lirio asiatico', null, '1y2', null, null, true),
  ('9925e8b0-3643-500e-9b96-7ca19bd954df', 'd3b7bc06-8973-5271-9b85-74bdcc52084b', 1, 'Pompon cushion', 2, false, 'cushion', 'PU', '7y8 · 11y12', null, null, true),
  ('e2cf43b9-8933-5e8e-b978-76c24dd98b1b', 'd3b7bc06-8973-5271-9b85-74bdcc52084b', 2, 'Spark', 2, false, 'spark', 'NV', '5-4', null, null, true),
  ('7074055c-df70-5794-8832-9caa3a3162b3', 'd3b7bc06-8973-5271-9b85-74bdcc52084b', 3, 'Limonium', 1, false, 'limonium', 'WH', null, 'encima', null, true),
  ('401c8c66-192a-5619-9fa0-fd74be71c60f', 'e9f022b5-bf27-5133-ae28-678b0dee3c0c', 0, 'Limpidium', 4, false, 'limpidium', 'GR', null, 'a nivel de la lámina', null, true),
  ('29c99bd4-43ea-5898-b6b1-f3988b076dde', 'e9f022b5-bf27-5133-ae28-678b0dee3c0c', 1, 'Ruscus', 2, false, 'ruscus', null, '4-4', null, null, true),
  ('d0738247-9833-5c13-ba83-3aa60bc0d48d', 'e9f022b5-bf27-5133-ae28-678b0dee3c0c', 2, 'Gypso', 3, false, 'gypso', null, null, '1 cm encima del limpidium', null, true),
  ('432465f3-cceb-5792-a0ad-eff5df63e9b2', '6c801ac2-bf47-5309-ae61-92dd742ced51', 0, 'Ruscus', 2, false, 'ruscus', null, '5-4', null, null, true),
  ('d17ec530-f8c2-50de-9cd9-830546997632', '6c801ac2-bf47-5309-ae61-92dd742ced51', 1, 'Stock', 4, false, 'stock', 'PK', '4-2-2-2', null, null, true),
  ('3666eaf8-78d7-5e13-87fa-ccd16be1ccc9', '6c801ac2-bf47-5309-ae61-92dd742ced51', 2, 'Limonium', 3, false, 'limonium', 'BL', null, 'esparcido, a nivel de la lámina', null, true),
  ('09eaffd8-009b-59c7-b93b-8944b1cd3fb3', '644c5051-fa43-5279-9790-1c75576bfe33', 0, 'Limpidium', 3, false, 'limpidium', 'GR', null, 'a nivel de la lámina, esparcido', null, true),
  ('50cb0b40-5d87-5598-a2d8-c8fed09a22b6', '644c5051-fa43-5279-9790-1c75576bfe33', 1, 'Eucalipto', 2, false, 'eucalipto', null, null, null, null, true),
  ('30023b7a-05e7-5dc8-ab8a-7754f6f6a7ae', '644c5051-fa43-5279-9790-1c75576bfe33', 2, 'Limonium', 4, false, 'limonium', 'BL', null, 'esparcido, el punteado a nivel de la lámina', null, true),
  ('4b724167-1809-5eb2-9df1-adc50be765c3', '29c9357b-eaf1-53a4-adc2-78672874404c', 0, 'Lirio', 1, false, 'lirio', null, '1-2', null, null, true),
  ('b322ab97-c990-52f6-8793-e74e25a6db0b', '29c9357b-eaf1-53a4-adc2-78672874404c', 1, 'Snapdragon', 3, false, 'snap', null, '3-3-3', null, null, true),
  ('9028a03b-05f1-539b-aee8-c99ec6a7941b', '29c9357b-eaf1-53a4-adc2-78672874404c', 2, 'Clavel', 3, false, 'clavel', null, '2-3-2', null, null, true),
  ('af1794e2-4420-53f4-a13c-0c402e2ff598', '29c9357b-eaf1-53a4-adc2-78672874404c', 3, 'Girasol', 2, false, 'girasol', null, '4-4', null, null, true),
  ('cd3f19d5-4752-57a8-bb1f-6f6fed850d48', '29c9357b-eaf1-53a4-adc2-78672874404c', 4, 'Limpidium', 2, false, 'limpidium', null, null, null, null, true),
  ('64074240-a450-5408-9d5c-7f8aa472afe8', '29c9357b-eaf1-53a4-adc2-78672874404c', 5, 'Palma', 3, false, 'palma', null, null, 'cama', null, true),
  ('e9a3e3b8-6bcd-5bd2-b9ac-705c9ada83b3', 'f1905342-6aa0-51a1-88a0-794d187576f8', 0, 'Lirio asiático', 1, false, 'lirio asiatico', 'WH', '1y2', null, null, true),
  ('ed961b3a-2c39-5ddb-9510-77f7db0b73b4', 'f1905342-6aa0-51a1-88a0-794d187576f8', 1, 'Dianthus', 2, false, 'dianthus', 'NV', '4-4', null, null, true),
  ('ba2d7df2-bb52-51d6-a8d5-4a1e3323a44e', 'f1905342-6aa0-51a1-88a0-794d187576f8', 2, 'Eryngium', 3, false, 'eryngium', null, null, 'encima', null, true),
  ('fd5ed28e-31a5-5742-b0bf-739de0990c82', 'f1905342-6aa0-51a1-88a0-794d187576f8', 3, 'Spark', 3, false, 'spark', null, '3-3-3', null, null, true),
  ('f5b9ed1e-e980-5bba-9f4b-ff86dab4c343', 'f1905342-6aa0-51a1-88a0-794d187576f8', 4, 'Limonium', 2, false, 'limonium', 'BL', null, 'encima, a nivel de la lámina', null, true),
  ('c260c219-c5b9-52a1-8b18-0b48b46e2896', 'f1905342-6aa0-51a1-88a0-794d187576f8', 5, 'Palma', 3, false, 'palma', null, null, null, null, true),
  ('3d4c16b9-6f82-5923-9887-e6739ca57fcd', '0d3353de-9641-5f4f-9a08-e52c32b69d4e', 0, 'Mirto', 3, false, 'mirto', null, '3-3-3', null, null, true)
) as v(id, receta_id, orden, nombre, cantidad, inferida, original, color, distancia, posicion, nota, activo)
join ram_catalogo c on c.nombre = v.nombre
on conflict (id) do nothing;

commit;
NOTIFY pgrst, 'reload schema';
