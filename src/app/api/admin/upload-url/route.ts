export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  PRODUCTS_BUCKET, ASSETS_BUCKET,
  ensureProductsBucket, ensureAssetsBucket,
  createSignedUpload, publicAssetUrl,
} from "@/lib/supabase";

const IMAGE_EXT = new Set(["png", "jpg", "jpeg", "webp", "gif", "avif"]);
const FILE_EXT = new Set(["pdf", "zip", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "png", "jpg", "jpeg", "webp"]);

function safeName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/-+/g, "-").slice(-60);
}

// POST /api/admin/upload-url { kind: "image" | "delivery", fileName }
// Returns a one-time signed upload URL — the browser PUTs the file directly to
// Supabase, bypassing serverless body limits.
export async function POST(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session?.user?.email || !(role === "admin" || role === "super_admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const kind = body?.kind === "delivery" ? "delivery" : "image";
  const fileName = safeName(String(body?.fileName || "file"));
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  if (kind === "image" && !IMAGE_EXT.has(ext)) {
    return NextResponse.json({ error: "Images must be png, jpg, webp, gif or avif" }, { status: 400 });
  }
  if (kind === "delivery" && !FILE_EXT.has(ext)) {
    return NextResponse.json({ error: "Allowed: pdf, zip, doc(x), ppt(x), xls(x), images" }, { status: 400 });
  }

  const path = kind === "image"
    ? `store/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    : `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  if (kind === "image") await ensureAssetsBucket();
  else await ensureProductsBucket();

  const signed = await createSignedUpload(kind === "image" ? ASSETS_BUCKET : PRODUCTS_BUCKET, path);
  if (!signed) return NextResponse.json({ error: "Storage unavailable — try again" }, { status: 502 });

  return NextResponse.json({
    uploadUrl: signed.uploadUrl,
    path,
    ...(kind === "image" ? { publicUrl: publicAssetUrl(path) } : {}),
  });
}