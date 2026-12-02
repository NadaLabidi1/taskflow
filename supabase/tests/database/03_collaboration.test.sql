-- Collaboration (M11): comments, invitations, notifications, deadline job.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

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

-- ── Fixtures ─────────────────────────────────────────────────────────────────
--   Workspace One: owner O, admin A, member M.  Workspace Two: owner X.
--   N is a new person with no workspace (the invitee); Z is a stranger.
insert into auth.users (id, email) values
  ('11111111-0000-4000-8000-00000000000a', 'owner@one.example'),
  ('11111111-0000-4000-8000-00000000000b', 'admin@one.example'),
  ('11111111-0000-4000-8000-00000000000c', 'member@one.example'),
  ('11111111-0000-4000-8000-00000000000d', 'owner@two.example'),
  ('11111111-0000-4000-8000-00000000000e', 'new.person@one.example'),
  ('11111111-0000-4000-8000-00000000000f', 'stranger@elsewhere.example');

insert into public.workspaces (id, name) values
  ('22222222-0000-4000-8000-000000000001', 'Workspace One'),
  ('22222222-0000-4000-8000-000000000002', 'Workspace Two');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000a', 'owner'),
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000b', 'admin'),
  ('22222222-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000c', 'member'),
  ('22222222-0000-4000-8000-000000000002', '11111111-0000-4000-8000-00000000000d', 'owner');

insert into public.projects (id, workspace_id, name, status) values
  ('33333333-0000-4000-8000-000000000001', '22222222-0000-4000-8000-000000000001', 'Project One', 'active'),
  ('33333333-0000-4000-8000-000000000002', '22222222-0000-4000-8000-000000000002', 'Secret Project', 'active'),
  ('33333333-0000-4000-8000-000000000003', '22222222-0000-4000-8000-000000000001', 'Archived Project', 'archived');

insert into public.tasks (id, workspace_id, project_id, title, created_by, assignee_id, due_date, status) values
  ('44444444-0000-4000-8000-000000000001', '22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000001',
   'Late task', '11111111-0000-4000-8000-00000000000a', '11111111-0000-4000-8000-00000000000c', current_date - 3, 'todo'),
  ('44444444-0000-4000-8000-000000000002', '22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000001',
   'Due tomorrow', '11111111-0000-4000-8000-00000000000a', '11111111-0000-4000-8000-00000000000c', current_date + 1, 'todo'),
  ('44444444-0000-4000-8000-000000000003', '22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000001',
   'Late but done', '11111111-0000-4000-8000-00000000000a', '11111111-0000-4000-8000-00000000000c', current_date - 3, 'done'),
  ('44444444-0000-4000-8000-000000000004', '22222222-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000003',
   'Late in archived project', '11111111-0000-4000-8000-00000000000a', '11111111-0000-4000-8000-00000000000c', current_date - 3, 'todo'),
  ('44444444-0000-4000-8000-000000000009', '22222222-0000-4000-8000-000000000002', '33333333-0000-4000-8000-000000000002',
   'Secret task', '11111111-0000-4000-8000-00000000000d', null, null, 'todo');

-- Start from a clean slate. The test database also holds the seed (Pixel
-- Studio), so assertions below look at this workspace only.
delete from public.notifications;

-- ═════════════════════════════════════════════════════════════════════════════
-- Deadline notifications job (runs as the database owner, like pg_cron)
-- ═════════════════════════════════════════════════════════════════════════════
select lives_ok($$ select private.generate_deadline_notifications() $$, 'The deadline job runs');

select results_eq(
  $$ select type::text, entity_id from public.notifications
     where workspace_id = '22222222-0000-4000-8000-000000000001' order by type $$,
  $$ values ('task_due_soon', '44444444-0000-4000-8000-000000000002'::uuid),
            ('task_overdue',  '44444444-0000-4000-8000-000000000001'::uuid) $$,
  'Done tasks and tasks in archived projects are not notified'
);

select is(private.generate_deadline_notifications(), 0, 'Running the job again notifies nobody twice');

update public.tasks set due_date = current_date - 1 where id = '44444444-0000-4000-8000-000000000001';
select is(private.generate_deadline_notifications(), 1, 'A moved deadline gets its own new notification');

select ok(
  exists (select 1 from cron.job where jobname = 'taskflow-deadline-notifications'),
  'The job is scheduled with pg_cron'
);

-- ═════════════════════════════════════════════════════════════════════════════
-- As the MEMBER
-- ═════════════════════════════════════════════════════════════════════════════
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000c", "role": "authenticated"}', true);

-- Clients can't choose ids or tokens (column grants), so none are given here.
select lives_ok(
  $$ insert into public.task_comments (workspace_id, task_id, user_id, content)
     values ('22222222-0000-4000-8000-000000000001',
             '44444444-0000-4000-8000-000000000001', '11111111-0000-4000-8000-00000000000c', 'Working on it') $$,
  'COMMENT-02: members comment as themselves'
);

