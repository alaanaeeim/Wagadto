-- وجدته: login by phone number, servants' details, and churches.
-- Run once in Supabase after 0006: SQL Editor → New query → paste → Run.
-- Then deploy the new version of the manage-person function.
--
-- Everything now belongs to a church, so more churches can be added later.
-- What exists today goes to one first church; rename it any time in the
-- "churches" table. An account without a church (someone who signed up by
-- themselves) can't see or add anything.

begin;

-- 1. Churches
create table public.churches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  created_at timestamptz not null default now()
);
insert into public.churches (name) values ('كنيستنا');

-- 2. People: phone (their login), birth date, photo, first password
alter table public.profiles
  add column church_id uuid references public.churches (id) on delete restrict,
  add column phone text unique check (phone ~ '^01[0125][0-9]{8}$'),
  add column birth_date date,
  -- Path inside the private "person-photos" bucket: <profile id>/<time>.jpg
  add column photo_path text,
  -- True while they still have the password that was sent to them.
  add column must_change_password boolean not null default false;

update public.profiles p set church_id = (select id from public.churches)
where p.role <> 'servant'
  or exists (select 1 from public.class_servants s where s.profile_id = p.id)
  or exists (select 1 from public.kids k where k.created_by = p.id);

create function public.my_church_id()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select church_id from public.profiles where id = (select auth.uid());
$$;
revoke execute on function public.my_church_id() from public, anon;
grant execute on function public.my_church_id() to authenticated;

alter table public.churches enable row level security;
grant select, insert, update, delete on public.churches to authenticated;
create policy "Super admin manages churches"
  on public.churches for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "Read own church"
  on public.churches for select to authenticated
  using (id = (select public.my_church_id()));

-- 3. Stages belong to a church, and classes follow their stage. Two churches
--    can both have a stage with the same name.
alter table public.stages add column church_id uuid
  references public.churches (id) on delete restrict;
update public.stages set church_id = (select id from public.churches);
alter table public.stages
  alter column church_id set default public.my_church_id(),
  alter column church_id set not null,
  drop constraint stages_name_key,
  add constraint stages_church_name_key unique (church_id, name);

-- 4. Kids: the church of their class, or of whoever adds them.
alter table public.kids add column church_id uuid
  references public.churches (id) on delete restrict;
update public.kids set church_id = (select id from public.churches);
alter table public.kids alter column church_id set not null;
create index kids_church_idx on public.kids (church_id);

create function public.set_kid_church()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.class_id is not null then
    select s.church_id into new.church_id
    from public.classes c join public.stages s on s.id = c.stage_id
    where c.id = new.class_id;
  elsif tg_op = 'INSERT' then
    new.church_id := public.my_church_id();
  else
    new.church_id := old.church_id;
  end if;
  return new;
end;
$$;
create trigger set_kid_church
  before insert or update of class_id, church_id on public.kids
  for each row execute function public.set_kid_church();

-- 5. Choosing a new password ends "must change password". When the owner
--    resets one, the manage-person function turns it back on afterwards.
create function public.handle_password_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set must_change_password = false
  where id = new.id and must_change_password;
  return new;
end;
$$;
create trigger on_auth_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function public.handle_password_change();

-- 6. assign_person also saves the phone and birth date, gives a new person
--    the owner's church, and refuses places of another church.
drop function public.assign_person(
  uuid, text, public.app_role, uuid[], uuid[]
);
create function public.assign_person(
  person uuid,
  person_name text,
  person_phone text,
  person_birth_date date,
  new_role public.app_role,
  class_ids uuid[],
  stage_ids uuid[]
)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  church uuid;
begin
  if not public.is_super_admin() then
    raise exception 'Only the super admin can assign people'
      using errcode = '42501';
  end if;
  if new_role = 'super_admin' then
    raise exception 'The super admin role is not assigned from the app';
  end if;

  update public.profiles
  set full_name = btrim(person_name),
      phone = person_phone,
      birth_date = person_birth_date,
      role = new_role,
      church_id = coalesce(church_id, public.my_church_id())
  where id = person and role <> 'super_admin'
  returning church_id into church;
  if not found then
    raise exception 'Person not found, or is the super admin';
  end if;

  delete from public.class_servants where profile_id = person;
  delete from public.stage_admins where profile_id = person;
  if new_role = 'servant' then
    if exists (
      select 1 from public.classes c
      join public.stages s on s.id = c.stage_id
      where c.id = any (class_ids) and s.church_id is distinct from church
    ) then
      raise exception 'A class belongs to another church';
    end if;
    insert into public.class_servants (class_id, profile_id)
    select distinct x, person from unnest(class_ids) x;
  else
    if exists (
      select 1 from public.stages s
      where s.id = any (stage_ids) and s.church_id is distinct from church
    ) then
      raise exception 'A stage belongs to another church';
    end if;
    insert into public.stage_admins (stage_id, profile_id)
    select distinct x, person from unnest(stage_ids) x;
  end if;
end;
$$;
revoke execute on function public.assign_person(
  uuid, text, text, date, public.app_role, uuid[], uuid[]
) from public, anon;
grant execute on function public.assign_person(
  uuid, text, text, date, public.app_role, uuid[], uuid[]
) to authenticated;

-- 7. Photos of people: seen by whoever can see the person, saved by the owner.
insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('person-photos', 'person-photos', false, 5242880, array['image/jpeg']);

create policy "Read photos of visible people"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'person-photos'
    and exists (
      select 1 from public.profiles p
      where p.id::text = (storage.foldername(objects.name))[1]
    )
  );
create policy "Super admin adds photos of people"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'person-photos' and (select public.is_super_admin())
  );
create policy "Super admin deletes photos of people"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'person-photos' and (select public.is_super_admin())
  );

commit;
