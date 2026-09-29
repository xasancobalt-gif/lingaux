export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import OpenAI from "openai";
// POST /api/transcribe — JSON: { url, topic }. The server fetches the media
// from Supabase (server-to-server — no Vercel body limit) and sends it to
// Whisper. If OPENAI_API_KEY missing, returns a demo-preview transcript.
const MAX_BYTES = 25 * 1024 * 1024; // 25MB Whisper limit

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    const url = (body.url as string) || "";
    const topic = (body.topic as string) || "general";
    if (!url || !/^https:\/\//.test(url)) return NextResponse.json({ error: "url required (https)" }, { status: 400 });

    if (!process.env.OPENAI_API_KEY) {
      // FREE path: Gemini Files API — handles large videos (server-to-server)
      const { isGeminiConfigured, geminiUploadFile, geminiTranscribeFile } = await import("@/lib/gemini");
      if (isGeminiConfigured()) {
        const media2 = await fetch(url, { cache: "no-store" });
        if (!media2.ok) return NextResponse.json({ error: `Could not fetch media (${media2.status})` }, { status: 502 });
        const buf2 = Buffer.from(await media2.arrayBuffer());
        const mime = media2.headers.get("content-type") || "video/webm";
        const uri = await geminiUploadFile(buf2, mime, "lingaux-recording");
        if (!uri) return NextResponse.json({ error: "Transcription service unavailable — try again." }, { status: 502 });
        const text = await geminiTranscribeFile(uri, mime);
        if (text) return NextResponse.json({ transcript: text, mock: false, provider: "gemini" });
        return NextResponse.json({ error: "Transcription failed — try again." }, { status: 502 });
      }
      const mock = `So today I want to talk about ${topic.toLowerCase()} and um like it's really important because ... [demo preview - AI transcription unavailable] The first point is confidence. When I pitched to my manager, I froze. That's when I learned structure matters.`;
      return NextResponse.json({ transcript: mock, mock: true });
    }

    // Fetch the media server-side from Supabase
    const media = await fetch(url, { cache: "no-store" });
    if (!media.ok) return NextResponse.json({ error: `Could not fetch media (${media.status})` }, { status: 502 });
    const buf = Buffer.from(await media.arrayBuffer());
    if (buf.length > MAX_BYTES) return NextResponse.json({ error: "File too large - max 25MB for Whisper" }, { status: 413 });

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const file = new File([buf], "recording.webm", { type: media.headers.get("content-type") || "video/webm" });
    const transcription = await openai.audio.transcriptions.create({
      file: file as any,
      model: "whisper-1",
      language: "en",
      response_format: "json",
    });

    return NextResponse.json({ transcript: transcription.text, mock: false });
  } catch (e: any) {
    console.error("[transcribe]", e);
    return NextResponse.json({ error: "Transcription failed — try again." }, { status: 500 });
  }
}
