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

-- Seeded history is written by hand below: stop triggers from adding their own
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

-- ── Projects ─────────────────────────────────────────────────────────────────
insert into public.projects
  (id, workspace_id, name, client_name, status, owner_id, color, description, start_date, due_date, created_at, updated_at)
select
  p.id::uuid, 'b0000000-0000-4000-8000-000000000001', p.name, p.client, p.status::public.project_status,
  ('a0000000-0000-4000-8000-00000000000' || p.owner)::uuid, p.color::public.project_color, p.description,
  current_date + p.start_in, current_date + p.due_in,
  now() - make_interval(days => p.created_ago), now() - make_interval(days => least(p.created_ago, 2))
from (values
  ('c0000000-0000-4000-8000-000000000001', 'Website Redesign', 'Northwind Coffee Co.', 'active', 2, 'blue',
   'Rebuild the marketing site on a modern stack with a clearer menu and online ordering entry point.', -45, 21, 48),
  ('c0000000-0000-4000-8000-000000000002', 'Brand Identity', 'Harbor & Pine Interiors', 'active', 3, 'violet',
   'New logo, colour palette and typography for the studio''s relaunch.', -40, 9, 42),
  ('c0000000-0000-4000-8000-000000000003', 'Social Media Campaign', 'Fieldnote Outdoor', 'planning', 2, 'green',
   'Spring launch campaign across Instagram and TikTok for the new trail-running line.', 5, 45, 6),
  ('c0000000-0000-4000-8000-000000000004', 'Mobile App Landing Page', 'Tempo Fitness', 'completed', 4, 'amber',
   'Single landing page announcing the Tempo app, with store links and a waitlist form.', -75, -14, 78),
  ('c0000000-0000-4000-8000-000000000005', 'Annual Report Design', 'Greenline Energy', 'on_hold', 1, 'slate',
   'Print and web layout for the 2026 sustainability report. Paused until the client sends final figures.', -10, 60, 14),
  ('c0000000-0000-4000-8000-000000000006', 'Holiday Campaign 2025', 'Northwind Coffee Co.', 'archived', 5, 'rose',
   'Seasonal email and social campaign. Delivered and archived.', -360, -330, 365)
) as p (id, name, client, status, owner, color, description, start_in, due_in, created_ago);

-- The other workspace has one project, so isolation is visible in the UI.
insert into public.projects (id, workspace_id, name, client_name, status, owner_id, color, start_date, due_date)
values ('c0000000-0000-4000-8000-000000000099', 'b0000000-0000-4000-8000-000000000002',
        'Confidential Pitch', 'Secret Client Ltd.', 'active', 'a0000000-0000-4000-8000-000000000006', 'rose',
        current_date - 3, current_date + 30);

-- ── Tasks ────────────────────────────────────────────────────────────────────
-- done_ago: days since completion (done tasks only). Done tasks were created a
-- week before they were completed; open tasks two weeks ago, or when their
-- project was created if that was more recent.
insert into public.tasks
  (id, workspace_id, project_id, title, description, assignee_id, created_by, status, priority,
   due_date, completed_at, created_at, updated_at)
select
  ('d0000000-0000-4000-8000-0000000000' || lpad(t.n::text, 2, '0'))::uuid,
  'b0000000-0000-4000-8000-000000000001',
  ('c0000000-0000-4000-8000-00000000000' || t.project)::uuid,
  t.title, t.description,
  case when t.assignee is null then null else ('a0000000-0000-4000-8000-00000000000' || t.assignee)::uuid end,
  ('a0000000-0000-4000-8000-00000000000' || t.creator)::uuid,
  t.status::public.task_status, t.priority::public.task_priority,
  current_date + t.due_in,
  case when t.done_ago is null then null
       else now() - make_interval(days => t.done_ago) - interval '90 minutes' end,
  case when t.done_ago is null then now() - make_interval(days => case when t.project = 3 then 6 else 14 end)
       else now() - make_interval(days => t.done_ago + 7) end,
  case when t.done_ago is null then now() - interval '1 day'
       else now() - make_interval(days => t.done_ago) - interval '90 minutes' end
