-- وجدته: face data for taking attendance with the camera.
-- Run once in Supabase after 0003: SQL Editor → New query → paste → Run.
--
-- Each kid has up to three rows (front, right, left). A row holds 128 numbers
-- that describe the face, not a photo. This is biometric data of children:
-- get the family's consent first. Deleting the kid deletes it.

begin;

create table public.kid_faces (
  kid_id uuid not null references public.kids (id) on delete cascade,
  angle text not null check (angle in ('front', 'right', 'left')),
  embedding real[] not null check (cardinality(embedding) = 128),
  updated_at timestamptz not null default now(),
  primary key (kid_id, angle)
);

alter table public.kid_faces enable row level security;
grant select, insert, update, delete on public.kid_faces to authenticated;

-- The kids rules also apply inside this check, so it only passes for kids the
-- user is allowed to see.
create policy "Faces of visible kids"
  on public.kid_faces for all
  to authenticated
  using (exists (select 1 from public.kids k where k.id = kid_id))
  with check (exists (select 1 from public.kids k where k.id = kid_id));

commit;
