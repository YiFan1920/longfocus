-- LongFocus database (Supabase / Postgres).
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run.
-- Safe to re-run: everything is "create if not exists" / "create or replace".

-- ---------------------------------------------------------------------------
-- 1. Profiles: one row per signed-in person, holding their saved progress.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  state jsonb,                                   -- the app's saved progress (wardrobe, goals, settings, history)
  welcome_gift_claimed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- People may only change their saved progress, never the gift flag (that goes through claim_welcome_gift()).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (state, updated_at) on public.profiles to authenticated;

-- A profile row is created automatically the first time someone signs in.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Welcome gift: a free Accessory blind box, once per account.
--    Returns true the first time it is called for an account, false after that.
-- ---------------------------------------------------------------------------
create or replace function public.claim_welcome_gift()
returns boolean language plpgsql security definer set search_path = public as $$
declare claimed boolean;
begin
  if auth.uid() is null then return false; end if;
  insert into public.profiles (id) values (auth.uid()) on conflict (id) do nothing;
  update public.profiles set welcome_gift_claimed = true
    where id = auth.uid() and welcome_gift_claimed = false
    returning true into claimed;
  return coalesce(claimed, false);
end $$;

revoke all on function public.claim_welcome_gift() from public, anon;
grant execute on function public.claim_welcome_gift() to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Delete my account: removes the sign-in and saved progress.
--    Usage events stay, but lose their link to the account (user_id becomes null).
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Usage events: written by everyone (guests and signed-in), readable only by you in the dashboard.
--    device_id is a random id the app keeps in the browser, so guests can be counted without an account.
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  device_id uuid not null,
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) <= 40),
  props jsonb not null default '{}'::jsonb check (pg_column_size(props) <= 2000)
);
create index if not exists events_created_at on public.events (created_at);
create index if not exists events_name on public.events (name);

alter table public.events enable row level security;

drop policy if exists "anyone can add events" on public.events;
create policy "anyone can add events" on public.events
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

revoke all on public.events from anon, authenticated;
grant insert (device_id, user_id, name, props) on public.events to anon, authenticated;
grant usage on sequence public.events_id_seq to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Ready-made views for the dashboard (Table Editor or SQL Editor). Not readable from the app.
-- ---------------------------------------------------------------------------
create or replace view public.usage_daily as
select
  date_trunc('day', created_at at time zone 'Asia/Kuala_Lumpur')::date as day,
  count(distinct device_id) filter (where name = 'app_open')                         as visitors,
  count(*) filter (where name = 'session_started')                                    as sessions_started,
  count(*) filter (where name = 'session_started' and user_id is null)                as started_by_guests,
  count(*) filter (where name = 'session_started' and user_id is not null)            as started_signed_in,
  count(*) filter (where name = 'session_completed')                                  as sessions_completed,
  count(*) filter (where name = 'session_ended_early')                                as ended_early,
  coalesce(sum((props->>'minutes')::int) filter (where name = 'session_completed'), 0) as minutes_studied,
  count(*) filter (where name = 'box_opened')                                         as boxes_opened,
  count(*) filter (where name = 'sign_in')                                            as sign_ins
from public.events
group by 1
order by 1 desc;

create or replace view public.usage_by_length as
select (props->>'minutes')::int as minutes,
  count(*) filter (where name = 'session_started')   as started,
  count(*) filter (where name = 'session_completed') as completed
from public.events
where name in ('session_started', 'session_completed')
group by 1 order by 1;

revoke all on public.usage_daily, public.usage_by_length from anon, authenticated;
