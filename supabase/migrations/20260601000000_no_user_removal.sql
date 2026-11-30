-- SendTheSongRTU: senders cannot remove their own posts.
-- Cleans up the owner-token removal feature if an earlier version of 20260501000000 created it. Safe to run either way.
drop function if exists public.remove_dedication(text, text);
alter table public.dedications drop column if exists owner_token_hash;
