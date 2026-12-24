-- RDC v1. Run once as project owner on an EMPTY reviewed Supabase project.
-- Fail closed on collisions; never drop or overwrite existing tables.
begin;
create schema rdc_private;
revoke all on schema rdc_private from public, anon, authenticated;
grant usage on schema rdc_private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 name text not null default '' check(char_length(name)<=100),
 phone text not null default '' check(phone='' or (char_length(phone)<=24 and phone ~ '^[+0-9 ()-]+$')),
 photo text not null default '' check(octet_length(photo)<=180000 and (photo='' or photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$')),
 address text not null default '' check(char_length(address)<=260),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'customer' check(role in ('admin','customer')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table rdc_private.legacy_account_mapping (
 user_id uuid primary key references auth.users(id) on delete restrict,
 firebase_uid text not null unique check(char_length(firebase_uid) between 1 and 128),
 proof_ref text not null unique check(char_length(btrim(proof_ref)) between 8 and 160),
 linked_at timestamptz not null default now()
);
create table public.service_requests (
 id uuid primary key default gen_random_uuid(),
 uid uuid not null references public.profiles(id) on delete restrict,
 legacy_id text unique check(char_length(legacy_id) between 1 and 180),
 service text not null check(char_length(btrim(service)) between 1 and 160),
 name text not null check(char_length(btrim(name)) between 1 and 100),
 mobile text not null check(mobile ~ '^[0-9]{10}$'),
 details text not null default '' check(char_length(details)<=1000),
 status text not null default 'New' check(status in ('New','Approved','In progress','Completed','Rejected')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index requests_owner_time on public.service_requests(uid, created_at desc,id);
create index requests_time on public.service_requests(created_at desc,id);
create table rdc_private.request_material (
 request_id uuid primary key references public.service_requests(id) on delete cascade,
 processing text not null check(octet_length(processing)<=12000),
 files jsonb not null check(jsonb_typeof(files)='array' and jsonb_array_length(files)<=10)
);
-- No direct writes by API clients; private materials are retrieved on demand by admins.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.service_requests enable row level security;
alter table rdc_private.request_material enable row level security;
alter table rdc_private.legacy_account_mapping enable row level security;
revoke all on public.profiles, public.user_roles, public.service_requests,
 rdc_private.request_material, rdc_private.legacy_account_mapping from public,anon,authenticated;
grant select on public.profiles,public.user_roles,public.service_requests to authenticated;
grant update(name,phone,photo,address) on public.profiles to authenticated;
grant update(status) on public.service_requests to authenticated;

create function rdc_private.stamp() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at:=now(); return new; end $$;
create trigger profiles_stamp before update on public.profiles for each row execute function rdc_private.stamp();
create trigger roles_stamp before update on public.user_roles for each row execute function rdc_private.stamp();
create trigger requests_stamp before update on public.service_requests for each row execute function rdc_private.stamp();
create function rdc_private.bootstrap() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,name) values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),100));
 insert into public.user_roles(user_id) values(new.id);
 return new;
end $$;
create trigger rdc_user_created after insert on auth.users for each row execute function rdc_private.bootstrap();
insert into public.profiles(id,name) select id,left(coalesce(raw_user_meta_data->>'full_name',''),100) from auth.users;
insert into public.user_roles(user_id) select id from auth.users;

-- Check both verified email and the JWT's still-live session. PostgREST also checks JWT expiry.
create function rdc_private.actor() returns uuid language sql stable security definer set search_path='' as $$
 select u.id from auth.users u join auth.sessions s on s.user_id=u.id
 where u.id=auth.uid() and u.email_confirmed_at is not null and u.email is not null
 and not coalesce(u.is_anonymous,false) and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
 and s.id=nullif(auth.jwt()->>'session_id','')::uuid and (s.not_after is null or s.not_after>now())
 and (auth.jwt()->>'exp')::bigint>extract(epoch from now())
$$;
create function rdc_private.admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.user_roles where user_id=rdc_private.actor() and role='admin')
$$;
create policy self_role on public.user_roles for select to authenticated using (user_id=(select rdc_private.actor()));
create policy self_profile on public.profiles for select to authenticated using (id=(select rdc_private.actor()));
create policy edit_self on public.profiles for update to authenticated using (id=(select rdc_private.actor())) with check(id=(select rdc_private.actor()));
create policy read_requests on public.service_requests for select to authenticated using (uid=(select rdc_private.actor()) or (select rdc_private.admin()));
create policy manage_status on public.service_requests for update to authenticated using ((select rdc_private.admin())) with check((select rdc_private.admin()));

