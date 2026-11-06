export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activateProductOrder } from "@/lib/store-orders";
import { verifyPayUPayment, verifyPayUResponseHash } from "@/lib/payu";
import { appOrigin } from "@/lib/app-origin";

async function verifyAndFinish(req: NextRequest, txnid: string, requireResponseHash: boolean, payload?: Record<string, string>) {
  const origin = appOrigin();
  if (!txnid) {
    return NextResponse.redirect(`${origin}/account?checkout=missing_transaction`, 303);
  }

  try {
    if (requireResponseHash) {
      if (!payload || !verifyPayUResponseHash(payload)) throw new Error("PAYU_RESPONSE_HASH_INVALID");
    }

    const order = await prisma.productOrder.findUnique({
      where: { providerId: txnid },
    });
    if (!order) throw new Error("PRODUCT_ORDER_NOT_FOUND");

    const verified = await verifyPayUPayment(txnid);
    const verifiedStatus = String(verified.status || "").toLowerCase();
    const verifiedTxn = String(verified.txnid || txnid);
    const verifiedAmount = Number(verified.amount ?? verified.amt ?? NaN);
    const expectedAmount = Number(((order.amount || 0) / 100).toFixed(2));

    if (verifiedTxn !== txnid) throw new Error("PAYU_TRANSACTION_MISMATCH");

    if (verifiedStatus !== "success") {
      const failureStates = new Set(["failure", "failed", "usercancelled", "bounced", "dropped"]);
      if (failureStates.has(verifiedStatus)) {
        return NextResponse.redirect(`${origin}/account?checkout=failed`, 303);
      }
      return NextResponse.redirect(`${origin}/account?checkout=pending`, 303);
    }

    if (!Number.isFinite(verifiedAmount) || Math.abs(verifiedAmount - expectedAmount) > 0.009) {
      throw new Error("PAYU_AMOUNT_MISMATCH");
    }

    await activateProductOrder("payu", txnid);
    return NextResponse.redirect(`${origin}/account?checkout=success`, 303);
  } catch (e: any) {
    console.error("[store payu callback]", e);
    const message = String(e?.message || "verification_failed");
    const transient = message === "PAYU_TRANSACTION_NOT_FOUND" || message === "PRODUCT_ORDER_NOT_FOUND" || message.startsWith("PAYU_VERIFY_HTTP_");
    return NextResponse.redirect(`${origin}/account?checkout=${transient ? "pending" : "failed"}`, 303);
  }
}

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const payload: Record<string, string> = {};
  for (const [key, value] of form.entries()) payload[key] = String(value);
  return verifyAndFinish(req, payload.txnid || "", true, payload);
}

export async function GET(req: NextRequest) {
  const txnid = req.nextUrl.searchParams.get("txnid") || "";
  return verifyAndFinish(req, txnid, false);
}