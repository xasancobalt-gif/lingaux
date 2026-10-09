export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPayPalOrder, getPayPalPlan, isPayPalConfigured } from "@/lib/paypal";
import { createPendingSubscription } from "@/lib/subscriptions";
import { canPurchaseTier, isValidCheckout } from "@/lib/plans";
import { z } from "zod";

const schema = z.object({
  tier: z.enum(["plus", "pro", "pro_max", "lifetime"]),
  billingPeriod: z.enum(["monthly", "annual", "lifetime"]),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isPayPalConfigured()) {
    return NextResponse.json({ error: "PayPal not configured.", code: "NOT_CONFIGURED" }, { status: 503 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success || !isValidCheckout(parsed.data.tier, parsed.data.billingPeriod)) {
    return NextResponse.json({ error: "Invalid plan selection" }, { status: 400 });
  }

  const { tier, billingPeriod } = parsed.data;
  const userId = (session.user as any).id as string;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { plan: true, lifetimeAccess: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  if (!canPurchaseTier(user.plan, tier, user.lifetimeAccess)) {
    return NextResponse.json({ error: "This plan would not increase your current access.", code: "INVALID_DOWNGRADE" }, { status: 409 });
  }

  try {
    const cfg = getPayPalPlan(tier, billingPeriod);
    const { orderId, approveUrl } = await createPayPalOrder(tier, billingPeriod, userId, session.user.email!);

    await createPendingSubscription({
      userId,
      provider: "paypal",
      providerId: orderId,
      plan: tier,
      billingPeriod,
      amount: Math.round(Number(cfg.amount) * 100),
      currency: cfg.currency,
      coinsApplied: 0,
    });

    return NextResponse.json({ orderId, approveUrl, tier, billingPeriod });
  } catch (e: any) {
    if (e?.message === "PAYPAL_LIFETIME_PRICE_NOT_CONFIGURED") {
      return NextResponse.json({
        error: "International Lifetime checkout price is not configured for PayPal.",
        code: "LIFETIME_PRICE_NOT_CONFIGURED",
      }, { status: 503 });
    }
    if (String(e?.message || "").includes("PayPal auth failed: 401")) {
      console.error("[paypal create] PayPal rejected server API credentials (401 invalid_client)");
      return NextResponse.json({
        error: "PayPal Live checkout is temporarily unavailable. Please try again later.",
        code: "PAYPAL_AUTH_FAILED",
      }, { status: 503 });
    }
    console.error("[paypal create]", e);
    return NextResponse.json({ error: "Checkout could not start — try again." }, { status: 500 });
  }
}
