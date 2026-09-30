export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const [users, posts, recordings, subs, flagged, pendingBank] = await Promise.all([
    prisma.user.count(),
    prisma.communityPost.count(),
    prisma.recording.count(),
    prisma.subscription.count({ where: { status: "active" } }),
    prisma.message.count({ where: { isFlagged: true } }),
    prisma.subscription.count({ where: { status: "pending_bank" } }),
  ]);

  const revenueGroups = await prisma.subscription.groupBy({
    by: ["currency"],
    _sum: { amount: true },
    where: { status: "active" },
  });

  const revenueByCurrency = Object.fromEntries(
    revenueGroups.map((r) => [r.currency || "UNKNOWN", r._sum.amount || 0])
  );

  return NextResponse.json({
    users, posts, recordings, activeSubs: subs, flagged, pendingBank,
    revenueByCurrency,
  });
}
