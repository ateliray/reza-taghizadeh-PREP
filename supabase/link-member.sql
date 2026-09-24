-- Run only in the Supabase SQL Editor, after creating the user's Auth account.
-- Replace both values below; do not paste any password into this file.
do $$
declare
  member_id text := 'reza';
  account_email text := 'REPLACE_WITH_REAL_EMAIL';
  account_id uuid;
begin
  select id into account_id from auth.users where lower(email)=lower(account_email);
  if account_id is null then raise exception 'Create the Auth account first'; end if;
  if not exists(select 1 from public.rt_state,jsonb_array_elements(data->'members') m where m->>'id'=member_id)
  then raise exception 'Member id not found'; end if;
  if exists(select 1 from public.rt_state,jsonb_array_elements(data->'members') m where m->>'userId'=account_id::text and m->>'id'<>member_id)
  then raise exception 'Auth account already belongs to another member'; end if;
  update public.rt_state set data=jsonb_set(data,'{members}',(
    select jsonb_agg(case when m->>'id'=member_id then m||jsonb_build_object('userId',account_id::text) else m end)
    from jsonb_array_elements(data->'members') m
  )),version=version+1,updated_at=now() where id=1;
end $$;
