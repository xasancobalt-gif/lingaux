export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";
// GET /api/admin/subscriptions — list subs + pending bank
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const subs = await prisma.subscription.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  return NextResponse.json({ subscriptions: subs });
}

// PATCH /api/admin/subscriptions — approve bank transfer etc
export async function PATCH(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = await req.json();
  const { subscriptionId, status } = body as { subscriptionId: string; status: string };
  if (!subscriptionId || !status) return NextResponse.json({ error: "subscriptionId + status required" }, { status: 400 });
  const existing = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
  if (!existing) return NextResponse.json({ error: "Subscription not found" }, { status: 404 });

  if (status === "active") {
    if (!existing.providerId) return NextResponse.json({ error: "Missing provider reference" }, { status: 400 });
    const sub = await activatePendingSubscription(existing.provider, existing.providerId);
    return NextResponse.json({ subscription: sub });
  }

  const sub = await prisma.subscription.update({ where: { id: subscriptionId }, data: { status } });
  return NextResponse.json({ subscription: sub });
}
