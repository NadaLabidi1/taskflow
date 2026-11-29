-- TaskFlow core schema (M5, migration 1 of 3)
--
-- Tables, types, constraints and indexes. Access control (RLS, grants) is in
-- migration 2; triggers and RPC functions in migration 3.
--
-- Integrity strategy: rules that must ALWAYS hold live in the database, not
-- only in app code, so no client (or bug) can break them:
--   * a task's workspace equals its project's workspace (TASK-03)
--   * assignees and project owners are members of that workspace (TEAM-03)
--   * a project is never due before it starts (PROJ-03)
--   * completed_at is set exactly when a task is Done
--   * one owner per workspace
-- The trick for the first two is composite foreign keys: tasks carry
-- workspace_id (needed anyway for fast RLS), and the FKs force it to match.

-- ── Private schema ───────────────────────────────────────────────────────────
-- Helper functions that must not be reachable through the Data API live here.
-- Only `public` and `graphql_public` are exposed (supabase/config.jsonc).
create schema if not exists private;
revoke all on schema private from public;

-- ── Types ────────────────────────────────────────────────────────────────────
-- Enums give type safety in SQL and in generated TypeScript types. Adding a
-- value later is a cheap `alter type ... add value`.
create type public.workspace_role as enum ('owner', 'admin', 'member');
create type public.project_status as enum ('planning', 'active', 'on_hold', 'completed', 'archived');
create type public.project_color as enum ('blue', 'green', 'amber', 'rose', 'violet', 'slate');
create type public.task_status as enum ('todo', 'in_progress', 'in_review', 'done');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.activity_action as enum (
  'project_created',
  'project_updated',
  'project_archived',
  'task_created',
  'task_updated',
  'task_completed',
  'task_assigned',
  'task_status_changed',
  'task_deadline_changed',
  'comment_added'
);
create type public.entity_type as enum ('project', 'task', 'comment');
create type public.notification_type as enum (
  'task_assigned',
  'task_due_soon',
  'task_overdue',
  'task_status_changed'
);

-- ── Helpers used by constraints ──────────────────────────────────────────────

-- True if `tz` is an IANA timezone Postgres knows ("Europe/Paris").
-- NULL is not valid: `now() at time zone NULL` quietly returns NULL instead
-- of raising, so it must be rejected explicitly.
create function private.is_valid_time_zone(tz text)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
begin
  if tz is null then
    return false;
  end if;
  perform now() at time zone tz;
  return true;
exception when others then
  return false;
end;
$$;

-- ── Profiles ─────────────────────────────────────────────────────────────────
-- One row per auth user, created by a trigger on signup (migration 3).
-- `email` is copied from auth.users because that table isn't readable by
-- clients, and the Team page must show emails (PRD §9.10).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default ''
    constraint profiles_full_name_length check (char_length(full_name) <= 100),
  email text not null,
  job_title text
    constraint profiles_job_title_length check (char_length(job_title) <= 80),
  avatar_url text
    constraint profiles_avatar_url_https check (avatar_url ~ '^https://'),
  time_zone text not null default 'UTC'
    constraint profiles_time_zone_valid check (private.is_valid_time_zone(time_zone)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile of each user. id = auth.users.id.';
comment on column public.profiles.time_zone is 'IANA timezone; decides what "today" and "overdue" mean for this user.';

-- ── Workspaces ───────────────────────────────────────────────────────────────
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null
    constraint workspaces_name_length check (char_length(btrim(name)) between 1 and 80),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workspaces_created_by_idx on public.workspaces (created_by);

-- ── Workspace members ────────────────────────────────────────────────────────
create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.workspace_role not null default 'member',
  joined_at timestamptz not null default now(),
  -- Target of the composite FKs below; also "one membership per person".
  constraint workspace_members_workspace_user_key unique (workspace_id, user_id)
);

-- At most one owner per workspace (a partial unique index).
create unique index workspace_members_one_owner_idx
  on public.workspace_members (workspace_id)
  where role = 'owner';

-- Every RLS check looks up "is auth.uid() a member of workspace X": this index
-- serves it ((workspace_id, user_id) is covered by the unique constraint).
create index workspace_members_user_id_idx on public.workspace_members (user_id);

