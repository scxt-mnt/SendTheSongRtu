-- SendTheSongRTU: push notifications v2. No names. Each device only keeps simple activity counters
-- (how many searches, opens, sends, which campus it looks at, when it was last seen) so notifications can be picked per person.
-- Search words and names are NOT stored.

alter table public.push_subscriptions drop column if exists watch_name;
alter table public.push_subscriptions drop column if exists campus;

alter table public.push_subscriptions
  add column if not exists pasig_score    int not null default 0,
  add column if not exists boni_score     int not null default 0,
  add column if not exists visits         int not null default 0,
  add column if not exists searches       int not null default 0,
  add column if not exists opens          int not null default 0,
  add column if not exists sends          int not null default 0,
  add column if not exists last_search_at timestamptz,
  add column if not exists last_open_at   timestamptz,
  add column if not exists last_send_at   timestamptz,
  add column if not exists last_seen_at   timestamptz not null default now(),
  add column if not exists last_template  text;

drop function if exists public.save_push_subscription(text, text, text, text, text);

-- Saves this device. p_seed carries the counters the browser already collected, e.g. {"pasig":3,"boni":0,"searches":5,"opens":2,"sends":1}.
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_seed jsonb default '{}'::jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  s jsonb := case when jsonb_typeof(p_seed) = 'object' then p_seed else '{}'::jsonb end;
  n_pasig int := least(greatest(coalesce((s->>'pasig')::int, 0), 0), 1000);
  n_boni  int := least(greatest(coalesce((s->>'boni')::int, 0), 0), 1000);
  n_search int := least(greatest(coalesce((s->>'searches')::int, 0), 0), 1000);
  n_open  int := least(greatest(coalesce((s->>'opens')::int, 0), 0), 1000);
  n_send  int := least(greatest(coalesce((s->>'sends')::int, 0), 0), 1000);
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or p_p256dh is null or p_auth is null then return false; end if;
  insert into public.push_subscriptions (endpoint, p256dh, auth, pasig_score, boni_score, searches, opens, sends, visits, last_seen_at)
  values (p_endpoint, p_p256dh, p_auth, n_pasig, n_boni, n_search, n_open, n_send, 1, now())
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, last_seen_at = now();
  return true;
end;
$$;
revoke all on function public.save_push_subscription(text, text, text, jsonb) from public;
grant execute on function public.save_push_subscription(text, text, text, jsonb) to anon, authenticated;

-- Records one thing this device did. Events: visit, search, open, send, campus (campus = which campus they looked at, if any).
create or replace function public.track_push_activity(p_endpoint text, p_event text, p_campus text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare c text := case when p_campus in ('Pasig', 'Boni') then p_campus else null end;
begin
  if p_endpoint is null or p_event is null then return false; end if;
  update public.push_subscriptions set
    last_seen_at   = now(),
    visits         = visits   + (p_event = 'visit')::int,
    searches       = searches + (p_event = 'search')::int,
    opens          = opens    + (p_event = 'open')::int,
    sends          = sends    + (p_event = 'send')::int,
    last_search_at = case when p_event = 'search' then now() else last_search_at end,
    last_open_at   = case when p_event = 'open'   then now() else last_open_at end,
    last_send_at   = case when p_event = 'send'   then now() else last_send_at end,
    pasig_score    = pasig_score + coalesce((p_event in ('open', 'send', 'campus') and c = 'Pasig')::int, 0),
    boni_score     = boni_score  + coalesce((p_event in ('open', 'send', 'campus') and c = 'Boni')::int, 0)
  where endpoint = p_endpoint;
  return found;
end;
$$;
revoke all on function public.track_push_activity(text, text, text) from public;
grant execute on function public.track_push_activity(text, text, text) to anon, authenticated;
