-- OPTIONAL. Project owner only, after signing in once through the website.
-- Verify the account via Supabase Authentication > Users. Fill in owner_id and owner_email
-- with your confirmed account UUID and its email in a private copy in SQL Editor.
-- Never publish that copy. No role is changed unless both values match exactly.
begin;
do $first_admin$
declare
  owner_id text := '';
  owner_email text := '';
begin
  if btrim(owner_id)='' or btrim(owner_email)='' then
    raise exception 'Enter the verified owner UUID and email in a private copy first.';
  end if;
  lock table public.user_roles in share row exclusive mode;
  if exists (select from public.user_roles where role='admin') then
    raise exception 'Admin already exists. No change made.';
  end if;
  update public.user_roles r set role='admin'
    from auth.users u where u.id=owner_id::uuid and r.user_id=u.id and r.role='customer'
      and u.email=owner_email and u.email_confirmed_at is not null
      and u.deleted_at is null and not coalesce(u.is_anonymous,false)
      and (u.banned_until is null or u.banned_until<now());
  if not found then raise exception 'No matching confirmed account. No change made.'; end if;
end $first_admin$;
commit;
