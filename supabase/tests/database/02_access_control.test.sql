-- Access control: what each kind of user can and cannot see or do (PRD §19
-- "Security tests"). Each block switches to a signed-in user the same way the
-- Data API does: role `authenticated` plus JWT claims carrying their id.
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

-- Runs a statement and returns how many rows it changed. RLS doesn't raise an
-- error when it hides a row from UPDATE/DELETE: the statement just affects 0
-- rows, so that's what these tests check.
create function pg_temp.affected(statement text)
returns int
language plpgsql
as $fn$
declare
  n int;
begin
  execute statement;
  get diagnostics n = row_count;
  return n;
end;
$fn$;

-- ── Fixtures (as the database owner) ─────────────────────────────────────────
--   Workspace One: owner O, admin A, member M
--   Workspace Two: owner X (the "other agency")
insert into auth.users (id, email) values
  ('11111111-0000-4000-8000-00000000000a', 'owner@one.example'),
  ('11111111-0000-4000-8000-00000000000b', 'admin@one.example'),
  ('11111111-0000-4000-8000-00000000000c', 'member@one.example'),
  ('11111111-0000-4000-8000-00000000000d', 'owner@two.example');

insert into public.workspaces (id, name) values
  ('22222222-0000-4000-8000-000000000001', 'Workspace One'),
  ('22222222-0000-4000-8000-000000000002', 'Workspace Two');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000a', 'owner'),
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000b', 'admin'),
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000c', 'member'),
  ('22222222-0000-4000-8000-000000000002', '11111111-0000-4000-8000-00000000000d', 'owner');

insert into public.projects (id, workspace_id, name) values
  ('33333333-0000-4000-8000-000000000001', '22222222-0000-4000-8000-000000000001', 'Project One'),
  ('33333333-0000-4000-8000-000000000002', '22222222-0000-4000-8000-000000000002', 'Secret Project');

insert into public.tasks (id, workspace_id, project_id, title, created_by, assignee_id) values
  -- created by the owner, assigned to the member
  ('44444444-0000-4000-8000-000000000001', '22222222-0000-4000-8000-000000000001',
   '33333333-0000-4000-8000-000000000001', 'Owner task', '11111111-0000-4000-8000-00000000000a',
   '11111111-0000-4000-8000-00000000000c'),
  -- created by the member
  ('44444444-0000-4000-8000-000000000002', '22222222-0000-4000-8000-000000000001',
   '33333333-0000-4000-8000-000000000001', 'Member task', '11111111-0000-4000-8000-00000000000c', null),
  -- in the other workspace
  ('44444444-0000-4000-8000-000000000003', '22222222-0000-4000-8000-000000000002',
   '33333333-0000-4000-8000-000000000002', 'Secret task', '11111111-0000-4000-8000-00000000000d', null);

insert into public.notifications (workspace_id, user_id, type, title, message) values
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000a', 'task_assigned', 'For the owner', '');

-- ═════════════════════════════════════════════════════════════════════════════
-- As the MEMBER of Workspace One
-- ═════════════════════════════════════════════════════════════════════════════
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000c", "role": "authenticated"}', true);

select results_eq(
  $$ select name from public.workspaces $$,
  $$ values ('Workspace One') $$,
  'WORK-03: a member only sees their own workspace'
);

select results_eq(
  $$ select name from public.projects $$,
  $$ values ('Project One') $$,
  'User A cannot see another workspace''s projects'
);

select is_empty(
  $$ select 1 from public.tasks where id = '44444444-0000-4000-8000-000000000003' $$,
  'User A cannot see another workspace''s tasks'
);

select is_empty(
  $$ select 1 from public.profiles where id = '11111111-0000-4000-8000-00000000000d' $$,
  'Profiles of people outside your workspaces are hidden'
);

select is(
  (select count(*)::int from public.profiles),
  3,
  'Teammates'' profiles (including your own) are visible'
);

select is(
  pg_temp.affected($sql$ update public.projects set name = 'Hijacked' where id = '33333333-0000-4000-8000-000000000002' $sql$),
  0,
  'User A cannot modify another workspace''s projects'
);

select throws_ok(
  $$ insert into public.projects (workspace_id, name) values ('22222222-0000-4000-8000-000000000001', 'Mine') $$,
  '42501', null,
  'Members cannot create projects'
);

select is(
  pg_temp.affected($sql$ update public.projects set name = 'Renamed' where id = '33333333-0000-4000-8000-000000000001' $sql$),
  0,
  'Members cannot edit projects'
);

select lives_ok(
  $$ insert into public.tasks (workspace_id, project_id, title, created_by)
     values ('22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000001', 'New task',
             '11111111-0000-4000-8000-00000000000c') $$,
  'Members can create tasks'
);

select throws_ok(
  $$ insert into public.tasks (workspace_id, project_id, title, created_by)
     values ('22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000001', 'Forged',
             '11111111-0000-4000-8000-00000000000a') $$,
  '42501', null,
  'Members cannot create tasks in someone else''s name'
);

select throws_ok(
  $$ insert into public.tasks (workspace_id, project_id, title, created_by)
     values ('22222222-0000-4000-8000-000000000002', '33333333-0000-4000-8000-000000000002', 'Intrusion',
             '11111111-0000-4000-8000-00000000000c') $$,
  '42501', null,
  'Members cannot create tasks in a workspace they do not belong to'
);

select lives_ok(
  $$ update public.tasks set status = 'in_progress', priority = 'urgent'
     where id = '44444444-0000-4000-8000-000000000001' $$,
  'Members can update any task in their workspace'
);