from (values
  -- n, project, title, description, assignee, creator, status, priority, due_in, done_ago
  -- Website Redesign (active)
  (1,  1, 'Stakeholder interviews', 'Interview the owner, two baristas and the online-orders lead about what the site must do.', 2, 2, 'done', 'high', -40, 41),
  (2,  1, 'Audit existing website', 'List every page, its traffic and what to keep, merge or drop.', 5, 2, 'done', 'medium', -25, 24),
  (3,  1, 'Create wireframes', 'Low-fidelity wireframes for home, menu, locations and about.', 3, 2, 'done', 'high', -10, 10),
  (4,  1, 'Set up staging environment', 'Preview deployments for every branch so the client can review.', 4, 4, 'done', 'medium', -2, 3),
  (5,  1, 'Design homepage', 'High-fidelity homepage in light and dark, based on the approved wireframes.', 3, 2, 'in_review', 'high', 1, null),
  (6,  1, 'Develop responsive layout', 'Build the page grid and breakpoints from the design tokens.', 4, 2, 'in_progress', 'high', 5, null),
  (7,  1, 'Implement navigation', 'Header, mobile menu and footer, keyboard accessible.', 4, 2, 'todo', 'medium', 8, null),
  (8,  1, 'QA testing', 'Cross-browser and device testing before launch.', null, 2, 'todo', 'medium', 18, null),
  -- Brand Identity (active)
  (9,  2, 'Brand discovery', 'Workshop with the founders on values, audience and tone.', 3, 3, 'done', 'high', -33, 33),
  (10, 2, 'Competitor brand review', 'Collect and annotate ten competitor identities.', 5, 3, 'done', 'low', -26, 26),
  (11, 2, 'Moodboard', 'Two moodboard directions for the client to choose from.', 3, 3, 'done', 'medium', -20, 20),
  (12, 2, 'Color palette exploration', 'Primary and accent palettes, checked for contrast.', 3, 3, 'done', 'medium', -5, 5),
  (13, 2, 'Logo concepts', 'Three logo concepts with usage examples. Client asked for one more round.', 3, 3, 'in_progress', 'urgent', -2, null),
  (14, 2, 'Client presentation', 'Present the chosen direction and get sign-off.', 1, 2, 'todo', 'high', 4, null),
  (15, 2, 'Brand guidelines', 'Guidelines PDF: logo use, colour, type, voice.', 5, 3, 'todo', 'high', 6, null),
  (16, 2, 'Final assets', 'Export logo files, social templates and stationery.', null, 3, 'todo', 'medium', 9, null),
  -- Social Media Campaign (planning)
  (17, 3, 'Audience research', 'Summarise who buys trail-running gear and where they spend time online.', 5, 2, 'done', 'medium', -1, 2),
  (18, 3, 'Campaign strategy', 'Goals, channels, budget split and success metrics.', 2, 2, 'in_progress', 'high', 3, null),
  (19, 3, 'Approve campaign budget', 'Review the media budget with the client and approve it.', 1, 2, 'todo', 'urgent', 2, null),
  (20, 3, 'Content calendar', 'Six-week posting calendar across both channels.', 5, 2, 'todo', 'medium', 10, null),
  (21, 3, 'Creative assets', 'Photo selects, short videos and post templates.', 3, 2, 'todo', 'medium', null, null),
  (22, 3, 'Scheduling', 'Load the approved posts into the scheduling tool.', null, 2, 'todo', 'low', null, null),
  -- Mobile App Landing Page (completed)
  (23, 4, 'Research', 'Review competitor app pages and the client''s brand kit.', 5, 4, 'done', 'medium', -60, 60),
  (24, 4, 'UI design', 'Landing page design, desktop and mobile.', 3, 4, 'done', 'high', -45, 45),
  (25, 4, 'Copywriting', 'Headline, feature blurbs and FAQ.', 5, 4, 'done', 'medium', -36, 35),
  (26, 4, 'Development', 'Build the page and the waitlist form.', 4, 4, 'done', 'high', -30, 30),
  (27, 4, 'QA', 'Test the form, store links and page speed.', 4, 4, 'done', 'medium', -19, 18),
  (28, 4, 'Analytics setup', 'Track waitlist sign-ups and store-link clicks.', 4, 4, 'done', 'low', -17, 16),
  (29, 4, 'Launch', 'Go live and hand over to the client.', 2, 4, 'done', 'urgent', -14, 15),
  -- Annual Report Design (on hold)
  (30, 5, 'Gather content from client', 'Chase the final figures and photography from the client.', 1, 1, 'todo', 'high', -5, null),
  (31, 5, 'Report layout concepts', 'Two layout directions for the print edition.', 3, 1, 'todo', 'low', null, null),
  -- Holiday Campaign 2025 (archived)
  (32, 6, 'Holiday email series', 'Three-part email series for December.', 5, 5, 'done', 'high', -335, 336),
  (33, 6, 'Seasonal social posts', 'Twelve posts for the holiday period.', 3, 5, 'done', 'medium', -332, 333)
) as t (n, project, title, description, assignee, creator, status, priority, due_in, done_ago);

