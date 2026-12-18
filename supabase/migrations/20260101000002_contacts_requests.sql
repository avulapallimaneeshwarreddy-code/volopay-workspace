-- Contacts, organizations, evidence (kept separate from ranking), requests, recommendations.
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  brand text,
  domain text,
  org_roles text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index organizations_workspace_idx on public.organizations (workspace_id);
create index organizations_domain_idx on public.organizations (workspace_id, lower(domain));

create table public.contacts (
  id text primary key default gen_random_uuid()::text, -- contract ids are strings
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  full_name text, -- null => role-level recommendation only
  designation text not null,
  organization text not null,
  brand text,
  org_roles text[] not null default '{}',
  team text,
  market text not null,
  capabilities text[] not null default '{}',
  linkedin_url text, -- only when verified; never constructed
  verification text not null default 'needs_verification'
    check (verification in ('verified', 'needs_verification', 'role_level_only')),
  source text not null check (source in ('seeded_directory', 'imported_list', 'live_integration')),
  synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index contacts_workspace_idx on public.contacts (workspace_id);
create index contacts_org_idx on public.contacts (workspace_id, organization_id);

create table public.contact_evidence (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id text not null references public.contacts (id) on delete cascade,
  url text not null,
  label text not null,
  kind text not null check (kind in ('company_page', 'press_release', 'event', 'social_post', 'news', 'other')),
  checked_on date not null,
  supports text not null check (supports in ('identity', 'title', 'ownership', 'market'))
);
create index contact_evidence_contact_idx on public.contact_evidence (workspace_id, contact_id);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  fields jsonb not null,
  stage text not null default 'researching' check (stage in
    ('researching', 'contact_selected', 'email_sent', 'meeting_booked', 'technical_evaluation', 'pilot_or_closed')),
  owner_user_id uuid references auth.users (id) on delete set null,
  selected_contact_id text,
  next_action text,
  next_action_due date,
  stage_note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index requests_workspace_idx on public.requests (workspace_id);
create index requests_status_idx on public.requests (workspace_id, stage, next_action_due);
create index requests_owner_idx on public.requests (workspace_id, owner_user_id);

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  request_id uuid not null references public.requests (id) on delete cascade,
  contact_id text not null, -- may reference a non-persisted provider contact
  rank int not null,
  score numeric not null,
  score_breakdown jsonb not null default '{}',
  fit_reason text not null default '',
  first_ask text not null default '',
  role text not null check (role in ('lead', 'technical', 'executive_sponsor')),
  provider_label text,
  created_at timestamptz not null default now()
);
create index recommendations_request_idx on public.recommendations (workspace_id, request_id);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  request_id uuid not null references public.requests (id) on delete cascade,
  contact_id text,
  pasted_text text not null,
  extracted_facts jsonb not null default '[]',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index conversations_request_idx on public.conversations (workspace_id, request_id);
