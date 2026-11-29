-- TaskFlow access control (M5, migration 2 of 3)
--
-- Three layers, from coarse to fine:
--   1. GRANTs: which roles may touch which tables and COLUMNS at all.
--      `anon` gets nothing. Columns like workspace_id, created_by and
--      completed_at are never writable by clients, so a row can't be moved to
--      another workspace and authorship can't be forged.
--   2. RLS policies: which ROWS. Everything is scoped to workspaces the caller
--      belongs to (WORK-03), with role checks for management actions.
--   3. Guard triggers (migration 3): rules RLS can't express, such as
--      "you can't change your own role".
--
-- Permission model (approved 2026-11-29):
--   owner  – everything
--   admin  – everything except deleting the workspace or touching the owner
--   member – sees all projects; creates and edits any task; deletes only tasks
--            they created; comments; can't manage projects or members

-- ── Membership helpers ───────────────────────────────────────────────────────
-- SECURITY DEFINER so they can read workspace_members without triggering its
-- own RLS policy (a policy on workspace_members that queries
-- workspace_members recurses forever). They live in `private`, which the Data
-- API doesn't expose, so they can't be called as RPC endpoints. Each one only
-- ever answers questions about the CALLER (auth.uid()), never an arbitrary user.

create function private.is_workspace_member(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace_id
      and m.user_id = (select auth.uid())
  );
$$;

create function private.has_workspace_role(
  target_workspace_id uuid,
  allowed_roles public.workspace_role[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace_id
      and m.user_id = (select auth.uid())
      and m.role = any (allowed_roles)
  );
$$;

-- True if the caller and `other_user_id` share at least one workspace.
create function private.shares_workspace_with(other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members mine
    join public.workspace_members theirs on theirs.workspace_id = mine.workspace_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = other_user_id
  );
$$;

-- Policies run as the calling role, so it needs USAGE + EXECUTE. Not exposed
-- via the API, so this doesn't make them callable from the browser.
grant usage on schema private to authenticated;
revoke all on function private.is_workspace_member(uuid) from public, anon;
revoke all on function private.has_workspace_role(uuid, public.workspace_role[]) from public, anon;
revoke all on function private.shares_workspace_with(uuid) from public, anon;
revoke all on function private.is_valid_time_zone(text) from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.has_workspace_role(uuid, public.workspace_role[]) to authenticated;
grant execute on function private.shares_workspace_with(uuid) to authenticated;
-- Constraint checks run as the caller too.
grant execute on function private.is_valid_time_zone(text) to authenticated;

-- ── Grants ───────────────────────────────────────────────────────────────────
-- Start from zero, then grant exactly what the app needs.
revoke all on all tables in schema public from anon, authenticated;

-- profiles: read; edit your own display fields only.
grant select on public.profiles to authenticated;
grant update (full_name, job_title, avatar_url, time_zone) on public.profiles to authenticated;

-- workspaces: created only through the create_workspace() RPC (migration 3),
-- which adds the creator as owner in the same transaction.
grant select, delete on public.workspaces to authenticated;
grant update (name) on public.workspaces to authenticated;

-- workspace_members: managers add people and change roles.
grant select, delete on public.workspace_members to authenticated;
grant insert (workspace_id, user_id, role) on public.workspace_members to authenticated;
grant update (role) on public.workspace_members to authenticated;

-- projects
grant select, delete on public.projects to authenticated;
grant insert (workspace_id, name, description, client_name, status, start_date, due_date, owner_id, color)
  on public.projects to authenticated;
grant update (name, description, client_name, status, start_date, due_date, owner_id, color)
  on public.projects to authenticated;

-- tasks: completed_at and updated_at are trigger-managed; workspace_id and
-- created_by are fixed at creation.
grant select, delete on public.tasks to authenticated;
grant insert (workspace_id, project_id, title, description, status, priority, assignee_id, created_by, due_date)
  on public.tasks to authenticated;
grant update (project_id, title, description, status, priority, assignee_id, due_date)
  on public.tasks to authenticated;

-- task_comments
grant select, delete on public.task_comments to authenticated;
grant insert (workspace_id, task_id, user_id, content) on public.task_comments to authenticated;
grant update (content) on public.task_comments to authenticated;

-- activities: read-only; written by triggers.
grant select on public.activities to authenticated;

-- notifications: read your own and mark them read.
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Server-side scripts (seeding, admin jobs) use service_role, which bypasses
-- RLS. It never reaches the browser.
grant select, insert, update, delete on all tables in schema public to service_role;

-- ── Row Level Security ───────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.activities enable row level security;
alter table public.notifications enable row level security;

-- Conventions: one policy per command; `to authenticated` plus a row
-- predicate (never `to authenticated` alone); auth.uid() wrapped in a
-- subquery so it's evaluated once per statement, not per row; every UPDATE
-- policy has WITH CHECK so a row can't be edited out of the caller's reach.

-- profiles
create policy "Profiles are visible to yourself and your teammates"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_workspace_with(id));

