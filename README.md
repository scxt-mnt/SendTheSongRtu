# SendTheSongRTU

React + Vite + TypeScript + Tailwind, backed by Supabase (Postgres + one Edge Function).

## Setup
1. `npm install`
2. Create a Supabase project, then `cp .env.example .env` and fill in the project URL and **anon** key (Project Settings → API).
3. Apply the schema: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
4. Deploy creation (redeploy after Phase 2 changes): `npx supabase functions deploy create-dedication`
5. Lock CORS to your site: `npx supabase secrets set ALLOWED_ORIGIN=https://your-domain.com` (skip for local dev).
6. `npm run dev`

`/s/:slug` links need an SPA fallback on your host. `public/_redirects` (Netlify/Cloudflare) and `vercel.json` are included.

## How it works
- **Create:** the browser calls the `create-dedication` Edge Function. It validates every field, generates a random 10-character slug, and inserts using the service-role key (server side only). Dedications expire after 365 days (`EXPIRY_DAYS`).
- **Open:** the browser calls the `get_dedication(slug)` database function, which returns one row (or `not_found` / `expired` / `inactive`).
- **Security:** row level security is on and `anon` / `authenticated` have no table privileges, so nobody can list, update or delete rows from the browser.

## Phase 2: real music search
Search uses the iTunes Search API (`entity=song`, `media=music`, `country=PH`, `limit=25`). No API key.

- `src/services/music/` holds everything provider-specific: `itunes.ts` (request), `music.mapper.ts` (raw result to `Song`), `music.service.ts` (cache, de-duplication, cancellation), `music.types.ts` (`Song`, `MusicProvider`), `previewPlayer.ts` (one shared audio element).
- `src/hooks/useSongSearch.ts` (debounced search state) and `src/hooks/usePreview.ts` (playback state for one preview URL) are the only bridge to React.
- To add a provider (e.g. Jamendo): implement `MusicProvider` returning `Song[]` and register it in `music.service.ts`. The UI does not change.
- **Upload and Explore:** the create screen ends with an **Upload** button (not a link). After uploading you are taken straight to the message you sent (`/s/<slug>`, already open), with buttons to see it on Explore or send another. Explore is a public feed of the newest active dedications (`list_recent_dedications`). Recipients find theirs by **searching their name**, and can filter by **All / Pasig / Boni**. Tapping one opens `/s/<slug>`, the same intro screen the recipient sees. Direct links still work, and "Your sent songs" keeps a copy-link button.
- **Explore filters migration:** `20260401000000_explore_filters.sql` (run `npx supabase db push`) adds the name search and campus filter. Until it is applied, the app falls back to filtering the latest 50 songs in the browser.
- **Migrations (run BEFORE redeploying the function, or saving fails):** `npx supabase db push` applies `20260201000000_add_song_provider.sql` (adds `song_provider` and `song_track_id`, and returns them from `get_dedication`), then redeploy the `create-dedication` function.
- **Tests:** `npm test` runs the service tests (mapper, URL building, cache, cancellation, error handling) with a mocked `fetch`.

Audio is streamed straight from Apple's preview URL when the user presses play. Nothing is downloaded or stored; only URLs are saved.

## Phone UX and speed
- `src/hooks/useViewportVars.ts` watches the on-screen keyboard (Visual Viewport API) and sets `--vvh`, `--kb` and `html[data-kb]`. Elements with the `kb-hide` class (the fixed bottom bar on Create) hide while the keyboard is open, the song list height follows the visible area, and a focused field scrolls to the middle of the screen.
- Fields use the right mobile keyboard hints (`enterKeyHint`, `autoCapitalize`, `autoCorrect`), Enter moves to the next field, and Enter on a search box closes the keyboard so results are visible. All inputs are 16px+ so iOS doesn't zoom.
- Opening a song starts the preview in the same tap, and the preview is warmed up in the background (`previewPlayer.warm`). Explore uses small cover thumbnails, shows the last results instantly (then refreshes), and loads 20 songs first with **Show more**.

