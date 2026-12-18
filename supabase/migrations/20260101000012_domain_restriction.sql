-- Only @volopay.co addresses may create accounts (enforced in the database, for every sign-up method).
create function private.enforce_email_domain() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or lower(new.email) !~ '^[^@\s]+@volopay\.co$' then
    raise exception 'Sign-up is limited to @volopay.co accounts' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger auth_users_enforce_domain before insert on auth.users
  for each row execute function private.enforce_email_domain();

-- New volopay.co users join the workspace as members of product, design and partnerships (not leadership).
create function private.provision_member() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ws constant uuid := '00000000-0000-0000-0000-0000000000a1';
begin
  insert into public.memberships (workspace_id, user_id, role, email) values (ws, new.id, 'member', lower(new.email))
    on conflict do nothing;
  insert into public.team_roles (workspace_id, user_id, team)
    select ws, new.id, t from unnest(array['product','design','partnerships']) t on conflict do nothing;
  return new;
end $$;
create trigger auth_users_provision after insert on auth.users
  for each row execute function private.provision_member();
-- (Applied to the live project together with: randomising the passwords of the @volopay.test demo users.)
