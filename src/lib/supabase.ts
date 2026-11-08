import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseService = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export const supabaseAdmin = supabaseUrl && supabaseService
  ? createClient(supabaseUrl, supabaseService)
  : null;

export const RECORDINGS_BUCKET = "recordings";
export const AVATARS_BUCKET = "avatars";

export function isSupabaseConfigured() {
  return !!supabaseAdmin && !!supabaseUrl;
}

let bucketReady = false;
let avatarBucketReady = false;
export async function ensureRecordingsBucket(): Promise<void> {
  if (bucketReady || !supabaseAdmin) return;
  try {
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (error) {
      console.error("[storage] listBuckets:", error.message);
      return;
    }

    const existing = (buckets || []).find((b: any) => b.name === RECORDINGS_BUCKET);
    // Enforce these restrictions at the storage server itself. A signed
    // upload URL alone does not bound media size (and can live for hours).
    const bucketSettings={public:false,fileSizeLimit:50*1024*1024,allowedMimeTypes:["video/webm","video/mp4"]};
    if(!existing){
      const created=await supabaseAdmin.storage.createBucket(RECORDINGS_BUCKET,bucketSettings);
      if(created.error){console.error("[storage] bucket creation failed",created.error.message);return;}
    } else {
      const b=existing as {public?:boolean;file_size_limit?:number|null;allowed_mime_types?:string[]|null};
      const allow=b.allowed_mime_types||[];
      const needsUpdate=!!b.public || b.file_size_limit!==bucketSettings.fileSizeLimit ||
        allow.length!==2 || !bucketSettings.allowedMimeTypes.every(type=>allow.includes(type));
      if(needsUpdate){
        const updated=await supabaseAdmin.storage.updateBucket(RECORDINGS_BUCKET,bucketSettings);
        if(updated.error){console.error("[storage] recording restrictions update failed",updated.error.message);return;}
      }
    }
    bucketReady = true;
  } catch (e: any) {
    console.error("[storage] ensure bucket:", e?.message || e);
  }
}

export function normalizeRecordingPath(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!/^https?:\/\//i.test(stored)) return stored.replace(/^\/+/, "");

  try {
    const u = new URL(stored);
    const base = new URL(supabaseUrl);
    if (u.origin !== base.origin) return null;
    const markers = [
      `/storage/v1/object/public/${RECORDINGS_BUCKET}/`,
      `/storage/v1/object/sign/${RECORDINGS_BUCKET}/`,
    ];
    for (const marker of markers) {
      const idx = u.pathname.indexOf(marker);
      if (idx >= 0) return decodeURIComponent(u.pathname.slice(idx + marker.length));
    }
  } catch {}
  return null;
}

export async function signedRecordingUrl(stored: string | null | undefined, expiresIn = 3600): Promise<string | null> {
  if (!supabaseAdmin) return null;
  const path = normalizeRecordingPath(stored);
  if (!path) return null;
  const { data, error } = await supabaseAdmin.storage.from(RECORDINGS_BUCKET).createSignedUrl(path, expiresIn);
  if (error || !data?.signedUrl) {
    console.error("[storage] signed read url:", error?.message || "unknown error");
    return null;
  }
  return data.signedUrl;
}

// ===== Marketplace product files (private bucket, signed download delivery) =====
export const PRODUCTS_BUCKET = "products";
let productsBucketReady = false;

export async function ensureProductsBucket(): Promise<void> {
  if (productsBucketReady || !supabaseAdmin) return;
  try {
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (error) { console.error("[storage] listBuckets:", error.message); return; }
    if (!(buckets || []).some((b: any) => b.name === PRODUCTS_BUCKET)) {
      const created = await supabaseAdmin.storage.createBucket(PRODUCTS_BUCKET, { public: false });
      if (created.error) { console.error("[storage] create products bucket:", created.error.message); return; }
      console.log("[storage] created products bucket (private)");
    }
    productsBucketReady = true;
  } catch (e: any) { console.error("[storage] ensure products bucket:", e?.message || e); }
}

// Upload a product's downloadable file (admin) — returns the storage path.
export async function uploadProductFile(buf: Buffer, path: string, contentType: string): Promise<string | null> {
  if (!supabaseAdmin) return null;
  await ensureProductsBucket();
  const { error } = await supabaseAdmin.storage.from(PRODUCTS_BUCKET).upload(path, buf, { contentType, upsert: true });
  if (error) { console.error("[storage] product upload:", error.message); return null; }
  return path;
}

// Signed download URL — granted ONLY after entitlement verification in the API.
export async function signedProductDownload(path: string, expiresIn = 1800): Promise<string | null> {
  if (!supabaseAdmin) return null;
  const { data, error } = await supabaseAdmin.storage.from(PRODUCTS_BUCKET).createSignedUrl(path, expiresIn);
  if (error || !data?.signedUrl) {
    console.error("[storage] product signed url:", error?.message || "unknown error");
    return null;
  }
  return data.signedUrl;
}

// ===== Admin store uploads (browser → Supabase directly via signed upload URL) =====
// Public catalog imagery.
export const ASSETS_BUCKET = "assets";
let assetsBucketReady = false;

export async function ensureAssetsBucket(): Promise<void> {
  if (assetsBucketReady || !supabaseAdmin) return;
  try {
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (error) { console.error("[storage] listBuckets:", error.message); return; }
    const existing = (buckets || []).find((b: any) => b.name === ASSETS_BUCKET);
    if (!existing) {
      const created = await supabaseAdmin.storage.createBucket(ASSETS_BUCKET, { public: true });
      if (created.error) { console.error("[storage] create assets bucket:", created.error.message); return; }
      console.log("[storage] created assets bucket (public)");
    } else if (!(existing as any).public) {
      await (supabaseAdmin.storage as any).updateBucket(ASSETS_BUCKET, { public: true }).catch(() => {});
    }
    assetsBucketReady = true;
  } catch (e: any) { console.error("[storage] ensure assets bucket:", e?.message || e); }
}

// One-time signed upload URL — the browser PUTs the file straight to Supabase,
// bypassing serverless body limits entirely.
export async function createSignedUpload(bucket: string, path: string): Promise<{ token: string; uploadUrl: string } | null> {
  if (!supabaseAdmin) return null;
  const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[storage] signed upload url:", error?.message || "unknown error");
    return null;
  }
  const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  return { token: (data as any).token, uploadUrl: `${base}/storage/v1/object/upload/sign/${bucket}/${path}?token=${(data as any).token}` };
}

export function publicAssetUrl(path: string): string {
  const base = process.env.SUPABASE_URL || "";
  return `${base}/storage/v1/object/public/${ASSETS_BUCKET}/${path}`;
}


export async function ensureAvatarsBucket(): Promise<void> {
  if (avatarBucketReady || !supabaseAdmin) return;
  try {
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (error) {
      console.error("[storage] listBuckets avatars:", error.message);
      return;
    }
    const existing = (buckets || []).find((b: any) => b.name === AVATARS_BUCKET);
    if (!existing) {
      const created = await supabaseAdmin.storage.createBucket(AVATARS_BUCKET, { public: true });
      if (created.error) {
        console.error("[storage] create avatars bucket:", created.error.message);
        return;
      }
    } else if (!(existing as any).public) {
      const updated = await (supabaseAdmin.storage as any).updateBucket(AVATARS_BUCKET, { public: true });
      if (updated?.error) {
        console.error("[storage] make avatars public:", updated.error.message);
        return;
      }
    }
    avatarBucketReady = true;
  } catch (e: any) {
    console.error("[storage] ensure avatars:", e?.message || e);
  }
}
