-- وجدته: fix "no access" after login.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- 1. Newer Supabase projects don't give signed-in users access to new tables
--    by default. Row Level Security (0001) still decides which rows each user
--    sees; these grants only let the app reach the table at all.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;

-- 2. Accounts created before 0001 ran have no profile. Create the missing
--    ones: the oldest becomes super_admin if there is none yet, the rest
--    become servants.
insert into public.profiles (id, full_name, role)
select
  u.id,
  split_part(u.email, '@', 1),
  case
    when row_number() over (order by u.created_at) = 1
      and not exists (select 1 from public.profiles where role = 'super_admin')
      then 'super_admin'::public.app_role
    else 'servant'::public.app_role
  end
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- 3. Check: every account with its role.
select u.email, p.full_name, p.role
from auth.users u
left join public.profiles p on p.id = u.id
order by u.created_at;
