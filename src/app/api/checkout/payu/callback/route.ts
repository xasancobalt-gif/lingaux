export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { verifyPayUPayment, verifyPayUResponseHash } from "@/lib/payu";

function appOrigin(req: NextRequest) {
  return process.env.AUTH_URL || process.env.NEXTAUTH_URL || req.nextUrl.origin;
}

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const payload: Record<string, string> = {};
  for (const [key, value] of form.entries()) payload[key] = String(value);

  const origin = appOrigin(req);
  const txnid = payload.txnid || "";
  if (!txnid) return NextResponse.redirect(`${origin}/subscription/cancel?provider=payu&error=missing_transaction`, 303);

  try {
    if (!verifyPayUResponseHash(payload)) throw new Error("PAYU_RESPONSE_HASH_INVALID");

    const sub = await prisma.subscription.findUnique({
      where: { provider_providerId: { provider: "payu", providerId: txnid } },
    });
    if (!sub) throw new Error("PENDING_SUBSCRIPTION_NOT_FOUND");

    const verified = await verifyPayUPayment(txnid);
    const verifiedStatus = String(verified.status || "").toLowerCase();
    const verifiedTxn = String(verified.txnid || txnid);
    const verifiedAmount = Number(verified.amount ?? verified.amt ?? NaN);
    const expectedAmount = Number(((sub.amount || 0) / 100).toFixed(2));

    if (verifiedTxn !== txnid) throw new Error("PAYU_TRANSACTION_MISMATCH");
    if (verifiedStatus !== "success") {
      return NextResponse.redirect(`${origin}/subscription/cancel?provider=payu&txnid=${encodeURIComponent(txnid)}&status=${encodeURIComponent(verifiedStatus || "failed")}`, 303);
    }
    if (!Number.isFinite(verifiedAmount) || Math.abs(verifiedAmount - expectedAmount) > 0.009) {
      throw new Error("PAYU_AMOUNT_MISMATCH");
    }

    const activated = await activatePendingSubscription("payu", txnid);
    return NextResponse.redirect(`${origin}/subscription/success?provider=payu&tier=${encodeURIComponent(activated.plan)}&billingPeriod=${encodeURIComponent(activated.billingPeriod)}&orderId=${encodeURIComponent(txnid)}`, 303);
  } catch (e: any) {
    console.error("[payu callback]", e);
    return NextResponse.redirect(`${origin}/subscription/cancel?provider=payu&txnid=${encodeURIComponent(txnid)}&error=${encodeURIComponent(e?.message || "verification_failed")}`, 303);
  }
}
