export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildCoachingReveal } from "@/lib/coaching-reveal";

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { email: session.user.email.toLowerCase() },
    select: { id: true, track: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const latest = await prisma.recording.findFirst({
    where: { userId: user.id },
    orderBy: { recordedAt: "desc" },
    include: { review: true },
  });

  if (!latest) {
    return NextResponse.json({
      ready: false,
      stage: "no_recording",
      track: user.track || "career",
      message: "Record your first 90-second diagnostic to create a baseline.",
    });
  }

  const now = new Date();
  const locked = latest.reviewUnlockAt > now;
  const hoursLeft = locked ? Math.max(1, Math.ceil((latest.reviewUnlockAt.getTime() - now.getTime()) / 3600000)) : 0;

  if (locked) {
    return NextResponse.json({
      ready: false,
      stage: latest.review ? "analysis_locked" : "analysis_pending",
      track: user.track || "career",
      analysisComplete: !!latest.review,
      hoursLeft,
      recording: { id: latest.id, topic: latest.topic, recordedAt: latest.recordedAt },
      message: latest.review
        ? `Your Triple Scan is complete. The full coaching reveal unlocks in about ${hoursLeft}h.`
        : `Your baseline is saved. The full coaching reveal unlocks in about ${hoursLeft}h.`,
    });
  }

  if (!latest.review) {
    return NextResponse.json({
      ready: false,
      stage: "analysis_missing",
      track: user.track || "career",
      recording: { id: latest.id, topic: latest.topic, recordedAt: latest.recordedAt },
      message: "Your recording is available, but Triple Scan has not completed yet.",
    });
  }

  const reveal = buildCoachingReveal(latest.review);
  return NextResponse.json({
    ready: true,
    stage: "revealed",
    track: user.track || "career",
    recording: { id: latest.id, topic: latest.topic, recordedAt: latest.recordedAt },
    reveal,
  });
}
