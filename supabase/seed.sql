-- TaskFlow local seed: the "Pixel Studio" demo workspace (PRD §20).
--
-- Runs after migrations on `supabase db reset`, for LOCAL DEVELOPMENT ONLY.
-- It mirrors src/lib/sample-data.ts; M7 deletes that file and the app reads
-- this data through Supabase instead. Production gets its demo data from the
-- per-visitor demo copy (M13), never from this file.
--
-- Local sign-in (test accounts, local stack only):
--   alex@pixelstudio.example   owner    ┐
--   sarah@pixelstudio.example  admin    │
--   david@pixelstudio.example  member   ├ password: taskflow-local-dev
--   lena@pixelstudio.example   member   │
--   marco@pixelstudio.example  member   │
--   riley@otheragency.example  owner of a DIFFERENT workspace, for checking
--                              that workspaces can't see each other
--
-- Dates are relative to the day you reset, so "overdue" and "upcoming" always
-- have something in them. Fixed UUIDs keep URLs stable between resets.

-- Seeded history is written by hand: stop triggers from adding their own
-- activity and notifications for these inserts.
select set_config('taskflow.bulk_load', 'on', false);

-- ── Users ────────────────────────────────────────────────────────────────────
-- Inserting into auth.users fires on_auth_user_created, which creates profiles.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', u.id::uuid, 'authenticated', 'authenticated', u.email,
  extensions.crypt('taskflow-local-dev', extensions.gen_salt('bf')), now() - interval '90 days',
  '{"provider": "email", "providers": ["email"]}'::jsonb,
  jsonb_build_object('full_name', u.full_name, 'time_zone', u.time_zone),
  now() - interval '90 days', now() - interval '90 days',
  '', '', '', ''
from (values
  ('a0000000-0000-4000-8000-000000000001', 'alex@pixelstudio.example',  'Alex Morgan',  'Europe/London'),
  ('a0000000-0000-4000-8000-000000000002', 'sarah@pixelstudio.example', 'Sarah Chen',   'Europe/London'),
  ('a0000000-0000-4000-8000-000000000003', 'david@pixelstudio.example', 'David Okafor', 'Europe/London'),
  ('a0000000-0000-4000-8000-000000000004', 'lena@pixelstudio.example',  'Lena Fischer', 'Europe/Berlin'),
  ('a0000000-0000-4000-8000-000000000005', 'marco@pixelstudio.example', 'Marco Rossi',  'Europe/Rome'),
  ('a0000000-0000-4000-8000-000000000006', 'riley@otheragency.example', 'Riley Brooks', 'America/New_York')
) as u (id, email, full_name, time_zone);

-- Email sign-in needs a matching identity row.
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email',
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       now(), now(), now()
from auth.users u
where u.email like '%.example';

update public.profiles p
set job_title = t.job_title
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'Agency Director'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'Project Manager'),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'Product Designer'),
  ('a0000000-0000-4000-8000-000000000004'::uuid, 'Frontend Developer'),
  ('a0000000-0000-4000-8000-000000000005'::uuid, 'Content Strategist'),
  ('a0000000-0000-4000-8000-000000000006'::uuid, 'Founder')
) as t (id, job_title)
where p.id = t.id;

-- ── Workspaces and members ───────────────────────────────────────────────────
insert into public.workspaces (id, name, created_by, created_at) values
  ('b0000000-0000-4000-8000-000000000001', 'Pixel Studio', 'a0000000-0000-4000-8000-000000000001', now() - interval '90 days'),
  ('b0000000-0000-4000-8000-000000000002', 'Other Agency', 'a0000000-0000-4000-8000-000000000006', now() - interval '60 days');

insert into public.workspace_members (workspace_id, user_id, role, joined_at) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'owner',  now() - interval '90 days'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'admin',  now() - interval '88 days'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'member', now() - interval '85 days'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'member', now() - interval '80 days'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'member', now() - interval '70 days'),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006', 'owner',  now() - interval '60 days');

-- ── Pixel Studio's projects, tasks, comments, history, notifications ────────
-- The same content every demo copy gets (private.populate_demo_workspace, in
-- the demo_workspaces migration), here with the seed's stable UUIDs.
select private.populate_demo_workspace(
  'b0000000-0000-4000-8000-000000000001',
  array[
    'a0000000-0000-4000-8000-000000000001',  -- Alex
    'a0000000-0000-4000-8000-000000000002',  -- Sarah
    'a0000000-0000-4000-8000-000000000003',  -- David
    'a0000000-0000-4000-8000-000000000004',  -- Lena
    'a0000000-0000-4000-8000-000000000005'   -- Marco
  ]::uuid[],
  p_fixed_ids => true
);

-- ── Other Agency ─────────────────────────────────────────────────────────────
-- The other workspace has one project, so isolation is visible in the UI.
insert into public.projects (id, workspace_id, name, client_name, status, owner_id, color, start_date, due_date)
values ('c0000000-0000-4000-8000-000000000099', 'b0000000-0000-4000-8000-000000000002',
        'Confidential Pitch', 'Secret Client Ltd.', 'active', 'a0000000-0000-4000-8000-000000000006', 'rose',
        current_date - 3, current_date + 30);

insert into public.tasks (id, workspace_id, project_id, title, created_by, status, priority, assignee_id, due_date)
values ('d0000000-0000-4000-8000-000000000099', 'b0000000-0000-4000-8000-000000000002',
        'c0000000-0000-4000-8000-000000000099', 'Draft pitch deck', 'a0000000-0000-4000-8000-000000000006',
        'in_progress', 'high', 'a0000000-0000-4000-8000-000000000006', current_date + 2);

select set_config('taskflow.bulk_load', '', false);

-- Deadline notifications the hourly job would create (overdue, due soon), so
-- the demo has them from the start instead of after the next :05.
select private.generate_deadline_notifications();
