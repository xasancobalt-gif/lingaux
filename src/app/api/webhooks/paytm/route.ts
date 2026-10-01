export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { paytmOrderStatus, isPaytmConfigured } from "@/lib/paytm";

// ============================================================================
// Paytm callback — Paytm POSTs the transaction result here (form-encoded).
// NEVER trust the callback payload: verify via the v3/status API, then
// activate the pending subscription (idempotent) and redirect to success.
// ============================================================================

export async function POST(req: NextRequest) {
  if (!isPaytmConfigured()) return NextResponse.json({ error: "Paytm not configured" }, { status: 503 });

  let orderId: string | null = null;
  try {
    const form = await req.formData();
    const bodyParam = (form.get("body") as string) || "";
    if (bodyParam) {
      const parsed = JSON.parse(bodyParam);
      orderId = parsed?.orderId || parsed?.order_id || null;
    }
    if (!orderId) orderId = (form.get("orderId") as string) || null;
  } catch {}
  if (!orderId) {
    // Try JSON body (some Paytm flows post JSON)
    try {
      const j = await req.json();
      orderId = j?.body?.orderId || j?.orderId || null;
    } catch {}
  }
  if (!orderId) return NextResponse.json({ error: "orderId missing" }, { status: 400 });

  // Server-side verification — the only trusted source.
  const status = await paytmOrderStatus(orderId);
  if (!status || status.status !== "TXN_SUCCESS") {
    console.error("[paytm callback] not successful:", orderId, status?.status);
    const origin = process.env.AUTH_URL || "https://lingaux.online";
    return NextResponse.redirect(`${origin}/subscription/cancel?error=payment_not_successful`);
  }

  try {
    await activatePendingSubscription("paytm", orderId);
  } catch (e: any) {
    console.error("[paytm callback] activation failed:", e?.message || e);
  }

  const origin = process.env.AUTH_URL || "https://lingaux.online";
  return NextResponse.redirect(`${origin}/subscription/success?provider=paytm&orderId=${encodeURIComponent(orderId)}`);
}

// GET — some Paytm flows redirect (GET) with query params instead of POSTing.
export async function GET(req: NextRequest) {
  if (!isPaytmConfigured()) return NextResponse.json({ error: "Paytm not configured" }, { status: 503 });
  const orderId = req.nextUrl.searchParams.get("orderId") || req.nextUrl.searchParams.get("ORDERID");
  if (!orderId) return NextResponse.json({ error: "orderId missing" }, { status: 400 });

  const status = await paytmOrderStatus(orderId);
  if (!status || status.status !== "TXN_SUCCESS") {
    const origin = process.env.AUTH_URL || "https://lingaux.online";
    return NextResponse.redirect(`${origin}/subscription/cancel?error=payment_not_successful`);
  }
  try {
    await activatePendingSubscription("paytm", orderId);
  } catch (e: any) {
    console.error("[paytm callback GET] activation failed:", e?.message || e);
  }
  const origin = process.env.AUTH_URL || "https://lingaux.online";
  return NextResponse.redirect(`${origin}/subscription/success?provider=paytm&orderId=${encodeURIComponent(orderId)}`);
}
