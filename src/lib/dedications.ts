import { supabase } from "./supabase";
import type { Song } from "../services/music";

export const LIMITS = { name: 40, message: 2000, title: 120, artist: 120, album: 120, url: 500 } as const;
export const SLUG_RE = /^[a-z0-9]{6,32}$/;
export type Campus = "Boni" | "Pasig";

export interface NewDedication {
  recipientName: string;
  senderName?: string;
  message: string;
  campus: Campus | "";
  song: { provider?: string; trackId?: string; title: string; artist: string; album?: string; albumArt?: string; previewUrl?: string; songUrl?: string } | null;
<<<<<<< HEAD
=======
  /** Which part of the 30-second preview plays. Omitted = the whole preview. */
  clip?: { start: number; len: number };
>>>>>>> b63b95a (update: pick a song)
}

/** The create-screen draft held in App state (and localStorage). */
export interface Draft {
  song: Song | null;
  to: string;
  from: string;
  msg: string;
  campus: Campus | "";
<<<<<<< HEAD
=======
  /** Clip picked on the create screen: seconds into the preview, and length in seconds (30 = whole preview). */
  clipStart?: number;
  clipLen?: number;
>>>>>>> b63b95a (update: pick a song)
}

export interface DedicationRow {
  slug: string;
  sender_name: string | null;
  recipient_name: string | null;
  message: string | null;
  campus: Campus | null;
  song_provider: string | null;
  song_track_id: string | null;
  song_title: string;
  artist_name: string;
  album_name: string | null;
  album_art_url: string | null;
  preview_url: string | null;
  song_url: string | null;
<<<<<<< HEAD
=======
  preview_start: number | null;
  preview_length: number | null;
>>>>>>> b63b95a (update: pick a song)
  theme: string;
  created_at: string;
  expires_at: string | null;
}

export type LoadResult =
  | { s: "ok"; data: DedicationRow }
  | { s: "not_found" | "expired" | "inactive" | "error" };

const httpsUrl = (u?: string) => !u || (u.length <= LIMITS.url && /^https:\/\/\S+$/i.test(u));

/** Returns the first problem as a user-facing sentence, or null when valid. The server re-validates everything. */
export function validateDedication(i: NewDedication): string | null {
  if (!i.song?.title || !i.song?.artist) return "Choose a song first.";
  if (!i.recipientName.trim()) return "Add who this is for.";
  if (i.recipientName.trim().length > LIMITS.name) return `Names can be up to ${LIMITS.name} characters.`;
  if ((i.senderName ?? "").trim().length > LIMITS.name) return `Names can be up to ${LIMITS.name} characters.`;
  if (i.campus !== "Boni" && i.campus !== "Pasig") return "Pick a campus.";
  if (!i.message.trim()) return "Write a message.";
  if (i.message.trim().length > LIMITS.message) return `Messages can be up to ${LIMITS.message} characters.`;
  if (i.song.title.length > LIMITS.title || i.song.artist.length > LIMITS.artist) return "That song’s details are too long.";
  if (![i.song.albumArt, i.song.previewUrl, i.song.songUrl].every(httpsUrl)) return "Song links must be secure (https) links.";
<<<<<<< HEAD
=======
  if (i.clip && !(Number.isInteger(i.clip.start) && Number.isInteger(i.clip.len) && i.clip.start >= 0 && i.clip.len >= 5 && i.clip.len <= 30 && i.clip.start + i.clip.len <= 30)) return "That preview clip isn’t valid.";
>>>>>>> b63b95a (update: pick a song)
  return null;
}

const clip = (v: string | undefined, max: number): string | undefined =>
  v && v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v;
/** Drops links that would fail validation (not https, or too long) instead of blocking the save. */
const okUrl = (u?: string): string | undefined => (u && u.length <= LIMITS.url && /^https:\/\/\S+$/i.test(u) ? u : undefined);

<<<<<<< HEAD
=======
/** The picked clip, or undefined for the whole preview (or when the song has no preview). */
function clipOf(d: Draft): { start: number; len: number } | undefined {
  const len = Math.floor(d.clipLen ?? 30);
  if (!d.song?.previewUrl || !(len >= 5 && len < 30)) return undefined;
  return { start: Math.min(Math.max(0, Math.floor(d.clipStart ?? 0)), 30 - len), len };
}

>>>>>>> b63b95a (update: pick a song)
/** Maps the UI's draft state to the payload the Edge Function expects. Long titles are shortened to fit the limits. */
export function draftToInput(d: Draft): NewDedication {
  const s = d.song;
  return {
    recipientName: (d.to ?? "").trim(),
    senderName: (d.from ?? "").trim() || undefined,
    message: (d.msg ?? "").trim(),
    campus: d.campus ?? "",
    song: s
      ? {
          provider: s.provider,
          trackId: s.id,
          title: clip(s.title, LIMITS.title) ?? "",
          artist: clip(s.artist, LIMITS.artist) ?? "",
          album: clip(s.album, LIMITS.album),
          albumArt: okUrl(s.artworkLarge) ?? okUrl(s.artwork),
          previewUrl: okUrl(s.previewUrl),
          songUrl: okUrl(s.externalUrl),
        }
      : null,
<<<<<<< HEAD
=======
    clip: clipOf(d),
>>>>>>> b63b95a (update: pick a song)
  };
}