-- ── Projects ─────────────────────────────────────────────────────────────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null
    constraint projects_name_length check (char_length(btrim(name)) between 1 and 120),
  description text
    constraint projects_description_length check (char_length(description) <= 5000),
  client_name text
    constraint projects_client_name_length check (char_length(client_name) <= 120),
  status public.project_status not null default 'planning',
  start_date date,
  due_date date,
  owner_id uuid,
  color public.project_color,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- PROJ-03. Either date may be missing; if both exist, due >= start.
  constraint projects_due_not_before_start check (due_date >= start_date),
  -- Lets tasks reference (id, workspace_id) together.
  constraint projects_id_workspace_key unique (id, workspace_id),
  -- The owner must be a member of this workspace. If they leave, the project
  -- stays and only owner_id is cleared (Postgres 15+ column-list syntax).
  constraint projects_owner_is_member_fk foreign key (workspace_id, owner_id)
    references public.workspace_members (workspace_id, user_id)
    on delete set null (owner_id)
);

create index projects_workspace_status_idx on public.projects (workspace_id, status);
create index projects_workspace_owner_idx on public.projects (workspace_id, owner_id);

-- ── Tasks ────────────────────────────────────────────────────────────────────
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null,
  title text not null
    constraint tasks_title_length check (char_length(btrim(title)) between 1 and 200),
  description text
    constraint tasks_description_length check (char_length(description) <= 10000),
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  assignee_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  due_date date,
  -- Maintained by a trigger (migration 3); clients cannot write it.
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint tasks_completed_at_matches_status
    check ((status = 'done') = (completed_at is not null)),
  constraint tasks_id_workspace_key unique (id, workspace_id),
  -- TASK-03: the task's workspace must be its project's workspace.
  -- Deleting a project deletes its tasks (PROJ-06), after UI confirmation.
  constraint tasks_project_same_workspace_fk foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id)
    on delete cascade,
  -- TEAM-03: assignees are members of this workspace. Removing a member
  -- unassigns their tasks rather than deleting them.
  constraint tasks_assignee_is_member_fk foreign key (workspace_id, assignee_id)
    references public.workspace_members (workspace_id, user_id)
    on delete set null (assignee_id)
);

-- Matches the composite FK column order, so deleting a project finds its tasks
-- without a full scan (and serves "tasks of this project").
create index tasks_project_workspace_idx on public.tasks (project_id, workspace_id);
create index tasks_workspace_status_idx on public.tasks (workspace_id, status);
create index tasks_workspace_assignee_idx on public.tasks (workspace_id, assignee_id);
create index tasks_created_by_idx on public.tasks (created_by);
-- Overdue / upcoming lookups only ever look at open tasks.
create index tasks_open_due_date_idx on public.tasks (workspace_id, due_date)
  where status <> 'done';

-- ── Task comments ────────────────────────────────────────────────────────────
create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  task_id uuid not null,
  -- Null only if the author's account was deleted; set to the caller on insert.
  user_id uuid references public.profiles (id) on delete set null,
  content text not null
    constraint task_comments_content_length check (char_length(btrim(content)) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint task_comments_task_same_workspace_fk foreign key (task_id, workspace_id)
    references public.tasks (id, workspace_id)
    on delete cascade
);

-- COMMENT-04: comments are read per task, oldest first.
create index task_comments_task_created_idx on public.task_comments (task_id, created_at);
-- Covers the composite FK, so deleting a task finds its comments quickly.
create index task_comments_task_workspace_idx on public.task_comments (task_id, workspace_id);
create index task_comments_user_id_idx on public.task_comments (user_id);

-- ── Activities ───────────────────────────────────────────────────────────────
-- Append-only history, written only by triggers (migration 3). entity_id,
-- project_id and task_id deliberately have NO foreign keys: history must
-- survive when the project or task it describes is deleted.
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action public.activity_action not null,
  entity_type public.entity_type not null,
  entity_id uuid not null,
  project_id uuid,
  task_id uuid,
  -- A human-readable snapshot ("Completed task “Logo concepts”"), still
  -- meaningful after the task is renamed or deleted.
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ACT-03: newest first, per workspace and per project.
create index activities_workspace_created_idx on public.activities (workspace_id, created_at desc);
create index activities_project_created_idx on public.activities (project_id, created_at desc)
  where project_id is not null;
create index activities_actor_id_idx on public.activities (actor_id);

-- ── Notifications ────────────────────────────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  type public.notification_type not null,
  title text not null,
  message text not null,
  entity_type public.entity_type,
  entity_id uuid,
  -- Stops the daily deadline job (M11) from notifying twice about the same
  -- thing, e.g. 'task_overdue:<task id>'. NULLs never collide.
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now(),

  -- The recipient must be a member; leaving a workspace removes its notifications.
  constraint notifications_recipient_is_member_fk foreign key (workspace_id, user_id)
    references public.workspace_members (workspace_id, user_id)
    on delete cascade,
  constraint notifications_user_dedupe_key unique (user_id, dedupe_key)
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where read_at is null;
create index notifications_workspace_user_idx on public.notifications (workspace_id, user_id);
