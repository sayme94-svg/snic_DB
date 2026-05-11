-- 성남상생협동조합 입주기업 DB 웹앱 기본 스키마
-- Supabase SQL Editor에서 1번으로 실행하세요.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.field_definitions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null,
  input_type text not null default 'text' check (input_type in ('text','textarea','number','tel','email','url','date')),
  is_required boolean not null default false,
  is_searchable boolean not null default true,
  show_in_list boolean not null default false,
  display_order integer not null default 100,
  is_active boolean not null default true,
  options jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.company_records (
  id uuid primary key default gen_random_uuid(),
  data jsonb not null default '{}'::jsonb,
  search_text text generated always as (lower(data::text)) stored,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  source_key text unique,
  source_file text,
  source_row integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_company_records_search_text on public.company_records using gin (to_tsvector('simple', search_text));
create index if not exists idx_company_records_data_gin on public.company_records using gin (data);
create index if not exists idx_company_records_created_by on public.company_records(created_by);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_field_definitions_updated_at on public.field_definitions;
create trigger trg_field_definitions_updated_at before update on public.field_definitions
for each row execute function public.set_updated_at();

drop trigger if exists trg_company_records_updated_at on public.company_records;
create trigger trg_company_records_updated_at before update on public.company_records
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'user'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.search_company_records(
  p_query text default '',
  p_filters jsonb default '{}'::jsonb,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  id uuid,
  data jsonb,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz,
  total_count bigint,
  can_edit boolean
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    r.id,
    r.data,
    r.created_by,
    r.created_at,
    r.updated_at,
    count(*) over() as total_count,
    (auth.uid() is not null and (r.created_by = auth.uid() or public.is_admin())) as can_edit
  from public.company_records r
  where
    (coalesce(trim(p_query), '') = '' or r.search_text ilike '%' || lower(trim(p_query)) || '%')
    and not exists (
      select 1
      from jsonb_each_text(coalesce(p_filters, '{}'::jsonb)) as f(key, value)
      where coalesce(trim(f.value), '') <> ''
        and coalesce(r.data ->> f.key, '') not ilike '%' || trim(f.value) || '%'
    )
  order by r.updated_at desc, r.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 200))
  offset greatest(0, coalesce(p_offset, 0));
$$;

alter table public.profiles enable row level security;
alter table public.field_definitions enable row level security;
alter table public.company_records enable row level security;

-- 기존 정책 제거 후 재생성: 여러 번 실행해도 동일하게 유지됩니다.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
drop policy if exists "profiles_update_own_or_admin" on public.profiles;
drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own_or_admin" on public.profiles
for update using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());
create policy "profiles_insert_self" on public.profiles
for insert with check (id = auth.uid());

drop policy if exists "field_definitions_public_select" on public.field_definitions;
drop policy if exists "field_definitions_admin_insert" on public.field_definitions;
drop policy if exists "field_definitions_admin_update" on public.field_definitions;
drop policy if exists "field_definitions_admin_delete" on public.field_definitions;
create policy "field_definitions_public_select" on public.field_definitions
for select using (true);
create policy "field_definitions_admin_insert" on public.field_definitions
for insert with check (public.is_admin());
create policy "field_definitions_admin_update" on public.field_definitions
for update using (public.is_admin()) with check (public.is_admin());
create policy "field_definitions_admin_delete" on public.field_definitions
for delete using (public.is_admin());

drop policy if exists "company_records_public_select" on public.company_records;
drop policy if exists "company_records_authenticated_insert" on public.company_records;
drop policy if exists "company_records_owner_or_admin_update" on public.company_records;
drop policy if exists "company_records_owner_or_admin_delete" on public.company_records;
create policy "company_records_public_select" on public.company_records
for select using (true);
create policy "company_records_authenticated_insert" on public.company_records
for insert with check (auth.uid() is not null and created_by = auth.uid());
create policy "company_records_owner_or_admin_update" on public.company_records
for update using (created_by = auth.uid() or public.is_admin())
with check (created_by = auth.uid() or public.is_admin());
create policy "company_records_owner_or_admin_delete" on public.company_records
for delete using (created_by = auth.uid() or public.is_admin());
