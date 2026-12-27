-- وجدته: kids (المخدومين), their photos, and attendance.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- Who sees what, until classes and stages are added:
--   super_admin  every kid
--   anyone else  only the kids they added themselves

begin;

-- 1. Kids
create table public.kids (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (btrim(full_name) <> ''),
  phone text,
  family_phone text not null check (btrim(family_phone) <> ''),
  birth_date date,
  -- Path inside the private "kid-photos" bucket: <kid id>/<time>.jpg
  photo_path text,
  created_by uuid default auth.uid()
    references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index kids_created_by_idx on public.kids (created_by);

alter table public.kids enable row level security;
grant select, insert, update, delete on public.kids to authenticated;

create policy "Manage own kids, super admin manages all"
  on public.kids for all
  to authenticated
  using (
    created_by = (select auth.uid()) or (select public.is_super_admin())
  )
  with check (
    created_by = (select auth.uid()) or (select public.is_super_admin())
  );

-- 2. Attendance: one row per kid present on a day. No row means absent.
create table public.attendance (
  kid_id uuid not null references public.kids (id) on delete cascade,
  meeting_date date not null,
  recorded_by uuid default auth.uid()
    references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (kid_id, meeting_date)
);

create index attendance_date_idx on public.attendance (meeting_date desc);

alter table public.attendance enable row level security;
grant select, insert, delete on public.attendance to authenticated;

-- The kids rules above also apply inside this check, so it only passes for
-- kids the user is allowed to see.
create policy "Attendance of visible kids"
  on public.attendance for all
  to authenticated
  using (exists (select 1 from public.kids k where k.id = kid_id))
  with check (exists (select 1 from public.kids k where k.id = kid_id));

-- 3. Photos: a private bucket. The app shows them with temporary links.
insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('kid-photos', 'kid-photos', false, 5242880, array['image/jpeg']);

create policy "Read photos of visible kids"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'kid-photos'
    and exists (
      select 1 from public.kids k
      where k.id::text = (storage.foldername(objects.name))[1]
    )
  );

create policy "Add photos of visible kids"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'kid-photos'
    and exists (
      select 1 from public.kids k
      where k.id::text = (storage.foldername(objects.name))[1]
    )
  );

create policy "Delete photos of visible kids"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'kid-photos'
    and exists (
      select 1 from public.kids k
      where k.id::text = (storage.foldername(objects.name))[1]
    )
  );

commit;
