-- RDC compact portal / ONE TIME additive change for a verified v1 project only.
-- Run in SQL Editor as owner. No customer data migration. Do NOT publish this file.
begin;
set local lock_timeout='4s';
set local statement_timeout='25s';
do $guard$
begin
 if exists (select 1 from pg_class where oid in ('public.profiles'::regclass,'public.user_roles'::regclass,'public.service_requests'::regclass,'rdc_private.request_material'::regclass) and not relrowsecurity)
 or has_table_privilege('authenticated','public.service_requests','INSERT')
 or has_table_privilege('anon','public.profiles','SELECT')
 or has_table_privilege('authenticated','public.user_roles','UPDATE')
 then raise exception 'Unexpected baseline access. Stop and review.'; end if;
 if (select prosrc from pg_proc where oid='rdc_private.actor()'::regprocedure) is distinct from $expected$
 select u.id from auth.users u join auth.sessions s on s.user_id=u.id
 where u.id=auth.uid() and u.email_confirmed_at is not null and u.email is not null
 and not coalesce(u.is_anonymous,false) and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
 and s.id=nullif(auth.jwt()->>'session_id','')::uuid and (s.not_after is null or s.not_after>now())
 and (auth.jwt()->>'exp')::bigint>extract(epoch from now())
$expected$ then raise exception 'Source differs: actor'; end if;
 if (select prosrc from pg_proc where oid='rdc_private.admin()'::regprocedure) is distinct from $expected$
 select exists(select from public.user_roles where user_id=rdc_private.actor() and role='admin')
$expected$ then raise exception 'Source differs: admin'; end if;
 if (select prosrc from pg_proc where oid='rdc_private.read_material(uuid)'::regprocedure) is distinct from $expected$
begin
 if not rdc_private.admin() then raise exception 'Admin only' using errcode='42501'; end if;
 return (select jsonb_build_object('processing',processing,'files',files) from rdc_private.request_material where request_id=p_id);
end $expected$ then raise exception 'Source differs: read_material'; end if;
 if (select prosrc from pg_proc where oid='rdc_private.submit_request(uuid,text,text,text,text,text,jsonb)'::regprocedure) is distinct from $expected$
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
end $expected$ then raise exception 'Source differs: submit_request'; end if;
 if (select prosrc from pg_proc where oid='rdc_private.validate_material()'::regprocedure) is distinct from $expected$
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
end $expected$ then raise exception 'Source differs: validate_material'; end if;
end $guard$;

-- This is a customer declaration, never a payment verification or an entitlement.
create table rdc_private.payment_reports (
 request_id uuid primary key references public.service_requests(id) on delete cascade,
 reference text not null check(reference='' or reference ~ '^[A-Z0-9]{8,24}$'),
 recorded_at timestamptz not null default now()
);
alter table rdc_private.payment_reports enable row level security;
revoke all on rdc_private.payment_reports from public,anon,authenticated;
create function rdc_private.report_payment(p_id uuid,p_reference text)
returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=rdc_private.actor();
begin
 if who is null or not exists (select from public.service_requests where id=p_id and uid=who
    and service in ('Agristack Id','Annapurna Yojana') and legacy_id is null and status='New'
    and created_at>=now()-interval '24 hours')
 then raise exception 'Report unavailable' using errcode='42501'; end if;
 if p_reference is null or (p_reference<>'' and p_reference !~ '^[A-Z0-9]{8,24}$')
 then raise exception 'Invalid reference';end if;
 insert into rdc_private.payment_reports(request_id,reference) values(p_id,p_reference)
 on conflict (request_id) do nothing;
 if not exists(select from rdc_private.payment_reports where request_id=p_id and reference=p_reference)
 then raise exception 'Report already recorded';end if;
 return p_id;
end $$;
create function public.report_payment(p_id uuid,p_reference text)
returns uuid language sql security invoker set search_path='' as $$
 select rdc_private.report_payment(p_id,p_reference)
