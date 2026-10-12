export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signedRecordingUrl, supabaseAdmin, RECORDINGS_BUCKET } from "@/lib/supabase";
import { entitlementsFor, effectiveAccessTier } from "@/lib/plans";
import { z } from "zod";
const createSchema = z.object({
  topic: z.string().min(3).max(300),
  duration: z.number().min(5).max(600), // 5s - 10m
  videoPath: z.string().min(1).max(400),
  videoUrl: z.literal("").optional(), // disable untrusted legacy remote URLs
  audioUrl: z.literal("").optional(),
});

// GET /api/recordings — list my recordings
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const url = new URL(req.url);
  const requestedLimit = Number(url.searchParams.get("limit") ?? "20");
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
    return NextResponse.json({ error: "limit must be a positive integer" }, { status: 400 });
  }
  const limit = Math.min(50, requestedLimit);

  const historyDays = entitlementsFor(effectiveAccessTier(user.plan, user.planExpiresAt, user.lifetimeAccess)).historyDays;
  const historyCutoff = historyDays === null ? null : new Date(Date.now() - historyDays * 24 * 60 * 60 * 1000);

  const recordings = await prisma.recording.findMany({
    where: { userId: user.id, ...(historyCutoff ? { recordedAt: { gte: historyCutoff } } : {}) },
    orderBy: { recordedAt: "desc" },
    take: limit,
    include: { review: true },
  });

  const now = new Date();
  const safeRecordings = await Promise.all(recordings.map(async (r) => ({
    ...r,
    videoUrl: await signedRecordingUrl(r.videoUrl),
    review: r.reviewUnlockAt > now ? null : r.review,
    analysisComplete: !!r.review,
    locked: r.reviewUnlockAt > now,
  })));

  return NextResponse.json({ recordings: safeRecordings });
}

// POST /api/recordings — create new 5-min recording (LINGAUX Step 1). Sets 24h lock.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized — please sign in" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid", issues: parsed.error.issues }, { status: 400 });

  const { topic, duration, videoPath, audioUrl } = parsed.data;
  // Prevent a user from attaching another user's private Supabase object to
  // their own recording and receiving a signed playback URL through GET.
  if (videoPath) {
    const ownedPrefix="videos/"+user.id+"/";
    if (!videoPath.startsWith(ownedPrefix) ||
        !/^videos\/[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+\.(webm|mp4)$/i.test(videoPath) ||
        videoPath.includes("..")) {
      return NextResponse.json({ error: "Invalid recording path.", code: "INVALID_PATH" }, { status: 400 });
    }
  }

  // An upload URL is not evidence of a completed upload. Validate that the
  // claimed file exists in this exact account's private folder before saving
  // the recording row or awarding the first-recording referral milestone.
  if (videoPath) {
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Video storage unavailable.", code: "NO_STORAGE" }, { status: 503 });
    }
    const folder = "videos/" + user.id;
    const filename = videoPath.slice(folder.length + 1);
    const listing = await supabaseAdmin.storage.from(RECORDINGS_BUCKET)
      .list(folder, { search: filename, limit: 25 });
    if (listing.error) {
      return NextResponse.json({ error: "Could not verify recording upload. Retry later.", code: "STORAGE_UNAVAILABLE" }, { status: 503 });
    }
    const uploaded = listing.data?.find(object => object.name === filename);
    if (!uploaded || !uploaded.id || !uploaded.metadata) {
      return NextResponse.json({ error: "Upload did not finish. Please upload again.", code: "FILE_NOT_FOUND" }, { status: 400 });
    }
    const size = Number(uploaded.metadata.size);
    if (!Number.isFinite(size) || size < 1 || size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: "Video file size is not allowed.", code: "INVALID_FILE" }, { status: 400 });
    }
  }
  const dailyStart = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recordedToday = await prisma.recording.count({
    where: { userId: user.id, recordedAt: { gte: dailyStart } },
  });
  if (recordedToday >= 25) {
    return NextResponse.json({ error: "Daily recording limit reached. Try again tomorrow.", code: "DAILY_LIMIT" }, { status: 429 });
  }

  const now = new Date();
  const unlockAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // LINGAUX 24h

  let rec;
  try {
    rec = await prisma.recording.create({
      data: {
        userId: user.id,
        topic,
        duration,
        videoUrl: videoPath,
        audioUrl: audioUrl || null,
        status: "locked",
        recordedAt: now,
        reviewUnlockAt: unlockAt,
      },
    });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "This uploaded video is already saved.", code: "DUPLICATE_RECORDING" }, { status: 409 });
    }
    console.error("[recordings] create failed", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ error: "Could not save the recording.", code: "SAVE_FAILED" }, { status: 503 });
  }

  try {
    const { awardReferralMilestone } = await import("@/lib/referral");
    await awardReferralMilestone(user.id, "first_recording");
  } catch {}
  return NextResponse.json({ recording: rec, unlockAt }, { status: 201 });
}
