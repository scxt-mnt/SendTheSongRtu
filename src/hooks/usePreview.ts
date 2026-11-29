import { useCallback, useEffect, useSyncExternalStore } from "react";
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

  useEffect(() => () => {
    if (src && previewPlayer.getState().src === src) previewPlayer.stop();
  }, [src]);

  const toggle = useCallback(() => { if (src) void previewPlayer.toggle(src); }, [src]);
  const seek = useCallback((t: number) => { if (src) void previewPlayer.seek(src, t); }, [src]);

  return { ...state, active: Boolean(src) && state.src === src, toggle, seek };
}
