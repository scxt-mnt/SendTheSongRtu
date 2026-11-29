/** Provider-agnostic song. Every music provider must normalize its results to this shape. */
export type Song = {
  /** Provider's own track id (unique only within `provider`). Use `songKey()` for a globally unique key. */
  id: string;
  /** Provider identifier, e.g. "itunes". */
  provider: string;
  title: string;
  artist: string;
  album?: string;
  /** Small cover (about 100px), good for lists. */
  artwork?: string;
  /** Large cover (about 512px) when it can be derived safely. */
  artworkLarge?: string;
  /** Short audio preview. Absent when the provider has none; never assume it exists. */
  previewUrl?: string;
  /** Page where the full song can be heard. */
  externalUrl?: string;
  genre?: string;
  /** Full track length in milliseconds (not the preview length). */
  duration?: number;
  /** ISO 8601 date string. */
  releaseDate?: string;
};

export interface SearchOptions {
  signal?: AbortSignal;
  limit?: number;
}

export interface MusicProvider {
  readonly id: string;
  /** Human-readable name for UI attribution, e.g. "Apple Music". */
  readonly label: string;
  search(query: string, options?: SearchOptions): Promise<Song[]>;
}

export type MusicErrorKind = "network" | "timeout" | "rate_limit" | "http" | "bad_response";

/** Error with a message that is safe to show to end users. */
export class MusicSearchError extends Error {
  readonly kind: MusicErrorKind;
  constructor(kind: MusicErrorKind, message: string) {
    super(message);
    this.name = "MusicSearchError";
    this.kind = kind;
  }
}

export const songKey = (s: Pick<Song, "provider" | "id">): string => `${s.provider}:${s.id}`;
