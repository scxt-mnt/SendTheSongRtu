import type { Song } from "./music.types";
import type { ITunesTrack } from "./itunes";

const text = (v: unknown): string | undefined => {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  return t || undefined;
};

/** Returns an https URL string, upgrading http, or undefined for anything else. */
export function safeHttpsUrl(v: unknown): string | undefined {
  const t = text(v);
  if (!t) return undefined;
  try {
    const u = new URL(t);
    if (u.protocol === "http:") u.protocol = "https:";
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Apple artwork URLs end in `/100x100bb.jpg`; the size segment can be swapped for a larger one.
 * Only done for mzstatic.com URLs whose last segment matches that exact pattern; otherwise undefined.
 */
export function deriveArtworkUrl(url: string | null | undefined, size: number): string | undefined {
  const safe = safeHttpsUrl(url);
  if (!safe) return undefined;
  const u = new URL(safe);
  if (!u.hostname.endsWith("mzstatic.com")) return undefined;
  const parts = u.pathname.split("/");
  const last = parts[parts.length - 1];
  const m = /^\d+x\d+bb\.(jpg|jpeg|png|webp)$/i.exec(last);
  if (!m) return undefined;
  parts[parts.length - 1] = `${size}x${size}bb.${m[1]}`;
  u.pathname = parts.join("/");
  return u.toString();
}

const isoDate = (v: unknown): string | undefined => {
  const t = text(v);
  return t && !Number.isNaN(Date.parse(t)) ? t : undefined;
};

/** Maps one raw iTunes result to a Song. Returns null when it lacks the minimum (id and title). */
export function mapITunesTrack(t: ITunesTrack): Song | null {
  if (!t || typeof t !== "object") return null;
  const id = typeof t.trackId === "number" && Number.isFinite(t.trackId) && t.trackId > 0 ? String(t.trackId) : undefined;
  const title = text(t.trackName);
  if (!id || !title) return null;

  const artwork = safeHttpsUrl(t.artworkUrl100);
  return {
    id,
    provider: "itunes",
    title,
    artist: text(t.artistName) ?? "Unknown artist",
    album: text(t.collectionName),
    artwork,
    artworkLarge: deriveArtworkUrl(t.artworkUrl100, 512),
    previewUrl: safeHttpsUrl(t.previewUrl),
    externalUrl: safeHttpsUrl(t.trackViewUrl),
    genre: text(t.primaryGenreName),
    duration: typeof t.trackTimeMillis === "number" && t.trackTimeMillis > 0 ? t.trackTimeMillis : undefined,
    releaseDate: isoDate(t.releaseDate),
  };
}

/** Maps and de-duplicates a list of raw results, dropping unusable entries. */
export function mapITunesResults(results: ITunesTrack[]): Song[] {
  const seen = new Set<string>();
  const out: Song[] = [];
  for (const r of results) {
    const s = mapITunesTrack(r);
    if (s && !seen.has(s.id)) {
      seen.add(s.id);
      out.push(s);
    }
  }
  return out;
}
