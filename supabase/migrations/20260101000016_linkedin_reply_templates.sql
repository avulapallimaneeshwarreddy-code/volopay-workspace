-- Per-user LinkedIn reply templates. Each user sees and edits only their own rows.
create table public.linkedin_reply_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  body text not null check (char_length(body) between 1 and 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index linkedin_reply_templates_user_idx on public.linkedin_reply_templates (user_id);

alter table public.linkedin_reply_templates enable row level security;
create policy lrt_select on public.linkedin_reply_templates for select to authenticated using (user_id = auth.uid());
create policy lrt_insert on public.linkedin_reply_templates for insert to authenticated with check (user_id = auth.uid());
create policy lrt_update on public.linkedin_reply_templates for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy lrt_delete on public.linkedin_reply_templates for delete to authenticated using (user_id = auth.uid());
revoke all on public.linkedin_reply_templates from anon;
grant select, insert, update, delete on public.linkedin_reply_templates to authenticated;
