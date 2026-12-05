import { useEffect, useState } from "react";
import { disablePush, enablePush, isPushOn, pushSupport } from "./lib/push";

const Bell = ({ s = 18, filled = false }: { s?: number; filled?: boolean }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0" />
  </svg>
);

function Sheet({ close, onChange }: { close: () => void; onChange: (on: boolean) => void }) {
  const sup = pushSupport();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { isPushOn().then(setOn); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", k);
    document.getElementById("notif-close")?.focus();
    return () => window.removeEventListener("keydown", k);
  }, [close]);

  const save = async () => {
    setBusy(true); setMsg(null);
    const r = await enablePush();
    setBusy(false);
    if ("error" in r) setMsg({ ok: false, text: r.error });
    else { setOn(true); onChange(true); setMsg({ ok: true, text: "Done. We’ll keep you posted." }); }
  };
  const off = async () => {
    setBusy(true); setMsg(null);
    const r = await disablePush();
    setBusy(false);
    if ("error" in r) setMsg({ ok: false, text: r.error });
    else { setOn(false); onChange(false); setMsg({ ok: true, text: "Notifications are off for this device." }); }
  };

  const blocked = sup === "needs-install" || sup === "unsupported" || sup === "denied";
  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-ink/40 p-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-labelledby="notif-t" onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-canvas border border-line rounded-3xl p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.4)] max-h-[90svh] overflow-y-auto" style={{ marginBottom: "env(safe-area-inset-bottom,0px)" }}>
        <h2 id="notif-t" className="font-serif font-bold text-2xl">{on ? "Notifications are on" : "Get notified"}</h2>

        {sup === "needs-install" && (
          <div className="mt-3 text-sm">
            <p className="text-mute">On iPhone, notifications only work once the app is on your Home Screen.</p>
            <ol className="mt-3 space-y-2 list-decimal pl-5"><li>Tap <strong>Share</strong> in Safari.</li><li>Tap <strong>Add to Home Screen</strong>.</li><li>Open SendTheSongRTU from your Home Screen and tap the bell again.</li></ol>
          </div>
        )}
        {sup === "unsupported" && <p className="text-sm text-mute mt-3">This browser can’t show notifications. Try Chrome on Android, or add the app to your Home Screen on iPhone.</p>}
        {sup === "denied" && <p className="text-sm text-mute mt-3">Notifications are blocked for this site. Allow them in your browser or phone settings, then come back.</p>}

        {!blocked && (
          <>
            <p className="text-sm text-mute mt-3">Get fun updates on your phone: new songs on your campus, and nudges when something new might be for you.</p>
            <p className="text-xs text-mute mt-3">We pick them from what you do in the app, like which campus you look at and whether you search or send songs. Your searches and names aren’t saved.</p>
            <button onClick={save} disabled={busy || on} aria-busy={busy} className="mt-6 w-full bg-ink text-onink rounded-full py-3 font-medium hover:bg-wine transition-colors disabled:opacity-60">{busy ? "Working…" : on ? "Notifications are on" : "Turn on notifications"}</button>
            {on && <button onClick={off} disabled={busy} className="mt-2 w-full rounded-full border border-line py-3 hover:border-ink transition-colors disabled:opacity-60">Turn off</button>}
          </>
        )}

        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm mt-3 ${msg.ok ? "text-ink" : "text-wine"}`}>{msg.text}</p>}
        <button id="notif-close" onClick={close} className="mt-4 w-full rounded-full border border-line py-3 hover:border-ink transition-colors">Close</button>
      </div>
    </div>
  );
}

/** A bell (nav) or a pill button (home) that opens the notification settings. Renders nothing until the VAPID key is configured. */
export default function NotifyControl({ variant = "icon", className = "" }: { variant?: "icon" | "pill"; className?: string }) {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => { isPushOn().then(setOn); }, []);
  if (pushSupport() === "off") return null;
  return (
    <>
      {variant === "icon" ? (
        <button onClick={() => setOpen(true)} aria-label={on ? "Notifications are on" : "Turn on notifications"} className={`w-10 h-10 rounded-full grid place-items-center text-mute hover:text-ink hover:bg-paper transition-colors ${className}`}><Bell filled={on} /></button>
      ) : (
        <button onClick={() => setOpen(true)} className={`inline-flex items-center gap-2 ${className}`}><Bell s={16} filled={on} />{on ? "Notifications on" : "Get notified"}</button>
      )}
      {open && <Sheet close={() => setOpen(false)} onChange={setOn} />}
    </>
  );
}