## Letters and safety
- Messages can be up to **2000 characters** and keep their line breaks. The box grows as you type, short messages show in the big italic quote style, and long ones switch to a calmer letter style. Explore only loads the first 160 characters of each message; the full text loads when a song is opened.
- **Report:** each opened song has a **Report** button (reason list). One device can report a song once (a random device id is kept in the browser). At **3 different reporters** the song is hidden (`is_active = false`) until you review it. In the Supabase SQL Editor run `select * from public.reported_dedications;` to see what was reported, why and how many times. To bring back a song that was reported by mistake: `update public.dedications set is_active = true where slug = '<slug>';`. Reporting needs migrations `20260501000000` and `20260701000000`; if the second isn't applied yet, the app falls back to the older function.
- **Senders can’t remove their posts.** Create warns about it before the Upload button, and Uploads has no Remove button. Only you can take a song down: in the Supabase dashboard (Table editor, `dedications`) set `is_active` to `false`.
- Run `npx supabase db push` **and** `npx supabase functions deploy create-dedication` (migrations `20260501000000_letters_and_safety.sql`, `20260601000000_no_user_removal.sql` and `20260701000000_report_improvements.sql`). Until both are done, the app still works but is limited to the old behavior.

## The message page (what the recipient sees)
Intro: "A song for <name>." with who it's from, the campus, and a note that a preview plays when it's opened. Opened: the song and player come first (so one tap plays it, even for a long letter), then the message in a letter layout with a readable line width, then the sender and how long ago it was sent. "Send a song back" is the main button (full width on phones), with Share, Close and Report beneath it. Focus moves to the song title when it opens, for screen readers.

## Sharing links
Every Explore row has a link button, and opened songs (and the screen right after uploading) have **Share**. On phones it opens the share sheet (Messenger, IG, etc.); on desktop it copies the link and shows "Link copied". The link is `/s/<slug>`. Previews in chat apps are generic ("SendTheSongRTU"); a per-song preview would need server-side rendering.

## Navigation and Explore (phone)
- Phones get a bottom tab bar (Home, Explore, Send, Uploads); it hides on Create (which has its own action bar) and while the keyboard is open. The header links show from the `sm` breakpoint up.
- Home has a "search your name" box that opens Explore with `?q=`. Explore rows show how long ago a song was uploaded and have an inline preview button. **Uploads** (route `/sent`) uses the phone's share sheet when available and falls back to copying the link.
- "Send a song back" starts a new draft addressed to the sender (when they gave a name). On phones the blob animations are off to save battery and paint time.

## Install as an app (PWA)
`public/manifest.webmanifest`, `public/sw.js` and the icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) make the site installable. An **Install app** button appears on Home and Explore: Chrome, Edge and Android show the browser's install dialog, and iPhone/iPad show the Add to Home Screen steps. It hides itself once the app is installed. The service worker is registered only in production builds (`npm run build`), so test install on the deployed site over HTTPS, not in `npm run dev`. It caches only the app shell; Supabase, iTunes and audio always use the network.

<<<<<<< HEAD
=======
## Phone push notifications (prototype)
Notifications show in the phone's normal notification tray, even when the app is closed. There are no accounts and no names: a person taps the bell once, and the app picks fun notifications from what they do.

**Signals (kept as simple counters, per device):** searches, songs opened, songs sent, which campus they look at (Pasig/Boni), visits and when they were last seen. Search words and names are never stored. Counters are collected on the device from the first visit and uploaded when notifications are turned on (`src/lib/push.ts`, `trackActivity`), then kept up to date.

**Who gets what (`supabase/functions/push-nudge`, picks the first segment that fits):**
1. Searched in the last 7 days and new songs landed since: "Still looking for a song? 👀 3 new songs on Pasig campus since you last searched."
2. Has sent a song (2+ days ago): "Your last song was a good one 💌 Who else deserves one?"
3. Away 3+ days: "We missed you 🎶 5 songs sent on Boni campus since you left."
4. Likes opening songs: "Fresh songs on Pasig campus 🎧 4 new today."
5. Everyone else: playful questions ("Did someone send you a song? 👀") and real totals.
The campus is whichever one they look at more. Templates mix English and Taglish and never repeat the last one sent. Every number is real, and no notification claims a song was sent to *them*.

