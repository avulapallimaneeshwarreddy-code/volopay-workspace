-- Extra columns the outreach repo needs beyond the base schema.
alter table public.requests
  add column if not exists stage_history jsonb not null default '[]',
  add column if not exists selected_contact jsonb;

alter table public.outbound_messages
  add column if not exists recommended_attachment jsonb,
  add column if not exists mailbox_ref text; -- caller-supplied mailbox identifier (mailbox_id stays the FK)

alter table public.follow_up_tasks
  add column if not exists message_id uuid references public.outbound_messages (id) on delete set null,
  add column if not exists due_at timestamptz;
