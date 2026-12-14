create table public.academy_colleague_units (
 slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
 title text not null
);
create table public.academy_colleague_members (
 unit text not null references public.academy_colleague_units(slug),
 id uuid not null default gen_random_uuid(),
 name text not null,
 groups text[] not null default '{}',
 code_hash text not null unique,
 primary key (unit,id)
);
create table public.academy_colleague_exams (
 id uuid primary key,
 unit text not null references public.academy_colleague_units(slug),
 title text not null,
 run_id text not null unique,
 source text not null,
 timing jsonb not null,
 groups text[] not null default '{}',
 members uuid[] not null default '{}',
 created_at timestamptz not null default now(),
 check (cardinality(groups) + cardinality(members) > 0)
);
alter table public.academy_colleague_units enable row level security;
alter table public.academy_colleague_members enable row level security;
alter table public.academy_colleague_exams enable row level security;
revoke all on public.academy_colleague_units,public.academy_colleague_members,public.academy_colleague_exams from public, anon, authenticated;
grant select,insert,update on public.academy_colleague_units,public.academy_colleague_members,public.academy_colleague_exams to service_role;