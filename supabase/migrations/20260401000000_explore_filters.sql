-- SendTheSongRTU: Explore search by recipient name + campus filter.
-- Replaces list_recent_dedications(int) with a version that takes optional p_search and p_campus.
-- Calling it with only p_limit still works (both filters default to "off").
drop function if exists public.list_recent_dedications(int);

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
    select slug, sender_name, recipient_name, message, campus, song_provider, song_track_id, song_title,
           artist_name, album_name, album_art_url, preview_url, song_url, created_at, expires_at
    from public.dedications
    where is_active and (expires_at is null or expires_at > now())
      and (nullif(p_campus, '') is null or campus = p_campus)
      and (
        nullif(btrim(p_search), '') is null
        -- escape LIKE wildcards so "50%" or "_" in a name is matched literally
        or recipient_name ilike '%' || replace(replace(replace(left(btrim(p_search), 40), '\', '\\'), '%', '\%'), '_', '\_') || '%' escape '\'
      )
    order by created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), 50)
  ) x;
$$;
revoke all on function public.list_recent_dedications(int, text, text) from public;
grant execute on function public.list_recent_dedications(int, text, text) to anon, authenticated;
