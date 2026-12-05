-- SendTheSongRTU: sender picks which part of the 30-second preview plays (like choosing a clip on Instagram).
-- preview_start = second the clip starts at (0-29), preview_length = clip length in seconds (5-30).
-- Both null = play the whole preview, so every existing row keeps working.
alter table public.dedications
  add column if not exists preview_start  smallint check (preview_start  is null or preview_start  between 0 and 29),
  add column if not exists preview_length smallint check (preview_length is null or preview_length between 5 and 30);
alter table public.dedications
  add constraint dedications_preview_clip_valid
  check ((preview_start is null and preview_length is null)
      or (preview_start is not null and preview_length is not null and preview_start + preview_length <= 30));

-- Same as before, plus the two clip fields.
create or replace function public.get_dedication(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare r public.dedications;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9]{6,32}$' then
    return jsonb_build_object('status', 'not_found');
  end if;
  select * into r from public.dedications where slug = p_slug;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if not r.is_active then return jsonb_build_object('status', 'inactive'); end if;
  if r.expires_at is not null and r.expires_at <= now() then return jsonb_build_object('status', 'expired'); end if;
  return jsonb_build_object('status', 'ok', 'dedication', jsonb_build_object(
    'slug', r.slug, 'sender_name', r.sender_name, 'recipient_name', r.recipient_name, 'message', r.message,
    'campus', r.campus, 'song_provider', r.song_provider, 'song_track_id', r.song_track_id,
    'song_title', r.song_title, 'artist_name', r.artist_name, 'album_name', r.album_name,
    'album_art_url', r.album_art_url, 'preview_url', r.preview_url, 'song_url', r.song_url,
    'preview_start', r.preview_start, 'preview_length', r.preview_length,
    'theme', r.theme, 'created_at', r.created_at, 'expires_at', r.expires_at));
end;
$$;
revoke all on function public.get_dedication(text) from public;
grant execute on function public.get_dedication(text) to anon, authenticated;

-- Same as before (160-character message preview, name search, campus filter), plus the two clip fields.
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
           artist_name, album_name, album_art_url, preview_url, song_url, preview_start, preview_length, created_at, expires_at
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
