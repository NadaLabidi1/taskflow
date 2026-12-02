-- Team invitations and the current workspace (M11, PRD §9.10).
--
-- The PRD allows "a simple invitation workflow" for the MVP; email sending is
-- future scope. So: an owner/admin creates an invitation for an email address
-- and gets a link to share however they like. Whoever opens it must be signed
-- in WITH THAT EMAIL to join: a forwarded or leaked link is useless to anyone
-- else. Links expire after 7 days and work once.
--
-- People can now belong to several workspaces (their own plus ones they were
-- invited to), so profiles remember which one they're working in.

-- ── Current workspace ────────────────────────────────────────────────────────
-- A preference, not a permission: the app only honours it if the user is a
-- member of that workspace (checked on every read), so setting it to someone
-- else's workspace achieves nothing.
alter table public.profiles
  add column current_workspace_id uuid references public.workspaces (id) on delete set null;
create index profiles_current_workspace_id_idx on public.profiles (current_workspace_id);
grant update (current_workspace_id) on public.profiles to authenticated;

-- ── Invitations ──────────────────────────────────────────────────────────────
create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null
    constraint workspace_invitations_email_format
      check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- Ownership is never handed out by invitation.
  role public.workspace_role not null default 'member'
    constraint workspace_invitations_not_owner check (role <> 'owner'),
  -- 122 random bits: unguessable, and only ever compared inside the RPCs below.
  token uuid not null default gen_random_uuid()
    constraint workspace_invitations_token_key unique,
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null
);

-- One open invitation per person per workspace.
create unique index workspace_invitations_one_pending_idx
  on public.workspace_invitations (workspace_id, email)
  where accepted_at is null;
create index workspace_invitations_invited_by_idx on public.workspace_invitations (invited_by);
create index workspace_invitations_accepted_by_idx on public.workspace_invitations (accepted_by);

alter table public.workspace_invitations enable row level security;

-- New tables inherit Supabase's default grants (including to anon). The
-- pgTAP baseline test "anon has no privileges on any public table" caught it
-- on this table: start from nothing, then grant exactly what's needed.
revoke all on public.workspace_invitations from anon, authenticated;
-- …and stop it happening again: future tables created by migrations start
-- with no privileges for anon or authenticated. Each must be granted
-- explicitly, as all tables here are.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;

grant select, delete on public.workspace_invitations to authenticated;
grant insert (workspace_id, email, role, invited_by) on public.workspace_invitations to authenticated;
grant select, insert, update, delete on public.workspace_invitations to service_role;

create policy "Owners and admins can view invitations"
  on public.workspace_invitations for select to authenticated
  using (private.has_workspace_role(workspace_id, '{owner,admin}'));

create policy "Owners and admins can invite, as themselves"
  on public.workspace_invitations for insert to authenticated
  with check (
    invited_by = (select auth.uid())
    and private.has_workspace_role(workspace_id, '{owner,admin}')
  );

create policy "Owners and admins can revoke invitations"
  on public.workspace_invitations for delete to authenticated
  using (private.has_workspace_role(workspace_id, '{owner,admin}'));

-- ── Reading an invitation by its link ────────────────────────────────────────
-- The invitee isn't a member yet, so RLS can't show them the invitation. This
-- function reveals only what the invite page needs, and only to someone
-- holding the token.
create function public.get_invitation(invite_token uuid)
returns table (workspace_name text, role public.workspace_role, email text, status text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    w.name,
    i.role,
    i.email,
    case
      when i.accepted_at is not null then 'accepted'
      when i.expires_at < now() then 'expired'
      else 'pending'
    end
  from public.workspace_invitations i
  join public.workspaces w on w.id = i.workspace_id
  where i.token = invite_token
    and (select auth.uid()) is not null;
$$;

-- ── Accepting ────────────────────────────────────────────────────────────────
create function public.accept_invitation(invite_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  caller_email text;
  invitation public.workspace_invitations%rowtype;
begin
  if caller is null then
    raise exception 'Sign in to accept an invitation' using errcode = 'insufficient_privilege';
  end if;

  -- Lock the row so the same link can't be accepted twice concurrently.
  select * into invitation from public.workspace_invitations where token = invite_token for update;
  if not found then
    raise exception 'This invitation link is not valid' using errcode = 'no_data_found';
  end if;
  if invitation.accepted_at is not null then
    raise exception 'This invitation has already been used' using errcode = 'check_violation';
  end if;
  if invitation.expires_at < now() then
    raise exception 'This invitation has expired' using errcode = 'check_violation';
  end if;

  select lower(email) into caller_email from public.profiles where id = caller;
  if caller_email is distinct from invitation.email then
    raise exception 'This invitation is for a different email address' using errcode = 'insufficient_privilege';
  end if;

  -- Already a member (e.g. invited twice): just mark the invitation used.
  insert into public.workspace_members (workspace_id, user_id, role)
  values (invitation.workspace_id, caller, invitation.role)
  on conflict (workspace_id, user_id) do nothing;

  update public.workspace_invitations
  set accepted_at = now(), accepted_by = caller
  where id = invitation.id;

  -- Land in the workspace they just joined.
  update public.profiles set current_workspace_id = invitation.workspace_id where id = caller;

  return invitation.workspace_id;
end;
$$;

revoke all on function public.get_invitation(uuid) from public, anon;
revoke all on function public.accept_invitation(uuid) from public, anon;
grant execute on function public.get_invitation(uuid) to authenticated;
grant execute on function public.accept_invitation(uuid) to authenticated;
