begin;
create table hub.members (
 id uuid primary key references auth.users(id) on delete cascade,
 email text not null,
 role text not null default 'pending' check(role in ('admin','employee','pending','blocked'))
);
create unique index one_admin on hub.members(role) where role='admin';
alter table hub.members enable row level security;
revoke all on hub.members from public, hub_runtime;
grant select,update(role) on hub.members to hub_runtime;

create function hub.sync_member() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.email_confirmed_at is not null and new.email is not null then
   insert into hub.members(id,email) values(new.id,new.email)
   on conflict(id) do update set email=excluded.email;
 end if;
 return new;
end$$;
revoke all on function hub.sync_member() from public;
create trigger hub_membership after insert or update of email,email_confirmed_at on auth.users
 for each row execute function hub.sync_member();
insert into hub.members(id,email) select id,email from auth.users where email_confirmed_at is not null and email is not null;

create function hub.member_role(uid uuid) returns text language sql stable security definer set search_path='' as $$
 select role from hub.members where id=uid
$$;
revoke all on function hub.member_role(uuid) from public;
grant execute on function hub.member_role(uuid) to hub_runtime;
create policy team_read on hub.members for select to hub_runtime
 using(id=hub.actor() or hub.member_role(hub.actor())='admin');
create policy team_manage on hub.members for update to hub_runtime
 using(hub.member_role(hub.actor())='admin' and role<>'admin')
 with check(role in ('employee','blocked'));

create policy published_documents on hub.items for select to hub_runtime using(
 kind='document' and state='Indexed' and data->>'published'='true'
 and hub.member_role(owner)='admin' and hub.member_role(hub.actor())='employee');
create policy published_chunks on hub.chunks for select to hub_runtime using(
 exists(select from hub.items i where i.id=doc and i.kind='document' and i.owner=chunks.owner and i.state='Indexed' and i.data->>'published'='true')
 and hub.member_role(owner)='admin' and hub.member_role(hub.actor())='employee');
commit;
