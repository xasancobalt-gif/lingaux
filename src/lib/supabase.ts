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

// Public URL for a stored object (bucket must be public)
export function publicUrlFor(path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/${RECORDINGS_BUCKET}/${path}`;
}

// Helper: bucket for recordings + avatars. Must exist in Supabase Storage (public).
export const RECORDINGS_BUCKET = "recordings";

export function isSupabaseConfigured() {
  return !!supabaseAdmin && !!supabaseUrl;
}

// Self-healing: ensure the public `recordings` bucket exists (create if the
// dashboard bucket is missing/misnamed). Cached per instance after first check.
let bucketReady = false;
export async function ensureRecordingsBucket(): Promise<void> {
  if (bucketReady || !supabaseAdmin) return;
  try {
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (error) { console.error("[storage] listBuckets:", error.message); return; }
    if (!(buckets || []).some((b: any) => b.name === RECORDINGS_BUCKET)) {
      const created = await supabaseAdmin.storage.createBucket(RECORDINGS_BUCKET, { public: true });
      if (created.error) {
        console.error("[storage] createBucket failed:", created.error.message);
        return;
      }
      console.log("[storage] created missing recordings bucket (public)");
    }
    bucketReady = true;
  } catch (e: any) {
    console.error("[storage] ensure bucket:", e?.message || e);
  }
}
