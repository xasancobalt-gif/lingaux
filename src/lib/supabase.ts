import { createClient } from "@supabase/supabase-js";

// ============================================================================
// Server-only Supabase clients. Deliberately NO NEXT_PUBLIC_ prefix: nothing
// in the browser needs Supabase — all storage goes through API routes using
// the service client. This keeps the URL and keys out of the client bundle
// entirely (and silences Vercel's "public prefix exposes values" warning).
// Env (Vercel, server-only):
//   SUPABASE_URL              — Project URL from Supabase → Settings → API
//   SUPABASE_SERVICE_ROLE_KEY — service_role secret (NEVER expose client-side)
// ============================================================================

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseService = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

// Service client — privileged ops (recordings/avatars upload, public URLs)
export const supabaseAdmin = supabaseUrl && supabaseService
  ? createClient(supabaseUrl, supabaseService)
  : null;

// Helper: bucket for recordings + avatars. Must exist in Supabase Storage (public).
export const RECORDINGS_BUCKET = "recordings";

export function isSupabaseConfigured() {
  return !!supabaseAdmin && !!supabaseUrl;
}
