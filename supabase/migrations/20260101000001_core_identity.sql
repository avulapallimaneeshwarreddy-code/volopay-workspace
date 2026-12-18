-- Core identity: workspaces, memberships, team roles, and the private helper schema.
create extension if not exists pgcrypto with schema extensions;

-- Non-exposed schema: not listed in PostgREST "exposed schemas", so helpers are not callable via the API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.memberships (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  email text not null,
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.team_roles (
  workspace_id uuid not null,
  user_id uuid not null,
  team text not null check (team in ('product', 'engineering', 'sales', 'partnerships', 'design', 'leadership')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id, team),
  foreign key (workspace_id, user_id) references public.memberships (workspace_id, user_id) on delete cascade
);
create index team_roles_lookup_idx on public.team_roles (user_id, workspace_id, team);

-- ---------- SECURITY DEFINER helpers (bypass RLS on memberships/team_roles to avoid recursion) ----------
create function private.is_member(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships m where m.workspace_id = ws and m.user_id = auth.uid());
$$;

create function private.is_admin(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships m
                 where m.workspace_id = ws and m.user_id = auth.uid() and m.role = 'admin');
$$;

create function private.has_team(ws uuid, team text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_roles t
                 where t.workspace_id = ws and t.user_id = auth.uid() and t.team = has_team.team);
$$;

revoke all on function private.is_member(uuid), private.is_admin(uuid), private.has_team(uuid, text) from public;
grant execute on function private.is_member(uuid), private.is_admin(uuid), private.has_team(uuid, text)
  to authenticated, service_role;
