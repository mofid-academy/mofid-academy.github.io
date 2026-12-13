-- Video-library administrators are separate from the shared Academy owner.
create table public.av_admins (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9._-]{2,63}$'),
  password_hash text not null check (password_hash ~ '^pbkdf2-sha256\$600000\$[a-f0-9]{32}\$[a-f0-9]{64}$'),
  is_active boolean not null default true,
  session_version uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);

alter table public.av_admins enable row level security;
revoke all on public.av_admins from public, anon, authenticated, service_role;
grant select on public.av_admins to service_role;
