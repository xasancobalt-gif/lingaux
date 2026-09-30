export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { verifyRazorpaySignature } from "@/lib/razorpay";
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

  try {
    const sub = await activatePendingSubscription("razorpay", orderId);
    return NextResponse.json({ ok: true, plan: sub.plan, billingPeriod: sub.billingPeriod });
  } catch (e: any) {
    console.error("[razorpay activate]", e);
    return NextResponse.json({ error: "Payment verified but activation failed — contact support." }, { status: 500 });
  }
}
