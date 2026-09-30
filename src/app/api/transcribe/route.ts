export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signedRecordingUrl } from "@/lib/supabase";
import OpenAI from "openai";
import { z } from "zod";

const MAX_BYTES = 25 * 1024 * 1024;
const schema = z.object({
  recordingId: z.string().cuid(),
  topic: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const parsed = schema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "recordingId required" }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { email: session.user.email.toLowerCase() },
      select: { id: true },
    });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const recording = await prisma.recording.findUnique({
      where: { id: parsed.data.recordingId },
      select: { id: true, userId: true, videoUrl: true, topic: true },
    });
    if (!recording) return NextResponse.json({ error: "Recording not found" }, { status: 404 });
    if (recording.userId !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const mediaUrl = await signedRecordingUrl(recording.videoUrl, 900);
    if (!mediaUrl) return NextResponse.json({ error: "Recording media unavailable" }, { status: 404 });

    const media = await fetch(mediaUrl, { cache: "no-store" });
    if (!media.ok) return NextResponse.json({ error: `Could not fetch recording (${media.status})` }, { status: 502 });

    const buf = Buffer.from(await media.arrayBuffer());
    const mime = media.headers.get("content-type") || "video/webm";

    if (!process.env.OPENAI_API_KEY) {
      const { isGeminiConfigured, geminiUploadFile, geminiTranscribeFile } = await import("@/lib/gemini");
      if (isGeminiConfigured()) {
        const uri = await geminiUploadFile(buf, mime, "lingaux-recording");
        if (!uri) return NextResponse.json({ error: "Transcription service unavailable — try again." }, { status: 502 });
        const text = await geminiTranscribeFile(uri, mime);
        if (text) return NextResponse.json({ transcript: text, mock: false, provider: "gemini" });
      }
      return NextResponse.json({ error: "Transcription service is not configured." }, { status: 503 });
    }

    if (buf.length > MAX_BYTES) {
      return NextResponse.json({ error: "File too large - max 25MB for Whisper" }, { status: 413 });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const file = new File([buf], "recording.webm", { type: mime });
    const transcription = await openai.audio.transcriptions.create({
      file: file as any,
      model: "whisper-1",
      language: "en",
      response_format: "json",
    });

    return NextResponse.json({ transcript: transcription.text, mock: false, provider: "openai" });
  } catch (e: any) {
    console.error("[transcribe]", e);
    return NextResponse.json({ error: "Transcription failed — try again." }, { status: 500 });
  }
}
