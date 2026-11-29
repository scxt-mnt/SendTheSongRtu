import { useEffect } from "react";

const KEYBOARD_MIN_PX = 120; // smaller height changes are browser bars, not the keyboard

/**
 * Tracks the on-screen keyboard (Visual Viewport API) and exposes it to CSS:
 *   --vvh          height of the area you can actually see (shrinks when the keyboard opens)
 *   --kb           keyboard height in px
 *   html[data-kb]  present while the keyboard is open, so fixed bottom bars can hide with `.kb-hide`
 * It also scrolls a focused text field to the middle of the visible area once the keyboard has finished opening.
 */
export function useViewportVars(): void {
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    const coarse = window.matchMedia("(pointer: coarse)");
    let raf = 0;

    const update = () => {
      if (!vv) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        // pinch-zoom also shrinks the visual viewport, so ignore it while zoomed in
        const kb = vv.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height));
        root.style.setProperty("--vvh", `${Math.round(vv.height)}px`);
        root.style.setProperty("--kb", `${kb}px`);
        if (kb > KEYBOARD_MIN_PX) root.setAttribute("data-kb", "");
        else root.removeAttribute("data-kb");
      });
    };

    const onFocusIn = (e: FocusEvent) => {
      const t = e.target;
      if (!coarse.matches || !(t instanceof HTMLElement)) return;
      if (!t.matches("input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=button]), textarea")) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.setTimeout(() => {
        if (document.activeElement === t) t.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      }, 320); // wait for the keyboard animation
    };

    update();
    vv?.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(raf);
      vv?.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      document.removeEventListener("focusin", onFocusIn);
      root.removeAttribute("data-kb");
    };
  }, []);
}
