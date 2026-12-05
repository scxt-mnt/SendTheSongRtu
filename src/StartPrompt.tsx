import { useEffect, useState } from "react";
import { useInstall } from "./hooks/useInstall";
import { enablePush, isPushOn, pushSupport } from "./lib/push";

const KEY = { install: "sts-prompt-install", notify: "sts-prompt-notify" } as const;
const SNOOZE_MS = 7 * 864e5; // after "Not now", ask again in a week

const snoozed = (k: string): boolean => {
  try { const t = Number(localStorage.getItem(k)); return t > 0 && Date.now() - t < SNOOZE_MS; } catch { return false; }
};
const snooze = (k: string) => { try { localStorage.setItem(k, String(Date.now())); } catch { /* storage unavailable */ } };

/**
 * A small banner shown a couple of seconds after the app opens.
 * 1) Not installed: "Install the app" (Android/Chrome install dialog, or the Add to Home Screen steps on iPhone).
 * 2) Installed (or can't install) and notifications are off: "Turn on notifications", one tap.
 * It never asks the browser for permission by itself; the tap on the button is what asks. "Not now" hides it for a week.
 */
export default function StartPrompt({ hide }: { hide: boolean }) {
  const { mode, install } = useInstall();
  const [ready, setReady] = useState(false);
  const [pushOn, setPushOn] = useState<boolean | null>(null);
  const [closed, setClosed] = useState(false);
  const [steps, setSteps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 2500);
    isPushOn().then(setPushOn);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (note?.ok) { const t = setTimeout(() => setClosed(true), 3500); return () => clearTimeout(t); }
  }, [note]);

  if (!ready || hide || closed || pushOn === null) return null;

  const kind: "install" | "notify" | null =
    mode !== "none" && !snoozed(KEY.install) ? "install"
    : mode === "none" && pushSupport() === "ok" && !pushOn && !snoozed(KEY.notify) ? "notify"
    : null;
  if (!kind && !note) return null;

  const notNow = () => { if (kind) snooze(KEY[kind]); setClosed(true); };
  const doInstall = async () => {
    if (mode === "prompt") { setBusy(true); await install(); setBusy(false); }
    else setSteps(true);
  };
  const doNotify = async () => {
    setBusy(true);
    const r = await enablePush();
    setBusy(false);
    if ("error" in r) {
      setPushOn(false);
      setNote({ ok: false, text: r.error });
    } else {
      setPushOn(true);
      setNote({ ok: true, text: "You’re in. We’ll keep you posted 🎶" });
    }
  };

  return (
    <div role="region" aria-label={kind === "install" ? "Install the app" : "Notifications"} className="kb-hide fixed z-40 inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-sm bg-canvas border border-line rounded-3xl p-4 shadow-[0_20px_50px_-15px_rgba(0,0,0,.4)]">
      {note?.ok ? (
        <p role="status" className="text-sm font-medium">{note.text}</p>
      ) : kind === "install" ? (
        <>
          <p className="font-serif font-bold text-lg leading-tight">Get SendTheSongRTU on your phone</p>
          <p className="text-sm text-mute mt-1">One tap to your home screen, so you never miss a song sent your way.</p>
          {steps && <ol className="mt-3 space-y-1.5 text-sm list-decimal pl-5"><li>Tap <strong>Share</strong> in Safari.</li><li>Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li><li>Open the app from your home screen to turn on notifications.</li></ol>}
          <div className="mt-3 flex items-center gap-2">
            {!steps && <button onClick={doInstall} disabled={busy} className="bg-ink text-onink rounded-full px-5 h-10 text-sm font-medium hover:bg-wine transition-colors disabled:opacity-60">Install app</button>}
            <button onClick={notNow} className="px-4 h-10 text-sm text-mute hover:text-ink">{steps ? "Got it" : "Not now"}</button>
          </div>
        </>
      ) : (
        <>
          <p className="font-serif font-bold text-lg leading-tight">Want fun updates? 🎶</p>
          <p className="text-sm text-mute mt-1">Hear about new songs on your campus, right on your phone.</p>
          {note && !note.ok && <p role="alert" className="text-sm text-wine mt-2">{note.text}</p>}
          <div className="mt-3 flex items-center gap-2">
            <button onClick={doNotify} disabled={busy} aria-busy={busy} className="bg-ink text-onink rounded-full px-5 h-10 text-sm font-medium hover:bg-wine transition-colors disabled:opacity-60">{busy ? "Working…" : "Turn on notifications"}</button>
            <button onClick={notNow} className="px-4 h-10 text-sm text-mute hover:text-ink">Not now</button>
          </div>
        </>
      )}
    </div>
  );
}
