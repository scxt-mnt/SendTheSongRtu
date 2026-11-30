// Creates a dedication. Runs with the service-role key (server only), so the table needs no public insert access.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

<<<<<<< HEAD
const L = { name: 40, message: 240, title: 120, artist: 120, album: 120, url: 500 };
=======
const L = { name: 40, message: 2000, title: 120, artist: 120, album: 120, url: 500 };
>>>>>>> 25c0d80 (Letters, report/remove, phone tab bar, Explore upgrades)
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
<<<<<<< HEAD
=======
// Letters keep their line breaks; Windows line endings become \n and long runs of blank lines are collapsed.
function letter(v: unknown, max: number, label: string, required = false): string | null {
  const t = typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n") : v;
  return text(t, max, label, required);
}
const sha256Hex = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");

>>>>>>> 25c0d80 (Letters, report/remove, phone tab bar, Explore upgrades)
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
<<<<<<< HEAD
  if (raw.length > 8192) return json({ error: "Request too large." }, 413);
=======
  if (raw.length > 24576) return json({ error: "Request too large." }, 413);
>>>>>>> 25c0d80 (Letters, report/remove, phone tab bar, Explore upgrades)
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

    const row = {
      recipient_name: text(b.recipientName, L.name, "Recipient name", true),
      sender_name: text(b.senderName, L.name, "Your name"),
<<<<<<< HEAD
      message: text(b.message, L.message, "Message", true),
=======
      message: letter(b.message, L.message, "Message", true),
>>>>>>> 25c0d80 (Letters, report/remove, phone tab bar, Explore upgrades)
      campus: b.campus,
      song_provider: provider,
      song_track_id: trackId,
      song_title: text(song.title, L.title, "Song title", true),
      artist_name: text(song.artist, L.artist, "Artist", true),
      album_name: text(song.album, L.album, "Album"),
      album_art_url: url(song.albumArt, "Album art link"),
      preview_url: url(song.previewUrl, "Preview link"),
      song_url: url(song.songUrl, "Song link"),
      theme: "default",
      expires_at: new Date(Date.now() + EXPIRY_DAYS * 864e5).toISOString(),
    };

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
<<<<<<< HEAD
    for (let i = 0; i < 5; i++) {
      const slug = newSlug();
      const { error } = await admin.from("dedications").insert({ ...row, slug });
      if (!error) return json({ slug }, 201);
=======
    // The uploader's browser keeps this token to remove its own post later. Only the hash is stored.
    const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) => n.toString(16).padStart(2, "0")).join("");
    const ownerHash = await sha256Hex(token);
    for (let i = 0; i < 5; i++) {
      const slug = newSlug();
      const { error } = await admin.from("dedications").insert({ ...row, slug, owner_token_hash: ownerHash });
      if (!error) return json({ slug, token }, 201);
>>>>>>> 25c0d80 (Letters, report/remove, phone tab bar, Explore upgrades)
      if (error.code !== "23505") throw error; // only retry on slug collisions
    }
    throw new Error("Could not allocate a unique slug");
  } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "Couldn’t save your song. Try again in a moment." }, 500);
  }
});