$$;
revoke all on function public.report_payment(uuid,text),rdc_private.report_payment(uuid,text) from public,anon,authenticated;
grant execute on function public.report_payment(uuid,text),rdc_private.report_payment(uuid,text) to authenticated;
create or replace function rdc_private.read_material(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not rdc_private.admin() then raise exception 'Admin only' using errcode='42501'; end if;
 return (select jsonb_build_object('processing',processing,'files',files,'payment',(select jsonb_build_object('reference',p.reference,'recorded_at',p.recorded_at) from rdc_private.payment_reports p where p.request_id=p_id)) from rdc_private.request_material where request_id=p_id);
end $$;

-- v1 submit_request already serializes writes per account, checks exact retries first
-- and caps successful requests at 15/hour. Add 3/minute and service/metadata checks.
create function rdc_private.rdc_request_guard() returns trigger language plpgsql
security definer set search_path='' as $$
begin
 if new.legacy_id is not null then return new; end if;
 if rdc_private.actor() is distinct from new.uid then raise exception 'Sign in required' using errcode='42501'; end if;
 if new.service not in ('Online Form Fill-up','Mobile Recharge','DTH Recharge','Electricity Bill','Aadhaar Services','PAN Card','Voter Card','Banking & Money Transfer','Scholarship Forms','Ticket Booking','Print, Xerox & Lamination','Other Service','Gas Bill Payment','LIC Premium','Ration Card','AEPS Services','Passport Photos','Lamination','Document Scan','Annapurna Yojana','Agristack Id')
  or new.name ~ '[[:cntrl:]]' or btrim(new.name)='' then raise exception 'Invalid application';end if;
 if (select count(*) from public.service_requests where uid=new.uid and created_at>now()-interval '1 minute')>=3
 then raise exception 'Request limit' using errcode='PT429';end if;
 return new;
end $$;
revoke all on function rdc_private.rdc_request_guard() from public,anon,authenticated;
create trigger rdc_request_guard before insert on public.service_requests
for each row execute function rdc_private.rdc_request_guard();
create function rdc_private.rdc_document_guard() returns trigger language plpgsql
security definer set search_path='' as $$
declare svc text;
begin
 select service into svc from public.service_requests where id=new.request_id and legacy_id is null;
 if not found then return new;end if;
 if (svc='Agristack Id' and (jsonb_array_length(new.files)<1 or new.processing !~ E'(^|\n)Aadhaar ending: [0-9]{4}(\n|$)' or new.processing ~* 'Aadhaar number:'))
 or (svc<>'Agristack Id' and jsonb_array_length(new.files)>1)
 then raise exception 'Check documents and ID format';end if;
 return new;
end $$;
revoke all on function rdc_private.rdc_document_guard() from public,anon,authenticated;
create trigger rdc_document_guard before insert on rdc_private.request_material
for each row execute function rdc_private.rdc_document_guard();

-- One compact counter per profile, no permanent request log.
create table rdc_private.profile_budget(
 uid uuid primary key references public.profiles(id) on delete cascade,
 started timestamptz not null, used integer not null check(used between 1 and 10)
);
alter table rdc_private.profile_budget enable row level security;
revoke all on rdc_private.profile_budget from public,anon,authenticated;
create function rdc_private.rdc_profile_guard() returns trigger language plpgsql
security definer set search_path='' as $$
begin
 if auth.uid() is null then return new;end if;
 if new.id is distinct from rdc_private.actor() then raise exception 'Access denied' using errcode='42501'; end if;
 if new.name ~ '[[:cntrl:]]' then raise exception 'Invalid display name';end if;
 insert into rdc_private.profile_budget as b values(new.id,now(),1)
 on conflict(uid) do update set started=case when b.started<=now()-interval '1 minute' then now() else b.started end,
 used=case when b.started<=now()-interval '1 minute' then 1 else b.used+1 end
 where b.used<10 or b.started<=now()-interval '1 minute';
 if not found then raise exception 'Update limit' using errcode='PT429';end if;
 return new;
end $$;
revoke all on function rdc_private.rdc_profile_guard() from public,anon,authenticated;
create trigger rdc_profile_guard before update on public.profiles
for each row execute function rdc_private.rdc_profile_guard();
notify pgrst,'reload schema';
commit;
