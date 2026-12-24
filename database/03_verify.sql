-- Read-only, intended for the SQL Editor after both RDC migrations.
-- Expect true on every row. These structural checks do not cover policy logic
-- or provider settings. Also compare the policies with the supplied SQL.
with tabs as (
 select c.oid,c.relname,n.nspname,c.relrowsecurity
 from pg_class c join pg_namespace n on c.relnamespace=n.oid where c.relkind='r'
 and ((n.nspname='public' and c.relname in ('profiles','user_roles','service_requests'))
 or (n.nspname='rdc_private' and c.relname in ('legacy_account_mapping','request_material','payment_reports','profile_budget')))
), funcs as (
 select p.oid,p.prosecdef,p.proname from pg_proc p join pg_namespace n on p.pronamespace=n.oid
 where n.nspname='public' and p.proname in ('report_payment','submit_request','read_material')
), checks as (
 select '01. All seven RDC tables have RLS' as item,count(*)=7 and bool_and(relrowsecurity) as ok from tabs
 union all select '02. Anonymous role has no access to RDC tables',not bool_or(
  has_any_column_privilege('anon',oid,'SELECT,INSERT,UPDATE,REFERENCES') or
  has_table_privilege('anon',oid,'DELETE,TRUNCATE,TRIGGER')) from tabs
 union all select '03. No direct creation or removal by signed-in accounts',not bool_or(
  has_any_column_privilege('authenticated',oid,'INSERT') or
  has_table_privilege('authenticated',oid,'DELETE,TRUNCATE,TRIGGER')) from tabs
 union all select '04. Private records have no direct reads or updates',not bool_or(
  has_any_column_privilege('authenticated',oid,'SELECT,UPDATE')) from tabs where nspname='rdc_private'
 union all select '05. Browser cannot change roles',not has_any_column_privilege('authenticated','public.user_roles','UPDATE')
 union all select '06. Only intended profile and status fields are editable',
   bool_and(has_column_privilege('authenticated',t.oid,a.attnum,'UPDATE') =
    ((t.relname='profiles' and a.attname in ('name','phone','photo','address')) or
     (t.relname='service_requests' and a.attname='status')))
   from tabs t join pg_attribute a on a.attrelid=t.oid where t.nspname='public' and a.attnum>0 and not a.attisdropped
 union all select '07. Five RDC policies on the expected tables',count(*)=5 and bool_and(
   (tablename,policyname,cmd) in (('profiles','self_profile','SELECT'),('profiles','edit_self','UPDATE'),
   ('user_roles','self_role','SELECT'),('service_requests','read_requests','SELECT'),('service_requests','manage_status','UPDATE'))
   and roles=array['authenticated']::name[])
   from pg_policies where schemaname='public' and tablename in ('profiles','user_roles','service_requests')
 union all select '08. Three invoker RPCs for authenticated clients only',count(*)=3 and count(distinct proname)=3
  and bool_and(not prosecdef and not has_function_privilege('anon',oid,'EXECUTE') and has_function_privilege('authenticated',oid,'EXECUTE')) from funcs
 union all select '09. Signup, document, profile and request triggers enabled',count(*)=5
  from pg_trigger where not tgisinternal and tgenabled='O' and (tgrelid,tgname) in (
   ('auth.users'::regclass,'rdc_user_created'),('public.profiles'::regclass,'rdc_profile_guard'),
   ('public.service_requests'::regclass,'rdc_request_guard'),('rdc_private.request_material'::regclass,'rdc_document_guard'),
   ('rdc_private.request_material'::regclass,'validate_material'))
 union all select '10. Profiles and roles provisioned for all accounts',
   not exists (select from auth.users u left join public.profiles p on p.id=u.id left join public.user_roles r on r.user_id=u.id where p.id is null or r.user_id is null)
)
select item,coalesce(ok,false) as passed from checks order by item;
