
create schema if not exists portal_private;
revoke all on schema portal_private from public;
grant usage on schema portal_private to authenticated;

create table public.portal_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','admin','member')),
 active boolean not null default true,
 unit text not null default '',
 display_name text not null default '',
 created_at timestamptz not null default now()
);
alter table public.portal_members enable row level security;
revoke all on public.portal_members from anon, authenticated;
grant select, insert, update on public.portal_members to authenticated;

insert into public.portal_members(user_id,role,unit,display_name)
select u.id,case when a.role='owner' then 'owner' when a.user_id is not null then 'admin' else 'member' end,
coalesce(pn.unit,''),coalesce(nullif(tp.full_name,''),pn.full_name,'')
from auth.users u
left join public.training_admins a on a.user_id=u.id
left join public.training_profiles tp on tp.id=u.id
left join public.pn_profiles pn on pn.user_id=u.id
where not coalesce(u.is_anonymous,false)
on conflict(user_id) do nothing;

create function portal_private.current_role() returns text
language sql stable security definer set search_path='' as $$
select m.role from public.portal_members m
where m.user_id=(select auth.uid()) and m.active
and coalesce((select auth.jwt())->>'is_anonymous','false')='false'
and exists(select 1 from auth.sessions s where s.user_id=m.user_id and s.id::text=(select auth.jwt())->>'session_id')
$$;
revoke all on function portal_private.current_role() from public,anon;
grant execute on function portal_private.current_role() to authenticated;
create policy portal_member_read on public.portal_members for select to authenticated
using ((user_id=(select auth.uid())) or (select portal_private.current_role()) in ('owner','admin'));
create policy portal_member_add on public.portal_members for insert to authenticated
with check ((role='member' and (select portal_private.current_role()) in ('owner','admin')) or (role='admin' and (select portal_private.current_role())='owner'));
create policy portal_member_edit on public.portal_members for update to authenticated
using ((role='member' and (select portal_private.current_role()) in ('owner','admin')) or (role='admin' and (select portal_private.current_role())='owner'))
with check ((role='member' and (select portal_private.current_role()) in ('owner','admin')) or (role='admin' and (select portal_private.current_role())='owner'));

create table public.portal_resources(
 id uuid primary key default gen_random_uuid(),
 module text not null check(module in ('intensive','sessions','material','consultations')),
 title text not null check(length(trim(title)) between 1 and 200),
 description text not null default '' check(length(description)<=2000),
 url text check(url is null or (url ~ '^https://[^[:space:]]+$' and length(url)<=2000)),
 file_path text check(file_path is null or (file_path ~ '^[a-zA-Z0-9_-]+/[a-zA-Z0-9._-]+$' and length(file_path)<=500)),
 audience text not null default 'member' check(audience in ('member','admin')),
 published boolean not null default false,
 position integer not null default 0,
 created_at timestamptz not null default now(),
 check(module<>'consultations' or audience='admin'),
 check(url is not null or file_path is not null or not published)
);
alter table public.portal_resources enable row level security;
revoke all on public.portal_resources from anon,authenticated;
grant select,insert,update on public.portal_resources to authenticated;
create policy portal_resource_read on public.portal_resources for select to authenticated
using ((select portal_private.current_role()) in ('owner','admin') or ((select portal_private.current_role())='member' and published and audience='member' and module<>'consultations'));
create policy portal_resource_add on public.portal_resources for insert to authenticated
with check ((select portal_private.current_role()) in ('owner','admin'));
create policy portal_resource_edit on public.portal_resources for update to authenticated
using ((select portal_private.current_role()) in ('owner','admin'))
with check ((select portal_private.current_role()) in ('owner','admin'));

insert into public.portal_resources(module,title,description,url,audience,published,position) values
 ('intensive','Intensive · Partes 01 e 02','Formação de base das equipes.','https://corporateintensive.pages.dev/','member',true,10),
 ('sessions','Session Corporate 01','Diretrizes de comunicação e plano de ação das unidades.','https://pelas-nacoes.pages.dev/','member',true,10),
 ('material','Onboarding Pelas Nações','Orientações e organização das unidades do Projeto Criança Cidadã.','https://app.notion.com/p/Onboarding-Pelas-Na-es-41d8186e2045800eb627e4e9dc9cb0ae?source=copy_link','member',true,10);

insert into storage.buckets(id,name,public,file_size_limit)
values('pn-portal-private','pn-portal-private',false,20971520);
create policy portal_file_read on storage.objects for select to authenticated
using(bucket_id='pn-portal-private' and ((select portal_private.current_role()) in ('owner','admin') or ((select portal_private.current_role())='member' and exists(select 1 from public.portal_resources r where r.file_path=name and r.published and r.audience='member' and r.module<>'consultations'))));
create policy portal_file_upload on storage.objects for insert to authenticated
with check(bucket_id='pn-portal-private' and (select portal_private.current_role()) in ('owner','admin'));

create function public.portal_access_role() returns text language sql stable security invoker set search_path='' as $$ select portal_private.current_role() $$;
revoke all on function public.portal_access_role() from public,anon;
grant execute on function public.portal_access_role() to authenticated;
-- Preserve legacy policies and rows; add one restrictive access condition to existing authenticated reads/writes.
do $$ declare t text; begin
foreach t in array array['training_profiles','training_admins','training_answers','training_progress','pn_profiles','pn_answers','pn_admin_invites'] loop
 execute format('create policy portal_active_members_only on public.%I as restrictive for all to authenticated using ((select portal_private.current_role()) is not null) with check ((select portal_private.current_role()) is not null)',t);
end loop;
end $$;
revoke update on public.portal_members from authenticated;
grant update(role,active,unit,display_name) on public.portal_members to authenticated;
