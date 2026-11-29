-- SendTheSongRTU · Phase 1: dedications
create table public.dedications (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique
                 check (slug ~ '^[a-z0-9]{6,32}$'),
  sender_name    text check (sender_name is null or char_length(btrim(sender_name)) between 1 and 40),
  recipient_name text check (recipient_name is null or char_length(btrim(recipient_name)) between 1 and 40),
  message        text check (message is null or char_length(btrim(message)) between 1 and 240),
  campus         text check (campus in ('Boni', 'Pasig')),
  song_title     text not null check (char_length(btrim(song_title)) between 1 and 120),
  artist_name    text not null check (char_length(btrim(artist_name)) between 1 and 120),
  album_name     text check (album_name is null or char_length(album_name) <= 120),
  album_art_url  text check (album_art_url is null or (char_length(album_art_url) <= 500 and album_art_url ~* '^https://')),
  preview_url    text check (preview_url   is null or (char_length(preview_url)   <= 500 and preview_url   ~* '^https://')),
  song_url       text check (song_url      is null or (char_length(song_url)      <= 500 and song_url      ~* '^https://')),
  theme          text not null default 'default' check (theme ~ '^[a-z0-9_-]{1,32}$'),
  created_at     timestamptz not null default now(),
  expires_at     timestamptz,
  is_active      boolean not null default true,
  check (expires_at is null or expires_at > created_at)
);

-- slug lookups use the unique index; this one supports future expiry clean-up jobs
create index dedications_expires_at_idx on public.dedications (expires_at) where expires_at is not null;
create index dedications_created_at_idx on public.dedications (created_at desc);

-- Security: RLS on, no policies, no grants. The browser can never read, list, insert, update or delete rows directly.
alter table public.dedications enable row level security;
revoke all on table public.dedications from anon, authenticated;

-- Reads: one dedication per call, only by an unguessable slug, only the columns the recipient needs.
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
    'campus', r.campus, 'song_title', r.song_title, 'artist_name', r.artist_name, 'album_name', r.album_name,
    'album_art_url', r.album_art_url, 'preview_url', r.preview_url, 'song_url', r.song_url,
    'theme', r.theme, 'created_at', r.created_at, 'expires_at', r.expires_at));
end;
$$;
revoke all on function public.get_dedication(text) from public;
grant execute on function public.get_dedication(text) to anon, authenticated;
