-- ARIA · Base de datos en Supabase
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede correr varias veces.

-- ───────── Tablas ─────────
create table if not exists public.admins (email text primary key);

create table if not exists public.products (
  id bigint primary key,
  data jsonb not null,                -- producto completo (nombre, fotos, precio, ficha…)
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,               -- 'content' (textos y datos de la tienda), 'customerNotes'
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  number text primary key,            -- FAC-xxxxx / COT-xxxxx
  data jsonb not null,                -- detalle completo de la factura o cotización
  email text,
  phone_last4 text,
  status text not null default 'Solicitud recibida',
  status_log jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table if not exists public.allies (
  id text primary key,
  user_id uuid references auth.users on delete set null,
  data jsonb not null,
  email text,
  status text not null default 'Nueva',
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  data jsonb not null,
  status text not null default 'Nueva',
  created_at timestamptz not null default now()
);

-- ───────── ¿Quién es admin? ─────────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- ───────── Seguridad (RLS) ─────────
alter table public.admins   enable row level security;
alter table public.products enable row level security;
alter table public.settings enable row level security;
alter table public.orders   enable row level security;
alter table public.allies   enable row level security;
alter table public.leads    enable row level security;

drop policy if exists "admins: admin" on public.admins;
create policy "admins: admin" on public.admins for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products: todos leen" on public.products;
create policy "products: todos leen" on public.products for select using (true);
drop policy if exists "products: admin escribe" on public.products;
create policy "products: admin escribe" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "settings: todos leen contenido" on public.settings;
create policy "settings: todos leen contenido" on public.settings for select using (key = 'content' or public.is_admin());
drop policy if exists "settings: admin escribe" on public.settings;
create policy "settings: admin escribe" on public.settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders: cualquiera crea" on public.orders;
create policy "orders: cualquiera crea" on public.orders for insert with check (status = 'Solicitud recibida');
drop policy if exists "orders: admin ve y cambia" on public.orders;
create policy "orders: admin ve y cambia" on public.orders for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "orders: aliado ve los suyos" on public.orders;
create policy "orders: aliado ve los suyos" on public.orders for select using (lower(email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "allies: cualquiera se postula" on public.allies;
create policy "allies: cualquiera se postula" on public.allies for insert with check (status = 'Nueva');
drop policy if exists "allies: ve su postulación" on public.allies;
create policy "allies: ve su postulación" on public.allies for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "allies: admin cambia" on public.allies;
create policy "allies: admin cambia" on public.allies for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "allies: admin borra" on public.allies;
create policy "allies: admin borra" on public.allies for delete using (public.is_admin());

drop policy if exists "leads: cualquiera crea" on public.leads;
create policy "leads: cualquiera crea" on public.leads for insert with check (status = 'Nueva');
drop policy if exists "leads: admin" on public.leads;
create policy "leads: admin" on public.leads for all using (public.is_admin()) with check (public.is_admin());

-- ───────── Seguimiento del pedido (número + últimos 4 del teléfono) ─────────
create or replace function public.track_order(p_number text, p_last4 text)
returns table (data jsonb, status text, status_log jsonb)
language sql stable security definer set search_path = public as $$
  select o.data, o.status, o.status_log from public.orders o
  where upper(o.number) = upper(trim(p_number)) and o.phone_last4 = right(regexp_replace(p_last4, '\D', '', 'g'), 4);
$$;
grant execute on function public.track_order(text, text) to anon, authenticated;

-- ───────── Fotos de productos ─────────
insert into storage.buckets (id, name, public) values ('productos', 'productos', true)
on conflict (id) do update set public = true;
drop policy if exists "fotos: todos ven" on storage.objects;
create policy "fotos: todos ven" on storage.objects for select using (bucket_id = 'productos');
drop policy if exists "fotos: admin sube" on storage.objects;
create policy "fotos: admin sube" on storage.objects for insert with check (bucket_id = 'productos' and public.is_admin());
drop policy if exists "fotos: admin cambia" on storage.objects;
create policy "fotos: admin cambia" on storage.objects for update using (bucket_id = 'productos' and public.is_admin());
drop policy if exists "fotos: admin borra" on storage.objects;
create policy "fotos: admin borra" on storage.objects for delete using (bucket_id = 'productos' and public.is_admin());

-- ───────── Primer administrador ─────────
insert into public.admins (email) values ('ariainventory.ventas@gmail.com') on conflict do nothing;

-- ───────── Clientes con cuenta (se llena solo al registrarse) ─────────
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text, name text, phone text, doc text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles: el cliente ve el suyo" on public.profiles;
create policy "profiles: el cliente ve el suyo" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: el cliente edita el suyo" on public.profiles;
create policy "profiles: el cliente edita el suyo" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, phone, doc)
  values (new.id, new.email, new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'phone', new.raw_user_meta_data ->> 'doc')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
