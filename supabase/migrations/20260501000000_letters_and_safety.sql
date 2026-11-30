-- SendTheSongRTU: longer messages (letters) + safety (report, remove your own post).

-- 1) Messages up to 2000 characters (was 240).
alter table public.dedications drop constraint if exists dedications_message_check;
alter table public.dedications
  add constraint dedications_message_check
  check (message is null or char_length(btrim(message)) between 1 and 2000);

-- 2) Owner token: the browser that uploads gets a random token once; only its SHA-256 hash is stored.
--    Old rows have no hash, so they can't be removed from the app (use the Supabase dashboard).
alter table public.dedications add column if not exists owner_token_hash text;

-- 3) Reports. Nobody can read or write this table from the browser; it is only reachable through report_dedication().
create table if not exists public.dedication_reports (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null check (slug ~ '^[a-z0-9]{6,32}$'),
  reason     text not null check (reason in ('harassment', 'private_info', 'inappropriate', 'other')),
  created_at timestamptz not null default now()
);
create index if not exists dedication_reports_slug_idx on public.dedication_reports (slug);
alter table public.dedication_reports enable row level security;
revoke all on table public.dedication_reports from anon, authenticated;

-- Files a report. At 3 reports a post is hidden (is_active = false) until you review it in the dashboard.
-- Set is_active back to true to restore a post that was reported by mistake.
create or replace function public.report_dedication(p_slug text, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare n int;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9]{6,32}$' then return false; end if;
  if p_reason is null or p_reason not in ('harassment', 'private_info', 'inappropriate', 'other') then return false; end if;
  if not exists (select 1 from public.dedications where slug = p_slug) then return false; end if;
  insert into public.dedication_reports (slug, reason) values (p_slug, p_reason);
  select count(*) into n from public.dedication_reports where slug = p_slug;
  if n >= 3 then update public.dedications set is_active = false where slug = p_slug; end if;
  return true;
end;
$$;
revoke all on function public.report_dedication(text, text) from public;
grant execute on function public.report_dedication(text, text) to anon, authenticated;

-- Lets the uploader take their own post down (turns it off for Explore and for its direct link).
create or replace function public.remove_dedication(p_slug text, p_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare done int;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9]{6,32}$' or p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then
    return false;
  end if;
  update public.dedications set is_active = false
   where slug = p_slug and owner_token_hash is not null
     and owner_token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  get diagnostics done = row_count;
  return done > 0;
end;
$$;
revoke all on function public.remove_dedication(text, text) from public;
grant execute on function public.remove_dedication(text, text) to anon, authenticated;

-- 4) Explore only needs a short preview of each message, so letters don't make the feed heavy.
--    The full text still loads through get_dedication() when someone opens a song.
create or replace function public.list_recent_dedications(
  p_limit  int  default 30,
  p_search text default null,
  p_campus text default null
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
  from (
    select slug, sender_name, recipient_name, left(message, 160) as message, campus, song_provider, song_track_id, song_title,
           artist_name, album_name, album_art_url, preview_url, song_url, created_at, expires_at
    from public.dedications
    where is_active and (expires_at is null or expires_at > now())
      and (nullif(p_campus, '') is null or campus = p_campus)
      and (
        nullif(btrim(p_search), '') is null
        or recipient_name ilike '%' || replace(replace(replace(left(btrim(p_search), 40), '\', '\\'), '%', '\%'), '_', '\_') || '%' escape '\'
      )
    order by created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), 50)
  ) x;
$$;
revoke all on function public.list_recent_dedications(int, text, text) from public;
grant execute on function public.list_recent_dedications(int, text, text) to anon, authenticated;
