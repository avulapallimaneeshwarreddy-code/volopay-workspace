-- RLS policy tests. Each check raises on failure. Run via supabase/tests/run.sh (or `supabase test db` style psql).
create function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  execute 'set role authenticated';
end $$;
create function pg_temp.expect(label text, got bigint, want bigint) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok - %', label;
end $$;

-- A second workspace with its own users/data to prove isolation (created as superuser).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000009', 'other@other.test');
insert into public.workspaces (id, name) values ('00000000-0000-0000-0000-0000000000a2', 'Other');
insert into public.memberships values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000009', 'admin', 'other@other.test');
insert into public.team_roles values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000009', 'product');
insert into public.assets (id, workspace_id, library, owner, title, file_type, publish_state)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a2', 'product', 'o', 'Other product', 'pdf', 'live');
insert into public.chunks (workspace_id, asset_id, text) values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000f1', 'other chunk');
insert into public.requests (workspace_id, fields) values ('00000000-0000-0000-0000-0000000000a2', '{}');
insert into storage.objects (bucket_id, name) values
  ('assets', '00000000-0000-0000-0000-0000000000a1/product/cards-product-overview.pdf'),
  ('assets', '00000000-0000-0000-0000-0000000000a1/leadership/fy27-strategy-sample.pdf'),
  ('assets', '00000000-0000-0000-0000-0000000000a2/product/other.pdf'),
  ('exports', '00000000-0000-0000-0000-0000000000a1/leadership/strategy-brief.pptx');

-- ===== regular (sales) =====
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
select pg_temp.expect('regular cannot see leadership asset', (select count(*) from public.assets where library = 'leadership'), 0);
select pg_temp.expect('regular cannot see leadership chunks', (select count(*) from public.chunks where text like '%CONFIDENTIAL%'), 0);
select pg_temp.expect('regular cannot see leadership by id', (select count(*) from public.assets where id = '00000000-0000-0000-0000-0000000000c2'), 0);
select pg_temp.expect('regular cannot see mixed artifact', (select count(*) from public.generated_artifacts), 0);
select pg_temp.expect('regular sees live unrestricted product asset', (select count(*) from public.assets where library = 'product'), 1);
select pg_temp.expect('regular cannot see leadership storage', (select count(*) from storage.objects where name like '%/leadership/%'), 0);
select pg_temp.expect('regular cannot see other workspace', (select count(*) from public.assets where workspace_id = '00000000-0000-0000-0000-0000000000a2'), 0);
select pg_temp.expect('regular cannot see other workspace requests', (select count(*) from public.requests), 0);
select pg_temp.expect('regular cannot read audit', (select count(*) from public.audit_events), 0);
do $$ begin
  begin
    insert into public.assets (workspace_id, library, owner, title, file_type)
      values ('00000000-0000-0000-0000-0000000000a1', 'leadership', 'x', 'evil', 'pdf');
    raise exception 'FAIL regular inserted leadership asset';
  exception when insufficient_privilege or check_violation then raise notice 'ok - regular cannot insert leadership asset';
  end;
end $$;
-- planned (unpublished) product asset must not leak to non-team members
reset role;
insert into public.assets (id, workspace_id, library, owner, title, file_type, publish_state)
  values ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000a1', 'product', 'p', 'Planned roadmap', 'pdf', 'planned');
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
select pg_temp.expect('regular cannot see planned product asset', (select count(*) from public.assets where title = 'Planned roadmap'), 0);

-- ===== product =====
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
select pg_temp.expect('product sees product assets (live + planned)', (select count(*) from public.assets where library = 'product'), 2);
select pg_temp.expect('product sees product chunks', (select count(*) from public.chunks where text like 'Synthetic: %'), 2);
select pg_temp.expect('product cannot see leadership asset', (select count(*) from public.assets where library = 'leadership'), 0);
select pg_temp.expect('product cannot see leadership chunks', (select count(*) from public.chunks where text like '%CONFIDENTIAL%'), 0);
select pg_temp.expect('product cannot see mixed artifact', (select count(*) from public.generated_artifacts), 0);
select pg_temp.expect('product sees product storage object only',
  (select count(*) from storage.objects where name like '%a1/product/%'), 1);
select pg_temp.expect('product cannot see other workspace storage', (select count(*) from storage.objects where name like '%a2/%'), 0);

-- ===== leadership =====
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
select pg_temp.expect('leadership sees leadership asset', (select count(*) from public.assets where library = 'leadership'), 1);
select pg_temp.expect('leadership sees leadership chunk', (select count(*) from public.chunks where text like '%CONFIDENTIAL%'), 1);
select pg_temp.expect('leadership sees mixed artifact', (select count(*) from public.generated_artifacts), 1);
select pg_temp.expect('leadership sees leadership export', (select count(*) from storage.objects where bucket_id = 'exports'), 1);
select pg_temp.expect('leadership isolated from other workspace', (select count(*) from public.assets where workspace_id = '00000000-0000-0000-0000-0000000000a2'), 0);
select pg_temp.expect('leadership (admin) can read audit table (empty)', (select count(*) from public.audit_events), 0);

-- ===== other workspace user =====
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000009');
select pg_temp.expect('other ws sees only its own assets', (select count(*) from public.assets), 1);
select pg_temp.expect('other ws sees only its own chunks', (select count(*) from public.chunks), 1);
select pg_temp.expect('other ws cannot see volopay memberships', (select count(*) from public.memberships where workspace_id = '00000000-0000-0000-0000-0000000000a1'), 0);
select pg_temp.expect('other ws cannot see volopay workspace', (select count(*) from public.workspaces where id = '00000000-0000-0000-0000-0000000000a1'), 0);

-- ===== idempotency uniqueness =====
reset role;
insert into public.outbound_messages (workspace_id, request_id, idempotency_key)
  select '00000000-0000-0000-0000-0000000000a2', id, 'key-12345678' from public.requests limit 1;
do $$ begin
  begin
    insert into public.outbound_messages (workspace_id, request_id, idempotency_key)
      select '00000000-0000-0000-0000-0000000000a2', id, 'key-12345678' from public.requests limit 1;
    raise exception 'FAIL duplicate idempotency key accepted';
  exception when unique_violation then raise notice 'ok - idempotency key unique per workspace';
  end;
end $$;

-- ===== every public table has RLS =====
select pg_temp.expect('all public tables have RLS enabled',
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 0);
