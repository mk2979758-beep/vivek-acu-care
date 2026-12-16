-- ============================================================================
-- Create the first administrator (run AFTER migrations 001-004)
-- ============================================================================
-- STEP 1: In Supabase Dashboard -> Authentication -> Users -> Add user ->
--         Create new user. Enter the clinic's admin email and a strong password.
--         Keep "Auto Confirm User" enabled. Copy the new user's UUID.
--
-- STEP 2: Replace the two values below, then run this SQL in the SQL Editor.
--         Use the exact email you used in Authentication.
--
-- STEP 3: Sign in at the Admin Panel URL with that email and password.
-- ============================================================================

insert into public.admin_profiles (id, email, full_name, role, is_active)
values (
  'PASTE-AUTH-USER-UUID-HERE',
  'admin@example.com',
  'Clinic Administrator',
  'admin',
  true
)
on conflict (id) do update
set
  email = excluded.email,
  full_name = excluded.full_name,
  role = 'admin',
  is_active = true,
  updated_at = now();

-- Verify the profile and the linked Auth user:
select
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.is_active,
  u.email_confirmed_at is not null as email_confirmed
from public.admin_profiles p
join auth.users u on u.id = p.id
order by p.created_at;

-- Useful administration queries (run only when needed):
-- Give a second trusted person admin access:
--   insert into public.admin_profiles (id, email, full_name, role, is_active)
--   values ('SECOND-AUTH-USER-UUID', 'second@example.com', 'Second Admin', 'admin', true);
--
-- Temporarily disable an administrator without deleting their login:
--   update public.admin_profiles set is_active = false where email = 'person@example.com';
--
-- Remove admin access completely:
--   delete from public.admin_profiles where email = 'person@example.com';
--   Then delete the user in Authentication -> Users.
