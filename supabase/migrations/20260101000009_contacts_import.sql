-- Reviewed CSV import: track who imported a contact. Tables and RLS (workspace member) already exist.
alter table public.contacts add column if not exists created_by uuid references auth.users (id) on delete set null;
create index if not exists contacts_source_idx on public.contacts (workspace_id, source);
