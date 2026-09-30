export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
// Razorpay webhook: https://razorpay.com/docs/webhooks/
// Event: payment.captured, order.paid
export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers.get("x-razorpay-signature");
  const raw = await req.text();

  // Fail closed: an unsigned webhook must never be allowed to grant Pro.
  if (!secret || !signature) {
    console.error("[razorpay webhook] missing webhook secret or signature");
    return NextResponse.json({ error: "Webhook verification unavailable" }, { status: 503 });
  }
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    console.error("[razorpay webhook] invalid signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: any;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const event = payload.event as string;
  if (event !== "payment.captured" && event !== "order.paid") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const payment = payload.payload?.payment?.entity || {};
    const order = payload.payload?.order?.entity || {};
    const orderId = payment.order_id || order.id;
    if (!orderId) return NextResponse.json({ ok: true, ignored: true });

    const { activatePendingSubscription } = await import("@/lib/subscriptions");
    const sub = await activatePendingSubscription("razorpay", orderId);
    return NextResponse.json({ ok: true, plan: sub.plan, billingPeriod: sub.billingPeriod });
  } catch (e: any) {
    console.error("[razorpay webhook handler]", e);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
