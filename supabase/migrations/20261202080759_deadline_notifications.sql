-- Deadline notifications (M11): "due soon" and "overdue" (PRD §9.13).
--
-- Unlike "assigned" or "status changed", these aren't caused by anyone doing
-- something: time passes and a deadline arrives. So a scheduled job creates
-- them (Supabase Cron = pg_cron, inside the database: no extra service).
--
--   * runs every hour, because "today" depends on each person's time zone:
--     Paris reaches tomorrow hours before New York
--   * idempotent: each notification has a dedupe_key, and the unique
--     constraint (user_id, dedupe_key) turns repeats into no-ops, so running
--     it twice (or every hour) never notifies twice
--   * a moved deadline is a new key, so the new date gets its own notice

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

/**
 * Creates due-soon (due today or tomorrow) and overdue notifications for the
 * assignees of open tasks in unarchived projects. Returns how many were new.
 */
create function private.generate_deadline_notifications()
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

revoke all on function private.generate_deadline_notifications() from public, anon, authenticated;

-- Every hour at :05. unschedule-then-schedule keeps this re-runnable.
select cron.unschedule(jobid) from cron.job where jobname = 'taskflow-deadline-notifications';
select cron.schedule(
  'taskflow-deadline-notifications',
  '5 * * * *',
  $$select private.generate_deadline_notifications()$$
);
