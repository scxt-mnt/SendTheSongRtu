import { supabase } from "./supabase";

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
const ACT_KEY = "sts-activity";   // simple counters kept on this device from the start
const EP_KEY = "sts-push-ep";     // this device's push endpoint, only while notifications are on

/** "off": not available at all (keys missing) · "needs-install": iPhone/iPad must add the app to the Home Screen first. */
export type PushSupport = "ok" | "off" | "needs-install" | "unsupported" | "denied";

const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function pushSupport(): PushSupport {
  if (!VAPID || !supabase) return "off";
  const capable = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!capable) return isIOS() && !isStandalone() ? "needs-install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "ok";
}

/* ---------- Activity signals (no names, no search words) ---------- */
export type ActivityEvent = "visit" | "search" | "open" | "send" | "campus";
interface Counters { pasig: number; boni: number; searches: number; opens: number; sends: number }
const EMPTY: Counters = { pasig: 0, boni: 0, searches: 0, opens: 0, sends: 0 };

function readCounters(): Counters {
  try {
    const p = JSON.parse(localStorage.getItem(ACT_KEY) || "{}");
    const n = (v: unknown) => (typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(1000, Math.floor(v))) : 0);
    return { pasig: n(p.pasig), boni: n(p.boni), searches: n(p.searches), opens: n(p.opens), sends: n(p.sends) };
  } catch {
    return { ...EMPTY };
  }
}

/**
 * Notes one thing the person did. Counters are always kept on the device; if notifications are on, the event is also sent
 * so the server can choose better notifications. Fire-and-forget: it never throws and never blocks the UI.
 */
export function trackActivity(event: ActivityEvent, campus?: string | null): void {
  try {
    if (event === "visit") {
      if (sessionStorage.getItem("sts-visit")) return; // once per session
      sessionStorage.setItem("sts-visit", "1");
    }
    const c = readCounters();
    const lean = campus === "Pasig" || campus === "Boni" ? campus : null;
    if (event === "search") c.searches++;
    if (event === "open") c.opens++;
    if (event === "send") c.sends++;
    if (lean && event !== "search" && event !== "visit") c[lean === "Pasig" ? "pasig" : "boni"]++;
    localStorage.setItem(ACT_KEY, JSON.stringify(c));

    const endpoint = localStorage.getItem(EP_KEY);
    if (endpoint && supabase) {
      void supabase.rpc("track_push_activity", { p_endpoint: endpoint, p_event: event, p_campus: lean }).then(() => {}, () => {});
    }
  } catch { /* storage or network unavailable: ignore */ }
}

/* ---------- Subscribe / unsubscribe ---------- */
function keyBytes(b64: string): Uint8Array {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
}
const b64url = (buf: ArrayBuffer | null): string =>
  buf ? btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "";

async function registration(): Promise<ServiceWorkerRegistration> {
  // Registered here too (not only in production) so push can be tried on localhost.
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

/** True when this device currently has an active push subscription. */
export async function isPushOn(): Promise<boolean> {
  try {
    const s = pushSupport();
    if (s !== "ok" && s !== "denied") return false;
    const reg = await navigator.serviceWorker.getRegistration("/");
    return !!(await reg?.pushManager.getSubscription());
  } catch {
    return false;
  }
}

export type PushResult = { ok: true } | { ok: false; error: string };

/** Asks permission (must be called from a tap), subscribes this device, and sends the counters collected so far. */
export async function enablePush(): Promise<PushResult> {
  const sup = pushSupport();
  if (sup === "needs-install") return { ok: false, error: "On iPhone, add the app to your Home Screen first, then open it from there." };
  if (sup === "denied") return { ok: false, error: "Notifications are blocked for this site. Allow them in your browser or phone settings, then try again." };
  if (sup !== "ok" || !supabase) return { ok: false, error: "This browser can’t show notifications." };
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return { ok: false, error: "Notifications weren’t allowed, so nothing was turned on." };
    const reg = await registration();
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID!) as BufferSource }));
    const { data, error } = await supabase.rpc("save_push_subscription", {
      p_endpoint: sub.endpoint,
      p_p256dh: b64url(sub.getKey("p256dh")),
      p_auth: b64url(sub.getKey("auth")),
      p_seed: readCounters(),
    });
    if (error || data !== true) {
      console.warn("save_push_subscription failed:", error?.message);
      return { ok: false, error: "Couldn’t turn on notifications. Try again in a moment." };
    }
    try { localStorage.setItem(EP_KEY, sub.endpoint); } catch { /* storage unavailable */ }
    // Instant on-device confirmation that notifications really reach this phone.
    await reg.showNotification("Notifications are on 🎶", { body: "We’ll keep you posted on new songs.", icon: "/icon-192.png", tag: "welcome" });
    return { ok: true };
  } catch (e) {
    console.warn("enablePush failed:", e);
    return { ok: false, error: "Couldn’t turn on notifications. Try again in a moment." };
  }
}

export async function disablePush(): Promise<PushResult> {
  try {
    const reg = await navigator.serviceWorker.getRegistration("/");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      await supabase?.rpc("delete_push_subscription", { p_endpoint: endpoint });
    }
    try { localStorage.removeItem(EP_KEY); } catch { /* storage unavailable */ }
    return { ok: true };
  } catch {
    return { ok: false, error: "Couldn’t turn off notifications. Try again in a moment." };
  }
}
