-- DS Flower Shop: esquema inicial para Supabase.
-- Ejecuta TODO este archivo en Supabase > SQL Editor > New query.
-- El bucket será público para que cualquiera pueda ver las fotos del catálogo.
-- Solo usuarios autorizados en catalog_admins podrán subir, cambiar o borrar fotos.

create extension if not exists pgcrypto;

create table if not exists public.catalog_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.flowers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null default '',
  price text not null default '',
  image_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.catalog_admins enable row level security;
alter table public.flowers enable row level security;

-- Función segura para comprobar el rol sin exponer la tabla catalog_admins.
create or replace function public.is_catalog_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.catalog_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_catalog_admin() from public;
grant execute on function public.is_catalog_admin() to anon, authenticated;

-- Permisos mínimos de la API.
grant usage on schema public to anon, authenticated;
grant select on public.flowers to anon, authenticated;
grant insert, update, delete on public.flowers to authenticated;

drop policy if exists "Public can view active flowers" on public.flowers;
create policy "Public can view active flowers"
on public.flowers for select
to anon, authenticated
using (is_active = true);

drop policy if exists "Admins can manage all flowers" on public.flowers;
create policy "Admins can manage all flowers"
on public.flowers for all
to authenticated
using (public.is_catalog_admin())
with check (public.is_catalog_admin());

-- Crear bucket público para las fotografías (máximo 8 MB por archivo).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('flower-images', 'flower-images', true, 8388608,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view flower images" on storage.objects;
create policy "Anyone can view flower images"
on storage.objects for select
to public
using (bucket_id = 'flower-images');

drop policy if exists "Admins can upload flower images" on storage.objects;
create policy "Admins can upload flower images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'flower-images' and public.is_catalog_admin());

drop policy if exists "Admins can update flower images" on storage.objects;
create policy "Admins can update flower images"
on storage.objects for update
to authenticated
using (bucket_id = 'flower-images' and public.is_catalog_admin())
with check (bucket_id = 'flower-images' and public.is_catalog_admin());

drop policy if exists "Admins can delete flower images" on storage.objects;
create policy "Admins can delete flower images"
on storage.objects for delete
to authenticated
using (bucket_id = 'flower-images' and public.is_catalog_admin());

-- Después de crear al usuario en Authentication > Users,
-- agrega su UUID con esta instrucción (sustituye el UUID):
-- insert into public.catalog_admins(user_id)
-- values ('UUID-DEL-USUARIO-AQUI')
-- on conflict do nothing;
