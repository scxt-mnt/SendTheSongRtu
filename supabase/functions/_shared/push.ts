// Shared push helpers used by create-dedication (instant alerts) and push-nudge (scheduled, personalised nudges).
// Runs with the service-role key only. The browser never sees subscriptions.
import webpush from "npm:web-push@3.6.7";

// deno-lint-ignore no-explicit-any
type Admin = any;
export interface Payload { title: string; body: string; url: string; tag: string }
export interface Sub { id: string; endpoint: string; p256dh: string; auth: string }

let ready = false;
/** False until the VAPID secrets are set; callers just skip sending in that case. */
export function pushReady(): boolean {
  if (ready) return true;
  const pub = Deno.env.get("VAPID_PUBLIC_KEY");
  const priv = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!pub || !priv) return false;
  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com", pub, priv);
  ready = true;
  return true;
}

export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/** Sends one payload to many devices. Dead subscriptions (404/410) are deleted. Returns how many were delivered. */
export async function sendTo(admin: Admin, subs: Sub[], payload: Payload, extra: Record<string, unknown> = {}): Promise<number> {
  if (!subs.length || !pushReady()) return 0;
  const body = JSON.stringify(payload);
  const dead: string[] = [];
  const ok: string[] = [];
  await Promise.allSettled(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400 });
      ok.push(s.id);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) dead.push(s.id);
      else console.error("push send failed", code);
    }
  }));
  if (dead.length) await admin.from("push_subscriptions").delete().in("id", dead);
  if (ok.length) await admin.from("push_subscriptions").update({ last_notified_at: new Date().toISOString(), ...extra }).in("id", ok);
  return ok.length;
}

export const INSTANT_COOLDOWN_HOURS = 6;   // at most one "new song" alert per person per 6 hours
export const INSTANT_ACTIVE_DAYS = 14;     // people who haven't opened the app in 2 weeks only get the daily nudge

/** Which campus a device cares about, from its own activity. "all" when there is no clear lean. */
export function interestOf(s: { pasig_score: number; boni_score: number }): "Pasig" | "Boni" | "all" {
  if (s.pasig_score === s.boni_score) return "all";
  return s.pasig_score > s.boni_score ? "Pasig" : "Boni";
}

const INSTANT = (campus: string): Payload[] => [
  { title: `New song on ${campus} campus 🎵`, body: "Someone just sent a song here. Is it for you? 👀", url: "/explore", tag: `campus-${campus}` },
  { title: `May bagong kanta sa ${campus} 🎶`, body: "Baka ikaw 'yan. Tingnan mo na.", url: "/explore", tag: `campus-${campus}` },
  { title: `${campus} campus is sending songs right now`, body: "Tap to see who’s getting one.", url: "/explore", tag: `campus-${campus}` },
];

/** A song was just uploaded: tell devices that lean toward that campus (or have no lean yet), rate-limited. Never includes the message. */
export async function notifyNewDedication(admin: Admin, d: { slug: string; campus: string }) {
  if (!pushReady()) return;
  const since = new Date(Date.now() - INSTANT_COOLDOWN_HOURS * 36e5).toISOString();
  const active = new Date(Date.now() - INSTANT_ACTIVE_DAYS * 864e5).toISOString();
  const { data } = await admin.from("push_subscriptions")
    .select("id, endpoint, p256dh, auth, pasig_score, boni_score")
    .gte("last_seen_at", active)
    .or(`last_notified_at.is.null,last_notified_at.lt.${since}`)
    .limit(1000);
  const subs: Sub[] = (data ?? []).filter((s: { pasig_score: number; boni_score: number }) => {
    const i = interestOf(s);
    return i === "all" || i === d.campus;
  });
  await sendTo(admin, subs, pick(INSTANT(d.campus)));
}
