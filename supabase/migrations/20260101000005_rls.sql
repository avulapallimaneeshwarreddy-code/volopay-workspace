-- Row level security on EVERY table, workspace scoped. Service role bypasses RLS (server-only).
alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.team_roles enable row level security;
alter table public.organizations enable row level security;
alter table public.contacts enable row level security;
alter table public.contact_evidence enable row level security;
alter table public.requests enable row level security;
alter table public.recommendations enable row level security;
alter table public.conversations enable row level security;
alter table public.outbound_messages enable row level security;
alter table public.follow_up_tasks enable row level security;
alter table public.assets enable row level security;
alter table public.asset_versions enable row level security;
alter table public.access_grants enable row level security;
alter table public.chunks enable row level security;
alter table public.generated_artifacts enable row level security;
alter table public.audit_events enable row level security;
alter table public.mailboxes enable row level security;

-- ---------- identity ----------
create policy workspaces_select on public.workspaces for select to authenticated
  using (private.is_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (private.is_admin(id)) with check (private.is_admin(id));

create policy memberships_select on public.memberships for select to authenticated
  using (user_id = auth.uid() or private.is_admin(workspace_id));
create policy memberships_admin_write on public.memberships for all to authenticated
  using (private.is_admin(workspace_id)) with check (private.is_admin(workspace_id));

create policy team_roles_select on public.team_roles for select to authenticated
  using (user_id = auth.uid() or private.is_admin(workspace_id));
create policy team_roles_admin_write on public.team_roles for all to authenticated
  using (private.is_admin(workspace_id)) with check (private.is_admin(workspace_id));

-- ---------- generic workspace-member tables: members read and write within their workspace ----------
do $$
declare t text;
begin
  foreach t in array array['organizations', 'contacts', 'contact_evidence', 'requests', 'recommendations',
                           'conversations', 'outbound_messages', 'follow_up_tasks'] loop
    execute format('create policy %I on public.%I for select to authenticated using (private.is_member(workspace_id))',
                   t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (private.is_member(workspace_id))',
                   t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (private.is_member(workspace_id)) with check (private.is_member(workspace_id))',
                   t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (private.is_member(workspace_id))',
                   t || '_delete', t);
  end loop;
end $$;

-- Mailboxes: members read, admins manage.
create policy mailboxes_select on public.mailboxes for select to authenticated
  using (private.is_member(workspace_id));
create policy mailboxes_admin_write on public.mailboxes for all to authenticated
  using (private.is_admin(workspace_id)) with check (private.is_admin(workspace_id));

-- Audit: append-only for members (as themselves); admins read.
create policy audit_select on public.audit_events for select to authenticated
  using (private.is_admin(workspace_id));
create policy audit_insert on public.audit_events for insert to authenticated
  with check (private.is_member(workspace_id) and user_id = auth.uid());

-- ---------- knowledge ----------
create policy assets_select on public.assets for select to authenticated
  using (private.asset_visible(workspace_id, id, library, restricted, publish_state));
create policy assets_insert on public.assets for insert to authenticated
  with check (private.has_team(workspace_id, library));
create policy assets_update on public.assets for update to authenticated
  using (private.has_team(workspace_id, library)) with check (private.has_team(workspace_id, library));
create policy assets_delete on public.assets for delete to authenticated
  using (private.has_team(workspace_id, library));

-- Dependent rows follow the asset: unreadable asset => unreadable versions/chunks.
create policy asset_versions_select on public.asset_versions for select to authenticated
  using (private.can_read_asset(asset_id));
create policy asset_versions_write on public.asset_versions for all to authenticated
  using (exists (select 1 from public.assets a where a.id = asset_id and private.has_team(a.workspace_id, a.library)))
  with check (exists (select 1 from public.assets a where a.id = asset_id and a.workspace_id = workspace_id
                      and private.has_team(a.workspace_id, a.library)));

create policy chunks_select on public.chunks for select to authenticated
  using (private.can_read_asset(asset_id));
create policy chunks_write on public.chunks for all to authenticated
  using (exists (select 1 from public.assets a where a.id = asset_id and private.has_team(a.workspace_id, a.library)))
  with check (exists (select 1 from public.assets a where a.id = asset_id and a.workspace_id = workspace_id
                      and private.has_team(a.workspace_id, a.library)));

create policy access_grants_select on public.access_grants for select to authenticated
  using (private.is_admin(workspace_id) or grantee_user_id = auth.uid());
create policy access_grants_admin_write on public.access_grants for all to authenticated
  using (private.is_admin(workspace_id))
  with check (private.is_admin(workspace_id)
              and exists (select 1 from public.assets a where a.id = asset_id and a.workspace_id = workspace_id
                          and not a.restricted and a.library <> 'leadership'));

-- Generated artifacts inherit the most restrictive source library.
create policy artifacts_select on public.generated_artifacts for select to authenticated
  using (private.can_read_artifact(workspace_id, restricted_by));
create policy artifacts_insert on public.generated_artifacts for insert to authenticated
  with check (private.can_read_artifact(workspace_id, restricted_by) and created_by = auth.uid());
create policy artifacts_delete on public.generated_artifacts for delete to authenticated
  using (private.can_read_artifact(workspace_id, restricted_by) and (created_by = auth.uid() or private.is_admin(workspace_id)));

-- ---------- table privileges: no anon access; authenticated is gated by RLS ----------
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
