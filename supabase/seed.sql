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

-- Knowledge assets and chunks live in seed_knowledge.sql (UUIDs are v4-shaped so zod accepts them).
