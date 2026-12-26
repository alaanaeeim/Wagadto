-- وجدته: user profiles and roles.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- Roles:
--   super_admin  owner of the app, manages everything
--   stage_admin  أمين مرحلة (later phase)
--   servant      خادم (later phase)
--
-- The FIRST account created after this script becomes super_admin
-- automatically; every later account starts as servant.

-- 1. Roles
create type public.app_role as enum ('super_admin', 'stage_admin', 'servant');

-- 2. One profile per login account
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.app_role not null default 'servant',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- 3. Helper for security rules. "security definer" lets it read profiles
--    without running into the rules below (no recursion).
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'super_admin'
  );
$$;

-- 4. Security rules (Row Level Security)
--    Everyone signed in can read their own profile.
create policy "Read own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

--    The super admin can read and change every profile.
--    Nobody else can change a profile, so no one can raise their own role.
create policy "Super admin manages profiles"
  on public.profiles for all
  to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

-- 5. Create a profile automatically for every new account.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case
      when exists (select 1 from public.profiles where role = 'super_admin')
        then 'servant'::public.app_role
      else 'super_admin'::public.app_role
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
