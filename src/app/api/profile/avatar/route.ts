export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin, isSupabaseConfigured, ensureAvatarsBucket, AVATARS_BUCKET } from "@/lib/supabase";

// POST /api/profile/avatar — multipart {file} -> Supabase Storage -> sets User.image.
// Falls back to 503 when storage isn't configured (UI then offers URL paste).
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (!isSupabaseConfigured() || !supabaseAdmin) {
    return NextResponse.json({ error: "Avatar upload not configured — paste an image URL instead.", code: "NO_STORAGE" }, { status: 503 });
  }
  await ensureAvatarsBucket();

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "file required" }, { status: 400 });
  if (file.size > 2 * 1024 * 1024) return NextResponse.json({ error: "Max 2MB" }, { status: 400 });
  const ext = (file.name.split(".").pop() || "png").toLowerCase();
  if (!["png","jpg","jpeg","webp","gif"].includes(ext)) return NextResponse.json({ error: "png/jpg/webp only" }, { status: 400 });

  const key = `${user.id}-${Date.now()}.${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const { error } = await supabaseAdmin.storage.from(AVATARS_BUCKET).upload(key, buf, {
    contentType: file.type || "image/png",
    upsert: false,
  });
  if (error) {
    console.error("[avatar upload]", error);
    // Surface the real storage reason (safe — never contains keys)
    return NextResponse.json({ error: "Upload failed — try again." }, { status: 500 });
  }

  const { data } = supabaseAdmin.storage.from(AVATARS_BUCKET).getPublicUrl(key);
  const url = data?.publicUrl || null;
  if (!url) return NextResponse.json({ error: "Upload failed" }, { status: 500 });

  await prisma.user.update({ where: { id: user.id }, data: { image: url } });
  return NextResponse.json({ ok: true, image: url });
}
