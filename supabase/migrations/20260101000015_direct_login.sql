-- Direct @volopay.co sign-in (no email link). Creates the user if needed and sets the password the Next.js server
-- derives from the email. Deliberately open to any @volopay.co address: there is no verification step.

create or replace function public.hercules_ensure_user(p_email text, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e text := lower(trim(p_email));
  uid uuid;
begin
  if e !~ '^[^@\s]+@volopay\.co$' then raise exception 'Sign-in is limited to @volopay.co accounts'; end if;
  select id into uid from auth.users where lower(email) = e;
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token,
      reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', e,
      extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text,
      jsonb_build_object('sub', uid::text, 'email', e, 'email_verified', true), 'email', now(), now(), now());
  else
    update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
      email_confirmed_at = coalesce(email_confirmed_at, now())
    where id = uid and encrypted_password is distinct from extensions.crypt(p_password, encrypted_password);
  end if;
end $$;
revoke all on function public.hercules_ensure_user(text, text) from public;
grant execute on function public.hercules_ensure_user(text, text) to anon, authenticated;
