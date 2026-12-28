-- FR-002 A1: account tables (profiles, brands, projects) with row-level security.
-- Every query runs as the signed-in user (no service-role key), so RLS is the only gate.

-- Keeps updated_at current on every update.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- One row per user: what onboarding learned.
create table public.profiles (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  kind         text check (kind in ('company', 'individual')),
  company_name text check (length(company_name) <= 200),
  website      text check (length(website) <= 500),
  onboarded    boolean not null default false,
  imported_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- The user's brand (a Brand JSON). One per user for now (D-022).
create table public.brands (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 65536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per email (an EmailDoc JSON). Many per user, max 100 (D-027).
create table public.projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null default '' check (length(name) <= 200),
  doc        jsonb not null check (jsonb_typeof(doc) = 'object' and pg_column_size(doc) < 524288),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_updated_idx on public.projects (user_id, updated_at desc);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger brands_updated_at before update on public.brands
  for each row execute function public.set_updated_at();
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- Refuses a 101st project for the same user. The lock stops two inserts racing past the count.
create function public.enforce_project_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('projects:' || new.user_id::text));
  if (select count(*) from public.projects where user_id = new.user_id) >= 100 then
    raise exception 'project limit reached' using errcode = 'check_violation', hint = 'project_limit';
  end if;
  return new;
end;
$$;
create trigger projects_limit before insert on public.projects
  for each row execute function public.enforce_project_limit();

-- Row-level security: each signed-in user reads and writes only their own rows. Nothing for anon.
alter table public.profiles enable row level security;
alter table public.brands   enable row level security;
alter table public.projects enable row level security;

create policy "own profile: read"   on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "own profile: create" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own profile: update" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own profile: delete" on public.profiles for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own brand: read"   on public.brands for select to authenticated using ((select auth.uid()) = user_id);
create policy "own brand: create" on public.brands for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own brand: update" on public.brands for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own brand: delete" on public.brands for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own project: read"   on public.projects for select to authenticated using ((select auth.uid()) = user_id);
create policy "own project: create" on public.projects for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own project: update" on public.projects for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own project: delete" on public.projects for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.profiles, public.brands, public.projects from anon;
grant select, insert, update, delete on public.profiles, public.brands, public.projects to authenticated;

-- One-time copy of browser data into an EMPTY account (D-020, D-026). Runs as the caller, so RLS applies.
-- Returns {"imported": true, "project_id": <uuid or null>} or {"imported": false}.
-- If two tabs import at once, the second fails on the profiles primary key and changes nothing.
create function public.import_account(p_profile jsonb, p_brand jsonb, p_project jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  new_project uuid;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = 'insufficient_privilege';
  end if;

  if exists (select 1 from public.profiles where user_id = uid)
     or exists (select 1 from public.brands where user_id = uid)
     or exists (select 1 from public.projects where user_id = uid) then
    return jsonb_build_object('imported', false);
  end if;

  -- Always create the profile row: it marks the import as done.
  insert into public.profiles (user_id, kind, company_name, website, onboarded, imported_at)
  values (
    uid,
    case when jsonb_typeof(p_profile) = 'object' then p_profile ->> 'kind' end,
    case when jsonb_typeof(p_profile) = 'object' then p_profile ->> 'companyName' end,
    case when jsonb_typeof(p_profile) = 'object' then p_profile ->> 'website' end,
    case when jsonb_typeof(p_profile) = 'object' then coalesce((p_profile ->> 'onboarded')::boolean, false) else false end,
    now()
  );

  if jsonb_typeof(p_brand) = 'object' then
    insert into public.brands (user_id, data) values (uid, p_brand);
  end if;

  if jsonb_typeof(p_project) = 'object' and jsonb_typeof(p_project -> 'doc') = 'object' then
    insert into public.projects (user_id, name, doc)
    values (uid, coalesce(p_project ->> 'name', ''), p_project -> 'doc')
    returning id into new_project;
  end if;

  return jsonb_build_object('imported', true, 'project_id', new_project);
end;
$$;

revoke execute on function public.import_account(jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.import_account(jsonb, jsonb, jsonb) to authenticated;
