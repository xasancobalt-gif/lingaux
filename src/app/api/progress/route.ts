export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { compareReviewedRecordings } from "@/lib/progress-engine";

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email.toLowerCase() },
    select: { id: true },
  });

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const now = new Date();

  const [reviewed, latestReviewed] = await Promise.all([
    prisma.recording.findMany({
      where: {
        userId: user.id,
        review: { isNot: null },
        reviewUnlockAt: { lte: now },
      },
      orderBy: { recordedAt: "desc" },
      take: 12,
      include: { review: true },
    }),
    prisma.recording.findFirst({
      where: {
        userId: user.id,
        review: { isNot: null },
      },
      orderBy: { recordedAt: "desc" },
      include: { review: true },
    }),
  ]);

  const pendingLatest = latestReviewed && latestReviewed.reviewUnlockAt > now;
  const hoursLeft = pendingLatest
    ? Math.max(1, Math.ceil((latestReviewed.reviewUnlockAt.getTime() - now.getTime()) / 3600000))
    : 0;

  if (reviewed.length < 2) {
    if (pendingLatest && reviewed.length >= 1) {
      return NextResponse.json({
        ready: false,
        stage: "reassessment_pending_unlock",
        pendingComparison: true,
        hoursLeft,
        reviewedCount: reviewed.length,
        needed: 0,
        message: `Your reassessment is captured. Progress Proof can compare it after the review unlocks in about ${hoursLeft}h.`,
      });
    }

    return NextResponse.json({
      ready: false,
      stage: reviewed.length === 0 ? "needs_baseline" : "needs_reassessment",
      pendingComparison: false,
      reviewedCount: reviewed.length,
      needed: Math.max(0, 2 - reviewed.length),
      message: reviewed.length === 0
        ? "Complete your first Triple Scan to create a baseline."
        : "Complete one more reviewed recording to unlock before-vs-after proof.",
    });
  }

  // Prefer the nearest earlier reviewed recording. This makes the result a true
  // reassessment delta rather than comparing against a very old historical take.
  const reassessment = reviewed[0];
  const baseline = reviewed[1];
  const comparison = compareReviewedRecordings(baseline, reassessment);

  if (!comparison) {
    return NextResponse.json({
      ready: false,
      stage: "incomplete_signals",
      pendingComparison: false,
      reviewedCount: reviewed.length,
      message: "Two reviews exist, but their scan signals are incomplete. Run another Triple Scan.",
    });
  }

  return NextResponse.json({
    ready: true,
    stage: "proof_ready",
    comparison,
    reviewedCount: reviewed.length,
  });
}
