/**
 * One shared <audio> element for all previews, so starting a track always stops the previous one.
 * Framework-agnostic: React reads it through useSyncExternalStore (see hooks/usePreview.ts).
 * Audio is never fetched until play is requested (preload="none", src set on demand) and never stored.
 */
export type PreviewStatus = "idle" | "loading" | "playing" | "paused" | "error";

export interface PreviewState {
  src: string | null;
  status: PreviewStatus;
  currentTime: number;
  duration: number;
  error: string | null;
}

const IDLE: PreviewState = Object.freeze({ src: null, status: "idle", currentTime: 0, duration: 0, error: null });

const MESSAGES = {
  network: "Couldn’t load the preview. Check your connection and try again.",
  unsupported: "This preview isn’t available right now.",
  decode: "Couldn’t play this preview.",
} as const;

<<<<<<< HEAD
class PreviewPlayer {
=======
/** Part of a preview to play: starts `start` seconds in and stops after `len` seconds. */
export interface PreviewClip { start: number; len: number }

class PreviewPlayer {
  private clips = new Map<string, PreviewClip>();
>>>>>>> b63b95a (update: pick a song)
  private audio: HTMLAudioElement | null = null;
  private state: PreviewState = IDLE;
  private listeners = new Set<() => void>();
  private pendingSeek: number | null = null;
  private attempt = 0;
  private warmEl: HTMLAudioElement | null = null;
  private warmSrc: string | null = null;

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  };

  getState = (): PreviewState => this.state;

  /** Stable snapshot for one URL: the real state if that URL is active, else a shared idle object (no re-renders). */
  getStateFor = (src?: string | null): PreviewState => (src && this.state.src === src ? this.state : IDLE);

  private set(patch: Partial<PreviewState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private ensureAudio(): HTMLAudioElement {
    if (this.audio) return this.audio;
    const a = new Audio();
    a.preload = "none";
    a.addEventListener("waiting", () => { if (this.state.status === "playing") this.set({ status: "loading" }); });
    a.addEventListener("playing", () => { if (this.state.src) this.set({ status: "playing", error: null }); });
    a.addEventListener("pause", () => { if (this.state.status === "playing" && !a.ended) this.set({ status: "paused" }); });
<<<<<<< HEAD
    a.addEventListener("timeupdate", () => { if (this.state.src) this.set({ currentTime: a.currentTime }); });
=======
    a.addEventListener("timeupdate", () => {
      if (!this.state.src) return;
      const clip = this.clips.get(this.state.src);
      if (clip && !a.paused && a.currentTime >= clip.start + clip.len) {
        // End of the picked part: stop and rewind to its start so the next tap replays just that part.
        a.pause();
        a.currentTime = clip.start;
        this.set({ status: "paused", currentTime: clip.start });
        return;
      }
      this.set({ currentTime: a.currentTime });
    });
>>>>>>> b63b95a (update: pick a song)
    a.addEventListener("durationchange", () => { if (this.state.src && Number.isFinite(a.duration) && a.duration > 0) this.set({ duration: a.duration }); });
    a.addEventListener("loadedmetadata", () => {
      if (this.pendingSeek != null && Number.isFinite(a.duration)) {
        a.currentTime = Math.max(0, Math.min(this.pendingSeek, a.duration - 0.1));
        this.pendingSeek = null;
      }
    });
    a.addEventListener("ended", () => { if (this.state.src) this.set({ status: "paused", currentTime: 0 }); });
    a.addEventListener("error", () => {
      if (!this.state.src) return; // fired by stop() clearing the source
      const code = a.error?.code;
      if (code === 1) return; // MEDIA_ERR_ABORTED: we switched tracks on purpose
      this.fail(code === 2 ? MESSAGES.network : code === 3 ? MESSAGES.decode : MESSAGES.unsupported);
    });
    this.audio = a;
    return a;
  }

  private fail(message: string) {
    this.pendingSeek = null;
    this.set({ status: "error", error: message });
  }

  private async start(a: HTMLAudioElement) {
    const attempt = ++this.attempt;
    try {
      await a.play();
    } catch (e) {
      if (attempt !== this.attempt) return;
      const name = e instanceof DOMException ? e.name : "";
      if (name === "AbortError") return; // interrupted by pause or a newer load
      if (name === "NotAllowedError") { this.set({ status: "paused", error: null }); return; }
      this.fail(MESSAGES.unsupported);
    }
  }

  private load(src: string, startAt: number | null) {
    const a = this.ensureAudio();
    a.pause();
    this.pendingSeek = startAt;
    a.src = src;
    this.set({ src, status: "loading", currentTime: 0, duration: 0, error: null });
    return this.start(a);
  }

<<<<<<< HEAD
  play(src: string, startAt: number | null = null): Promise<void> {
    const a = this.ensureAudio();
    if (this.state.src !== src || this.state.status === "error") return this.load(src, startAt);
    if (startAt != null) this.applySeek(a, startAt);
=======
  /** Sets (or with null, clears) the part of `src` that plays. Takes effect on the next play(). */
  setClip(src: string, clip: PreviewClip | null | undefined) {
    if (clip && clip.len > 0) this.clips.set(src, { start: Math.max(0, clip.start), len: clip.len });
    else this.clips.delete(src);
  }

  play(src: string, startAt: number | null = null): Promise<void> {
    const a = this.ensureAudio();
    const clip = this.clips.get(src);
    if (this.state.src !== src || this.state.status === "error") return this.load(src, startAt ?? clip?.start ?? null);
    if (startAt != null) this.applySeek(a, startAt);
    else if (clip && (a.currentTime < clip.start - 0.05 || a.currentTime >= clip.start + clip.len - 0.05)) this.applySeek(a, clip.start);
>>>>>>> b63b95a (update: pick a song)
    return this.start(a);
  }

  /**
   * Starts downloading a preview in the background so a later play() begins almost instantly.
   * Keeps one warm-up at a time. (iOS Safari ignores preload until a tap, so there it is a no-op.)
   */
  warm(src: string) {
    if (typeof Audio === "undefined" || src === this.warmSrc || src === this.state.src) return;
    if (!this.warmEl) { this.warmEl = new Audio(); this.warmEl.preload = "auto"; }
    this.warmSrc = src;
    this.warmEl.src = src;
    this.warmEl.load();
  }

  pause() {
    if (!this.audio || !this.state.src) return;
    this.attempt++;
    this.audio.pause();
    if (this.state.status === "playing" || this.state.status === "loading") this.set({ status: "paused" });
  }

  toggle(src: string): Promise<void> {
    if (this.state.src === src && (this.state.status === "playing" || this.state.status === "loading")) {
      this.pause();
      return Promise.resolve();
    }
    return this.play(src);
  }

  private applySeek(a: HTMLAudioElement, t: number) {
    if (a.readyState >= 1 && Number.isFinite(a.duration)) {
      a.currentTime = Math.max(0, Math.min(t, a.duration));
      this.set({ currentTime: a.currentTime });
    } else {
      this.pendingSeek = t;
    }
  }

  /** Seeks within `src`. If it isn't the active preview, starts it at that position. */
  seek(src: string, t: number): Promise<void> {
    if (this.state.src !== src) return this.play(src, t);
    if (this.audio) this.applySeek(this.audio, t);
    return Promise.resolve();
  }

  stop() {
    this.attempt++;
    this.pendingSeek = null;
    this.set({ ...IDLE });
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute("src");
      this.audio.load();
    }
  }
}

export const previewPlayer = new PreviewPlayer();
