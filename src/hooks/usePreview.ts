import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
<<<<<<< HEAD
import { previewPlayer, type PreviewState } from "../services/music/previewPlayer";
=======
import { previewPlayer, type PreviewClip, type PreviewState } from "../services/music/previewPlayer";
>>>>>>> b63b95a (update: pick a song)

export interface PreviewControls extends PreviewState {
  active: boolean;
  toggle: () => void;
  seek: (seconds: number) => void;
}

/**
 * Playback state and controls for one preview URL. Components for inactive URLs share an idle snapshot,
 * so they don't re-render on every timeupdate of whatever is playing. Stops playback if the owner unmounts.
 */
<<<<<<< HEAD
export function usePreview(src?: string): PreviewControls {
=======
export function usePreview(src?: string, clip?: PreviewClip | null): PreviewControls {
>>>>>>> b63b95a (update: pick a song)
  const state = useSyncExternalStore(previewPlayer.subscribe, () => previewPlayer.getStateFor(src));

  // Stop on real unmount or when this component switches to another URL. The check runs one tick later so
  // React's dev-mode unmount/remount (and a tap-to-open that starts playback early) doesn't cut the audio.
  const mountedSrc = useRef<string | null>(null);
  useEffect(() => {
    mountedSrc.current = src ?? null;
    return () => {
      mountedSrc.current = null;
      setTimeout(() => {
        if (src && mountedSrc.current !== src && previewPlayer.getState().src === src) previewPlayer.stop();
      }, 0);
    };
  }, [src]);

<<<<<<< HEAD
=======
  // `clip` undefined = leave any clip alone; null = whole preview; an object = only that part plays.
  const provided = clip !== undefined;
  const cs = clip ? clip.start : 0;
  const cl = clip ? clip.len : 0;
  useEffect(() => {
    if (!src || !provided) return;
    previewPlayer.setClip(src, cl > 0 ? { start: cs, len: cl } : null);
    return () => previewPlayer.setClip(src, null);
  }, [src, provided, cs, cl]);

>>>>>>> b63b95a (update: pick a song)
  const toggle = useCallback(() => { if (src) void previewPlayer.toggle(src); }, [src]);
  const seek = useCallback((t: number) => { if (src) void previewPlayer.seek(src, t); }, [src]);

  return { ...state, active: Boolean(src) && state.src === src, toggle, seek };
}
