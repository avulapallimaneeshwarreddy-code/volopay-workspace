-- Any workspace member may read the bytes of live, approved-for-external, unrestricted assets
-- (e.g. so a sales sender can attach the company flyer). Team-by-path policies still govern everything else.
create function private.can_read_object(obj_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assets a
    where a.storage_path = obj_name
      and a.approved_for_external and a.publish_state = 'live' and not a.restricted and a.library <> 'leadership'
      and private.can_read_asset(a.id));
$$;
revoke all on function private.can_read_object(text) from public;
grant execute on function private.can_read_object(text) to authenticated, service_role;

create policy assets_objects_select_approved on storage.objects for select to authenticated
  using (bucket_id = 'assets' and private.can_read_object(name));
