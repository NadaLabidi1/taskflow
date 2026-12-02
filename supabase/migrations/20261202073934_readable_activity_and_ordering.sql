-- Readable activity text and stable ordering (M9).
--
-- Found while testing task status changes in the browser:
--   1. Activity and notifications said "moved to in_progress": the raw enum.
--      They now use the same labels as the UI ("In progress").
--   2. A change that logs two events in one transaction (create + assign)
--      gave both the same created_at, because now() is fixed for the whole
--      transaction. clock_timestamp() advances, so "newest first" is exact.
--
-- New migration rather than editing the old ones: those are committed and may
-- already be applied somewhere; a migration that ran is never re-run.

alter table public.activities alter column created_at set default clock_timestamp();
alter table public.notifications alter column created_at set default clock_timestamp();

/** The UI label for a task status. Keep in sync with TASK_STATUS_LABELS (src/lib/labels.ts). */
create function private.task_status_label(status public.task_status)
returns text
language sql
immutable
set search_path = ''
as $$
  select case status
    when 'todo' then 'To do'
    when 'in_progress' then 'In progress'
    when 'in_review' then 'In review'
    when 'done' then 'Done'
  end;
$$;

revoke all on function private.task_status_label(public.task_status) from public, anon;

-- Same function as in 20261129140111, with labels instead of enum values.
create or replace function private.log_task_activity()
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
        format('Moved task “%s” to %s', new.title, private.task_status_label(new.status)),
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

create or replace function private.notify_task_changes()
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

  if new.assignee_id is not null
     and new.assignee_id is distinct from caller
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    insert into public.notifications (workspace_id, user_id, type, title, message, entity_type, entity_id)
    values (new.workspace_id, new.assignee_id, 'task_assigned', 'New task assigned to you',
            format('“%s” is now yours.', new.title), 'task', new.id);
  end if;

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    for recipient in
      select distinct r
      from unnest(array[new.assignee_id, new.created_by]) as r
      where r is not null and r is distinct from caller
        and exists (
          select 1 from public.workspace_members m
          where m.workspace_id = new.workspace_id and m.user_id = r
        )
    loop
      insert into public.notifications (workspace_id, user_id, type, title, message, entity_type, entity_id)
      values (new.workspace_id, recipient, 'task_status_changed', 'Task status changed',
              format('“%s” moved to %s.', new.title, private.task_status_label(new.status)), 'task', new.id);
    end loop;
  end if;

  return null;
end;
$$;
