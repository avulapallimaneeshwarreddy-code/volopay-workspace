-- Replies logged against a request (manually for now; inbox sync can write the same rows later).
create table public.inbound_replies (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  request_id uuid not null references public.requests (id) on delete cascade,
  message_id uuid references public.outbound_messages (id) on delete set null,
  from_email text,
  outcome text not null check (outcome in ('interested', 'not_now', 'not_interested', 'out_of_office', 'wrong_person', 'other')),
  summary text not null default '' check (char_length(summary) <= 4000),
  received_at timestamptz not null default now(),
  logged_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index inbound_replies_request_idx on public.inbound_replies (workspace_id, request_id);

alter table public.inbound_replies enable row level security;
create policy inbound_replies_select on public.inbound_replies for select to authenticated
  using (private.is_member(workspace_id));
create policy inbound_replies_insert on public.inbound_replies for insert to authenticated
  with check (private.is_member(workspace_id) and logged_by = auth.uid());
-- No update/delete: replies are an append-only record.
revoke all on public.inbound_replies from anon;
revoke update, delete on public.inbound_replies from authenticated;
grant select, insert on public.inbound_replies to authenticated;