create function rdc_private.validate_material() returns trigger language plpgsql set search_path='' as $$
declare f jsonb; b bytea; typ text;
begin
 for f in select value from jsonb_array_elements(new.files) loop
  if jsonb_typeof(f)<>'object' or f-array['name','type','data']<>'{}'::jsonb
   or jsonb_typeof(f->'name') is distinct from 'string' or length(f->>'name') not between 1 and 120
   or jsonb_typeof(f->'data') is distinct from 'string' or length(f->>'data')>819200
   or jsonb_typeof(f->'type') is distinct from 'string' then raise exception 'Invalid file'; end if;
  b:=decode(f->>'data','base64'); typ:=f->>'type';
  if octet_length(b) not between 1 and 614400 or not (
    (typ='image/jpeg' and substr(b,1,3)=decode('ffd8ff','hex')) or
    (typ='image/png' and substr(b,1,8)=decode('89504e470d0a1a0a','hex')) or
    (typ='image/webp' and substr(b,1,4)=decode('52494646','hex') and substr(b,9,4)=decode('57454250','hex')) or
    (typ='application/pdf' and substr(b,1,5)=decode('255044462d','hex'))
  ) then raise exception 'Unsupported file'; end if;
 end loop;
 return new;
end $$;
create trigger validate_material before insert or update on rdc_private.request_material for each row execute function rdc_private.validate_material();
create function rdc_private.submit_request(p_id uuid,p_service text,p_name text,p_mobile text,p_details text,p_processing text,p_files jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor_id uuid:=rdc_private.actor();
begin
 if actor_id is null then raise exception 'Sign in required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor_id::text,0));
 if exists(select from public.service_requests where id=p_id and uid=actor_id) then
   if exists(select from public.service_requests r join rdc_private.request_material m on m.request_id=r.id
     where r.id=p_id and r.service=p_service and r.name=p_name and r.mobile=p_mobile and r.details=p_details and m.processing=p_processing and m.files=p_files)
   then return p_id; end if;
   raise exception 'Conflicting retry';
 end if;
 if (select count(*) from public.service_requests where uid=actor_id and created_at>now()-interval '1 hour')>=15
 then raise exception 'Hourly request limit'; end if;
 insert into public.service_requests(id,uid,service,name,mobile,details) values(p_id,actor_id,p_service,p_name,p_mobile,p_details);
 insert into rdc_private.request_material values(p_id,p_processing,p_files);
 return p_id;
end $$;
create function rdc_private.read_material(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not rdc_private.admin() then raise exception 'Admin only' using errcode='42501'; end if;
 return (select jsonb_build_object('processing',processing,'files',files) from rdc_private.request_material where request_id=p_id);
end $$;
-- Expose invoker wrappers only. Never expose rdc_private through the Data API.
create function public.submit_request(p_id uuid,p_service text,p_name text,p_mobile text,p_details text,p_processing text,p_files jsonb)
returns uuid language sql security invoker set search_path='' as $$
 select rdc_private.submit_request(p_id,p_service,p_name,p_mobile,p_details,p_processing,p_files)
$$;
create function public.read_material(p_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select rdc_private.read_material(p_id)
$$;
revoke execute on all functions in schema rdc_private from public,anon,authenticated;
revoke execute on function public.submit_request(uuid,text,text,text,text,text,jsonb),public.read_material(uuid) from public,anon,authenticated;
grant execute on function rdc_private.actor(),rdc_private.admin(),rdc_private.submit_request(uuid,text,text,text,text,text,jsonb),
 rdc_private.read_material(uuid),public.submit_request(uuid,text,text,text,text,text,jsonb),public.read_material(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
