export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { verifyPayUPayment, verifyPayUResponseHash } from "@/lib/payu";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const payload: Record<string, string> = {};
  for (const [key, value] of form.entries()) payload[key] = String(value);

  const txnid = payload.txnid || "";
  if (!txnid) return NextResponse.json({ error: "Missing transaction id" }, { status: 400 });

  try {
    if (!verifyPayUResponseHash(payload)) {
      return NextResponse.json({ error: "Invalid hash" }, { status: 400 });
    }

    const sub = await prisma.subscription.findUnique({
      where: { provider_providerId: { provider: "payu", providerId: txnid } },
    });
    if (!sub) return NextResponse.json({ received: true, ignored: true, reason: "unknown_transaction" });

    const verified = await verifyPayUPayment(txnid);
    const status = String(verified.status || "").toLowerCase();
    const verifiedTxn = String(verified.txnid || txnid);
    const verifiedAmount = Number(verified.amount ?? verified.amt ?? NaN);
    const expectedAmount = Number(((sub.amount || 0) / 100).toFixed(2));

    if (verifiedTxn !== txnid) {
      return NextResponse.json({ error: "Transaction mismatch" }, { status: 400 });
    }
    if (status !== "success") {
      return NextResponse.json({ received: true, ignored: true, paymentStatus: status || "unknown" });
    }
    if (!Number.isFinite(verifiedAmount) || Math.abs(verifiedAmount - expectedAmount) > 0.009) {
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    const activated = await activatePendingSubscription("payu", txnid);
    return NextResponse.json({
      received: true,
      activated: true,
      plan: activated.plan,
      billingPeriod: activated.billingPeriod,
    });
  } catch (e: any) {
    console.error("[payu webhook]", e);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
