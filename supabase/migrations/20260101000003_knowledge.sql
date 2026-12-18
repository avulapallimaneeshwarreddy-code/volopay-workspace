-- Knowledge: assets (per team library), versions, grants, chunks, generated artifacts.
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  library text not null check (library in ('product', 'design', 'leadership', 'engineering', 'sales', 'partnerships')),
  owner text not null,
  title text not null,
  file_type text not null,
  product text,
  publish_state text not null default 'planned' check (publish_state in ('live', 'planned', 'archived')),
  revision int not null default 1,
  tags text[] not null default '{}',
  approved_for_external boolean not null default false,
  restricted boolean not null default false, -- true => only members of the owning library team
  storage_path text, -- {workspace_id}/{library}/{file}
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- leadership library is always restricted
  constraint assets_leadership_restricted check (library <> 'leadership' or restricted)
);
create index assets_workspace_idx on public.assets (workspace_id);
create index assets_policy_idx on public.assets (workspace_id, library, restricted, publish_state);
create index assets_tags_idx on public.assets using gin (tags);

create table public.asset_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  asset_id uuid not null references public.assets (id) on delete cascade,
  revision int not null,
  storage_path text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (asset_id, revision)
);
create index asset_versions_asset_idx on public.asset_versions (workspace_id, asset_id);

-- Explicit extra access to a NON-restricted asset for a user or a team.
create table public.access_grants (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  asset_id uuid not null references public.assets (id) on delete cascade,
  grantee_user_id uuid references auth.users (id) on delete cascade,
  grantee_team text check (grantee_team in ('product', 'engineering', 'sales', 'partnerships', 'design', 'leadership')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((grantee_user_id is null) <> (grantee_team is null))
);
create index access_grants_asset_idx on public.access_grants (workspace_id, asset_id);
create index access_grants_user_idx on public.access_grants (grantee_user_id);

create table public.chunks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  asset_id uuid not null references public.assets (id) on delete cascade,
  text text not null,
  section text,
  page int,
  created_at timestamptz not null default now()
);
create index chunks_asset_idx on public.chunks (workspace_id, asset_id);
create index chunks_fts_idx on public.chunks using gin (to_tsvector('english', text));

create table public.generated_artifacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  format text not null check (format in ('pptx', 'docx')),
  source_asset_ids uuid[] not null default '{}',
  restricted_by text[] not null default '{}', -- libraries of all sources (most restrictive wins)
  storage_path text, -- {workspace_id}/{library}/{file} in the exports bucket
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index generated_artifacts_workspace_idx on public.generated_artifacts (workspace_id);
create index generated_artifacts_restricted_idx on public.generated_artifacts using gin (restricted_by);

-- ---------- Access rule (single source of truth, mirrors docs/contracts.md) ----------
-- visible iff same workspace AND (library in user's teams
--   OR (not restricted AND library <> 'leadership' AND live) OR explicit grant on a non-restricted asset)
create function private.asset_visible(
  ws uuid, asset uuid, lib text, is_restricted boolean, state text
) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member(ws) and (
    private.has_team(ws, lib)
    or (not is_restricted and lib <> 'leadership' and state = 'live')
    or (not is_restricted and lib <> 'leadership' and exists (
      select 1 from public.access_grants g
      where g.asset_id = asset and g.workspace_id = ws
        and (g.grantee_user_id = auth.uid()
             or (g.grantee_team is not null and private.has_team(ws, g.grantee_team)))))
  );
$$;

create function private.can_read_asset(asset uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select private.asset_visible(a.workspace_id, a.id, a.library, a.restricted, a.publish_state)
                   from public.assets a where a.id = asset), false);
$$;

-- Artifacts inherit the most restrictive source: user must hold every library in restricted_by.
create function private.can_read_artifact(ws uuid, libs text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member(ws)
     and not exists (select 1 from unnest(libs) l where not private.has_team(ws, l));
$$;

revoke all on function private.asset_visible(uuid, uuid, text, boolean, text),
  private.can_read_asset(uuid), private.can_read_artifact(uuid, text[]) from public;
grant execute on function private.asset_visible(uuid, uuid, text, boolean, text),
  private.can_read_asset(uuid), private.can_read_artifact(uuid, text[]) to authenticated, service_role;
