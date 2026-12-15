begin;
create schema academy_access;
revoke all on schema academy_access from public, anon, authenticated;
create table academy_access.accounts (
 id uuid primary key references auth.users(id),
 username text unique not null check(username ~ '^[a-z0-9][a-z0-9._-]{1,63}$'),
 enabled boolean not null default true,
 is_owner boolean not null default false,
 check(is_owner = (username='m.mirsheri'))
);
-- Only a trusted provisioning service may insert accounts. Reserve the owner's
-- handle even before bootstrap. Never derive ownership from signup metadata.
create unique index academy_one_owner on academy_access.accounts(is_owner) where is_owner;
create table academy_access.grants (
 account uuid references academy_access.accounts(id) not null,
 module text not null check(module in ('studio','exam','colleagues','videos')),
 action text not null check(action in ('view','create','edit','delete','publish','report')),
 primary key(account,module,action)
);
alter table academy_access.accounts enable row level security;
alter table academy_access.grants enable row level security;
create function public.academy_can(p_module text,p_action text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
 select 1 from academy_access.accounts a join auth.sessions s on s.user_id=a.id
 where a.id=auth.uid() and a.enabled and s.id=(auth.jwt()->>'session_id')::uuid
 and s.created_at > now()-interval '168 hours'
 and (s.not_after is null or s.not_after>now())
 and ((p_module='accounts' and p_action='manage' and a.is_owner)
 or (p_module in ('studio','exam','colleagues','videos')
 and p_action in ('view','create','edit','delete','publish','report')
 and (a.is_owner or exists(select from academy_access.grants g
 where g.account=a.id and g.module=p_module and g.action=p_action)))));
$$;
create function public.academy_permissions() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.academy_can('accounts','manage') then raise insufficient_privilege; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'username',a.username,'enabled',a.enabled,
 'permissions',array(select g.module||'.'||g.action from academy_access.grants g where g.account=a.id)) order by a.username),'[]')
 from academy_access.accounts a where not a.is_owner);
end $$;
create function public.academy_set_permissions(target uuid,active boolean,rights text[]) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.academy_can('accounts','manage') then raise insufficient_privilege; end if;
 update academy_access.accounts set enabled=active where id=target and not is_owner;
 if not found or rights is null then raise invalid_parameter_value; end if;
 delete from academy_access.grants where account=target;
 insert into academy_access.grants select target,split_part(r,'.',1),substring(r from position('.' in r)+1) from unnest(rights) r;
end $$;
revoke all on function public.academy_can(text,text),public.academy_permissions(),public.academy_set_permissions(uuid,boolean,text[]) from public,anon;
grant execute on function public.academy_can(text,text),public.academy_permissions(),public.academy_set_permissions(uuid,boolean,text[]) to authenticated;
commit;