-- Demo workspaces (M13, PRD §20): "Try the demo" without signing up.
--
-- Each visitor gets a guest session (Supabase anonymous sign-in) and their
-- OWN copy of Pixel Studio: they can drag cards, complete tasks and delete
-- projects without affecting anyone else, and there's no shared password to
-- leak or reset. Copies are deleted after 24 hours.
--
--   * private.populate_demo_workspace(): the Pixel Studio content, written
--     once. The local seed and every demo copy both use it, so they can't
--     drift apart. Dates are relative to today, so "overdue" and "due this
--     week" always have something in them.
--   * public.start_demo(): the one RPC. Guest sessions only, idempotent.
--   * The four teammates of each copy are guest users too: no email, no
--     password, no identity, so nobody can sign in as them, and the same
--     cleanup that removes the visitor removes them.
--   * Guests can't create real workspaces, and demo workspaces can't send
--     invitations (a demo link would otherwise reach real inboxes).

-- ── Marking demo workspaces ──────────────────────────────────────────────────
alter table public.workspaces add column is_demo boolean not null default false;

comment on column public.workspaces.is_demo is
  'A per-visitor demo copy (start_demo). Deleted 24 hours after creation.';

-- The hourly cleanup looks for old demo workspaces only: a small partial index.
create index workspaces_demo_created_at_idx on public.workspaces (created_at) where is_demo;

-- ── Deadline notifications for one workspace ─────────────────────────────────
-- Same job as before, plus an optional workspace filter, so a new demo gets
-- its "overdue" and "due soon" notices at once without scanning every task.
-- (A different signature is a different function: drop, then recreate.)
drop function private.generate_deadline_notifications();

