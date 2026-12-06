-- Private storage; only active staff can read catalog, only owners read receipts.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('sadaf-private','sadaf-private',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf']) on conflict(id) do nothing;
create policy sadaf_read on storage.objects for select to authenticated using(bucket_id='sadaf-private' and private.member_role() is not null and (split_part(name,'/',1)='products' or (split_part(name,'/',1)='receipts' and private.member_role()='owner')));
create policy sadaf_upload on storage.objects for insert to authenticated with check(bucket_id='sadaf-private' and private.member_role() is not null and (split_part(name,'/',1)='products' or (split_part(name,'/',1)='receipts' and private.member_role()='owner')));
-- Deliberately no public read, overwrite or delete policies.
