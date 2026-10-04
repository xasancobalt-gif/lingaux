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

  const reviewed = await prisma.recording.findMany({
    where: {
      userId: user.id,
      review: { isNot: null },
      reviewUnlockAt: { lte: new Date() },
    },
    orderBy: { recordedAt: "desc" },
    take: 12,
    include: { review: true },
  });

  if (reviewed.length < 2) {
    return NextResponse.json({
      ready: false,
      reviewedCount: reviewed.length,
      needed: Math.max(0, 2 - reviewed.length),
      message: reviewed.length === 0
        ? "Complete your first Triple Scan to create a baseline."
        : "Complete one more reviewed recording to unlock before-vs-after proof.",
    });
  }

  const reassessment = reviewed[0];
  const reassessmentPriorityKey = reassessment.review ? undefined : undefined;

  // Prefer the nearest earlier reviewed recording. This makes the result a true
  // reassessment delta rather than comparing against a very old historical take.
  // Future versions can additionally tag recordings by training block/priority.
  const baseline = reviewed[1];
  const comparison = compareReviewedRecordings(baseline, reassessment);

  if (!comparison) {
    return NextResponse.json({
      ready: false,
      reviewedCount: reviewed.length,
      message: "Two reviews exist, but their scan signals are incomplete. Run another Triple Scan.",
    });
  }

  return NextResponse.json({
    ready: true,
    comparison,
    reviewedCount: reviewed.length,
  });
}
