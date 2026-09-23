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

// INR amounts must match the order API (lib: monthly 199, annual 1490, lifetime 3999)
function planFromAmount(amount: number | null | undefined): string {
  if (amount === 3999) return "lifetime";
  if (amount === 1490) return "annual";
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
  const orderId: string | undefined = data?.order?.order_id;
  const paymentStatus: string | undefined = data?.payment?.payment_status || data?.payment?.payment_message;

  console.log("[cashfree webhook]", payload?.type || "event", orderId, paymentStatus);

  if (!orderId || paymentStatus !== "SUCCESS") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  // Idempotency: a subscription row keyed by this order already exists?
  const existing = await prisma.subscription.findFirst({ where: { providerId: orderId, provider: "cashfree" } });
  if (existing) return NextResponse.json({ ok: true, duplicate: true });

  // Find the buyer: webhook carries customer_details.customer_email
  const email: string | undefined = data?.customer_details?.customer_email;
  const user = email ? await prisma.user.findUnique({ where: { email: email.toLowerCase() } }) : null;
  if (!user) {
    console.error("[cashfree webhook] no user for", email, orderId);
    return NextResponse.json({ ok: true, noUser: true });
  }

  const plan = planFromAmount(data?.order?.order_amount);
  await prisma.subscription.create({
    data: {
      userId: user.id,
      provider: "cashfree",
      providerId: orderId,
      plan,
      status: "active",
      currency: "INR",
      amount: typeof data?.order?.order_amount === "number" ? data.order.order_amount : null,
      currentPeriodEnd: plan === "lifetime" ? null : new Date(Date.now() + (plan === "annual" ? 365 : 30) * 24 * 60 * 60 * 1000),
    },
  });

  if (user.plan !== "pro") {
    await prisma.user.update({ where: { id: user.id }, data: { plan: "pro" } }).catch(() => {});
    try {
      const { sendUpgradeEmail } = await import("@/lib/email");
      await sendUpgradeEmail(user.email!, plan);
    } catch {}
  }

  return NextResponse.json({ ok: true });
}
