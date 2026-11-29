import { MusicSearchError, type MusicProvider, type SearchOptions, type Song } from "./music.types";
import { mapITunesResults } from "./music.mapper";

/** Raw iTunes Search API track. Every field may be missing or null. */
export interface ITunesTrack {
  wrapperType?: string | null;
  kind?: string | null;
  trackId?: number | null;
  trackName?: string | null;
  artistName?: string | null;
  collectionName?: string | null;
  artworkUrl100?: string | null;
  previewUrl?: string | null;
  trackViewUrl?: string | null;
  primaryGenreName?: string | null;
  releaseDate?: string | null;
  trackTimeMillis?: number | null;
}

interface ITunesResponse {
  resultCount?: number;
  results: ITunesTrack[];
}

const ENDPOINT = "https://itunes.apple.com/search";
const COUNTRY = "PH";
const DEFAULT_LIMIT = 25;
const TIMEOUT_MS = 10_000;

const isResponse = (v: unknown): v is ITunesResponse =>
  typeof v === "object" && v !== null && Array.isArray((v as { results?: unknown }).results);

const abortError = () => new DOMException("The search was cancelled.", "AbortError");

export function buildSearchUrl(query: string, limit = DEFAULT_LIMIT): string {
  const params = new URLSearchParams({
    term: query,
    entity: "song",
    media: "music",
    country: COUNTRY,
    limit: String(limit),
  });
  return `${ENDPOINT}?${params.toString()}`;
}

async function search(query: string, { signal, limit = DEFAULT_LIMIT }: SearchOptions = {}): Promise<Song[]> {
  if (signal?.aborted) throw abortError();

  // Combine the caller's signal with a timeout so a hung request can't spin forever.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  try {
    const res = await fetch(buildSearchUrl(query, limit), { signal: controller.signal });
    // iTunes answers 403/429 when an IP exceeds its rate limit (roughly 20 requests a minute).
    if (res.status === 403 || res.status === 429) {
      throw new MusicSearchError("rate_limit", "Too many searches in a short time. Wait a few seconds and try again.");
    }
    if (!res.ok) throw new MusicSearchError("http", "Music search is unavailable right now. Try again in a moment.");
    let json: unknown;
    try { json = await res.json(); } catch { throw new MusicSearchError("bad_response", "Music search returned something unexpected. Try again."); }
    if (!isResponse(json)) throw new MusicSearchError("bad_response", "Music search returned something unexpected. Try again.");
    return mapITunesResults(json.results);
  } catch (e) {
    if (e instanceof MusicSearchError) throw e;
    if (signal?.aborted) throw abortError();
    if (timedOut) throw new MusicSearchError("timeout", "Music search is taking too long. Try again.");
    if (e instanceof DOMException && e.name === "AbortError") throw abortError();
    throw new MusicSearchError("network", "Can’t reach music search. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

export const itunesProvider: MusicProvider = { id: "itunes", label: "Apple Music", search };
