-- SendTheSongRTU: phone push notifications (prototype).
-- There are no accounts, so a "subscription" is just one browser/phone plus what it wants to hear about.
-- Nobody can read or write this table from the browser; it is only reachable through the two functions below.

create table if not exists public.push_subscriptions (
  id               uuid primary key default gen_random_uuid(),
  endpoint         text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 2048),
  p256dh           text not null check (char_length(p256dh) between 20 and 200),
  auth             text not null check (char_length(auth) between 8 and 100),
  campus           text not null default 'all' check (campus in ('Boni', 'Pasig', 'all')),
  watch_name       text check (watch_name is null or char_length(watch_name) between 1 and 40), -- stored lower-case
  created_at       timestamptz not null default now(),
  last_notified_at timestamptz
);
create index if not exists push_subscriptions_watch_name_idx on public.push_subscriptions (watch_name) where watch_name is not null;
create index if not exists push_subscriptions_campus_idx on public.push_subscriptions (campus);
alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from anon, authenticated;

-- Saves (or updates) this device's subscription. p_name = "tell me when a song is sent to this name" (optional).
create or replace function public.save_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_campus text default 'all', p_name text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare nm text := lower(btrim(left(coalesce(p_name, ''), 40)));
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or p_p256dh is null or p_auth is null then return false; end if;
  if p_campus is null or p_campus not in ('Boni', 'Pasig', 'all') then return false; end if;
  insert into public.push_subscriptions (endpoint, p256dh, auth, campus, watch_name)
  values (p_endpoint, p_p256dh, p_auth, p_campus, nullif(nm, ''))
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, campus = excluded.campus, watch_name = excluded.watch_name;
  return true;
end;
$$;
revoke all on function public.save_push_subscription(text, text, text, text, text) from public;
grant execute on function public.save_push_subscription(text, text, text, text, text) to anon, authenticated;

-- Turns notifications off for this device.
create or replace function public.delete_push_subscription(p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_endpoint is null then return false; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  return true;
end;
$$;
revoke all on function public.delete_push_subscription(text) from public;
grant execute on function public.delete_push_subscription(text) to anon, authenticated;
