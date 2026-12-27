-- وجدته: record "absent" too, not only "present".
-- Run once in Supabase after 0004: SQL Editor → New query → paste → Run.
--
-- present = true   the kid came
-- present = false  a servant marked the kid absent
-- no row           nobody marked the kid; counts as absent if there was a
--                  meeting that day
-- Attendance saved before this stays "present".

begin;

alter table public.attendance
  add column present boolean not null default true;

-- Needed to change a day from absent to present and back. The security rule
-- from 0003 already covers updates.
grant update on public.attendance to authenticated;

commit;
