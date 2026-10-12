export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { realTripleScan } from "@/lib/ai";
import { isGeminiConfigured } from "@/lib/gemini";
import { signedRecordingUrl } from "@/lib/supabase";
import { z } from "zod";
import { entitlementsFor, effectiveAccessTier } from "@/lib/plans";
import { reserveReview, releaseReview, finishReview } from "@/lib/review-reservation";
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

  const body = await req.json().catch(() => ({}));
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

  const tier = effectiveAccessTier(user.plan, user.planExpiresAt, user.lifetimeAccess);
  const entitlements = entitlementsFor(tier);
  if (entitlements.historyDays !== null) {
    const oldest = new Date(Date.now() - entitlements.historyDays * 24 * 60 * 60 * 1000);
    if (recording.recordedAt < oldest) {
      return NextResponse.json({
        error: "This recording is outside your plan's accessible review history.",
        code: "HISTORY_LIMIT",
      }, { status: 403 });
    }
  }
  let reservation;
  try {
    reservation = await reserveReview(user.id, recording.id, entitlements.tripleScansPerMonth);
  } catch (e) {
    console.error("[review] reservation failed", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ error: "The diagnostic service is busy. Please try again.", code: "SCAN_UNAVAILABLE" }, { status: 503 });
  }
  if (reservation.kind === "not_found") {
    return NextResponse.json({ error: "Recording not found." }, { status: 404 });
  }
  if (reservation.kind === "in_progress") {
    return NextResponse.json({
      error: "Your diagnostic is already in progress. Please wait before trying again.",
      code: "SCAN_IN_PROGRESS",
      retryAfterSeconds: 30,
    }, { status: 409, headers: { "Retry-After": "30" } });
  }
  if (reservation.kind === "already_complete") {
    return NextResponse.json({ error: "Your diagnostic is complete. Refresh to view it.", code: "SCAN_COMPLETE" }, { status: 409 });
  }
  if (reservation.kind === "quota") {
    return NextResponse.json({
      error: `${tier.replace("_", " ")} includes ${entitlements.tripleScansPerMonth} Triple Scans/month. Upgrade for more scans.`,
      code: "PAYWALL", tier, limit: entitlements.tripleScansPerMonth, used: reservation.used,
    }, { status: 403 });
  }
  const startedAt = reservation.startedAt;
  let finished = false;
  try {
    // Use a real transcript, either from the client speech recognizer or
    // transcribed from the private video by the configured provider.
    let transcriptForScan = transcriptOverride?.trim() || undefined;
    if (!transcriptForScan && recording.videoUrl) {
      try {
        const privateMediaUrl = await signedRecordingUrl(recording.videoUrl, 900);
        if (!privateMediaUrl) throw new Error("Recording media unavailable");
        const media = await fetch(privateMediaUrl, { cache: "no-store", signal: AbortSignal.timeout(65000) });
        if (!media.ok) throw new Error("Recording fetch failed");
        const length = Number(media.headers.get("content-length") || "0");
        if (length > 50 * 1024 * 1024) throw new Error("Recording exceeds size limit");
        const buffer = Buffer.from(await media.arrayBuffer());
        if (buffer.length > 50 * 1024 * 1024) throw new Error("Recording exceeds size limit");
        const mime = (media.headers.get("content-type") || "video/webm").split(";")[0];
        if (!["video/webm", "video/mp4"].includes(mime)) throw new Error("Unsupported media type");
        if (isGeminiConfigured()) {
          const { geminiUploadFile, geminiTranscribeFile } = await import("@/lib/gemini");
          const uri = await geminiUploadFile(buffer, mime, "lingaux-review");
          if (uri) transcriptForScan = (await geminiTranscribeFile(uri, mime)) || undefined;
        } else if (process.env.OPENAI_API_KEY) {
          const { transcribeWithWhisper } = await import("@/lib/ai");
          const file = new File([new Uint8Array(buffer)], "recording.webm", { type: mime });
          transcriptForScan = (await transcribeWithWhisper(file)) || undefined;
        }
      } catch (e) {
        console.error("[review] transcription failed", e instanceof Error ? e.name : "unknown");
      }
    }
    if (!transcriptForScan || transcriptForScan.trim().length < 8) {
      return NextResponse.json({
        error: "We could not transcribe this recording. Try again later or provide a transcript.",
        code: "TRANSCRIPT_UNAVAILABLE",
      }, { status: 503 });
    }
    let scan;
    try {
      scan = await realTripleScan(recording.topic, recording.duration, {
        transcriptOverride: transcriptForScan, deep: entitlements.deepAI,
      });
    } catch {
      return NextResponse.json({
        error: "AI analysis is temporarily unavailable. No scan credit has been used.",
        code: "AI_UNAVAILABLE",
      }, { status: 503 });
    }
    const review = await finishReview(user.id, recording.id, startedAt, scan);
    if (!review) {
      return NextResponse.json({
        error: "This diagnostic was replaced by a newer request. Please refresh.",
        code: "SCAN_REPLACED",
      }, { status: 409 });
    }
    finished = true;
    return NextResponse.json(
      locked
        ? { analysisComplete: true, locked: true, hoursLeft }
        : { review, transcript: scan.transcript, analysisComplete: true, locked: false },
      { status: 201 }
    );
  } catch (e) {
    console.error("[review] persistence failed", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ error: "Diagnostic could not be saved. Please retry.", code: "SCAN_UNAVAILABLE" }, { status: 503 });
  } finally {
    if (!finished) {
      try { await releaseReview(recording.id, startedAt); }
      catch (e) { console.error("[review] cleanup failed", e instanceof Error ? e.name : "unknown"); }
    }
  }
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

  const historyDays = entitlementsFor(effectiveAccessTier(user.plan, user.planExpiresAt, user.lifetimeAccess)).historyDays;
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
