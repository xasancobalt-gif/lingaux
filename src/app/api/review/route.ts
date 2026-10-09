export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { realTripleScan } from "@/lib/ai";
import { isGeminiConfigured } from "@/lib/gemini";
import { signedRecordingUrl } from "@/lib/supabase";
import { z } from "zod";
import { entitlementsFor, normalizeAccessTier } from "@/lib/plans";
const schema = z.object({
  recordingId: z.string().cuid(),
  // Optional: if client did Whisper locally, send transcript to avoid re-transcribe
  transcript: z.string().max(20000).optional(),
});

// POST /api/review — trigger Triple-Scan (respects 24h lock unless ?force=1 for demo)
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid", issues: parsed.error.issues }, { status: 400 });

  const { recordingId, transcript: transcriptOverride } = parsed.data;

  const recording = await prisma.recording.findUnique({ where: { id: recordingId }, include: { review: true } });
  if (!recording) return NextResponse.json({ error: "Recording not found" }, { status: 404 });
  if (recording.userId !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  const locked = recording.reviewUnlockAt > now;
  const hoursLeft = locked ? Math.ceil((recording.reviewUnlockAt.getTime() - now.getTime()) / 3600000) : 0;

  if (recording.review) {
    return NextResponse.json(
      locked
        ? { analysisComplete: true, locked: true, hoursLeft, cached: true }
        : { review: recording.review, analysisComplete: true, locked: false, hoursLeft: 0, cached: true }
    );
  }

  const tier = normalizeAccessTier(user.plan);
  const entitlements = entitlementsFor(tier);
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const scansThisMonth = await prisma.review.count({
    where: {
      createdAt: { gte: monthStart, lt: nextMonth },
      recording: { userId: user.id },
    },
  });
  if (scansThisMonth >= entitlements.tripleScansPerMonth) {
    return NextResponse.json(
      {
        error: `${tier.replace("_", " ")} includes ${entitlements.tripleScansPerMonth} Triple Scans/month. Upgrade for more scans.`,
        code: "PAYWALL",
        tier,
        limit: entitlements.tripleScansPerMonth,
        used: scansThisMonth,
      },
      { status: 403 }
    );
  }

  // Run scan — real AI (Gemini free tier first, then OpenAI), mock as last resort.
  // No live transcript? With Gemini + a stored video, transcribe server-side first
  // (Files API — handles large videos) so Firefox users get real reviews too.
  let transcriptForScan = transcriptOverride || undefined;
  if (!transcriptForScan && recording.videoUrl) {
    try {
      const privateMediaUrl = await signedRecordingUrl(recording.videoUrl, 900);
      if (!privateMediaUrl) throw new Error("Recording media unavailable");
      const media2 = await fetch(privateMediaUrl, { cache: "no-store" });
      if (media2.ok) {
        const buf2 = Buffer.from(await media2.arrayBuffer());
        const mime = media2.headers.get("content-type") || "video/webm";

        if (isGeminiConfigured()) {
          const { geminiUploadFile, geminiTranscribeFile } = await import("@/lib/gemini");
          const uri = await geminiUploadFile(buf2, mime, "lingaux-review");
          if (uri) transcriptForScan = (await geminiTranscribeFile(uri, mime)) || undefined;
        } else if (process.env.OPENAI_API_KEY) {
          const { transcribeWithWhisper } = await import("@/lib/ai");
          const file = new File([buf2], "recording.webm", { type: mime });
          transcriptForScan = (await transcribeWithWhisper(file)) || undefined;
        }
      }
    } catch (e: any) {
      console.error("[review transcribe]", e?.message || e);
    }
  }
  // Never persist a simulated assessment as if it came from a user's recording.
  // No real transcript means there is no evidence for language scoring.
  if(!transcriptForScan || transcriptForScan.trim().length < 8){
    return NextResponse.json({error:"We could not transcribe this recording. Please retry later or provide a transcript.",code:"TRANSCRIPT_UNAVAILABLE"},{status:503});
  }
  let scan;
  try{
    scan=await realTripleScan(recording.topic,recording.duration,{transcriptOverride:transcriptForScan,deep:entitlements.deepAI});
  }catch{
    return NextResponse.json({error:"AI analysis is temporarily unavailable. No scan credit has been used.",code:"AI_UNAVAILABLE"},{status:503});
  }

  // Persist transcript to recording if missing
  if (!recording.transcript) {
    await prisma.recording.update({ where: { id: recording.id }, data: { transcript: scan.transcript, status: "reviewed" } });
  }

  const review = await prisma.review.create({
    data: {
      recordingId: recording.id,
      audioScore: scan.audioScore,
      videoScore: scan.videoScore,
      transcriptScore: scan.transcriptScore,
      overallScore: scan.overall,
      fillerCount: scan.fillerCount,
      fillerDetails: JSON.stringify(scan.fillerDetails),
      paceWpm: scan.paceWpm,
      pauseCount: scan.pauseCount,
      eyeContactPct: scan.eyeContactPct,
      gestureScore: scan.videoScore,
      postureScore: scan.videoScore,
      structureIssue: JSON.stringify(scan.structureIssue),
      vocabIssues: JSON.stringify(scan.vocabIssues),
      strongPoints: JSON.stringify(scan.strongPoints),
      weaknesses: JSON.stringify(scan.weaknesses),
      aiFeedback: scan.aiFeedback,
    },
  });

  // XP reward: +40 for completing review
  await prisma.user.update({ where: { id: user.id }, data: { xp: { increment: 40 }, streak: { increment: 0 } } });

  return NextResponse.json(
    locked
      ? { analysisComplete: true, locked: true, hoursLeft }
      : { review, transcript: scan.transcript, analysisComplete: true, locked: false },
    { status: 201 }
  );
}

// GET /api/review?recordingId=...
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recordingId = new URL(req.url).searchParams.get("recordingId");
  if (!recordingId) return NextResponse.json({ error: "recordingId required" }, { status: 400 });

  const recording = await prisma.recording.findUnique({ where: { id: recordingId }, include: { review: true } });
  if (!recording) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } });
  if (recording.userId !== user?.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const historyDays = entitlementsFor(user.plan).historyDays;
  if (historyDays !== null) {
    const cutoff = new Date(Date.now() - historyDays * 24 * 60 * 60 * 1000);
    if (recording.recordedAt < cutoff) {
      return NextResponse.json({
        error: `Your current plan includes ${historyDays} days of review history. Upgrade to access older reviews.`,
        code: "HISTORY_LIMIT",
        historyDays,
      }, { status: 403 });
    }
  }

  const now = new Date();
  const locked = recording.reviewUnlockAt > now;
  const hoursLeft = locked ? Math.ceil((recording.reviewUnlockAt.getTime() - now.getTime()) / 3600000) : 0;
  const safeRecording = {
    id: recording.id,
    topic: recording.topic,
    duration: recording.duration,
    status: recording.status,
    recordedAt: recording.recordedAt,
    reviewUnlockAt: recording.reviewUnlockAt,
  };
  return NextResponse.json({
    recording: safeRecording,
    review: locked ? null : (recording.review || null),
    analysisComplete: !!recording.review,
    locked,
    hoursLeft,
  });
}
