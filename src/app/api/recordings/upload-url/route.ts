export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin, isSupabaseConfigured, ensureRecordingsBucket, RECORDINGS_BUCKET } from "@/lib/supabase";

// POST /api/recordings/upload-url — issue a SIGNED UPLOAD URL so the browser
// can upload the video DIRECTLY to Supabase Storage. This bypasses Vercel's
// 4.5MB serverless body limit entirely (recorded webms are 5-50MB).
// Flow: client PUTs the blob to signedUrl, then POSTs /api/recordings with
// the returned publicUrl to create the DB row + 24h lock.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (!isSupabaseConfigured() || !supabaseAdmin) {
    return NextResponse.json({ error: "Video storage not configured.", code: "NO_STORAGE" }, { status: 503 });
  }
  await ensureRecordingsBucket();

  const parsed=z.object({ext:z.enum(["webm","mp4"]).default("webm")}).safeParse(await req.json().catch(()=>({})));
  if(!parsed.success)return NextResponse.json({error:"Unsupported recording format."},{status:400});
  if(!rateLimit("recording-upload:"+user.id,12,60*60*1000))
    return NextResponse.json({error:"Too many upload requests. Try again later.",code:"RATE_LIMIT"},{status:429});
  const ext=parsed.data.ext;

  const path = `videos/${user.id}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  const signed = await supabaseAdmin.storage.from(RECORDINGS_BUCKET).createSignedUploadUrl(path);
  if (signed.error || !signed.data?.signedUrl) {
    console.error("[upload-url]", signed.error); return NextResponse.json({ error: "Could not start upload — try again." }, { status: 500 });
  }

  return NextResponse.json({
    signedUrl: signed.data.signedUrl,
    path: signed.data.path,
  });
}
