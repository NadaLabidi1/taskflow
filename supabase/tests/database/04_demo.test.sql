-- Demo workspaces (M13): start_demo(), what guests may and may not do, cleanup.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

-- ── Fixtures ─────────────────────────────────────────────────────────────────
--   G and H are guests (anonymous sign-in). R is a real account.
insert into auth.users (id, email, is_anonymous) values
  ('55555555-0000-4000-8000-00000000000a', null, true),
  ('55555555-0000-4000-8000-00000000000b', null, true),
  ('55555555-0000-4000-8000-00000000000c', 'real@person.example', false);

-- ═════════════════════════════════════════════════════════════════════════════
-- As the REAL account
-- ═════════════════════════════════════════════════════════════════════════════
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "55555555-0000-4000-8000-00000000000c", "role": "authenticated", "is_anonymous": false}', true);

select throws_ok($$ select public.start_demo() $$, '42501', 'The demo is only for guest sessions',
  'A real account cannot start a demo');

-- ═════════════════════════════════════════════════════════════════════════════
-- As guest G
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims',
  '{"sub": "55555555-0000-4000-8000-00000000000a", "role": "authenticated", "is_anonymous": true}', true);

select lives_ok($$ select set_config('demo.workspace', public.start_demo()::text, true) $$,
  'A guest can start a demo');
select is(public.start_demo(), current_setting('demo.workspace')::uuid,
  'Starting again returns the same demo, not a second copy');

select results_eq(
  $$ select name, is_demo from public.workspaces $$,
  $$ values ('Pixel Studio', true) $$,
  'The guest sees exactly one workspace: their own Pixel Studio demo'
);
select is(
  (select role::text from public.workspace_members
   where workspace_id = current_setting('demo.workspace')::uuid and user_id = (select auth.uid())),
  'owner', 'The guest owns their copy');
select is(
  (select count(*)::int from public.workspace_members where workspace_id = current_setting('demo.workspace')::uuid),
  5, 'With four teammates');
select results_eq(
  $$ select full_name, job_title from public.profiles where id = (select auth.uid()) $$,
  $$ values ('Alex Morgan', 'Agency Director') $$,
  'The guest plays Alex, the agency director'
);
select is((select count(*)::int from public.projects), 6, 'Six projects (PRD §20, plus on hold and archived)');
select is((select count(*)::int from public.tasks), 33, 'Thirty-three tasks');
select ok(
  exists (select 1 from public.tasks where status <> 'done' and due_date < current_date)
  and exists (select 1 from public.tasks where status <> 'done' and due_date between current_date and current_date + 7),
  'There are overdue and upcoming tasks, relative to today'
);
select ok(
  exists (select 1 from public.notifications where user_id = (select auth.uid()) and type = 'task_overdue'),
  'The deadline notices are there from the start'
);
select is(
  (select current_workspace_id from public.profiles where id = (select auth.uid())),
  current_setting('demo.workspace')::uuid, 'The demo is the guest''s current workspace');

-- Everything works as usual inside the copy...
select lives_ok(
  $$ update public.tasks set status = 'done' where title = 'Design homepage' $$,
  'The guest can work in their copy like any owner');

-- ...except what would reach outside it.
select throws_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, role, invited_by)
     values (current_setting('demo.workspace')::uuid, 'someone@real.example', 'member', (select auth.uid())) $$,
  '42501', null, 'A demo workspace cannot send invitations');
select throws_ok($$ select public.create_workspace('My real agency') $$, '42501',
  'Create an account to create your own workspace', 'A guest cannot create a real workspace');

-- ═════════════════════════════════════════════════════════════════════════════
-- As guest H: another visitor's copy is invisible
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claims',
  '{"sub": "55555555-0000-4000-8000-00000000000b", "role": "authenticated", "is_anonymous": true}', true);
select is(
  (select count(*)::int from public.tasks where workspace_id = current_setting('demo.workspace')::uuid),
  0, 'Another guest sees nothing of the first guest''s demo');

-- ═════════════════════════════════════════════════════════════════════════════
-- As the database (pg_cron): teammates and cleanup
-- ═════════════════════════════════════════════════════════════════════════════
reset role;

select is(
  (select count(*)::int
   from public.workspace_members m
   join auth.users u on u.id = m.user_id
   where m.workspace_id = current_setting('demo.workspace')::uuid
     and m.user_id <> '55555555-0000-4000-8000-00000000000a'
     and u.is_anonymous and u.email is null
     and not exists (select 1 from auth.identities i where i.user_id = u.id)),
  4, 'Teammates are guest users with no email or identity: nobody can sign in as them');

-- The database may hold other visitors' demos (local runs of the app): every
-- check below looks at this test's demo and its people only.
create temp table demo_people as
  select user_id from public.workspace_members where workspace_id = current_setting('demo.workspace')::uuid;

select private.delete_expired_demos();
select ok(exists (select 1 from public.workspaces where id = current_setting('demo.workspace')::uuid),
  'A demo younger than 24 hours is kept');

-- Pretend a day has passed, for this demo and its people.
update public.workspaces set created_at = now() - interval '25 hours'
  where id = current_setting('demo.workspace')::uuid;
update auth.users set created_at = now() - interval '25 hours'
  where id in (select user_id from demo_people);

select ok(private.delete_expired_demos() >= 1, 'After 24 hours the cleanup deletes it');
select ok(
  not exists (select 1 from public.workspaces where id = current_setting('demo.workspace')::uuid)
  and not exists (select 1 from public.tasks where workspace_id = current_setting('demo.workspace')::uuid)
  and not exists (select 1 from auth.users where id in (select user_id from demo_people)),
  'With its tasks, the guest and the teammates'
);
select ok(
  exists (select 1 from public.workspaces where name = 'Pixel Studio' and not is_demo)
  and exists (select 1 from auth.users where id = '55555555-0000-4000-8000-00000000000c'),
  'Real workspaces and accounts are untouched'
);
select ok(exists (select 1 from cron.job where jobname = 'taskflow-delete-expired-demos'),
  'The cleanup is scheduled with pg_cron');

select * from finish();
rollback;