select throws_ok(
  $$ update public.tasks set assignee_id = '11111111-0000-4000-8000-00000000000d'
     where id = '44444444-0000-4000-8000-000000000001' $$,
  '23503', null,
  'Task assignments cannot reference someone outside the workspace'
);

select throws_ok(
  $$ update public.tasks set workspace_id = '22222222-0000-4000-8000-000000000002'
     where id = '44444444-0000-4000-8000-000000000001' $$,
  '42501', null,
  'A task cannot be moved to another workspace'
);

select throws_ok(
  $$ update public.tasks set completed_at = now() where id = '44444444-0000-4000-8000-000000000001' $$,
  '42501', null,
  'completed_at is managed by the database, not clients'
);

select is(
  pg_temp.affected($sql$ delete from public.tasks where id = '44444444-0000-4000-8000-000000000001' $sql$),
  0,
  'Members cannot delete tasks created by others'
);

select is(
  pg_temp.affected($sql$ delete from public.tasks where id = '44444444-0000-4000-8000-000000000002' $sql$),
  1,
  'Members can delete tasks they created'
);

select is(
  pg_temp.affected($sql$ update public.workspace_members set role = 'admin' where user_id = '11111111-0000-4000-8000-00000000000c' $sql$),
  0,
  'Members cannot promote themselves'
);

select is(
  pg_temp.affected($sql$ update public.workspaces set name = 'Taken over' where id = '22222222-0000-4000-8000-000000000001' $sql$),
  0,
  'Members cannot modify workspace settings'
);

-- The member has one notification of their own (the fixture task was assigned
-- to them), and must not see the owner's.
select results_eq(
  $$ select user_id from public.notifications $$,
  $$ values ('11111111-0000-4000-8000-00000000000c'::uuid) $$,
  'NOTIF-01: users only see their own notifications'
);

select throws_ok(
  $$ insert into public.activities (workspace_id, action, entity_type, entity_id, description)
     values ('22222222-0000-4000-8000-000000000001', 'task_created', 'task', gen_random_uuid(), 'fake') $$,
  '42501', null,
  'Activity cannot be written by clients'
);

select ok(
  exists (
    select 1 from public.activities
    where task_id = '44444444-0000-4000-8000-000000000001'
      and action = 'task_status_changed'
      and actor_id = '11111111-0000-4000-8000-00000000000c'
  ),
  'ACT-01: a status change is recorded in the activity log, by the member who made it'
);

select is(
  (select description from public.activities
   where task_id = '44444444-0000-4000-8000-000000000001' and action = 'task_status_changed'),
  'Moved task “Owner task” to In progress',
  'Activity text uses readable status labels, not enum values'
);

-- ═════════════════════════════════════════════════════════════════════════════
-- As the OWNER: sees the notification the member's change caused
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

select ok(
  exists (
    select 1 from public.notifications
    where type = 'task_status_changed' and entity_id = '44444444-0000-4000-8000-000000000001'
  ),
  'The task''s creator is notified when someone else changes its status'
);

-- ═════════════════════════════════════════════════════════════════════════════
-- As the ADMIN of Workspace One
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000b", "role": "authenticated"}', true);

select is(
  pg_temp.affected($sql$ update public.workspaces set name = 'Workspace One Ltd' where id = '22222222-0000-4000-8000-000000000001' $sql$),
  1,
  'Admins can rename the workspace'
);

select is(
  pg_temp.affected($sql$ delete from public.workspaces where id = '22222222-0000-4000-8000-000000000001' $sql$),
  0,
  'Admins cannot delete the workspace'
);

select throws_ok(
  $$ update public.workspace_members set role = 'owner' where user_id = '11111111-0000-4000-8000-00000000000c' $$,
  '42501', null,
  'Admins cannot make someone owner'
);

select throws_ok(
  $$ delete from public.workspace_members where user_id = '11111111-0000-4000-8000-00000000000a' $$,
  '42501', null,
  'Nobody can remove the owner'
);

select throws_ok(
  $$ update public.workspace_members set role = 'member' where user_id = '11111111-0000-4000-8000-00000000000b' $$,
  '42501', null,
  'Admins cannot change their own role'
);

select lives_ok(
  $$ update public.workspace_members set role = 'admin' where user_id = '11111111-0000-4000-8000-00000000000c' $$,
  'Admins can promote a member to admin'
);

select lives_ok(
  $$ insert into public.projects (workspace_id, name) values ('22222222-0000-4000-8000-000000000001', 'Admin project') $$,
  'Admins can create projects'
);

-- ═════════════════════════════════════════════════════════════════════════════
-- create_workspace(): onboarding a brand-new user
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000d", "role": "authenticated"}', true);

-- Call first, read after: one statement can't see rows a function it calls inserts.
select set_config('test.new_workspace', public.create_workspace('Fresh Start')::text, true);

select is(
  (select role::text from public.workspace_members
   where user_id = '11111111-0000-4000-8000-00000000000d'
     and workspace_id = current_setting('test.new_workspace')::uuid),
  'owner',
  'create_workspace() makes the caller the owner of the new workspace'
);

select lives_ok(
  $$ delete from public.workspaces where name = 'Fresh Start' $$,
  'The owner can delete their workspace (memberships cascade)'
);

-- ═════════════════════════════════════════════════════════════════════════════
-- As an anonymous visitor (not signed in)
-- ═════════════════════════════════════════════════════════════════════════════
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select throws_ok(
  $$ select * from public.projects $$,
  '42501', null,
  'AUTH-05: anonymous visitors cannot read workspace data'
);

select throws_ok(
  $$ select public.create_workspace('Anon workspace') $$,
  '42501', null,
  'Anonymous visitors cannot create workspaces'
);

reset role;
select * from finish();
rollback;
