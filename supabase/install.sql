-- RT Studio v1. Run with the project owner in Supabase SQL Editor.
begin;
create table if not exists public.rt_state (
  id integer primary key check (id=1),
  version bigint not null default 1,
  data jsonb not null check (jsonb_typeof(data)='object'),
  updated_at timestamptz not null default now()
);
create table if not exists public.rt_files (
  path text primary key,
  project_id text not null,
  task_id text not null,
  uploader text not null,
  version integer not null,
  name text not null,
  kind text not null check(kind in ('original','preview','receipt')),
  size bigint not null check(size>0 and size<=52428800),
  created_at timestamptz not null default now()
);
alter table public.rt_state enable row level security;
alter table public.rt_files enable row level security;
revoke all on public.rt_state,public.rt_files from anon,authenticated;
grant all on public.rt_state,public.rt_files to service_role;
-- No anonymous or authenticated table policies: the authenticated Edge Function
-- performs role checks, scoped reads and business-rule validation using its server secret.
create or replace function public.rt_commit(expected_version bigint,new_data jsonb)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
  update public.rt_state set data=new_data,version=version+1,updated_at=now()
  where id=1 and version=expected_version;
  return found;
end;
$$;
revoke all on function public.rt_commit(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.rt_commit(bigint,jsonb) to service_role;
insert into storage.buckets(id,name,public,file_size_limit)
values('rt-studio-private','rt-studio-private',false,52428800)
on conflict(id) do update set public=false,file_size_limit=52428800;
-- No public storage policies. All uploads and signed links use the validated server API.
commit;


-- Empty production workspace: no sample projects or financial data.
insert into public.rt_state(id,data) values (1,
$workspace${"schema":1,"members":[{"id":"reza","name":"رضا تقی‌زاده","role":"owner","skills":[],"active":true},{"id":"sepideh","name":"سپیده گردون زاده","role":"manager","skills":[],"active":true},{"id":"asal","name":"عسل تقی زاده","role":"worker","skills":["AI"],"active":true},{"id":"elahe","name":"الهه امیری","role":"worker","skills":["3D","CAD"],"active":true},{"id":"arezoo","name":"آرزو زارعی","role":"worker","skills":["3D","CAD"],"active":true},{"id":"niloofar","name":"نیلوفر مشیری","role":"worker","skills":["3D"],"active":true}],"projects":[],"receipts":[],"expenses":[],"messages":[],"events":[],"settings":{"managerCanManageTeam":false},"processed":[]}$workspace$::jsonb) on conflict (id) do nothing;
