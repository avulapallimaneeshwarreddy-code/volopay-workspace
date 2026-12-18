-- Knowledge extras: stable chunk ordering (citations/excerpts follow document order).
alter table public.chunks add column if not exists ord int not null default 0;
create index if not exists chunks_asset_ord_idx on public.chunks (asset_id, ord);
