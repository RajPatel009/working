-- jsr (Ponda, Goa) initial schema + strict Row-Level Security (RLS)
-- Run this in Supabase SQL Editor or via `supabase db push`.

create extension if not exists pgcrypto;

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default 'Ponda User',
  role text not null default 'user' check (role in ('user', 'admin')),
  points integer not null default 0 check (points >= 0),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(split_part(new.email, '@', 1), 'Ponda User')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 2. Places
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  place_type text not null check (place_type in ('restaurant', 'cafe', 'bar', 'hotel_restaurant', 'dhaba', 'food_stall')),
  area text not null default 'Ponda, Goa',
  address text not null default '',
  lat double precision not null,
  lng double precision not null,
  hours jsonb not null default '[{"open":"10:00","close":"22:30"}]'::jsonb,
  gst_rate numeric(5,2) not null default 5.00 check (gst_rate >= 0),
  alcohol_tax_rate numeric(5,2) not null default 22.00 check (alcohol_tax_rate >= 0),
  prices_include_tax boolean not null default false,
  fssai_rating text,
  is_veg_only boolean not null default false,
  is_published boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Menu sections
create table if not exists public.menu_sections (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  name text not null,
  sort_order integer not null default 1
);

-- 4. Menu items (latest approved state)
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  section_id uuid not null references public.menu_sections(id) on delete cascade,
  name text not null,
  dish_role text not null default 'main' check (dish_role in ('main', 'starter', 'side', 'bread_rice', 'drink', 'dessert')),
  is_veg boolean not null default true,
  is_alcohol boolean not null default false,
  serves numeric(4,1) not null default 1 check (serves > 0),
  current_price numeric(10,2) not null check (current_price >= 0),
  last_checked_at timestamptz not null default now(),
  check_count integer not null default 1 check (check_count >= 1),
  is_available boolean not null default true,
  is_sample boolean not null default false
);

-- 5. Price checks (append-only price history — never overwrite old prices)
create table if not exists public.price_checks (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  price numeric(10,2) not null check (price >= 0),
  check_type text not null check (check_type in ('initial', 'confirmed', 'updated', 'admin_edit')),
  verified_by uuid references public.profiles(id) on delete set null,
  checked_at timestamptz not null default now()
);

-- 6. User submissions (invisible until admin approves)
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  place_id uuid not null references public.places(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  submission_type text not null check (submission_type in ('confirm_price', 'change_price', 'menu_photo')),
  proposed_price numeric(10,2) check (proposed_price is null or proposed_price >= 0),
  note text,
  photo_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  points_awarded integer not null default 0,
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Rate limit: max 15 submissions per user in any 24h window
create or replace function public.enforce_submission_rate_limit()
returns trigger
language plpgsql
as $$
declare
  recent_count integer;
begin
  select count(*) into recent_count
  from public.submissions
  where user_id = new.user_id
    and created_at >= now() - interval '24 hours';

  if recent_count >= 15 then
    raise exception 'Daily submission limit (15/day) reached. Please try again tomorrow.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_submission_rate_limit on public.submissions;
create trigger trg_submission_rate_limit
  before insert on public.submissions
  for each row execute function public.enforce_submission_rate_limit();

-- 7. Travel rates
create table if not exists public.travel_rates (
  id integer primary key default 1 check (id = 1),
  two_wheeler_per_km numeric(6,2) not null default 2.50,
  taxi_min_fare numeric(8,2) not null default 150.00,
  taxi_per_km numeric(6,2) not null default 25.00,
  taxi_high_multiplier numeric(4,2) not null default 1.25,
  distance_road_factor numeric(4,2) not null default 1.30,
  updated_at timestamptz not null default now()
);

insert into public.travel_rates (id) values (1) on conflict (id) do nothing;

-- ==========================================
-- ROW-LEVEL SECURITY (RLS) ON EVERY TABLE
-- ==========================================
alter table public.profiles enable row level security;
alter table public.places enable row level security;
alter table public.menu_sections enable row level security;
alter table public.menu_items enable row level security;
alter table public.price_checks enable row level security;
alter table public.submissions enable row level security;
alter table public.travel_rates enable row level security;

-- Profiles: users read own profile; admins read/update any profile (e.g. award points)
create policy "Users view own profile" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

create policy "Users update own display name" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

create policy "Admins manage profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Places: public reads published places; only admins write
create policy "Public read published places" on public.places
  for select using (is_published = true or public.is_admin());

create policy "Admins write places" on public.places
  for all using (public.is_admin()) with check (public.is_admin());

-- Menu sections: public reads sections of published places; only admins write
create policy "Public read sections" on public.menu_sections
  for select using (
    exists (select 1 from public.places p where p.id = place_id and (p.is_published = true or public.is_admin()))
  );

create policy "Admins write sections" on public.menu_sections
  for all using (public.is_admin()) with check (public.is_admin());

-- Menu items: public reads items of published places; only admins write
create policy "Public read items" on public.menu_items
  for select using (
    exists (select 1 from public.places p where p.id = place_id and (p.is_published = true or public.is_admin()))
  );

create policy "Admins write items" on public.menu_items
  for all using (public.is_admin()) with check (public.is_admin());

-- Price checks: public reads history of published places; only admins insert (append-only)
create policy "Public read price history" on public.price_checks
  for select using (
    exists (select 1 from public.places p where p.id = place_id and (p.is_published = true or public.is_admin()))
  );

create policy "Admins insert price history" on public.price_checks
  for insert with check (public.is_admin());

-- Submissions: signed-in users insert their own pending submission & view own; admins manage all
create policy "Users view own submissions or admin all" on public.submissions
  for select using (auth.uid() = user_id or public.is_admin());

create policy "Signed in users create pending submissions" on public.submissions
  for insert with check (
    auth.uid() = user_id
    and status = 'pending'
    and points_awarded = 0
  );

create policy "Admins review submissions" on public.submissions
  for update using (public.is_admin()) with check (public.is_admin());

-- Travel rates: everyone reads; only admins update
create policy "Public read travel rates" on public.travel_rates
  for select using (true);

create policy "Admins write travel rates" on public.travel_rates
  for all using (public.is_admin()) with check (public.is_admin());

-- Storage bucket for menu photos (2 MB max, JPG/PNG/WebP only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'menu-photos',
  'menu-photos',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Authenticated users upload own menu photos"
  on storage.objects for insert
  with check (
    bucket_id = 'menu-photos'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners and admins read menu photos"
  on storage.objects for select
  using (
    bucket_id = 'menu-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
