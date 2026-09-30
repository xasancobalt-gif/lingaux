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

  // Handle BOTH webhook payload versions: 2023-08-01 (snake_case: order_id,
  // payment_status) and legacy (camelCase: orderId, paymentStatus).
  const data = payload?.data || payload;
  const order = data?.order || {};
  const payment = data?.payment || {};
  const customer = data?.customer_details || data?.customerDetails || {};
  const orderId: string | undefined = order.order_id || order.orderId;
  const paymentStatus: string | undefined = payment.payment_status || payment.paymentStatus || payment.payment_message;
  const orderAmount: number | null = typeof (order.order_amount ?? order.orderAmount) === "number" ? (order.order_amount ?? order.orderAmount) : null;

  console.log("[cashfree webhook]", payload?.type || payload?.webhook_code || "event", orderId, paymentStatus);

  if (!orderId || paymentStatus !== "SUCCESS") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  // Idempotency: a subscription row keyed by this order already exists?
  const existing = await prisma.subscription.findFirst({ where: { providerId: orderId, provider: "cashfree" } });
  if (existing) return NextResponse.json({ ok: true, duplicate: true });

  // Find the buyer: webhook carries customer_details.customer_email
  const email: string | undefined = customer.customer_email || customer.customerEmail;
  const user = email ? await prisma.user.findUnique({ where: { email: email.toLowerCase() } }) : null;
  if (!user) {
    console.error("[cashfree webhook] no user for", email, orderId);
    return NextResponse.json({ ok: true, noUser: true });
  }

  const plan = planFromAmount(orderAmount);
  await prisma.subscription.create({
    data: {
      userId: user.id,
      provider: "cashfree",
      providerId: orderId,
      plan,
      status: "active",
      currency: "INR",
      amount: orderAmount,
      currentPeriodEnd: plan === "lifetime" ? null : new Date(Date.now() + (plan === "annual" ? 365 : 30) * 24 * 60 * 60 * 1000),
    },
  });

  if (user.plan !== "pro") {
    await prisma.user.update({ where: { id: user.id }, data: { plan: "pro" } }).catch(() => {});
    try {
      const { awardReferralMilestone } = await import("@/lib/referral");
      await awardReferralMilestone(user.id, "upgrade");
    } catch {}
    try {
      const { sendUpgradeEmail } = await import("@/lib/email");
      await sendUpgradeEmail(user.email!, plan);
    } catch {}
  }

  return NextResponse.json({ ok: true });
}
