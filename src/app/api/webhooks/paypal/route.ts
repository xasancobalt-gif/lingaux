export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { verifyPayPalWebhook, verifyPayPalCapturedOrder } from "@/lib/paypal";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";

export async function POST(req: NextRequest) {
  const raw = await req.text();
  let payload: any;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const ok = await verifyPayPalWebhook(req.headers, raw);
  if (!ok) return NextResponse.json({ error: "Webhook verification failed" }, { status: 400 });

  const eventType = payload.event_type as string;
  if (eventType !== "PAYMENT.CAPTURE.COMPLETED") {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    const resource = payload.resource as any;
    const orderId =
      resource?.supplementary_data?.related_ids?.order_id ||
      resource?.supplementaryData?.relatedIds?.orderId ||
      null;

    if (!orderId) return NextResponse.json({ received: true, ignored: true });
    const pending = await prisma.subscription.findUnique({ where: { provider_providerId: { provider: "paypal", providerId: orderId } } });
    if (!pending || !["pending_checkout", "active"].includes(pending.status)) return NextResponse.json({ received: true, ignored: true });
    await verifyPayPalCapturedOrder(orderId, pending);
    const sub = await activatePendingSubscription("paypal", orderId);
    return NextResponse.json({ received: true, plan: sub.plan, billingPeriod: sub.billingPeriod });
  } catch (e: any) {
    console.error("[paypal webhook handler]", e);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
