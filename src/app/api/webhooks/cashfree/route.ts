export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

// ============================================================================
// POST /api/webhooks/cashfree — server-to-server payment confirmation.
// Grants Pro even if the buyer closes the browser before the success-page
// redirect. Signature: HMAC-SHA256(timestamp + rawBody, secret), base64.
// Idempotent by Subscription.providerId (= order_id).
// Register in Cashfree Dashboard → Settings → Webhooks (Production env):
//   https://lingaux.vercel.app/api/webhooks/cashfree  (enable PAYMENT_SUCCESS)
// ============================================================================

// INR amounts must match the order API (lib: monthly 199, annual 1600, lifetime 3999)
function planFromAmount(amount: number | null | undefined): string {
  if (amount === 3999) return "lifetime";
  if (amount === 1600) return "annual";
  return "monthly";
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  const secret = process.env.CASHFREE_SECRET_KEY;
  const sig = req.headers.get("x-webhook-signature") || "";
  const ts = req.headers.get("x-webhook-timestamp") || "";

  if (!secret || !sig || !ts) {
    return NextResponse.json({ error: "Missing signature headers" }, { status: 400 });
  }
  const expected = crypto.createHmac("sha256", secret).update(ts + raw).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(sig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    console.error("[cashfree webhook] signature verification failed");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: any;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const data = payload?.data || payload;
  const order = data?.order || {};
  const payment = data?.payment || {};
  const orderId: string | undefined = order.order_id || order.orderId;
  const paymentStatus: string | undefined = payment.payment_status || payment.paymentStatus || payment.payment_message;

  if (!orderId || paymentStatus !== "SUCCESS") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const { activatePendingSubscription } = await import("@/lib/subscriptions");
    const sub = await activatePendingSubscription("cashfree", orderId);
    return NextResponse.json({ ok: true, plan: sub.plan, billingPeriod: sub.billingPeriod });
  } catch (e: any) {
    console.error("[cashfree webhook activate]", e);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
