-- Data integrity: constraints and triggers hold no matter who writes.
-- Runs as the database owner (no RLS), inside a transaction that is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- ── Fixtures ─────────────────────────────────────────────────────────────────
insert into auth.users (id, email) values
  ('11111111-0000-4000-8000-000000000001', 'owner@test.example'),
  ('11111111-0000-4000-8000-000000000002', 'member@test.example'),
  ('11111111-0000-4000-8000-000000000003', 'outsider@test.example');

insert into public.workspaces (id, name) values
  ('22222222-0000-4000-8000-000000000001', 'Workspace One'),
  ('22222222-0000-4000-8000-000000000002', 'Workspace Two');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000001', 'owner'),
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000002', 'member'),
  ('22222222-0000-4000-8000-000000000002', '11111111-0000-4000-8000-000000000003', 'owner');

insert into public.projects (id, workspace_id, name) values
  ('33333333-0000-4000-8000-000000000001', '22222222-0000-4000-8000-000000000001', 'Project One'),
  ('33333333-0000-4000-8000-000000000002', '22222222-0000-4000-8000-000000000002', 'Project Two');

-- ── Security baseline ────────────────────────────────────────────────────────
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'Row Level Security is enabled on every table in public'
);

select is(
  (select count(*)::int
   from information_schema.role_table_grants
   where table_schema = 'public' and grantee = 'anon'),
  0,
  'anon has no privileges on any public table'
);

-- ── Profiles ─────────────────────────────────────────────────────────────────
select is(
  (select email from public.profiles where id = '11111111-0000-4000-8000-000000000001'),
  'owner@test.example',
  'A profile (with email) is created for every new auth user'
);

select throws_ok(
  $$ update public.profiles set time_zone = 'Mars/Olympus_Mons' where id = '11111111-0000-4000-8000-000000000001' $$,
  '23514', null,
  'Profiles reject unknown time zones'
);

-- ── Workspaces and members ───────────────────────────────────────────────────
select throws_ok(
  $$ insert into public.workspace_members (workspace_id, user_id, role)
     values ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000003', 'owner') $$,
  '23505', null,
  'A workspace cannot have two owners'
);

-- ── Projects ─────────────────────────────────────────────────────────────────
select throws_ok(
  $$ insert into public.projects (workspace_id, name, start_date, due_date)
     values ('22222222-0000-4000-8000-000000000001', 'Backwards', '2026-05-10', '2026-05-01') $$,
  '23514', null,
  'PROJ-03: a project cannot be due before it starts'
);

select throws_ok(
  $$ insert into public.projects (workspace_id, name) values ('22222222-0000-4000-8000-000000000001', '   ') $$,
  '23514', null,
  'PROJ-02: a project name cannot be blank'
);

select throws_ok(
  $$ insert into public.projects (workspace_id, name, owner_id)
     values ('22222222-0000-4000-8000-000000000001', 'Wrong owner', '11111111-0000-4000-8000-000000000003') $$,
  '23503', null,
  'A project owner must be a member of the workspace'
);

-- ── Tasks ────────────────────────────────────────────────────────────────────
select throws_ok(
  $$ insert into public.tasks (workspace_id, project_id, title)
     values ('22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000002', 'Cross-workspace') $$,
  '23503', null,
  'TASK-03: a task cannot belong to a project in another workspace'
);

select throws_ok(
  $$ insert into public.tasks (workspace_id, project_id, title, assignee_id)
     values ('22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000001', 'Bad assignee',
             '11111111-0000-4000-8000-000000000003') $$,
  '23503', null,
  'TEAM-03: a task cannot be assigned to someone outside the workspace'
);

select throws_ok(
  $$ insert into public.tasks (workspace_id, project_id, title)
     values ('22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000001', '') $$,
  '23514', null,
  'TASK-01: a task title is required'
);

insert into public.tasks (id, workspace_id, project_id, title, assignee_id) values
  ('44444444-0000-4000-8000-000000000001', '22222222-0000-4000-8000-000000000001',
   '33333333-0000-4000-8000-000000000001', 'Completable', '11111111-0000-4000-8000-000000000002');

update public.tasks set status = 'done' where id = '44444444-0000-4000-8000-000000000001';
select isnt(
  (select completed_at from public.tasks where id = '44444444-0000-4000-8000-000000000001'),
  null,
  'Moving a task to Done stamps completed_at'
);

update public.tasks set status = 'in_review' where id = '44444444-0000-4000-8000-000000000001';
select is(
  (select completed_at from public.tasks where id = '44444444-0000-4000-8000-000000000001'),
  null,
  'Moving a task out of Done clears completed_at'
);

-- ── Comments ─────────────────────────────────────────────────────────────────
select throws_ok(
  $$ insert into public.task_comments (workspace_id, task_id, user_id, content)
     values ('22222222-0000-4000-8000-000000000001', '44444444-0000-4000-8000-000000000001',
             '11111111-0000-4000-8000-000000000002', '  ') $$,
  '23514', null,
  'COMMENT-05: empty comments are rejected'
);

-- ── Removing a member ────────────────────────────────────────────────────────
delete from public.workspace_members
where workspace_id = '22222222-0000-4000-8000-000000000001'
  and user_id = '11111111-0000-4000-8000-000000000002';

select is(
  (select assignee_id from public.tasks where id = '44444444-0000-4000-8000-000000000001'),
  null,
  'Removing a member unassigns their tasks instead of deleting them'
);

-- ── Deleting a project ───────────────────────────────────────────────────────
delete from public.projects where id = '33333333-0000-4000-8000-000000000001';
select is(
  (select count(*)::int from public.tasks where project_id = '33333333-0000-4000-8000-000000000001'),
  0,
  'PROJ-06: deleting a project deletes its tasks'
);

select * from finish();
rollback;
