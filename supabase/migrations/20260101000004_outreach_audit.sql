-- Outreach (drafts + sends), follow-ups, mailboxes, audit.
create table public.mailboxes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  owner_user_id uuid references auth.users (id) on delete set null,
  email text not null,
  display_name text,
  provider text not null default 'test_sink' check (provider in ('smtp', 'resend', 'gmail', 'test_sink')),
  created_at timestamptz not null default now(),
  unique (workspace_id, email)
);
create index mailboxes_workspace_idx on public.mailboxes (workspace_id);

create table public.outbound_messages (
  id uuid primary key default gen_random_uuid(), -- also the Draft id
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  request_id uuid not null references public.requests (id) on delete cascade,
  contact_id text,
  mailbox_id uuid references public.mailboxes (id) on delete set null,
  to_email text,
  subject text not null default '',
  body text not null default '',
  channel text not null default 'email' check (channel in ('email', 'linkedin_note')),
  facts jsonb not null default '[]',
  attachment_asset_ids uuid[] not null default '{}',
  state text not null default 'draft' check (state in ('draft', 'sending', 'sent', 'failed', 'send_uncertain')),
  idempotency_key text,
  provider_message_id text,
  provider_accepted boolean not null default false,
  attempts int not null default 0,
  last_error text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outbound_idempotency_unique unique (workspace_id, idempotency_key)
);
create index outbound_request_idx on public.outbound_messages (workspace_id, request_id);
create index outbound_state_idx on public.outbound_messages (workspace_id, state);

create table public.follow_up_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  request_id uuid not null references public.requests (id) on delete cascade,
  title text not null,
  due_on date,
  assignee_user_id uuid references auth.users (id) on delete set null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index follow_up_request_idx on public.follow_up_tasks (workspace_id, request_id);
create index follow_up_due_idx on public.follow_up_tasks (workspace_id, done, due_on);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_workspace_idx on public.audit_events (workspace_id, created_at desc);
