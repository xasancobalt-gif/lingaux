export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mockTripleScan, realTripleScan } from "@/lib/ai";
import { isGeminiConfigured } from "@/lib/gemini";
import { signedRecordingUrl } from "@/lib/supabase";
import { z } from "zod";
const schema = z.object({
  recordingId: z.string().cuid(),
  // Optional: if client did Whisper locally, send transcript to avoid re-transcribe
  transcript: z.string().optional(),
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

  // Free plan: one AI Triple Scan per UTC day. Recording practice itself stays free.
  if (user.plan === "free") {
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const nextDay = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const scansToday = await prisma.review.count({
      where: {
        recording: {
          userId: user.id,
          recordedAt: { gte: dayStart, lt: nextDay },
        },
      },
    });
    if (scansToday >= 1) {
      return NextResponse.json(
        { error: "Free plan includes 1 Triple Scan per day. Upgrade to Pro for unlimited scans.", code: "PAYWALL" },
        { status: 403 }
      );
    }
  }

  // Run scan — real AI (Gemini free tier first, then OpenAI), mock as last resort.
  // No live transcript? With Gemini + a stored video, transcribe server-side first
  // (Files API — handles large videos) so Firefox users get real reviews too.
  let transcriptForScan = transcriptOverride || undefined;
  if (!transcriptForScan && recording.videoUrl && isGeminiConfigured()) {
    try {
      const privateMediaUrl = await signedRecordingUrl(recording.videoUrl, 900);
      if (!privateMediaUrl) throw new Error("Recording media unavailable");
      const media2 = await fetch(privateMediaUrl, { cache: "no-store" });
      if (media2.ok) {
        const buf2 = Buffer.from(await media2.arrayBuffer());
        const mime = media2.headers.get("content-type") || "video/webm";
        const { geminiUploadFile, geminiTranscribeFile } = await import("@/lib/gemini");
        const uri = await geminiUploadFile(buf2, mime, "lingaux-review");
        if (uri) transcriptForScan = (await geminiTranscribeFile(uri, mime)) || undefined;
      }
    } catch (e: any) { console.error("[review gemini transcribe]", e?.message || e); }
  }
  const scan = transcriptForScan
    ? await realTripleScan(recording.topic, recording.duration, { transcriptOverride: transcriptForScan, deep: user.plan === "pro" })
    : (process.env.OPENAI_API_KEY ? await realTripleScan(recording.topic, recording.duration) : mockTripleScan(recording.topic, recording.duration));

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
