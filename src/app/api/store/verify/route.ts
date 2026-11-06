export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { availableCoins } from "@/lib/subscriptions";
import { activateProductOrder } from "@/lib/store-orders";
import { paytmOrderStatus } from "@/lib/paytm";
import { z } from "zod";

const schema = z.object({
  orderId: z.string().min(4), // ProductOrder.providerId
  provider: z.enum(["cashfree", "razorpay", "paytm", "paypal", "payu"]),
  gatewayRef: z.string().optional(), // razorpay payment id / cashfree payment id
  useCoins: z.boolean().optional(),
});

// POST /api/store/verify — client-driven verification after gateway redirect.
// Verifies server-side with the provider where possible, then activates.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const order = await prisma.productOrder.findUnique({ where: { providerId: parsed.data.orderId }, include: { product: true, user: true } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const caller = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true } });
  if (!caller || order.userId !== caller.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (order.status === "paid") return NextResponse.json({ ok: true, alreadyPaid: true });

  let verified = false;

  if (parsed.data.provider === "cashfree") {
    const appId = process.env.CASHFREE_APP_ID;
    const secret = process.env.CASHFREE_SECRET_KEY;
    if (appId && secret) {
      const apiBase = process.env.CASHFREE_ENV === "production" ? "https://api.cashfree.com" : "https://sandbox.cashfree.com";
      const res = await fetch(`${apiBase}/pg/orders/${parsed.data.orderId}`, {
        headers: { "x-client-id": appId, "x-client-secret": secret, "x-api-version": "2023-08-01" },
        cache: "no-store",
      });
      if (res.ok) {
        const j = await res.json();
        verified = j?.order_status === "PAID";
      }
    }
  } else if (parsed.data.provider === "paytm") {
    const s = await paytmOrderStatus(parsed.data.orderId);
    verified = s?.status === "TXN_SUCCESS";
  } else if (parsed.data.provider === "paypal") {
    const { verifyPayPalCapturedOrder } = await import("@/lib/paypal");
    try {
      await verifyPayPalCapturedOrder(parsed.data.orderId, { userId: order.userId, amount: order.amount, currency: order.currency });
      verified = true;
    } catch (e: any) {
      console.error("[store verify paypal]", e?.message || e);
      verified = false;
    }
  } else if (parsed.data.provider === "payu") {
    const { verifyPayUPayment } = await import("@/lib/payu");
    try {
      const detail = await verifyPayUPayment(parsed.data.orderId);
      const paid = Number(detail.amount ?? detail.amt ?? NaN);
      verified = String(detail.status || "").toLowerCase() === "success" &&
        Math.abs(paid - Number(((order.amount || 0) / 100).toFixed(2))) <= 0.009;
    } catch (e: any) {
      console.error("[store verify payu]", e?.message || e);
      verified = false;
    }
  } else if (parsed.data.provider === "razorpay") {
    // Razorpay checkout.js success is client-side; server verification uses the
    // payment fetch API with gatewayRef (payment id) when provided.
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (keyId && keySecret && parsed.data.gatewayRef) {
      const auth2 = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const r = await fetch(`https://api.razorpay.com/v1/payments/${parsed.data.gatewayRef}`, { headers: { Authorization: `Basic ${auth2}` }, cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        verified = j?.status === "captured" && j?.order_id === parsed.data.orderId;
      }
    }
  }

  if (!verified) return NextResponse.json({ ok: false, error: "Payment not confirmed yet" }, { status: 402 });

  await activateProductOrder(parsed.data.provider, parsed.data.orderId);
  return NextResponse.json({ ok: true, product: order.product.name });
}