insert into public.tasks (id, workspace_id, project_id, title, created_by, status, priority, assignee_id, due_date)
values ('d0000000-0000-4000-8000-000000000099', 'b0000000-0000-4000-8000-000000000002',
        'c0000000-0000-4000-8000-000000000099', 'Draft pitch deck', 'a0000000-0000-4000-8000-000000000006',
        'in_progress', 'high', 'a0000000-0000-4000-8000-000000000006', current_date + 2);

-- ── Comments ─────────────────────────────────────────────────────────────────
insert into public.task_comments (workspace_id, task_id, user_id, content, created_at) values
  ('b0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000003',
   'Uploaded round two to the shared folder. Concept B is my pick.', now() - interval '26 hours'),
  ('b0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000002',
   'Client prefers B too, but wants a heavier wordmark. Can we try one more variation?', now() - interval '5 hours'),
  ('b0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000003',
   'Ready for review. Dark mode is in the second frame.', now() - interval '2 hours');

-- ── Activity history ─────────────────────────────────────────────────────────
insert into public.activities
  (workspace_id, actor_id, action, entity_type, entity_id, project_id, task_id, description, metadata, created_at)
select
  'b0000000-0000-4000-8000-000000000001',
  ('a0000000-0000-4000-8000-00000000000' || a.actor)::uuid,
  a.action::public.activity_action, a.entity_type::public.entity_type,
  coalesce(
    case when a.task is null then null else ('d0000000-0000-4000-8000-0000000000' || lpad(a.task::text, 2, '0'))::uuid end,
    ('c0000000-0000-4000-8000-00000000000' || a.project)::uuid
  ),
  ('c0000000-0000-4000-8000-00000000000' || a.project)::uuid,
  case when a.task is null then null else ('d0000000-0000-4000-8000-0000000000' || lpad(a.task::text, 2, '0'))::uuid end,
  a.description, a.metadata::jsonb, now() - make_interval(mins => a.minutes_ago)
from (values
  (3, 'task_status_changed',   'task',    1, 5,    'Moved task “Design homepage” to In review', '{"from": "in_progress", "to": "in_review"}', 120),
  (2, 'comment_added',         'comment', 2, 13,   'Commented on “Logo concepts”', '{}', 300),
  (2, 'task_assigned',         'task',    2, 15,   'Assigned task “Brand guidelines”', '{}', 1560),
  (5, 'task_completed',        'task',    3, 17,   'Completed task “Audience research”', '{}', 2880),
  (2, 'task_deadline_changed', 'task',    2, 13,   'Changed the deadline of “Logo concepts”', '{}', 2970),
  (4, 'task_completed',        'task',    1, 4,    'Completed task “Set up staging environment”', '{}', 4320),
  (3, 'task_completed',        'task',    2, 12,   'Completed task “Color palette exploration”', '{}', 7200),
  (2, 'task_created',          'task',    3, 18,   'Created task “Campaign strategy”', '{}', 8640),
  (2, 'project_created',       'project', 3, null, 'Created project “Social Media Campaign”', '{}', 8645),
  (1, 'project_archived',      'project', 6, null, 'Archived project “Holiday Campaign 2025”', '{}', 432000)
) as a (actor, action, entity_type, project, task, description, metadata, minutes_ago);

-- ── Notifications ────────────────────────────────────────────────────────────
insert into public.notifications (workspace_id, user_id, type, title, message, entity_type, entity_id, read_at, created_at) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'task_assigned',
   'New task assigned to you', '“Approve campaign budget” is now yours.', 'task', 'd0000000-0000-4000-8000-000000000019',
   null, now() - interval '6 days'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'task_assigned',
   'New task assigned to you', '“Client presentation” is now yours.', 'task', 'd0000000-0000-4000-8000-000000000014',
   now() - interval '3 days', now() - interval '4 days'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'task_status_changed',
   'Task status changed', '“Design homepage” moved to In review.', 'task', 'd0000000-0000-4000-8000-000000000005',
   null, now() - interval '2 hours');

select set_config('taskflow.bulk_load', '', false);

-- Deadline notifications the hourly job would create (overdue, due soon), so
-- the demo has them from the start instead of after the next :05.
select private.generate_deadline_notifications();
