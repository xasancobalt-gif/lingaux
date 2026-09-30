export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({ recordingId: z.string().cuid() });

// Transcription AI is intentionally NOT exposed as an unlimited standalone
// operation. Server-side transcription runs inside /api/review after the
// monthly Triple Scan quota has been checked. This endpoint only returns a
// transcript already stored for the signed-in user's recording.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "recordingId required" }, { status: 400 });

  const user = await prisma.user.findUnique({
    where: { email: session.user.email.toLowerCase() },
    select: { id: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const recording = await prisma.recording.findUnique({
    where: { id: parsed.data.recordingId },
    select: { userId: true, transcript: true },
  });
  if (!recording) return NextResponse.json({ error: "Recording not found" }, { status: 404 });
  if (recording.userId !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (!recording.transcript) {
    return NextResponse.json({
      error: "No transcript yet. Server transcription runs as part of an available Triple Scan.",
      code: "SCAN_REQUIRED",
    }, { status: 409 });
  }
  return NextResponse.json({ transcript: recording.transcript, cached: true });
}
