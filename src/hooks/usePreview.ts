import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { previewPlayer, type PreviewState } from "../services/music/previewPlayer";

export interface PreviewControls extends PreviewState {
  active: boolean;
  toggle: () => void;
  seek: (seconds: number) => void;
}

/**
 * Playback state and controls for one preview URL. Components for inactive URLs share an idle snapshot,
 * so they don't re-render on every timeupdate of whatever is playing. Stops playback if the owner unmounts.
 */
export function usePreview(src?: string): PreviewControls {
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

  const toggle = useCallback(() => { if (src) void previewPlayer.toggle(src); }, [src]);
  const seek = useCallback((t: number) => { if (src) void previewPlayer.seek(src, t); }, [src]);

  return { ...state, active: Boolean(src) && state.src === src, toggle, seek };
}
