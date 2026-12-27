-- وجدته: stages (المراحل), classes (الفصول), and who serves in them.
-- Run once in Supabase after 0005: SQL Editor → New query → paste → Run.
--
-- Who sees which kids from now on:
--   super_admin  every kid
--   stage_admin  the kids of every class in their stages
--   servant      the kids of their classes, whoever added them
--   anyone       kids without a class that they added themselves
-- Kids added before this have no class yet, so nothing changes for them until
-- they are given one.

begin;

-- 1. Tables. A stage with classes, or a class with kids, can't be deleted.
create table public.stages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  stage_id uuid not null references public.stages (id) on delete restrict,
  name text not null check (btrim(name) <> ''),
  position int not null default 0,
  created_at timestamptz not null default now(),
  unique (stage_id, name)
);

create table public.class_servants (
  class_id uuid not null references public.classes (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  primary key (class_id, profile_id)
);
create index class_servants_profile_idx on public.class_servants (profile_id);

create table public.stage_admins (
  stage_id uuid not null references public.stages (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  primary key (stage_id, profile_id)
);
create index stage_admins_profile_idx on public.stage_admins (profile_id);

alter table public.kids
  add column class_id uuid references public.classes (id) on delete restrict;
create index kids_class_idx on public.kids (class_id);

-- 2. Helpers for the rules. "security definer" lets them read these tables
--    without running into the rules themselves (no recursion).
create function public.can_manage_stage(stage uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_super_admin() or exists (
    select 1 from public.stage_admins
    where stage_id = stage and profile_id = (select auth.uid())
  );
$$;

create function public.my_class_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select c.id from public.classes c
  where (select public.is_super_admin())
    or exists (
      select 1 from public.class_servants s
      where s.class_id = c.id and s.profile_id = (select auth.uid())
    )
    or exists (
      select 1 from public.stage_admins a
      where a.stage_id = c.stage_id and a.profile_id = (select auth.uid())
    );
$$;

-- Everyone who serves in a class the user can see.
create function public.my_colleague_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select profile_id from public.class_servants
  where class_id in (select public.my_class_ids());
$$;

revoke execute on function
  public.can_manage_stage(uuid),
  public.my_class_ids(),
  public.my_colleague_ids()
from public, anon;
grant execute on function
  public.can_manage_stage(uuid),
  public.my_class_ids(),
  public.my_colleague_ids()
to authenticated;

-- 3. Rules
alter table public.stages enable row level security;
alter table public.classes enable row level security;
alter table public.class_servants enable row level security;
alter table public.stage_admins enable row level security;
grant select, insert, update, delete
  on public.stages, public.classes, public.class_servants, public.stage_admins
  to authenticated;

create policy "Super admin manages stages"
  on public.stages for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy "Read own stages"
  on public.stages for select to authenticated
  using (
    public.can_manage_stage(id)
    or exists (
      select 1 from public.classes c
      where c.stage_id = stages.id and c.id in (select public.my_class_ids())
    )
  );

create policy "Stage admins manage their classes"
  on public.classes for all to authenticated
  using (public.can_manage_stage(stage_id))
  with check (public.can_manage_stage(stage_id));

create policy "Servants read their classes"
  on public.classes for select to authenticated
  using (id in (select public.my_class_ids()));

create policy "Super admin assigns servants"
  on public.class_servants for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy "Read servants of own classes"
  on public.class_servants for select to authenticated
  using (class_id in (select public.my_class_ids()));

create policy "Super admin assigns stage admins"
  on public.stage_admins for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy "Read own stage assignments"
  on public.stage_admins for select to authenticated
  using (profile_id = (select auth.uid()));

create policy "Read profiles of colleagues"
  on public.profiles for select to authenticated
  using (id in (select public.my_colleague_ids()));

-- 4. Kids now follow their class. Attendance, faces and photos already check
--    the kids rules, so they follow too.
drop policy "Manage own kids, super admin manages all" on public.kids;

create policy "Read kids of own classes"
  on public.kids for select to authenticated
  using (
    (select public.is_super_admin())
    or class_id in (select public.my_class_ids())
    or (class_id is null and created_by = (select auth.uid()))
  );

create policy "Add kids to own classes"
  on public.kids for insert to authenticated
  with check (
    (select public.is_super_admin())
    or class_id in (select public.my_class_ids())
    or (class_id is null and created_by = (select auth.uid()))
  );

create policy "Change kids of own classes"
  on public.kids for update to authenticated
  using (
    (select public.is_super_admin())
    or class_id in (select public.my_class_ids())
    or (class_id is null and created_by = (select auth.uid()))
  )
  with check (
    (select public.is_super_admin())
    or class_id in (select public.my_class_ids())
    or (class_id is null and created_by = (select auth.uid()))
  );

-- The app only offers this to the owner; now the database enforces it too.
create policy "Super admin deletes kids"
  on public.kids for delete to authenticated
  using ((select public.is_super_admin()));

-- 5. Changes a person's name, role and places together, or not at all.
create function public.assign_person(
  person uuid,
  person_name text,
  new_role public.app_role,
  class_ids uuid[],
  stage_ids uuid[]
)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only the super admin can assign people'
      using errcode = '42501';
  end if;
  if new_role = 'super_admin' then
    raise exception 'The super admin role is not assigned from the app';
  end if;

  update public.profiles
  set full_name = btrim(person_name), role = new_role
  where id = person and role <> 'super_admin';
  if not found then
    raise exception 'Person not found, or is the super admin';
  end if;

  delete from public.class_servants where profile_id = person;
  delete from public.stage_admins where profile_id = person;
  if new_role = 'servant' then
    insert into public.class_servants (class_id, profile_id)
    select distinct x, person from unnest(class_ids) x;
  else
    insert into public.stage_admins (stage_id, profile_id)
    select distinct x, person from unnest(stage_ids) x;
  end if;
end;
$$;

revoke execute on function
  public.assign_person(uuid, text, public.app_role, uuid[], uuid[])
from public, anon;
grant execute on function
  public.assign_person(uuid, text, public.app_role, uuid[], uuid[])
to authenticated;

commit;
