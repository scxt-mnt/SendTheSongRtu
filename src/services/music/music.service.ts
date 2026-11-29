import { itunesProvider } from "./itunes";
import type { MusicProvider, SearchOptions, Song } from "./music.types";

/** Providers the UI can search. Add Jamendo etc. here later; each must return normalized `Song`s. */
const providers: Record<string, MusicProvider> = { [itunesProvider.id]: itunesProvider };
const DEFAULT_PROVIDER = itunesProvider.id;

export const MIN_QUERY_LENGTH = 2;
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX = 40;

export const normalizeQuery = (q: string): string => q.replace(/\s+/g, " ").trim();
export const isSearchable = (q: string): boolean => normalizeQuery(q).length >= MIN_QUERY_LENGTH;
export const providerLabel = (id: string): string => providers[id]?.label ?? "the music app";

export const isAbortError = (e: unknown): boolean => e instanceof DOMException && e.name === "AbortError";
const abortError = () => new DOMException("The search was cancelled.", "AbortError");

const cache = new Map<string, { songs: Song[]; expires: number }>();
interface Inflight { promise: Promise<Song[]>; controller: AbortController; waiters: number }
const inflight = new Map<string, Inflight>();

const keyOf = (providerId: string, query: string) => `${providerId}:${normalizeQuery(query).toLowerCase()}`;

/** Returns fresh cached results for a query, or null. Lets callers skip debouncing for repeat searches. */
export function getCachedSongs(query: string, providerId = DEFAULT_PROVIDER): Song[] | null {
  const key = keyOf(providerId, query);
  const hit = cache.get(key);
  if (!hit) return null;
  if (hit.expires < Date.now()) { cache.delete(key); return null; }
  cache.delete(key); cache.set(key, hit); // refresh recency
  return hit.songs;
}

function remember(key: string, songs: Song[]) {
  cache.set(key, { songs, expires: Date.now() + CACHE_TTL_MS });
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
}

export interface ServiceSearchOptions extends SearchOptions {
  providerId?: string;
}

/**
 * Searches songs. Short queries return []. Repeat queries are served from a small cache, and identical
 * in-flight queries share one request. The underlying request is aborted only when every caller has aborted.
 */
export function searchSongs(rawQuery: string, { signal, limit, providerId = DEFAULT_PROVIDER }: ServiceSearchOptions = {}): Promise<Song[]> {
  const query = normalizeQuery(rawQuery);
  if (query.length < MIN_QUERY_LENGTH) return Promise.resolve([]);
  const provider = providers[providerId];
  if (!provider) return Promise.reject(new Error(`Unknown music provider: ${providerId}`));
  if (signal?.aborted) return Promise.reject(abortError());

  const cached = getCachedSongs(query, providerId);
  if (cached) return Promise.resolve(cached);

  const key = keyOf(providerId, query);
  let entry = inflight.get(key);
  if (!entry) {
    const controller = new AbortController();
    const created: Inflight = { controller, waiters: 0, promise: Promise.resolve([]) };
    created.promise = provider
      .search(query, { signal: controller.signal, limit })
      .then((songs) => { remember(key, songs); return songs; })
      .finally(() => { if (inflight.get(key) === created) inflight.delete(key); });
    inflight.set(key, created);
    entry = created;
  }

  const e = entry;
  e.waiters++;
  return new Promise<Song[]>((resolve, reject) => {
    const onAbort = () => {
      e.waiters--;
      if (e.waiters <= 0) {
        e.controller.abort();
        if (inflight.get(key) === e) inflight.delete(key);
      }
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    e.promise.then(
      (songs) => { signal?.removeEventListener("abort", onAbort); resolve(songs); },
      (err) => { signal?.removeEventListener("abort", onAbort); reject(err); },
    );
  });
}

/** Test helper. */
export function _resetMusicServiceForTests() { cache.clear(); inflight.clear(); }