**Instant alerts:** after an upload, `create-dedication` calls `_shared/push.ts` and tells devices that lean toward that campus (or have no lean yet), at most one every 6 hours each, and only if they opened the app in the last 14 days. Notifications never include the message text.

**Start-up prompt (`src/StartPrompt.tsx`):** 2.5 seconds after the app opens, a small banner asks people to install it (the browser's install dialog on Android/Chrome, the Add to Home Screen steps on iPhone). Once the app is installed (or if the browser can't install it), the banner asks them to turn on notifications with one tap. It never asks the browser for permission by itself, because browsers block or penalise that; the button tap does. "Not now" hides it for 7 days. It is hidden on the Send screen.

**Limits:** one notification per person per ~20 hours (any kind counts), and the scheduled nudges only run 8:00-21:00 Manila time. Tapping one opens Explore, Send, or the song.

Setup:
1. `npx web-push generate-vapid-keys` (once). Put the **public** key in `.env` as `VITE_VAPID_PUBLIC_KEY` (and in your host's env vars, then redeploy the site).
2. `npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com CRON_SECRET=<any long random string>`
3. `npx supabase db push` (runs `20260801000000_push_notifications.sql`, then `20260802000000_push_activity.sql`), then `npx supabase functions deploy create-dedication` and `npx supabase functions deploy push-nudge --no-verify-jwt`.
4. Schedule the nudges (Supabase SQL Editor; needs the `pg_cron` and `pg_net` extensions enabled). 04:00 and 11:00 UTC are 12:00 and 19:00 in Manila:
```sql
select cron.schedule('sts-nudge-noon', '0 4 * * *', $$select net.http_post(
  url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/push-nudge',
  headers := '{"Content-Type":"application/json","x-cron-secret":"YOUR_CRON_SECRET"}'::jsonb, body := '{}'::jsonb)$$);
select cron.schedule('sts-nudge-evening', '0 11 * * *', $$select net.http_post(
  url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/push-nudge',
  headers := '{"Content-Type":"application/json","x-cron-secret":"YOUR_CRON_SECRET"}'::jsonb, body := '{}'::jsonb)$$);
```
Testing: push needs HTTPS (localhost also works). The bell only appears once `VITE_VAPID_PUBLIC_KEY` is set. On **iPhone/iPad** (iOS 16.4+) it only works after "Add to Home Screen" and opening the app from the icon. Turn notifications on, search and open a few songs, then trigger a nudge by hand (only sends 8:00-21:00 Manila time, and not to a device notified in the last 20 hours): `curl -X POST -H "x-cron-secret: YOUR_CRON_SECRET" https://YOUR-PROJECT-REF.supabase.co/functions/v1/push-nudge` returns how many were sent per segment. To re-test, clear `last_notified_at` in the `push_subscriptions` table.

Known prototype limits: counters are all-time (no decay yet), the sender can get an instant alert for their own campus upload, and segments are simple rules rather than a learned model.

## Choose the part of the song (preview clip)
The music source (iTunes) only provides **30-second previews**, never the full song, so the sender picks which part of those 30 seconds plays, like choosing a clip on Instagram. On the Send screen, once a song with a preview is chosen, a **Choose the part they hear** box lets them drag where the clip starts and pick 10 seconds, 15 seconds or the whole 30. The play button there previews exactly what the recipient will hear.
- Stored as `preview_start` and `preview_length` (seconds). Both empty means the whole preview, so older songs behave as before. Migration: `20260803000000_preview_clip.sql` (also updates `get_dedication` and `list_recent_dedications` to return them). **Run `npx supabase db push` before redeploying `create-dedication`**, or saving fails.
- The recipient page and the Explore play buttons play only the chosen part, then stop and rewind to its start. The progress bar shows the clip, not the 30 seconds.
- Playback stops at the end of the clip within about a quarter of a second (browsers report time ~4 times a second).
- Picking a different song resets the clip to the whole preview. A real full-song clip like Instagram's needs a licensed music source (the iTunes API can't provide it).

>>>>>>> b63b95a (update: pick a song)
## Not yet built
Rate limiting or CAPTCHA on creation (add Cloudflare Turnstile or a per-IP limit before a public launch), a way for senders to deactivate a link.
