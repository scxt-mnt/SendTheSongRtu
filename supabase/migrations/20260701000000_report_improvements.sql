-- SendTheSongRTU: sturdier reports.
--  * One report per device per song (a device gets a random id in the browser), so one person can't hide a post alone.
--  * A post is hidden at 3 different reporters (is_active = false) until you review it.
--  * reported_dedications view: what to look at in the Supabase dashboard.

alter table public.dedication_reports
  add column if not exists reporter text check (reporter is null or char_length(reporter) between 16 and 64);
create unique index if not exists dedication_reports_slug_reporter_key
  on public.dedication_reports (slug, reporter) where reporter is not null;

drop function if exists public.report_dedication(text, text);
create or replace function public.report_dedication(p_slug text, p_reason text, p_reporter text default null)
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
  if p_reporter is not null and (char_length(p_reporter) < 16 or char_length(p_reporter) > 64) then p_reporter := null; end if;

  -- reporting the same song twice from one device is quietly ignored
  insert into public.dedication_reports (slug, reason, reporter) values (p_slug, p_reason, p_reporter) on conflict do nothing;

  select count(distinct coalesce(reporter, id::text)) into n from public.dedication_reports where slug = p_slug;
  if n >= 3 then update public.dedications set is_active = false where slug = p_slug; end if;
  return true;
end;
$$;
revoke all on function public.report_dedication(text, text, text) from public;
grant execute on function public.report_dedication(text, text, text) to anon, authenticated;

-- For you only: nobody can read this from the browser. Open it in the dashboard SQL Editor:
--   select * from public.reported_dedications;
-- To bring back a post that was reported by mistake:
--   update public.dedications set is_active = true where slug = '<slug>';
create or replace view public.reported_dedications as
select d.slug, d.recipient_name, d.song_title, d.artist_name, left(d.message, 200) as message_start, d.is_active,
       count(distinct coalesce(r.reporter, r.id::text)) as reports,
       string_agg(distinct r.reason, ', ') as reasons,
       max(r.created_at) as last_reported
from public.dedications d
join public.dedication_reports r on r.slug = d.slug
group by d.slug, d.recipient_name, d.song_title, d.artist_name, d.message, d.is_active
order by max(r.created_at) desc;
revoke all on public.reported_dedications from anon, authenticated;
