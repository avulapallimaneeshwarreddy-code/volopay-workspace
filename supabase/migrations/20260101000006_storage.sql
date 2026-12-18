-- Private buckets. Object path convention: {workspace_id}/{library}/{file}.
insert into storage.buckets (id, name, public)
values ('assets', 'assets', false), ('exports', 'exports', false)
on conflict (id) do update set public = false;

-- Path helpers (SECURITY DEFINER so policies never depend on caller table privileges).
create function private.path_ws(name text) returns uuid
language sql immutable set search_path = '' as $$
  select case when (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then ((storage.foldername(name))[1])::uuid end;
$$;

create function private.path_library(name text) returns text
language sql immutable set search_path = '' as $$
  select (storage.foldername(name))[2];
$$;

grant execute on function private.path_ws(text), private.path_library(text) to authenticated, service_role;

-- Read/write only for holders of the library team named in the path (leadership prefix => leadership team).
create policy assets_objects_select on storage.objects for select to authenticated
  using (bucket_id in ('assets', 'exports')
         and private.path_ws(name) is not null
         and private.has_team(private.path_ws(name), private.path_library(name)));
create policy assets_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('assets', 'exports')
              and private.path_ws(name) is not null
              and private.has_team(private.path_ws(name), private.path_library(name)));
create policy assets_objects_update on storage.objects for update to authenticated
  using (bucket_id in ('assets', 'exports')
         and private.has_team(private.path_ws(name), private.path_library(name)))
  with check (bucket_id in ('assets', 'exports')
              and private.has_team(private.path_ws(name), private.path_library(name)));
create policy assets_objects_delete on storage.objects for delete to authenticated
  using (bucket_id in ('assets', 'exports')
         and private.has_team(private.path_ws(name), private.path_library(name)));
