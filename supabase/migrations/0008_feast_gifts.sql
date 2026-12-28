-- وجدته: feast gifts. Each child stands before the camera, gets a random
-- banknote, and a card with their photo that is kept for printing.
-- Run once in Supabase after 0007: SQL Editor → New query → paste → Run.
--
-- Only the super admin can use any of this, and only for their own church.

begin;

-- 1. Tables
create table public.feasts (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null default public.my_church_id()
    references public.churches (id) on delete restrict,
  title text not null check (btrim(title) <> ''),
  feast_date date not null,
  created_at timestamptz not null default now(),
  unique (church_id, feast_date)
);

-- How many banknotes of each value there are to give.
create table public.feast_notes (
  feast_id uuid not null references public.feasts (id) on delete cascade,
  value int not null check (value > 0),
  total int not null check (total >= 0),
  primary key (feast_id, value)
);

create table public.feast_cards (
  -- Chosen by the phone, so asking again after a lost answer gives the same
  -- card and not a second gift.
  id uuid primary key,
  feast_id uuid not null references public.feasts (id) on delete cascade,
  number int not null,
  value int not null,
  -- Null for a guest. The name is a copy, so the card outlives the kid's row.
  kid_id uuid references public.kids (id) on delete set null,
  name text check (btrim(name) <> ''),
  -- Path inside the private "feast-photos" bucket: <feast id>/<card id>.jpg
  photo_path text,
  created_by uuid default auth.uid()
    references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (feast_id, number),
  unique (feast_id, kid_id)
);
create index feast_cards_kid_idx on public.feast_cards (kid_id);

-- Faces that already got a gift. No one can read these, not even the app; only
-- draw_gift compares with them, and they are deleted a week later.
create table public.feast_faces (
  card_id uuid primary key references public.feast_cards (id) on delete cascade,
  embedding real[] not null check (cardinality(embedding) = 128),
  created_at timestamptz not null default now()
);

-- 2. Rules
alter table public.feasts enable row level security;
alter table public.feast_notes enable row level security;
alter table public.feast_cards enable row level security;
alter table public.feast_faces enable row level security;
revoke all on public.feast_faces from public, anon, authenticated;
grant select, insert on public.feasts to authenticated;
grant select, insert, update on public.feast_notes to authenticated;
-- Cards are only made by draw_gift, and their value never changes.
revoke all on public.feast_cards from anon, authenticated;
grant select, delete on public.feast_cards to authenticated;
grant update (kid_id, name, photo_path) on public.feast_cards to authenticated;

create policy "Super admin manages feasts of own church"
  on public.feasts for all to authenticated
  using (
    (select public.is_super_admin())
    and church_id = (select public.my_church_id())
  )
  with check (
    (select public.is_super_admin())
    and church_id = (select public.my_church_id())
  );
create policy "Notes of visible feasts"
  on public.feast_notes for all to authenticated
  using (exists (select 1 from public.feasts f where f.id = feast_id))
  with check (exists (select 1 from public.feasts f where f.id = feast_id));
create policy "Cards of visible feasts"
  on public.feast_cards for all to authenticated
  using (exists (select 1 from public.feasts f where f.id = feast_id))
  with check (exists (select 1 from public.feasts f where f.id = feast_id));

-- 3. Gives a random gift out of the notes that are left. More notes left of a
--    value means more chance of it. Returns the card, and whether this child
--    had it already.
create function public.draw_gift(
  p_card uuid,
  p_feast uuid,
  p_kid uuid,
  p_face real[],
  -- The person holding the phone said it is a different child.
  p_different boolean
)
returns table (card_id uuid, already boolean)
language plpgsql security definer set search_path = ''
as $$
declare
  found_card uuid;
  gift int;
  kid public.kids;
begin
  if not public.is_super_admin() then
    raise exception 'Only the super admin gives gifts' using errcode = '42501';
  end if;
  -- One at a time, so two phones never give the same last note.
  perform 1 from public.feasts f
  where f.id = p_feast and f.church_id = public.my_church_id()
  for update;
  if not found then
    raise exception 'Feast not found' using errcode = '42501';
  end if;

  delete from public.feast_faces f
  where f.created_at < now() - interval '7 days';

  -- The same request again, after its answer was lost.
  if exists (
    select 1 from public.feast_cards c
    where c.id = p_card and c.feast_id = p_feast
  ) then
    return query select p_card, false;
    return;
  end if;

  select k.* into kid from public.kids k
  where k.id = p_kid and k.church_id = public.my_church_id();

  select c.id into found_card from public.feast_cards c
  where c.feast_id = p_feast and c.kid_id = kid.id;
  if found_card is null and not p_different then
    -- Faces arrive with length 1, so this sum is their similarity.
    select s.card_id into found_card
    from (
      select f.card_id, sum(a.x * b.x) as score
      from public.feast_faces f
      join public.feast_cards c on c.id = f.card_id and c.feast_id = p_feast
      cross join lateral unnest(f.embedding) with ordinality a (x, i)
      join unnest(p_face) with ordinality b (x, i) on b.i = a.i
      group by f.card_id
    ) s
    where s.score >= 0.6
    order by s.score desc
    limit 1;
  end if;
  if found_card is not null then
    if not p_different then
      return query select found_card, true;
      return;
    end if;
    kid := null;
  end if;

  select n.value into gift
  from public.feast_notes n
  cross join lateral (
    select n.total - count(*) as remaining from public.feast_cards c
    where c.feast_id = p_feast and c.value = n.value
  ) r
  where n.feast_id = p_feast and r.remaining > 0
  order by -ln(1 - random()) / r.remaining
  limit 1;
  if gift is null then
    raise exception 'no_gifts_left' using errcode = 'P0002';
  end if;

  insert into public.feast_cards (id, feast_id, number, value, kid_id, name)
  values (
    p_card, p_feast,
    (select coalesce(max(c.number), 0) + 1 from public.feast_cards c
     where c.feast_id = p_feast),
    gift, kid.id, kid.full_name
  );
  insert into public.feast_faces (card_id, embedding) values (p_card, p_face);
  return query select p_card, false;
end;
$$;

-- Called when the feast screen opens, for when no more gifts are drawn.
create function public.forget_feast_faces()
returns void
language sql security definer set search_path = ''
as $$
  delete from public.feast_faces where created_at < now() - interval '7 days';
$$;

revoke execute on function
  public.draw_gift(uuid, uuid, uuid, real[], boolean),
  public.forget_feast_faces()
from public, anon;
grant execute on function
  public.draw_gift(uuid, uuid, uuid, real[], boolean),
  public.forget_feast_faces()
to authenticated;

-- 4. Photos of the cards
insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('feast-photos', 'feast-photos', false, 5242880, array['image/jpeg']);

create policy "Read photos of visible feasts"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'feast-photos'
    and exists (
      select 1 from public.feasts f
      where f.id::text = (storage.foldername(objects.name))[1]
    )
  );
create policy "Add photos of visible feasts"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'feast-photos'
    and exists (
      select 1 from public.feasts f
      where f.id::text = (storage.foldername(objects.name))[1]
    )
  );
create policy "Delete photos of visible feasts"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'feast-photos'
    and exists (
      select 1 from public.feasts f
      where f.id::text = (storage.foldername(objects.name))[1]
    )
  );

commit;