create policy "You can update your own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- workspaces
create policy "Members can view their workspaces"
  on public.workspaces for select to authenticated
  using (private.is_workspace_member(id));

create policy "Owners and admins can rename the workspace"
  on public.workspaces for update to authenticated
  using (private.has_workspace_role(id, '{owner,admin}'))
  with check (private.has_workspace_role(id, '{owner,admin}'));

create policy "Only the owner can delete the workspace"
  on public.workspaces for delete to authenticated
  using (private.has_workspace_role(id, '{owner}'));

-- workspace_members
create policy "Members can view their teammates"
  on public.workspace_members for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "Owners and admins can add members"
  on public.workspace_members for insert to authenticated
  with check (private.has_workspace_role(workspace_id, '{owner,admin}'));

create policy "Owners and admins can change roles"
  on public.workspace_members for update to authenticated
  using (private.has_workspace_role(workspace_id, '{owner,admin}'))
  with check (private.has_workspace_role(workspace_id, '{owner,admin}'));

create policy "Owners and admins can remove members; anyone can leave"
  on public.workspace_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_workspace_role(workspace_id, '{owner,admin}')
  );

-- projects
create policy "Members can view projects"
  on public.projects for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "Owners and admins can create projects"
  on public.projects for insert to authenticated
  with check (private.has_workspace_role(workspace_id, '{owner,admin}'));

create policy "Owners and admins can update projects"
  on public.projects for update to authenticated
  using (private.has_workspace_role(workspace_id, '{owner,admin}'))
  with check (private.has_workspace_role(workspace_id, '{owner,admin}'));

create policy "Owners and admins can delete projects"
  on public.projects for delete to authenticated
  using (private.has_workspace_role(workspace_id, '{owner,admin}'));

-- tasks
create policy "Members can view tasks"
  on public.tasks for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "Members can create tasks as themselves"
  on public.tasks for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and private.is_workspace_member(workspace_id)
  );

create policy "Members can update tasks"
  on public.tasks for update to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "Creators, owners and admins can delete tasks"
  on public.tasks for delete to authenticated
  using (
    (created_by = (select auth.uid()) and private.is_workspace_member(workspace_id))
    or private.has_workspace_role(workspace_id, '{owner,admin}')
  );

-- task_comments
create policy "Members can view comments"
  on public.task_comments for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "Members can comment as themselves"
  on public.task_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and private.is_workspace_member(workspace_id)
  );

create policy "Authors can edit their comments"
  on public.task_comments for update to authenticated
  using (user_id = (select auth.uid()) and private.is_workspace_member(workspace_id))
  with check (user_id = (select auth.uid()) and private.is_workspace_member(workspace_id));

create policy "Authors, owners and admins can delete comments"
  on public.task_comments for delete to authenticated
  using (
    (user_id = (select auth.uid()) and private.is_workspace_member(workspace_id))
    or private.has_workspace_role(workspace_id, '{owner,admin}')
  );

-- activities (no write policies: append-only through triggers)
create policy "Members can view workspace activity"
  on public.activities for select to authenticated
  using (private.is_workspace_member(workspace_id));

-- notifications (NOTIF-01)
create policy "You can view your own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "You can mark your own notifications read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
