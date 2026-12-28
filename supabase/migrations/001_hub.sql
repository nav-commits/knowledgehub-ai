create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create role hub_runtime login nosuperuser nobypassrls;
create schema hub;
revoke all on schema hub from public;
grant usage on schema hub, extensions to hub_runtime;
set search_path=hub,extensions,public;
create function hub.actor() returns uuid language sql stable as $$select nullif(current_setting('hub.actor',true),'')::uuid$$;
create table hub.sessions(id uuid primary key default gen_random_uuid(), digest text unique not null, expires timestamptz not null default now()+interval '2 hours');
create index on hub.sessions(expires);
create table hub.usage(key text primary key, n int not null, expires timestamptz not null);
create index on hub.usage(expires);
create table hub.leases(id uuid primary key default gen_random_uuid(),owner uuid not null default hub.actor(),expires timestamptz default now()+interval '150 seconds');
create table hub.items(
 id uuid primary key default gen_random_uuid(),owner uuid not null default hub.actor(),
 kind text not null check(kind in ('document','chat','run','ticket','proposal','evaluation')),
 title text not null, state text not null, data jsonb not null default '{}',
 created timestamptz not null default now(),updated timestamptz not null default now(),
 unique(owner,id));
create index on hub.items(owner,updated desc);
create unique index on hub.items(owner,(data->>'hash')) where kind='document';
create table hub.chunks(owner uuid not null default hub.actor(),doc uuid not null,seq int not null,page int not null,body text not null, model text not null, embedding vector(768) not null, primary key(doc,seq),foreign key(owner,doc) references hub.items(owner,id) on delete cascade);
create index on hub.chunks(owner,model);
create index on hub.chunks using hnsw(embedding vector_cosine_ops);
alter table hub.items enable row level security;
alter table hub.chunks enable row level security;
create policy own_items on hub.items to hub_runtime using(owner=hub.actor()) with check(owner=hub.actor());
create policy own_chunks on hub.chunks to hub_runtime using(owner=hub.actor()) with check(owner=hub.actor());
grant select,insert,update,delete on all tables in schema hub to hub_runtime;
create function hub.cleanup() returns void language plpgsql security definer set search_path='' as $$
begin
 delete from hub.items where owner in(select id from hub.sessions where expires<now());
 delete from hub.sessions where expires<now();
 delete from hub.usage where expires<now();
 delete from hub.leases where expires<now();
end $$;
revoke all on function hub.cleanup() from public;
grant execute on function hub.cleanup() to hub_runtime;
reset search_path;
