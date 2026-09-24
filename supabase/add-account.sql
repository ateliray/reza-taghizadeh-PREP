-- Add a real client or finance member, after creating their Supabase Auth account.
-- All changes here are administrator operations, never exposed to the browser.
do $$
declare
  member_id text := 'client-001';
  member_name text := 'نام واقعی کارفرما';
  member_role text := 'client'; -- client or finance
  account_email text := 'REPLACE_WITH_REAL_EMAIL';
  account_id uuid;
begin
  if member_role not in ('client','finance') then raise exception 'Invalid role'; end if;
  select id into account_id from auth.users where lower(email)=lower(account_email);
  if account_id is null then raise exception 'Create the Auth account first'; end if;
  if exists(select 1 from public.rt_state,jsonb_array_elements(data->'members') m where m->>'id'=member_id or m->>'userId'=account_id::text)
  then raise exception 'Member or account already exists'; end if;
  update public.rt_state set data=jsonb_set(data,'{members}',data->'members'||jsonb_build_array(jsonb_build_object(
    'id',member_id,'name',member_name,'role',member_role,'skills','[]'::jsonb,'active',true,'userId',account_id::text
  ))),version=version+1,updated_at=now() where id=1;
end $$;
