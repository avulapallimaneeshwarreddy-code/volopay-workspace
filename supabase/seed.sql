-- Synthetic seed data. All users share the documented SYNTHETIC password: volopay-test-1234
-- (local/test only; never use in a real project). Ids and teams match src/lib/auth/fixtures.ts.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', u.id::uuid, 'authenticated', 'authenticated', u.email,
       extensions.crypt('volopay-test-1234', extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('00000000-0000-0000-0000-000000000001', 'product@volopay.test'),
  ('00000000-0000-0000-0000-000000000002', 'regular@volopay.test'),
  ('00000000-0000-0000-0000-000000000003', 'leadership@volopay.test')
) as u(id, email)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email',
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u
where u.email in ('product@volopay.test', 'regular@volopay.test', 'leadership@volopay.test')
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

insert into public.workspaces (id, name)
values ('00000000-0000-0000-0000-0000000000a1', 'Volopay (synthetic)') on conflict do nothing;

insert into public.memberships (workspace_id, user_id, role, email) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000001', 'member', 'product@volopay.test'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000002', 'member', 'regular@volopay.test'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000003', 'admin', 'leadership@volopay.test')
on conflict do nothing;

insert into public.team_roles (workspace_id, user_id, team) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000001', 'product'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000001', 'partnerships'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000002', 'sales'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000003', 'leadership'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000003', 'product')
on conflict do nothing;

insert into public.mailboxes (id, workspace_id, owner_user_id, email, display_name, provider) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1',
   '00000000-0000-0000-0000-000000000001', 'product@volopay.test', 'Product (synthetic)', 'test_sink')
on conflict do nothing;

-- Synthetic assets. Content is invented for testing only.
insert into public.assets (id, workspace_id, library, owner, title, file_type, product, publish_state, revision,
                           tags, approved_for_external, restricted, storage_path) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', 'product', 'product@volopay.test',
   'Cards product overview', 'pdf', 'AP > Cards', 'live', 1, '{cards,overview}', true, false,
   '00000000-0000-0000-0000-0000000000a1/product/cards-product-overview.pdf'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a1', 'leadership', 'leadership@volopay.test',
   'FY27 strategy sample', 'pdf', null, 'live', 1, '{strategy,confidential}', false, true,
   '00000000-0000-0000-0000-0000000000a1/leadership/fy27-strategy-sample.pdf')
on conflict do nothing;

insert into public.chunks (id, workspace_id, asset_id, text, section, page) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1',
   'Synthetic: Volopay corporate cards support virtual and physical issuance with per-card spend limits.', 'Overview', 1),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1',
   'Synthetic: Card controls include merchant category restrictions and receipt capture.', 'Controls', 2),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c2',
   'Synthetic CONFIDENTIAL: FY27 plan prioritises card network partnerships over new geographies.', 'Priorities', 1)
on conflict do nothing;

insert into public.generated_artifacts (id, workspace_id, name, format, source_asset_ids, restricted_by, created_by) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1', 'Strategy brief (synthetic).pptx', 'pptx',
   '{00000000-0000-0000-0000-0000000000c1,00000000-0000-0000-0000-0000000000c2}', '{product,leadership}',
   '00000000-0000-0000-0000-000000000003')
on conflict do nothing;
