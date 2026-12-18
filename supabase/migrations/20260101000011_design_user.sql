-- Synthetic design-team user (password: volopay-test-1234; test data only). Same pattern as supabase/seed.sql.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated',
        'design@volopay.test', extensions.crypt('volopay-test-1234', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email',
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u
where u.email = 'design@volopay.test'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

insert into public.memberships (workspace_id, user_id, role, email)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000004', 'member', 'design@volopay.test')
on conflict do nothing;

insert into public.team_roles (workspace_id, user_id, team)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000004', 'design')
on conflict do nothing;
