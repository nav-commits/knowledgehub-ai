insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('hub-originals','hub-originals',false,1048576,array['text/plain','text/markdown','application/pdf']);
create policy hub_read on storage.objects for select to authenticated using(bucket_id='hub-originals' and (storage.foldername(name))[1]=auth.uid()::text);
create policy hub_write on storage.objects for insert to authenticated with check(bucket_id='hub-originals' and (storage.foldername(name))[1]=auth.uid()::text);
create policy hub_remove on storage.objects for delete to authenticated using(bucket_id='hub-originals' and (storage.foldername(name))[1]=auth.uid()::text);
create extension if not exists pg_cron;
select cron.schedule('hub-expiry','17 * * * *','select hub.cleanup()');
create function hub.remove_user() returns trigger language plpgsql security definer set search_path='' as $$begin delete from hub.items where owner=old.id; return old; end$$;
create trigger hub_delete after delete on auth.users for each row execute function hub.remove_user();
-- Even a user calling the Storage API directly needs a server-issued upload slot.
create table hub.uploads(path text primary key, expires timestamptz default now()+interval '90 seconds');
grant insert,delete,select on hub.uploads to hub_runtime;
create function hub.allowed_upload(object_name text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from hub.uploads where path=object_name and expires>now()) $$;
revoke all on function hub.allowed_upload(text) from public;
grant usage on schema hub to authenticated;
grant execute on function hub.allowed_upload(text) to authenticated;
alter policy hub_write on storage.objects with check(bucket_id='hub-originals' and (storage.foldername(name))[1]=auth.uid()::text and hub.allowed_upload(name));
select cron.schedule('hub-upload-expiry','37 * * * *','delete from hub.uploads where expires<now()');
