// Creates a dedication. Runs with the service-role key (server only), so the table needs no public insert access.
import { createClient } from "npm:@supabase/supabase-js@2";
<<<<<<< HEAD
=======
import { notifyNewDedication } from "../_shared/push.ts";
>>>>>>> b63b95a (update: pick a song)

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const L = { name: 40, message: 2000, title: 120, artist: 120, album: 120, url: 500 };
const EXPIRY_DAYS = 365;
class Bad extends Error {}

function text(v: unknown, max: number, label: string, required = false): string | null {
  if (v == null || v === "") { if (required) throw new Bad(`${label} is required.`); return null; }
  if (typeof v !== "string") throw new Bad(`${label} is invalid.`);
  const t = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (!t) { if (required) throw new Bad(`${label} is required.`); return null; }
  if (t.length > max) throw new Bad(`${label} must be ${max} characters or fewer.`);
  return t;
}
// Letters keep their line breaks; Windows line endings become \n and long runs of blank lines are collapsed.
function letter(v: unknown, max: number, label: string, required = false): string | null {
  const t = typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n") : v;
  return text(t, max, label, required);
}

function url(v: unknown, label: string): string | null {
  const t = text(v, L.url, label);
  if (t && !/^https:\/\/\S+$/i.test(t)) throw new Bad(`${label} must be a secure (https) link.`);
  return t;
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alike characters
const newSlug = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => ALPHABET[n % ALPHABET.length]).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const raw = await req.text();
  if (raw.length > 24576) return json({ error: "Request too large." }, 413);
  let b: any;
  try { b = JSON.parse(raw); } catch { return json({ error: "Invalid request." }, 400); }
  if (!b || typeof b !== "object" || Array.isArray(b)) return json({ error: "Invalid request." }, 400);

  try {
    const song = b.song;
    if (!song || typeof song !== "object") throw new Bad("Choose a song first.");
    if (b.campus !== "Boni" && b.campus !== "Pasig") throw new Bad("Pick a campus.");

    const provider = text(song.provider, 32, "Song provider");
    if (provider && !/^[a-z0-9_-]+$/.test(provider)) throw new Bad("Song provider is invalid.");
    const trackId = text(song.trackId, 64, "Song id");
    if (trackId && !/^[A-Za-z0-9._:-]+$/.test(trackId)) throw new Bad("Song id is invalid.");
    if (Boolean(provider) !== Boolean(trackId)) throw new Bad("Song details are incomplete.");

<<<<<<< HEAD
=======
    // Optional clip: which part of the 30-second preview plays. Both numbers or neither; whole preview = nothing stored.
    let clipStart: number | null = null, clipLength: number | null = null;
    if (b.clipStart != null || b.clipLength != null) {
      const s = b.clipStart, l = b.clipLength;
      if (!Number.isInteger(s) || !Number.isInteger(l) || s < 0 || s > 29 || l < 5 || l > 30 || s + l > 30) throw new Bad("That preview clip isn’t valid.");
      if (!(s === 0 && l === 30)) { clipStart = s; clipLength = l; }
    }

>>>>>>> b63b95a (update: pick a song)
    const row = {
      recipient_name: text(b.recipientName, L.name, "Recipient name", true),
      sender_name: text(b.senderName, L.name, "Your name"),
      message: letter(b.message, L.message, "Message", true),
      campus: b.campus,
      song_provider: provider,
      song_track_id: trackId,
      song_title: text(song.title, L.title, "Song title", true),
      artist_name: text(song.artist, L.artist, "Artist", true),
      album_name: text(song.album, L.album, "Album"),
      album_art_url: url(song.albumArt, "Album art link"),
      preview_url: url(song.previewUrl, "Preview link"),
      song_url: url(song.songUrl, "Song link"),
<<<<<<< HEAD
=======
      preview_start: clipStart,
      preview_length: clipLength,
>>>>>>> b63b95a (update: pick a song)
      theme: "default",
      expires_at: new Date(Date.now() + EXPIRY_DAYS * 864e5).toISOString(),
    };

<<<<<<< HEAD
=======
    if (!row.preview_url) { row.preview_start = null; row.preview_length = null; }

>>>>>>> b63b95a (update: pick a song)
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    for (let i = 0; i < 5; i++) {
      const slug = newSlug();
      const { error } = await admin.from("dedications").insert({ ...row, slug });
<<<<<<< HEAD
      if (!error) return json({ slug }, 201);
=======
      if (!error) {
        // Fire the phone notifications in the background so uploading never waits on them or fails because of them.
        const job = notifyNewDedication(admin, { slug, campus: row.campus }).catch((e) => console.error("push failed", e));
        // deno-lint-ignore no-explicit-any
        const rt = (globalThis as any).EdgeRuntime;
        if (rt?.waitUntil) rt.waitUntil(job);
        return json({ slug }, 201);
      }
>>>>>>> b63b95a (update: pick a song)
      if (error.code !== "23505") throw error; // only retry on slug collisions
    }
    throw new Error("Could not allocate a unique slug");
  } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "Couldn’t save your song. Try again in a moment." }, 500);
  }
});
