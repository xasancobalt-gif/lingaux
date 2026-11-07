export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { capturePayPalOrder, verifyPayPalCapturedOrder } from "@/lib/paypal";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { auth } from "@/lib/auth";
import { appOrigin } from "@/lib/app-origin";
import { z } from "zod";

export async function GET(req: NextRequest) {
  const origin = appOrigin();
  // A PayPal browser return is NOT proof of user identity or an authenticated
  // payment. Webhooks can still confirm the order if the user signed out.
  const session = await auth();
  if (!session?.user?.email || !(session.user as any).id) {
    return NextResponse.redirect(`${origin}/platform?auth=signin`, 303);
  }

  const orderId = req.nextUrl.searchParams.get("token") || req.nextUrl.searchParams.get("orderId");
  if (!orderId || orderId.length > 180 || !/^[A-Za-z0-9_-]+$/.test(orderId)) {
    return NextResponse.redirect(`${origin}/subscription/cancel?error=invalid_order`, 303);
  }

  try {
    const pending = await prisma.subscription.findUnique({
      where: { provider_providerId: { provider: "paypal", providerId: orderId } },
    });
    if (!pending || pending.userId !== (session.user as any).id ||
        !["pending_checkout", "active"].includes(pending.status)) {
      // Never call the PayPal capture API for another user's order.
      return NextResponse.redirect(`${origin}/subscription/cancel?error=order_unavailable`, 303);
    }
    if (pending.status !== "active") await capturePayPalOrder(orderId);
    await verifyPayPalCapturedOrder(orderId, pending);
    const sub = await activatePendingSubscription("paypal", orderId);
    return NextResponse.redirect(
      `${origin}/subscription/success?provider=paypal&tier=${encodeURIComponent(sub.plan)}&billingPeriod=${encodeURIComponent(sub.billingPeriod)}&orderId=${encodeURIComponent(orderId)}`,
      303
    );
  } catch (e) {
    console.error("[paypal capture]", e instanceof Error ? e.name : "unknown");
    // Never reflect gateway exceptions, tokens or provider responses into URLs.
    return NextResponse.redirect(`${origin}/subscription/success?provider=paypal&status=pending`, 303);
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
