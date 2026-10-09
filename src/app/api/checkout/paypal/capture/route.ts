export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { capturePayPalOrder, verifyPayPalCapturedOrder } from "@/lib/paypal";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { auth } from "@/lib/auth";
import { z } from "zod";

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get("token") || req.nextUrl.searchParams.get("orderId");
  if (!orderId) return NextResponse.json({ error: "token (orderId) required" }, { status: 400 });

  try {
    const pending = await prisma.subscription.findUnique({ where: { provider_providerId: { provider: "paypal", providerId: orderId } } });
    if (!pending || !["pending_checkout", "active"].includes(pending.status)) throw new Error("PAYPAL_ORDER_UNKNOWN");
    if (pending.status !== "active") await capturePayPalOrder(orderId);
    await verifyPayPalCapturedOrder(orderId, pending);
    const sub = await activatePendingSubscription("paypal", orderId);
    const origin = process.env.AUTH_URL || req.headers.get("origin") || "http://localhost:3000";
    return NextResponse.redirect(
      `${origin}/subscription/success?provider=paypal&tier=${encodeURIComponent(sub.plan)}&billingPeriod=${encodeURIComponent(sub.billingPeriod)}&orderId=${encodeURIComponent(orderId)}`
    );
  } catch (e: any) {
    console.error("[paypal capture]", e);
    const origin = process.env.AUTH_URL || "http://localhost:3000";
    return NextResponse.redirect(`${origin}/subscription/cancel?error=${encodeURIComponent(e.message || "capture_failed")}`);
  }
}

const postSchema = z.object({ orderId: z.string().min(1) });

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const parsed = postSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
    const pending = await prisma.subscription.findUnique({ where: { provider_providerId: { provider: "paypal", providerId: parsed.data.orderId } } });
    if (!pending || pending.userId !== (session.user as any).id || !["pending_checkout", "active"].includes(pending.status)) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (pending.status !== "active") await capturePayPalOrder(parsed.data.orderId);
    await verifyPayPalCapturedOrder(parsed.data.orderId, pending);
    const sub = await activatePendingSubscription("paypal", parsed.data.orderId);
    return NextResponse.json({ ok: true, plan: sub.plan, billingPeriod: sub.billingPeriod });
  } catch (e: any) {
    console.error("[paypal capture]", e);
    return NextResponse.json({ error: "Payment capture failed — contact support." }, { status: 500 });
  }
}