/** Creates a dedication through the `create-dedication` Edge Function and returns its share slug. */
export async function createDedication(input: NewDedication): Promise<string> {
  const bad = validateDedication(input);
  if (bad) throw new Error(bad);
  if (!supabase) throw new Error("The backend isn’t connected yet. Add your Supabase keys to .env and restart.");

<<<<<<< HEAD
  const { data, error } = await supabase.functions.invoke("create-dedication", { body: input });
=======
  const { clip, ...rest } = input;
  const { data, error } = await supabase.functions.invoke("create-dedication", { body: { ...rest, clipStart: clip?.start, clipLength: clip?.len } });
>>>>>>> b63b95a (update: pick a song)
  if (error || !data?.slug) {
    let msg = "Couldn’t save your song. Try again in a moment.";
    try {
      const body = await (error as any)?.context?.json?.();
      if (body?.error) msg = body.error;
    } catch { /* keep generic message */ }
    throw new Error(msg);
  }
  return data.slug as string;
}

/** Loads exactly one dedication by slug through the `get_dedication` RPC (no table access). */
export async function getDedication(slug: string): Promise<LoadResult> {
  if (!SLUG_RE.test(slug)) return { s: "not_found" };
  if (!supabase) return { s: "error" };
  try {
    const { data, error } = await supabase.rpc("get_dedication", { p_slug: slug });
    if (error || !data) return { s: "error" };
    if (data.status === "ok") return { s: "ok", data: data.dedication as DedicationRow };
    if (data.status === "expired" || data.status === "inactive") return { s: data.status };
    return { s: "not_found" };
  } catch {
    return { s: "error" };
  }
}

export type FeedResult = { s: "ok"; data: DedicationRow[] } | { s: "error" };

export interface FeedQuery { limit?: number; search?: string; campus?: Campus | "" }

/**
 * Loads the newest public dedications for the Explore page through the `list_recent_dedications` RPC.
 * `search` matches the recipient's name; `campus` narrows to one campus ("" = all).
 * If the filter migration hasn't been applied yet, falls back to the old RPC and filters in the browser.
 */
export async function listRecentDedications(opts: FeedQuery = {}): Promise<FeedResult> {
  if (!supabase) return { s: "error" };
  const limit = opts.limit ?? 50;
  const search = (opts.search ?? "").trim().slice(0, LIMITS.name);
  const campus = opts.campus || null;
  try {
    const { data, error } = await supabase.rpc("list_recent_dedications", { p_limit: limit, p_search: search || null, p_campus: campus });
    if (!error && Array.isArray(data)) return { s: "ok", data: data as DedicationRow[] };

    const old = await supabase.rpc("list_recent_dedications", { p_limit: limit });
    if (old.error || !Array.isArray(old.data)) return { s: "error" };
    const q = search.toLowerCase();
    const rows = (old.data as DedicationRow[]).filter(
      (r) => (!campus || r.campus === campus) && (!q || (r.recipient_name ?? "").toLowerCase().includes(q)),
    );
    return { s: "ok", data: rows };
  } catch {
    return { s: "error" };
  }
}

export type ReportReason = "harassment" | "private_info" | "inappropriate" | "other";

const DEVICE_KEY = "sts-device";
const REPORTED_KEY = "sts-reported";

/** A random id kept in this browser so one device can only report a song once. It is not tied to a name or account. */
function deviceId(): string {
  try {
    let v = localStorage.getItem(DEVICE_KEY);
    if (!v || v.length < 16) {
      v = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(DEVICE_KEY, v);
    }
    return v;
  } catch {
    return "";
  }
}

const reportedSlugs = (): string[] => {
  try {
    const a = JSON.parse(localStorage.getItem(REPORTED_KEY) || "[]");
    return Array.isArray(a) ? a.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
/** True when this device already reported the song. */
export const hasReported = (slug?: string): boolean => !!slug && reportedSlugs().includes(slug);
const markReported = (slug: string) => {
  try { localStorage.setItem(REPORTED_KEY, JSON.stringify([slug, ...reportedSlugs().filter((x) => x !== slug)].slice(0, 200))); } catch { /* storage unavailable */ }
};

/** Reports a dedication. Resolves true when the report was filed (or this device had already reported it). */
export async function reportDedication(slug: string, reason: ReportReason): Promise<boolean> {
  if (!SLUG_RE.test(slug) || !supabase) return false;
  try {
    let { data, error } = await supabase.rpc("report_dedication", { p_slug: slug, p_reason: reason, p_reporter: deviceId() || null });
    // The database may still have the older 2-argument function (migration 20260701000000 not applied yet).
    if (error && (error.code === "PGRST202" || /could not find the function/i.test(error.message))) {
      ({ data, error } = await supabase.rpc("report_dedication", { p_slug: slug, p_reason: reason }));
    }
    if (error) { console.warn("report_dedication failed:", error.code, error.message); return false; }
    if (data === true) markReported(slug);
    return data === true;
  } catch (e) {
    console.warn("report_dedication failed:", e);
    return false;
  }
}
