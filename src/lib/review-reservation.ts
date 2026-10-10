import { prisma } from "@/lib/prisma";
import type { TripleScanResult } from "@/lib/ai";

// Reservations live in PostgreSQL rather than per-instance memory.
// Locking the user row serializes quota checks across Vercel instances.
// A stale reservation is recoverable after 10 minutes without consuming a credit.
const RESERVATION_TTL_MS = 10 * 60 * 1000;
export type ReviewReservation =
  | { kind: "claimed"; startedAt: Date }
  | { kind: "in_progress" }
  | { kind: "already_complete" }
  | { kind: "quota"; used: number }
  | { kind: "not_found" };

export async function reserveReview(userId: string, recordingId: string, quota: number): Promise<ReviewReservation> {
  return prisma.$transaction(async tx => {
    await tx.$queryRawUnsafe('SELECT "id" FROM "User" WHERE "id" = $1 FOR UPDATE', userId);
    const rec = await tx.recording.findUnique({
      where: { id: recordingId },
      select: { userId: true, status: true, updatedAt: true, review: { select: { id: true } } },
    });
    if (!rec || rec.userId !== userId) return { kind: "not_found" };
    if (rec.review) return { kind: "already_complete" };
    const activeSince = new Date(Date.now() - RESERVATION_TTL_MS);
    if (rec.status === "analyzing" && rec.updatedAt >= activeSince) return { kind: "in_progress" };
    const inFlight = await tx.recording.count({
      where: { userId, status: "analyzing", updatedAt: { gte: activeSince } },
    });
    // Only one expensive analysis per account can run at a time.
    if (inFlight > 0) return { kind: "in_progress" };

    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const used = await tx.review.count({
      where: { createdAt: { gte: monthStart, lt: nextMonth }, recording: { userId } },
    });
    if (used >= quota) return { kind: "quota", used };
    const claimed = await tx.recording.update({
      where: { id: recordingId },
      data: { status: "analyzing" },
      select: { updatedAt: true },
    });
    return { kind: "claimed", startedAt: claimed.updatedAt };
  }, { maxWait: 5000, timeout: 10000 });
}

export async function releaseReview(recordingId: string, startedAt: Date): Promise<void> {
  // Never let an old timed-out invocation clear a newer reservation.
  await prisma.recording.updateMany({
    where: { id: recordingId, status: "analyzing", updatedAt: startedAt },
    data: { status: "locked" },
  });
}

export async function finishReview(userId: string, recordingId: string, startedAt: Date, scan: TripleScanResult) {
  return prisma.$transaction(async tx => {
    await tx.$queryRawUnsafe('SELECT "id" FROM "User" WHERE "id" = $1 FOR UPDATE', userId);
    const rec = await tx.recording.findUnique({
      where: { id: recordingId },
      select: { userId: true, status: true, updatedAt: true, review: { select: { id: true } } },
    });
    if (rec?.userId !== userId || rec.status !== "analyzing" ||
        rec.updatedAt.getTime() !== startedAt.getTime() || rec.review) {
      return null; // Expired/replaced reservation, or someone completed it.
    }
    const review = await tx.review.create({
      data: {
        recordingId,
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
    await tx.recording.update({
      where: { id: recordingId },
      data: { transcript: scan.transcript, status: "reviewed" },
    });
    // Award XP only in the same atomic transaction that stores the single unique review.
    await tx.user.update({ where: { id: userId }, data: { xp: { increment: 40 } } });
    return review;
  }, { maxWait: 5000, timeout: 10000 });
}
