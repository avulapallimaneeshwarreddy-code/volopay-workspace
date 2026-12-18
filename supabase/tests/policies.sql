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
-- The domain trigger (0012) only allows @volopay.co sign-ups; this fixture user is inserted around it.
alter table auth.users disable trigger auth_users_enforce_domain;
alter table auth.users disable trigger auth_users_provision;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000009', 'other@other.test');
alter table auth.users enable trigger auth_users_enforce_domain;
alter table auth.users enable trigger auth_users_provision;
insert into public.workspaces (id, name) values ('00000000-0000-0000-0000-0000000000a2', 'Other');
insert into public.memberships values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000009', 'admin', 'other@other.test');
insert into public.team_roles values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000009', 'product');
insert into public.assets (id, workspace_id, library, owner, title, file_type, publish_state)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a2', 'product', 'o', 'Other product', 'pdf', 'live');
insert into public.chunks (workspace_id, asset_id, text) values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000f1', 'other chunk');
insert into public.requests (workspace_id, fields) values ('00000000-0000-0000-0000-0000000000a2', '{}');
-- A deck built from product + leadership sources: only users holding both libraries may see it.
insert into public.generated_artifacts (workspace_id, name, format, source_asset_ids, restricted_by, storage_path)
  values ('00000000-0000-0000-0000-0000000000a1', 'Strategy brief', 'pptx',
          '{00000000-0000-4000-8000-000000000101,00000000-0000-4000-8000-000000000104}', '{product,leadership}',
          '00000000-0000-0000-0000-0000000000a1/leadership/strategy-brief.pptx');
insert into storage.objects (bucket_id, name) values
  ('assets', '00000000-0000-0000-0000-0000000000a1/product/cards-product-overview.pdf'),
  ('assets', '00000000-0000-0000-0000-0000000000a1/leadership/fy27-strategy-sample.pdf'),
  ('assets', '00000000-0000-0000-0000-0000000000a2/product/other.pdf'),
  ('exports', '00000000-0000-0000-0000-0000000000a1/leadership/strategy-brief.pptx');

-- ===== regular (sales) =====
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
select pg_temp.expect('regular cannot see leadership asset', (select count(*) from public.assets where library = 'leadership'), 0);
select pg_temp.expect('regular cannot see leadership chunks', (select count(*) from public.chunks where asset_id = '00000000-0000-4000-8000-000000000104'), 0);
select pg_temp.expect('regular cannot see leadership by id', (select count(*) from public.assets where id = '00000000-0000-4000-8000-000000000104'), 0);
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
-- 2 seeded (live + planned) plus the 'Planned roadmap' row inserted above.
select pg_temp.expect('product sees product assets (live + planned)', (select count(*) from public.assets where library = 'product'), 3);
-- Seed ids from seed_knowledge.sql: 101 live product (2 chunks), 102 planned product (3), 104 leadership (3).
select pg_temp.expect('product sees product chunks', (select count(*) from public.chunks where asset_id in ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000102')), 5);
select pg_temp.expect('product cannot see leadership asset', (select count(*) from public.assets where library = 'leadership'), 0);
select pg_temp.expect('product cannot see leadership chunks', (select count(*) from public.chunks where asset_id = '00000000-0000-4000-8000-000000000104'), 0);
select pg_temp.expect('product cannot see mixed artifact', (select count(*) from public.generated_artifacts), 0);
select pg_temp.expect('product sees product storage object only',
  (select count(*) from storage.objects where name like '%a1/product/%'), 1);
select pg_temp.expect('product cannot see other workspace storage', (select count(*) from storage.objects where name like '%a2/%'), 0);

-- ===== leadership =====
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
select pg_temp.expect('leadership sees leadership asset', (select count(*) from public.assets where library = 'leadership'), 1);
select pg_temp.expect('leadership sees leadership chunks', (select count(*) from public.chunks where asset_id = '00000000-0000-4000-8000-000000000104'), 3);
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

-- ===== inbound replies (0013): members of the workspace, logged as themselves, append-only =====
reset role;
insert into public.requests (id, workspace_id, fields) values ('00000000-0000-4000-8000-00000000e001', '00000000-0000-0000-0000-0000000000a1', '{}');
insert into public.inbound_replies (workspace_id, request_id, outcome)
  select '00000000-0000-0000-0000-0000000000a2', id, 'other' from public.requests where workspace_id = '00000000-0000-0000-0000-0000000000a2' limit 1;
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
insert into public.inbound_replies (workspace_id, request_id, outcome, logged_by)
  values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-4000-8000-00000000e001', 'interested', '00000000-0000-0000-0000-000000000002');
select pg_temp.expect('member sees only own workspace replies', (select count(*) from public.inbound_replies), 1);
do $$ begin
  begin
    insert into public.inbound_replies (workspace_id, request_id, outcome, logged_by)
      values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-4000-8000-00000000e001', 'other', '00000000-0000-0000-0000-000000000001');
    raise exception 'FAIL reply logged as another user';
  exception when insufficient_privilege then raise notice 'ok - reply must be logged as yourself';
  end;
  begin
    update public.inbound_replies set summary = 'x';
    raise exception 'FAIL reply update allowed';
  exception when insufficient_privilege then raise notice 'ok - replies are append-only';
  end;
end $$;
reset role;

-- ===== every public table has RLS =====
select pg_temp.expect('all public tables have RLS enabled',
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 0);
