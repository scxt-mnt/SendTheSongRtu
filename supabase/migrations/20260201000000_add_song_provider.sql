-- SendTheSongRTU · Phase 2: remember which music provider a song came from, and its id there.
-- Why: the recipient page and any future provider (e.g. Jamendo) need (provider, track id) to identify a song
-- reliably, which title + artist cannot do. Both columns are nullable so Phase 1 rows stay valid.
alter table public.dedications
  add column song_provider text check (song_provider is null or song_provider ~ '^[a-z0-9_-]{1,32}$'),
  add column song_track_id text check (song_track_id is null or char_length(song_track_id) between 1 and 64),
  add constraint dedications_song_ref_pair check ((song_provider is null) = (song_track_id is null));

-- Same function as Phase 1, plus the two new fields in the JSON it returns.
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
    'theme', r.theme, 'created_at', r.created_at, 'expires_at', r.expires_at));
end;
$$;
revoke all on function public.get_dedication(text) from public;
grant execute on function public.get_dedication(text) to anon, authenticated;
