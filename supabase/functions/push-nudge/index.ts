// Scheduled, personalised nudges. Call it from a cron job (see README). Protected by the CRON_SECRET header.
// For every device it looks at simple activity counters (searches, opens, sends, campus, last seen), picks a segment,
// and sends a fun notification for that segment. Every number in a notification is real (last 24 hours / since they left).
import { createClient } from "npm:@supabase/supabase-js@2";
import { interestOf, pick, pushReady, sendTo, type Payload, type Sub } from "../_shared/push.ts";

const NUDGE_COOLDOWN_HOURS = 20; // at most one notification per person per ~day (any alert counts)
const DAY = 864e5;

interface Row extends Sub {
  pasig_score: number; boni_score: number; searches: number; opens: number; sends: number;
  last_search_at: string | null; last_open_at: string | null; last_send_at: string | null; last_seen_at: string; last_template: string | null;
}
type Counts = { Pasig: number; Boni: number; all: number };
interface Tpl { id: string; title: string; body: string; url: string }

/** Picks the person's segment, then every template that fits it. Order = priority. */
function templatesFor(r: Row, now: number, since24: Counts, sinceSeen: Counts, sinceSearch: Counts): Tpl[] {
  const lean = interestOf(r);
  const where = lean === "all" ? "across RTU" : `on ${lean} campus`;
  const t = (id: string, title: string, body: string, url = "/explore"): Tpl => ({ id, title, body, url });
  const plural = (n: number) => (n === 1 ? "" : "s");
  const away = now - new Date(r.last_seen_at).getTime();

  // 1) Searched recently and there is something new since: "your search" energy, without ever saying a song is for them.
  if (r.last_search_at && now - new Date(r.last_search_at).getTime() < 7 * DAY && sinceSearch[lean] > 0) {
    const n = sinceSearch[lean];
    return [
      t("search-new-1", "Still looking for a song? 👀", `${n} new song${plural(n)} ${where} since you last searched.`),
      t("search-new-2", "Check again 🔍", `${n} new song${plural(n)} landed ${where}. Maybe one is yours.`),
      t("search-new-3", "May bago, baka ikaw 'yan 🎶", `${n} bagong kanta ${where} mula nang huli kang naghanap.`),
    ];
  }
  // 2) Has sent a song: nudge them to send another.
  if (r.sends > 0 && r.last_send_at && now - new Date(r.last_send_at).getTime() > 2 * DAY) {
    return [
      t("sender-1", "Your last song was a good one 💌", "Who else deserves one? Send another.", "/create"),
      t("sender-2", "Spread the love 🎧", "One song can make someone’s whole day. Pick the next one.", "/create"),
      t("sender-3", "Sino naman ang susunod? 💌", "Magpadala ng isa pang kanta ngayon.", "/create"),
    ];
  }
  // 3) Gone for a few days: win-back with real numbers since they left.
  if (away > 3 * DAY && sinceSeen[lean] > 0) {
    const n = sinceSeen[lean];
    return [
      t("lapsed-1", "We missed you 🎶", `${n} song${plural(n)} sent ${where} since you left.`),
      t("lapsed-2", "Marami kang namiss 👀", `${n} bagong kanta ${where}. Silipin mo.`),
    ];
  }
  // 4) Likes opening songs: fresh-drop energy.
  if (r.opens > 0 && since24[lean] > 0) {
    const n = since24[lean];
    return [
      t("opener-1", `Fresh songs ${where} 🎧`, `${n} new today. Come listen.`),
      t("opener-2", "New drops today 🎵", `${n} song${plural(n)} sent ${where} in the last day.`),
    ];
  }
  // 5) Everyone else: playful questions and real totals.
  const out: Tpl[] = [
    t("q-1", "Did someone send you a song? 👀", "Search your name on Explore to find out."),
    t("q-2", "Thinking of someone? 💭", "Say it with a song. Takes about a minute.", "/create"),
    t("q-3", "Pakinggan mo 'to 🎶", "Baka may kantang naghihintay sa'yo."),
  ];
  if (since24.all > 0) out.push(t("q-4", `${since24.all} song${plural(since24.all)} sent across RTU today 🎵`, "Take a look. One might be yours."));
  return out;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new Response("Unauthorized", { status: 401 });
  if (!pushReady()) return new Response(JSON.stringify({ sent: 0, reason: "VAPID keys not set" }), { status: 200 });

  // Quiet hours: only send between 8:00 and 21:00 Manila time.
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Manila" }).format(new Date()));
  if (hour < 8 || hour >= 21) return new Response(JSON.stringify({ sent: 0, reason: "quiet hours" }), { status: 200 });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const now = Date.now();

  const countsSince = async (iso: string): Promise<Counts> => {
    const one = async (campus?: string) => {
      let q = admin.from("dedications").select("id", { count: "exact", head: true }).eq("is_active", true).gte("created_at", iso);
      if (campus) q = q.eq("campus", campus);
      return (await q).count ?? 0;
    };
    const [Pasig, Boni] = [await one("Pasig"), await one("Boni")];
    return { Pasig, Boni, all: Pasig + Boni };
  };

  const cutoff = new Date(now - NUDGE_COOLDOWN_HOURS * 36e5).toISOString();
  const { data } = await admin.from("push_subscriptions")
    .select("id, endpoint, p256dh, auth, pasig_score, boni_score, searches, opens, sends, last_search_at, last_open_at, last_send_at, last_seen_at, last_template")
    .or(`last_notified_at.is.null,last_notified_at.lt.${cutoff}`).limit(2000);
  const rows: Row[] = data ?? [];

  // Counting once per distinct "since" time would be exact; day-level buckets keep this to a handful of cheap queries.
  const cache = new Map<string, Counts>();
  const bucket = async (iso: string | null): Promise<Counts> => {
    const d = new Date(iso ?? now - DAY); d.setMinutes(0, 0, 0);
    const k = d.toISOString().slice(0, 13);
    if (!cache.has(k)) cache.set(k, await countsSince(d.toISOString()));
    return cache.get(k)!;
  };
  const since24 = await bucket(null);

  let sent = 0;
  const kinds: Record<string, number> = {};
  for (let i = 0; i < rows.length; i += 40) {
    await Promise.all(rows.slice(i, i + 40).map(async (r) => {
      const tpls = templatesFor(r, now, since24, await bucket(r.last_seen_at), await bucket(r.last_search_at));
      const fresh = tpls.filter((x) => x.id !== r.last_template);
      const tpl = pick(fresh.length ? fresh : tpls);
      const payload: Payload = { title: tpl.title, body: tpl.body, url: tpl.url, tag: "nudge" };
      const n = await sendTo(admin, [r], payload, { last_template: tpl.id });
      if (n) { sent += n; const k = tpl.id.split("-")[0]; kinds[k] = (kinds[k] ?? 0) + 1; }
    }));
  }
  return new Response(JSON.stringify({ sent, kinds }), { status: 200, headers: { "Content-Type": "application/json" } });
});
