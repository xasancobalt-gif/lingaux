export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { verifyPayUPayment, verifyPayUResponseHash } from "@/lib/payu";

function appOrigin(req: NextRequest) {
  return req.nextUrl.origin;
}

async function verifyAndFinish(req: NextRequest, txnid: string, requireResponseHash: boolean, payload?: Record<string, string>) {
  const origin = appOrigin(req);
  if (!txnid) {
    return NextResponse.redirect(`${origin}/subscription/cancel?provider=payu&error=missing_transaction`, 303);
  }

  try {
    if (requireResponseHash) {
      if (!payload || !verifyPayUResponseHash(payload)) throw new Error("PAYU_RESPONSE_HASH_INVALID");
    }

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
      const failureStates = new Set(["failure", "failed", "usercancelled", "bounced", "dropped"]);
      if (!failureStates.has(verifiedStatus)) {
        return NextResponse.redirect(
          `${origin}/subscription/success?provider=payu&orderId=${encodeURIComponent(txnid)}&status=${encodeURIComponent(verifiedStatus || "pending")}`,
          303
        );
      }
      return NextResponse.redirect(
        `${origin}/subscription/cancel?provider=payu&txnid=${encodeURIComponent(txnid)}&status=${encodeURIComponent(verifiedStatus)}`,
        303
      );
    }

    if (!Number.isFinite(verifiedAmount) || Math.abs(verifiedAmount - expectedAmount) > 0.009) {
      throw new Error("PAYU_AMOUNT_MISMATCH");
    }

    const activated = await activatePendingSubscription("payu", txnid);
    return NextResponse.redirect(
      `${origin}/subscription/success?provider=payu&tier=${encodeURIComponent(activated.plan)}&billingPeriod=${encodeURIComponent(activated.billingPeriod)}&orderId=${encodeURIComponent(txnid)}`,
      303
    );
  } catch (e: any) {
    console.error("[payu callback]", e);
    const message = String(e?.message || "verification_failed");
    const transient = message === "PAYU_TRANSACTION_NOT_FOUND" || message.startsWith("PAYU_VERIFY_HTTP_");
    if (transient) {
      return NextResponse.redirect(
        `${origin}/subscription/success?provider=payu&orderId=${encodeURIComponent(txnid)}&status=pending`,
        303
      );
    }
    return NextResponse.redirect(
      `${origin}/subscription/cancel?provider=payu&txnid=${encodeURIComponent(txnid)}&error=${encodeURIComponent(message)}`,
      303
    );
  }
}

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const payload: Record<string, string> = {};
  for (const [key, value] of form.entries()) payload[key] = String(value);

  return verifyAndFinish(req, payload.txnid || "", true, payload);
}

export async function GET(req: NextRequest) {
  // Some browsers/gateways may arrive here through a GET after a redirect.
  // Never trust query-string payment status. We only use txnid to perform
  // PayU's server-to-server verification before activating premium.
  const txnid = req.nextUrl.searchParams.get("txnid") || "";
  return verifyAndFinish(req, txnid, false);
}
