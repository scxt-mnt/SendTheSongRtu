import { useCallback, useEffect, useRef, useState } from "react";
import { getCachedSongs, isAbortError, isSearchable, normalizeQuery, searchSongs } from "../services/music";
import type { Song } from "../services/music";

export type SearchStatus = "idle" | "loading" | "success" | "error";

interface SearchState {
  status: SearchStatus;
  songs: Song[];
  error: string | null;
}

const IDLE: SearchState = { status: "idle", songs: [], error: null };

/**
 * Debounced song search. Cancels obsolete requests, ignores late responses, serves repeats from cache
 * instantly, and keeps the previous results visible while a new search is loading.
 */
export function useSongSearch(rawQuery: string, debounceMs = 350) {
  const query = normalizeQuery(rawQuery);
  const searchable = isSearchable(query);
  const [state, setState] = useState<SearchState>(IDLE);
  const [retryTick, setRetryTick] = useState(0);
  const immediate = useRef(false);

  useEffect(() => {
    if (!searchable) { setState(IDLE); return; }

    const cached = getCachedSongs(query);
    if (cached) { setState({ status: "success", songs: cached, error: null }); return; }

    const controller = new AbortController();
    setState((s) => ({ status: "loading", songs: s.songs, error: null }));
    const delay = immediate.current ? 0 : debounceMs;
    immediate.current = false;

    const timer = setTimeout(async () => {
      try {
        const songs = await searchSongs(query, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setState({ status: "success", songs, error: null });
      } catch (e) {
        if (controller.signal.aborted || isAbortError(e)) return;
        setState({ status: "error", songs: [], error: e instanceof Error ? e.message : "Search failed. Try again." });
      }
    }, delay);

    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, searchable, retryTick, debounceMs]);

  const retry = useCallback(() => { immediate.current = true; setRetryTick((t) => t + 1); }, []);

  return { ...state, query, searchable, retry };
}
