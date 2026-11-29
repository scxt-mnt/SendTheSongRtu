import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** False until both env vars are set. The UI shows a friendly message instead of crashing. */
export const isConfigured = Boolean(url && anonKey);

// Only the public anon key lives in the frontend. Never put the service-role key here.
export const supabase = isConfigured
  ? createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