create function private.generate_deadline_notifications(p_workspace_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  created integer;
begin
  with candidates as (
    select
      t.id as task_id,
      t.workspace_id,
      t.assignee_id,
      t.title,
      t.due_date,
      -- "Today" for the person being notified, in their own time zone.
      (now() at time zone p.time_zone)::date as local_today
    from public.tasks t
    join public.projects pr on pr.id = t.project_id
    join public.profiles p on p.id = t.assignee_id
    where t.status <> 'done'
      and t.due_date is not null
      and t.assignee_id is not null
      and pr.status <> 'archived'
      and (p_workspace_id is null or t.workspace_id = p_workspace_id)
  ),
  due_soon as (
    select
      workspace_id, assignee_id, task_id, 'task_due_soon'::public.notification_type as type,
      'Deadline approaching' as title,
      format('“%s” is due %s.', title, case when due_date = local_today then 'today' else 'tomorrow' end) as message,
      format('task_due_soon:%s:%s', task_id, due_date) as dedupe_key
    from candidates
    where due_date between local_today and local_today + 1
  ),
  overdue as (
    select
      workspace_id, assignee_id, task_id, 'task_overdue'::public.notification_type,
      'Task overdue',
      format('“%s” was due %s.', title, to_char(due_date, 'FMMon FMDD')),
      format('task_overdue:%s:%s', task_id, due_date)
    from candidates
    where due_date < local_today
  ),
  inserted as (
    insert into public.notifications (workspace_id, user_id, type, title, message, entity_type, entity_id, dedupe_key)
    select workspace_id, assignee_id, type, title, message, 'task', task_id, dedupe_key
    from (select * from due_soon union all select * from overdue) as n
    on conflict (user_id, dedupe_key) do nothing
    returning 1
  )
  select count(*) into created from inserted;
  return created;
end;
$$;

revoke all on function private.generate_deadline_notifications(uuid) from public, anon, authenticated;

-- ── The Pixel Studio content ─────────────────────────────────────────────────
/**
 * Fills an existing workspace with the Pixel Studio projects, tasks, comments,
 * history and notifications. p_people are the five members, in this order:
 * Alex (owner), Sarah, David, Lena, Marco; all must already be members.
 * p_fixed_ids: use the seed's stable UUIDs (local dev and tests) instead of
 * fresh ones (demo copies).
 */
create function private.populate_demo_workspace(
  p_workspace_id uuid,
  p_people uuid[],
  p_fixed_ids boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_bulk_load text := coalesce(current_setting('taskflow.bulk_load', true), '');
  project_ids uuid[];
  task_ids uuid[];
begin
  if array_length(p_people, 1) is distinct from 5 then
    raise exception 'populate_demo_workspace needs exactly five people';
  end if;

  select array_agg(case when p_fixed_ids then ('c0000000-0000-4000-8000-00000000000' || n)::uuid
                        else gen_random_uuid() end order by n)
    into project_ids from generate_series(1, 6) as n;
  select array_agg(case when p_fixed_ids then ('d0000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid
                        else gen_random_uuid() end order by n)
    into task_ids from generate_series(1, 33) as n;

  -- The history below is written by hand: stop triggers from adding their own
  -- activity and notifications for these inserts (restored at the end).
  perform set_config('taskflow.bulk_load', 'on', true);

  -- ── Projects ──
  insert into public.projects
    (id, workspace_id, name, client_name, status, owner_id, color, description, start_date, due_date, created_at, updated_at)
  select
    project_ids[p.n], p_workspace_id, p.name, p.client, p.status::public.project_status,
    p_people[p.owner], p.color::public.project_color, p.description,
    current_date + p.start_in, current_date + p.due_in,
    now() - make_interval(days => p.created_ago), now() - make_interval(days => least(p.created_ago, 2))
  from (values
    (1, 'Website Redesign', 'Northwind Coffee Co.', 'active', 2, 'blue',
     'Rebuild the marketing site on a modern stack with a clearer menu and online ordering entry point.', -45, 21, 48),
    (2, 'Brand Identity', 'Harbor & Pine Interiors', 'active', 3, 'violet',
     'New logo, colour palette and typography for the studio''s relaunch.', -40, 9, 42),
    (3, 'Social Media Campaign', 'Fieldnote Outdoor', 'planning', 2, 'green',
     'Spring launch campaign across Instagram and TikTok for the new trail-running line.', 5, 45, 6),
    (4, 'Mobile App Landing Page', 'Tempo Fitness', 'completed', 4, 'amber',
     'Single landing page announcing the Tempo app, with store links and a waitlist form.', -75, -14, 78),
    (5, 'Annual Report Design', 'Greenline Energy', 'on_hold', 1, 'slate',
     'Print and web layout for the 2026 sustainability report. Paused until the client sends final figures.', -10, 60, 14),
    (6, 'Holiday Campaign 2025', 'Northwind Coffee Co.', 'archived', 5, 'rose',
     'Seasonal email and social campaign. Delivered and archived.', -360, -330, 365)
  ) as p (n, name, client, status, owner, color, description, start_in, due_in, created_ago);

  -- ── Tasks ──
  -- done_ago: days since completion (done tasks only). Done tasks were created
  -- a week before they were completed; open tasks two weeks ago, or when their
  -- project was created if that was more recent.
  insert into public.tasks
    (id, workspace_id, project_id, title, description, assignee_id, created_by, status, priority,
     due_date, completed_at, created_at, updated_at)
  select
    task_ids[t.n], p_workspace_id, project_ids[t.project],
    t.title, t.description,
    case when t.assignee is null then null else p_people[t.assignee] end,
    p_people[t.creator],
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

  -- ── Comments ──
  insert into public.task_comments (workspace_id, task_id, user_id, content, created_at)
  select p_workspace_id, task_ids[c.task], p_people[c.author], c.content, now() - make_interval(hours => c.hours_ago)
  from (values
    (13, 3, 'Uploaded round two to the shared folder. Concept B is my pick.', 26),
    (13, 2, 'Client prefers B too, but wants a heavier wordmark. Can we try one more variation?', 5),
    (5,  3, 'Ready for review. Dark mode is in the second frame.', 2)
  ) as c (task, author, content, hours_ago);

  -- ── Activity history ──
  insert into public.activities
    (workspace_id, actor_id, action, entity_type, entity_id, project_id, task_id, description, metadata, created_at)
  select
    p_workspace_id, p_people[a.actor],
    a.action::public.activity_action, a.entity_type::public.entity_type,
    coalesce(task_ids[a.task], project_ids[a.project]),
    project_ids[a.project],
    task_ids[a.task],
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

  -- ── Notifications (deadline ones come from generate_deadline_notifications) ──
  insert into public.notifications (workspace_id, user_id, type, title, message, entity_type, entity_id, read_at, created_at)
  select p_workspace_id, p_people[n.person], n.type::public.notification_type, n.title, n.message, 'task', task_ids[n.task],
         case when n.read_days_ago is null then null else now() - make_interval(days => n.read_days_ago) end,
         now() - make_interval(hours => n.hours_ago)
  from (values
    (1, 'task_assigned', 'New task assigned to you', '“Approve campaign budget” is now yours.', 19, null, 144),
    (1, 'task_assigned', 'New task assigned to you', '“Client presentation” is now yours.', 14, 3, 96),
    (2, 'task_status_changed', 'Task status changed', '“Design homepage” moved to In review.', 5, null, 2)
  ) as n (person, type, title, message, task, read_days_ago, hours_ago);

  perform set_config('taskflow.bulk_load', previous_bulk_load, true);
end;
$$;

revoke all on function private.populate_demo_workspace(uuid, uuid[], boolean) from public, anon, authenticated;

-- ── Guests can't create real workspaces ──────────────────────────────────────
-- Same function as before, plus the guest check: a guest's account disappears
-- with its demo, and would otherwise leave an ownerless real workspace behind.
create or replace function public.create_workspace(workspace_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  new_workspace_id uuid;
begin
  if caller is null then
    raise exception 'You must be signed in to create a workspace'
      using errcode = 'insufficient_privilege';
  end if;
  if coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Create an account to create your own workspace'
      using errcode = 'insufficient_privilege';
  end if;

  insert into public.workspaces (name, created_by)
  values (btrim(workspace_name), caller)
  returning id into new_workspace_id;

  -- The membership guard refuses owner inserts from signed-in users. This
  -- transaction-local flag lets exactly this workspace's owner row through.
  perform set_config('taskflow.creating_workspace', new_workspace_id::text, true);
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, caller, 'owner');
  perform set_config('taskflow.creating_workspace', '', true);

  return new_workspace_id;
end;
$$;

-- ── No invitations from demo workspaces ──────────────────────────────────────
-- Restrictive: combined with AND, whatever other insert policies allow.
create policy "Demo workspaces can't send invitations"
  on public.workspace_invitations as restrictive for insert to authenticated
  with check (
    not exists (select 1 from public.workspaces w where w.id = workspace_id and w.is_demo)
  );

-- ── RPC: start_demo ──────────────────────────────────────────────────────────
/**
 * Gives the calling guest their own copy of Pixel Studio, as its owner "Alex
 * Morgan", and returns its id. Calling it again returns the same workspace.
 */
create function public.start_demo()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  workspace uuid;
  teammates uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
begin
  if caller is null then
    raise exception 'You must be signed in to start the demo'
      using errcode = 'insufficient_privilege';
  end if;
  -- Real accounts never get demo copies mixed into their workspace list.
  if not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'The demo is only for guest sessions'
      using errcode = 'insufficient_privilege';
  end if;

  -- One demo per guest, even if two requests race (double click): the row
  -- lock makes the second wait, then find the first one's workspace.
  perform 1 from public.profiles where id = caller for update;
  select wm.workspace_id into workspace
  from public.workspace_members wm
  where wm.user_id = caller
  limit 1;
  if workspace is not null then
    return workspace;
  end if;

  -- The teammates: guest users with no email, password or identity, so no
  -- one can sign in as them. Their profiles come from on_auth_user_created.
  insert into auth.users (
    instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, is_anonymous,
    created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new
  )
  select
    '00000000-0000-0000-0000-000000000000', t.id, 'authenticated', 'authenticated', null,
    '{"provider": "demo", "providers": []}'::jsonb,
    jsonb_build_object('full_name', t.full_name, 'time_zone', t.time_zone),
    true, now(), now(), '', '', '', ''
  from unnest(
    teammates,
    array['Sarah Chen', 'David Okafor', 'Lena Fischer', 'Marco Rossi'],
    array['Europe/London', 'Europe/London', 'Europe/Berlin', 'Europe/Rome']
  ) as t (id, full_name, time_zone);

  -- Who's who. The emails are for display (Team page); nothing is sent.
  update public.profiles p
  set full_name = coalesce(nullif(p.full_name, ''), d.full_name),
      job_title = d.job_title,
      email = d.email
  from unnest(
    array[caller] || teammates,
    array['Alex Morgan', 'Sarah Chen', 'David Okafor', 'Lena Fischer', 'Marco Rossi'],
    array['Agency Director', 'Project Manager', 'Product Designer', 'Frontend Developer', 'Content Strategist'],
    array['alex@pixelstudio.example', 'sarah@pixelstudio.example', 'david@pixelstudio.example',
          'lena@pixelstudio.example', 'marco@pixelstudio.example']
  ) as d (id, full_name, job_title, email)
  where p.id = d.id;

  -- The copy's history is written by hand (populate_demo_workspace): no
  -- trigger-made "joined" or "created" events for this transaction's inserts.
  perform set_config('taskflow.bulk_load', 'on', true);

  insert into public.workspaces (name, created_by, is_demo)
  values ('Pixel Studio', caller, true)
  returning id into workspace;

  perform set_config('taskflow.creating_workspace', workspace::text, true);
  insert into public.workspace_members (workspace_id, user_id, role, joined_at)
  select workspace, m.user_id, m.role::public.workspace_role, now() - make_interval(days => m.days_ago)
  from unnest(
    array[caller] || teammates,
    array['owner', 'admin', 'member', 'member', 'member'],
    array[90, 88, 85, 80, 70]
  ) as m (user_id, role, days_ago);
  perform set_config('taskflow.creating_workspace', '', true);

  perform private.populate_demo_workspace(workspace, array[caller] || teammates);
  perform private.generate_deadline_notifications(workspace);

  update public.profiles set current_workspace_id = workspace where id = caller;
  return workspace;
end;
$$;

revoke all on function public.start_demo() from public, anon;
grant execute on function public.start_demo() to authenticated;

-- ── Cleanup ──────────────────────────────────────────────────────────────────
/**
 * Deletes demo workspaces (with everything in them, by cascade) and guest
 * users older than 24 hours. Workspaces first: the membership guard refuses
 * to remove an owner from a workspace that still exists. Returns how many
 * workspaces were deleted.
 */
create function private.delete_expired_demos()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted integer;
begin
  delete from public.workspaces
  where is_demo and created_at < now() - interval '24 hours';
  get diagnostics deleted = row_count;

  delete from auth.users
  where is_anonymous and created_at < now() - interval '24 hours';

  return deleted;
end;
$$;

revoke all on function private.delete_expired_demos() from public, anon, authenticated;

-- Every hour at :35 (away from the deadline job at :05).
select cron.unschedule(jobid) from cron.job where jobname = 'taskflow-delete-expired-demos';
select cron.schedule(
  'taskflow-delete-expired-demos',
  '35 * * * *',
  $$select private.delete_expired_demos()$$
);
