-- TaskFlow triggers and RPC functions (M5, migration 3 of 3)
--
--   * profile creation on signup, email sync
--   * updated_at maintenance
--   * completed_at maintenance (tasks)
--   * membership guards (rules RLS can't express)
--   * activity log (ACT-01) and notifications, written in the same transaction
--     as the change, so they can't be forgotten or half-written
--   * create_workspace(): the one RPC, atomic "workspace + me as owner"
--
-- Trigger functions that write to tables the caller can't write directly
-- (activities, notifications, profiles) are SECURITY DEFINER with an empty
-- search_path and live in `private`, out of the Data API's reach.

-- ── Bulk-load switch ─────────────────────────────────────────────────────────
-- seed.sql loads hand-written history; it sets this so triggers don't add
-- activity/notifications of their own. Clients can't set it: PostgREST
-- doesn't run arbitrary SET statements.
create function private.is_bulk_loading()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(current_setting('taskflow.bulk_load', true), '') = 'on';
$$;

-- ── Profiles ─────────────────────────────────────────────────────────────────

-- Every new auth user gets a profile. full_name and time_zone come from the
-- signup form (user metadata). That metadata is user-editable, which is fine
-- for display fields; it is never used for authorization.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_tz text := new.raw_user_meta_data ->> 'time_zone';
begin
  insert into public.profiles (id, email, full_name, time_zone)
  values (
    new.id,
    coalesce(new.email, ''),
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100),
    case when private.is_valid_time_zone(requested_tz) then requested_tz else 'UTC' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.sync_user_email();

-- ── updated_at ───────────────────────────────────────────────────────────────
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.workspaces
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.projects
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.tasks
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.task_comments
  for each row execute function private.set_updated_at();

-- ── completed_at ─────────────────────────────────────────────────────────────
-- Moving into Done stamps completed_at; moving out clears it. On insert an
-- explicit value is kept (seeded history), otherwise now() is used.
create function private.maintain_task_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status <> 'done' then
    new.completed_at := null;
  elsif tg_op = 'INSERT' then
    new.completed_at := coalesce(new.completed_at, now());
  elsif old.status <> 'done' then
    new.completed_at := now();
  else
    new.completed_at := old.completed_at;
  end if;
  return new;
end;
$$;

create trigger maintain_completed_at
  before insert or update of status on public.tasks
  for each row execute function private.maintain_task_completed_at();

-- ── Membership guards ────────────────────────────────────────────────────────
-- RLS decides WHO may change memberships (owners/admins). These rules are
-- about WHAT may change, which RLS can't express:
--   * ownership is never granted, taken or changed through the API
--     (only create_workspace() makes owners; transfer is a later feature)
--   * nobody changes their own role
--   * the owner can't be removed (or leave), unless the workspace itself is
--     being deleted
-- Server-side contexts with no signed-in user (seeding, admin jobs) are trusted.
create function private.guard_workspace_members()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    if new.role = 'owner'
       and coalesce(current_setting('taskflow.creating_workspace', true), '') <> new.workspace_id::text then
      raise exception 'A workspace owner can only be set when the workspace is created'
        using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.user_id = caller then
      raise exception 'You cannot change your own role'
        using errcode = 'insufficient_privilege';
    end if;
    if old.role = 'owner' or new.role = 'owner' then
      raise exception 'The owner role cannot be granted or changed'
        using errcode = 'insufficient_privilege';
    end if;
    if new.workspace_id <> old.workspace_id or new.user_id <> old.user_id then
      raise exception 'A membership cannot be moved' using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;

  -- DELETE. During a workspace delete the cascade runs after the workspace row
  -- is gone, so its absence means "the whole workspace is being deleted".
  if old.role = 'owner'
     and exists (select 1 from public.workspaces w where w.id = old.workspace_id) then
    raise exception 'The workspace owner cannot be removed'
      using errcode = 'insufficient_privilege';
  end if;
  return old;
end;
$$;

create trigger guard_membership_changes
  before insert or update or delete on public.workspace_members
  for each row execute function private.guard_workspace_members();

-- ── Activity log ─────────────────────────────────────────────────────────────
create function private.log_activity(
  p_workspace_id uuid,
  p_action public.activity_action,
  p_entity_type public.entity_type,
  p_entity_id uuid,
  p_project_id uuid,
  p_task_id uuid,
  p_description text,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activities
    (workspace_id, actor_id, action, entity_type, entity_id, project_id, task_id, description, metadata)
  values
    (p_workspace_id, (select auth.uid()), p_action, p_entity_type, p_entity_id, p_project_id, p_task_id,
     p_description, p_metadata);
$$;

create function private.log_project_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.is_bulk_loading() then
    return null;
  end if;

  if tg_op = 'INSERT' then
    perform private.log_activity(new.workspace_id, 'project_created', 'project', new.id, new.id, null,
      format('Created project “%s”', new.name));
  elsif new.status = 'archived' and old.status <> 'archived' then
    perform private.log_activity(new.workspace_id, 'project_archived', 'project', new.id, new.id, null,
      format('Archived project “%s”', new.name));
  elsif (new.name, new.description, new.client_name, new.status, new.start_date, new.due_date, new.owner_id, new.color)
        is distinct from
        (old.name, old.description, old.client_name, old.status, old.start_date, old.due_date, old.owner_id, old.color) then
    perform private.log_activity(new.workspace_id, 'project_updated', 'project', new.id, new.id, null,
      format('Updated project “%s”', new.name),
      jsonb_build_object('status_from', old.status, 'status_to', new.status));
  end if;
  return null;
end;
$$;

create trigger log_project_activity
  after insert or update on public.projects
  for each row execute function private.log_project_activity();

-- One task update can be several events (moved to Done AND reassigned): each
-- gets its own row. "task_updated" covers edits that match no specific event.
create function private.log_task_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  logged boolean := false;
begin
  if private.is_bulk_loading() then
    return null;
  end if;

  if tg_op = 'INSERT' then
    perform private.log_activity(new.workspace_id, 'task_created', 'task', new.id, new.project_id, new.id,
      format('Created task “%s”', new.title));
    if new.assignee_id is not null then
      perform private.log_activity(new.workspace_id, 'task_assigned', 'task', new.id, new.project_id, new.id,
        format('Assigned task “%s”', new.title), jsonb_build_object('assignee_id', new.assignee_id));
    end if;
    return null;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'done' then
      perform private.log_activity(new.workspace_id, 'task_completed', 'task', new.id, new.project_id, new.id,
        format('Completed task “%s”', new.title));
    else
      perform private.log_activity(new.workspace_id, 'task_status_changed', 'task', new.id, new.project_id, new.id,
        format('Moved task “%s” to %s', new.title, new.status),
        jsonb_build_object('from', old.status, 'to', new.status));
    end if;
    logged := true;
  end if;

  if new.assignee_id is distinct from old.assignee_id and new.assignee_id is not null then
    perform private.log_activity(new.workspace_id, 'task_assigned', 'task', new.id, new.project_id, new.id,
      format('Assigned task “%s”', new.title),
      jsonb_build_object('from', old.assignee_id, 'to', new.assignee_id));
    logged := true;
  end if;

  if new.due_date is distinct from old.due_date then
    perform private.log_activity(new.workspace_id, 'task_deadline_changed', 'task', new.id, new.project_id, new.id,
      format('Changed the deadline of “%s”', new.title),
      jsonb_build_object('from', old.due_date, 'to', new.due_date));
    logged := true;
  end if;

  if not logged
     and (new.title, new.description, new.priority, new.project_id, new.assignee_id)
         is distinct from (old.title, old.description, old.priority, old.project_id, old.assignee_id) then
    perform private.log_activity(new.workspace_id, 'task_updated', 'task', new.id, new.project_id, new.id,
      format('Updated task “%s”', new.title));
  end if;

  return null;
end;
$$;

create trigger log_task_activity
  after insert or update on public.tasks
  for each row execute function private.log_task_activity();

create function private.log_comment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  task record;
begin
  if private.is_bulk_loading() then
    return null;
  end if;
  select t.title, t.project_id into task from public.tasks t where t.id = new.task_id;
  perform private.log_activity(new.workspace_id, 'comment_added', 'comment', new.id, task.project_id, new.task_id,
    format('Commented on “%s”', task.title));
  return null;
end;
$$;

create trigger log_comment_activity
  after insert on public.task_comments
  for each row execute function private.log_comment_activity();

-- ── Notifications ────────────────────────────────────────────────────────────
-- Event-driven notifications. Deadline notifications (due soon / overdue) are
-- time-driven and come from a scheduled job in M11.
-- Nobody is notified about their own actions.
create function private.notify_task_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  recipient uuid;
begin
  if private.is_bulk_loading() then
    return null;
  end if;

  -- Task assigned to someone (on create or reassignment).
  if new.assignee_id is not null
     and new.assignee_id is distinct from caller
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    insert into public.notifications (workspace_id, user_id, type, title, message, entity_type, entity_id)
    values (new.workspace_id, new.assignee_id, 'task_assigned', 'New task assigned to you',
            format('“%s” is now yours.', new.title), 'task', new.id);
  end if;

  -- Status changed by someone else: tell the assignee and the creator.
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    for recipient in
      select distinct r
      from unnest(array[new.assignee_id, new.created_by]) as r
      where r is not null and r is distinct from caller
        -- The creator may have left the workspace (FK requires membership).
        and exists (
          select 1 from public.workspace_members m
          where m.workspace_id = new.workspace_id and m.user_id = r
        )
    loop
      insert into public.notifications (workspace_id, user_id, type, title, message, entity_type, entity_id)
      values (new.workspace_id, recipient, 'task_status_changed', 'Task status changed',
              format('“%s” moved to %s.', new.title, new.status), 'task', new.id);
    end loop;
  end if;

  return null;
end;
$$;

create trigger notify_task_changes
  after insert or update of status, assignee_id on public.tasks
  for each row execute function private.notify_task_changes();

-- ── RPC: create_workspace ────────────────────────────────────────────────────
-- Creating a workspace and making the caller its owner must happen together:
-- a workspace without an owner would be unreachable. It's SECURITY DEFINER
-- because clients can't insert workspaces or owner memberships directly.
-- It lives in `public` on purpose (it IS an API endpoint), so it checks the
-- caller itself and only acts on the caller's behalf.
create function public.create_workspace(workspace_name text)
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

revoke all on function public.create_workspace(text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;

-- Trigger and internal functions are never called directly by clients.
revoke all on all functions in schema private from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.has_workspace_role(uuid, public.workspace_role[]) to authenticated;
grant execute on function private.shares_workspace_with(uuid) to authenticated;
grant execute on function private.is_valid_time_zone(text) to authenticated;
-- service_role writes profiles in admin scripts; the time-zone check runs as it.
grant usage on schema private to service_role;
grant execute on function private.is_valid_time_zone(text) to service_role;
