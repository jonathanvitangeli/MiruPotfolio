-- Pegá todo esto en Supabase > SQL Editor y ejecutalo.
-- Se puede correr más de una vez sin perder datos.

create table if not exists public.proyectos (
  id bigint primary key generated always as identity,
  descripcion text not null,
  descripcion_larga text,
  imagenes jsonb default '[]',
  created_at timestamp default now(),
  updated_at timestamp default now()
);
alter table public.proyectos add column if not exists orden integer not null default 0;

-- Quiénes pueden editar. Tener una cuenta no alcanza: hay que figurar acá.
create table if not exists public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.administradores enable row level security;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.administradores where user_id = auth.uid()) $$;

-- Tabla: cualquiera lee, solo administradores escriben.
alter table public.proyectos enable row level security;
grant select on public.proyectos to anon, authenticated;
grant insert, update, delete on public.proyectos to authenticated;

drop policy if exists "proyectos leer" on public.proyectos;
drop policy if exists "proyectos admin" on public.proyectos;
drop policy if exists "proyectos tope insert" on public.proyectos;
drop policy if exists "proyectos tope update" on public.proyectos;
drop policy if exists "proyectos tope delete" on public.proyectos;
create policy "proyectos leer" on public.proyectos for select using (true);
create policy "proyectos admin" on public.proyectos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
-- Las restrictivas mandan aunque haya quedado una regla vieja más abierta.
create policy "proyectos tope insert" on public.proyectos as restrictive for insert with check (public.es_admin());
create policy "proyectos tope update" on public.proyectos as restrictive for update using (public.es_admin());
create policy "proyectos tope delete" on public.proyectos as restrictive for delete using (public.es_admin());

-- Imágenes: bucket público para ver, solo administradores suben o borran.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proyectos', 'proyectos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotos admin" on storage.objects;
drop policy if exists "fotos tope insert" on storage.objects;
drop policy if exists "fotos tope update" on storage.objects;
drop policy if exists "fotos tope delete" on storage.objects;
create policy "fotos admin" on storage.objects for all to authenticated
  using (bucket_id = 'proyectos' and public.es_admin())
  with check (bucket_id = 'proyectos' and public.es_admin());
create policy "fotos tope insert" on storage.objects as restrictive for insert
  with check (bucket_id <> 'proyectos' or public.es_admin());
create policy "fotos tope update" on storage.objects as restrictive for update
  using (bucket_id <> 'proyectos' or public.es_admin());
create policy "fotos tope delete" on storage.objects as restrictive for delete
  using (bucket_id <> 'proyectos' or public.es_admin());
