-- SendTheSongRTU: public "Explore" feed. Returns the most recent active, unexpired dedications.
-- Only the fields the feed shows. The table itself stays locked (no direct reads from the browser).
create or replace function public.list_recent_dedications(p_limit int default 30)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
  from (
    select slug, sender_name, recipient_name, message, campus, song_provider, song_track_id, song_title,
           artist_name, album_name, album_art_url, preview_url, song_url, created_at, expires_at
    from public.dedications
    where is_active and (expires_at is null or expires_at > now())
    order by created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), 50)
  ) x;
$$;
revoke all on function public.list_recent_dedications(int) from public;
grant execute on function public.list_recent_dedications(int) to anon, authenticated;
