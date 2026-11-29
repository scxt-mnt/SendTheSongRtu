import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "prompt": the browser can show its own install dialog. "ios": Safari/iOS, show Add to Home Screen steps. "none": installed or unsupported. */
export type InstallMode = "prompt" | "ios" | "none";

// The browser fires `beforeinstallprompt` once, often before React mounts, so it is captured at module load.
let deferred: InstallPromptEvent | null = null;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

const standalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
let installed = standalone();

const isIOS = () =>
  typeof navigator !== "undefined" &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

export function useInstall(): { mode: InstallMode; install: () => Promise<void> } {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    subs.add(f);
    return () => { subs.delete(f); };
  }, []);

  const mode: InstallMode = installed ? "none" : deferred ? "prompt" : isIOS() ? "ios" : "none";

  const install = async () => {
    const e = deferred;
    if (!e) return;
    deferred = null; // a prompt event can only be used once
    notify();
    try {
      await e.prompt();
      await e.userChoice;
    } catch { /* the person closed it or the browser refused */ }
  };

  return { mode, install };
}
