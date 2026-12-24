-- Read-only inventory. Use in the Supabase SQL Editor as project owner.
-- This identifies candidates, it cannot certify that an existing project matches the SQL.
with inventory as (
 select
   to_regclass('auth.users') is not null and to_regclass('auth.sessions') is not null as has_auth,
   to_regnamespace('rdc_private') is not null as has_private,
   (select count(*) from pg_class c join pg_namespace n on c.relnamespace=n.oid
     where n.nspname='public' and c.relkind in ('r','p','v','m','f')) as public_relations,
   (select count(*) from pg_class c join pg_namespace n on c.relnamespace=n.oid
     where n.nspname='public' and c.relkind='r' and c.relname in ('profiles','user_roles','service_requests')) as portal_tables,
   to_regclass('rdc_private.request_material') is not null and
   to_regclass('rdc_private.legacy_account_mapping') is not null as internal_tables,
   (select count(*) from pg_proc p join pg_namespace n on p.pronamespace=n.oid
     where n.nspname='public' and p.proname in ('read_material','submit_request')) as base_rpcs,
   to_regprocedure('public.report_payment(uuid,text)') is not null as report_rpc,
   to_regclass('rdc_private.payment_reports') is not null as reports,
   to_regclass('rdc_private.profile_budget') is not null as budgets,
   (select count(*) from pg_trigger where not tgisinternal and tgname in ('rdc_request_guard','rdc_profile_guard','rdc_document_guard')) as guards,
   exists(select from pg_trigger where tgname='rdc_user_created' and tgrelid=to_regclass('auth.users') and tgenabled='O') as new_user_trigger
)
select case
 when not has_auth then 'STOP_REVIEW'
 when not has_private and public_relations=0 and base_rpcs=0 and not report_rpc and not new_user_trigger and guards=0 then 'EMPTY_CANDIDATE'
 when portal_tables=3 and internal_tables and base_rpcs=2 and new_user_trigger then
  case when not report_rpc and not reports and not budgets and guards=0 then 'V1_CANDIDATE'
       when report_rpc and reports and budgets and guards=3 then 'GUARDS_PRESENT'
       else 'STOP_REVIEW' end
 else 'STOP_REVIEW' end as setup_path, inventory.* from inventory;
