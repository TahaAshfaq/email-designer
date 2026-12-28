-- FR-002 A1: daily cap on AI runs (generate and edit), 15 per user per UTC day (D-021).
-- Users can read their own count but never write it; only consume_ai_run() does.

create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  runs    integer not null default 0 check (runs >= 0),
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;
create policy "own usage: read" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;

-- Counts one run for the caller if they are under today's cap.
-- security definer: it writes ai_usage, which users can't. The cap is a constant here, not a
-- parameter, because users can call this function directly. Changing it needs a new migration.
create function public.consume_ai_run()
returns table (allowed boolean, runs integer, cap integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  uid      uuid    := auth.uid();
  max_runs constant integer := 15;
  today    date    := (now() at time zone 'utc')::date;
  used     integer;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = 'insufficient_privilege';
  end if;

  -- Atomic: the row lock taken by ON CONFLICT makes concurrent calls queue, and the WHERE
  -- skips the increment once the cap is reached.
  insert into public.ai_usage as u (user_id, day, runs)
  values (uid, today, 1)
  on conflict (user_id, day) do update set runs = u.runs + 1
    where u.runs < max_runs
  returning u.runs into used;

  if found then
    return query select true, used, max_runs;
  else
    select u.runs into used from public.ai_usage u where u.user_id = uid and u.day = today;
    return query select false, used, max_runs;
  end if;
end;
$$;

revoke execute on function public.consume_ai_run() from public, anon;
grant execute on function public.consume_ai_run() to authenticated;
