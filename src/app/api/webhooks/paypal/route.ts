export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { verifyPayPalWebhook } from "@/lib/paypal";
import { activatePendingSubscription } from "@/lib/subscriptions";

export async function POST(req: NextRequest) {
  const raw = await req.text();
  let payload: any;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const ok = await verifyPayPalWebhook(req.headers, raw);
  if (!ok) return NextResponse.json({ error: "Webhook verification failed" }, { status: 400 });

  const eventType = payload.event_type as string;
  if (eventType !== "PAYMENT.CAPTURE.COMPLETED" && eventType !== "CHECKOUT.ORDER.APPROVED") {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    const resource = payload.resource as any;
    const orderId =
      resource?.supplementary_data?.related_ids?.order_id ||
      resource?.supplementaryData?.relatedIds?.orderId ||
      (eventType === "CHECKOUT.ORDER.APPROVED" ? resource?.id : null);

    if (!orderId) return NextResponse.json({ received: true, ignored: true });
    const sub = await activatePendingSubscription("paypal", orderId);
    return NextResponse.json({ received: true, plan: sub.plan, billingPeriod: sub.billingPeriod });
  } catch (e: any) {
    console.error("[paypal webhook handler]", e);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
