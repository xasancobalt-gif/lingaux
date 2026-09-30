export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { razorpay, verifyRazorpaySignature } from "@/lib/razorpay";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { z } from "zod";

const schema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ error: "RAZORPAY_KEY_SECRET not set" }, { status: 503 });

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const { orderId, paymentId, signature } = parsed.data;
  if (!verifyRazorpaySignature(orderId, paymentId, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!razorpay) return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 });

  try {
    const payment = await razorpay.payments.fetch(paymentId);
    if (payment.order_id !== orderId) {
      return NextResponse.json({ error: "Payment/order mismatch" }, { status: 400 });
    }
    if (payment.status !== "captured") {
      // Do not grant access on merely authorized payments. The verified
      // payment.captured/order.paid webhook will activate when capture finishes.
      return NextResponse.json({ ok: true, pending: true, paymentStatus: payment.status }, { status: 202 });
    }

    const sub = await activatePendingSubscription("razorpay", orderId);
    return NextResponse.json({ ok: true, plan: sub.plan, billingPeriod: sub.billingPeriod });
  } catch (e: any) {
    console.error("[razorpay activate]", e);
    return NextResponse.json({ error: "Payment verified but activation failed — contact support." }, { status: 500 });
  }
}