select throws_ok(
  $$ insert into public.task_comments (workspace_id, task_id, user_id, content)
     values ('22222222-0000-4000-8000-000000000001', '44444444-0000-4000-8000-000000000001',
             '11111111-0000-4000-8000-00000000000a', 'Pretending to be the owner') $$,
  '42501', null,
  'Members cannot comment in someone else''s name'
);

select throws_ok(
  $$ insert into public.task_comments (workspace_id, task_id, user_id, content)
     values ('22222222-0000-4000-8000-000000000002', '44444444-0000-4000-8000-000000000009',
             '11111111-0000-4000-8000-00000000000c', 'Hello?') $$,
  '42501', null,
  'COMMENT-03: no comments on another workspace''s tasks'
);

select ok(
  exists (
    select 1 from public.activities
    where action = 'comment_added' and task_id = '44444444-0000-4000-8000-000000000001'
      and actor_id = '11111111-0000-4000-8000-00000000000c'
  ),
  'Commenting is recorded in the activity log'
);

-- Overdue + due soon + the new overdue after the deadline moved.
select is(
  (select count(*)::int from public.notifications),
  3,
  'NOTIF-01: the member sees exactly their own notifications'
);

select throws_ok(
  $$ update public.notifications set title = 'Edited' $$,
  '42501', null,
  'Notifications can only be marked read, not edited'
);

select is(
  pg_temp.affected($sql$ update public.notifications set read_at = now() $sql$),
  3,
  'NOTIF-02: members can mark their notifications read'
);

select is_empty(
  $$ select 1 from public.workspace_invitations $$,
  'Members cannot see invitations'
);

select throws_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, role, invited_by)
     values ('22222222-0000-4000-8000-000000000001', 'friend@one.example', 'member', '11111111-0000-4000-8000-00000000000c') $$,
  '42501', null,
  'Members cannot invite people'
);

select is(
  pg_temp.affected($sql$ update public.profiles set current_workspace_id = '22222222-0000-4000-8000-000000000002'
                         where id = '11111111-0000-4000-8000-00000000000a' $sql$),
  0,
  'Nobody can change someone else''s current workspace'
);

-- ═════════════════════════════════════════════════════════════════════════════
-- As the ADMIN
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000b", "role": "authenticated"}', true);

select is(
  pg_temp.affected($sql$ delete from public.task_comments where content = 'Working on it' $sql$),
  1,
  'Admins can delete anyone''s comment'
);

select throws_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, role, invited_by)
     values ('22222222-0000-4000-8000-000000000001', 'boss@one.example', 'owner', '11111111-0000-4000-8000-00000000000b') $$,
  '23514', null,
  'Ownership can never be handed out by invitation'
);

select lives_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, role, invited_by)
     values ('22222222-0000-4000-8000-000000000001', 'new.person@one.example',
             'member', '11111111-0000-4000-8000-00000000000b') $$,
  'Admins can invite people'
);

-- The database generated the token; the admin can read it to share the link.
select set_config('test.token',
  (select token::text from public.workspace_invitations where email = 'new.person@one.example'), true);

-- ═════════════════════════════════════════════════════════════════════════════
-- As a STRANGER holding the link (wrong email)
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000f", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.accept_invitation(current_setting('test.token')::uuid) $$,
  '42501', null,
  'A leaked invitation link is useless to anyone with a different email'
);

-- ═════════════════════════════════════════════════════════════════════════════
-- As the INVITEE
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims', '{"sub": "11111111-0000-4000-8000-00000000000e", "role": "authenticated"}', true);

select results_eq(
  $$ select workspace_name, role::text, status from public.get_invitation(current_setting('test.token')::uuid) $$,
  $$ values ('Workspace One', 'member', 'pending') $$,
  'The invite page can show who is inviting them, before they join'
);

select is(
  public.accept_invitation(current_setting('test.token')::uuid),
  '22222222-0000-4000-8000-000000000001'::uuid,
  'Accepting returns the workspace joined'
);

select results_eq(
  $$ select role::text from public.workspace_members where user_id = '11111111-0000-4000-8000-00000000000e' $$,
  $$ values ('member') $$,
  'The invitee is now a member, with the invited role'
);

select is(
  (select current_workspace_id from public.profiles where id = '11111111-0000-4000-8000-00000000000e'),
  '22222222-0000-4000-8000-000000000001'::uuid,
  'They land in the workspace they joined'
);

select throws_ok(
  $$ select public.accept_invitation(current_setting('test.token')::uuid) $$,
  '23514', null,
  'An invitation link works only once'
);

reset role;
select * from finish();
rollback;
