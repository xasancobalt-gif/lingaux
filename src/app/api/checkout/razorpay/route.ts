export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { razorpay, getRazorpayPlan, isRazorpayConfigured } from "@/lib/razorpay";
import { availableCoins, createPendingSubscription } from "@/lib/subscriptions";
import { canPurchaseTier, isValidCheckout, maxCoinsForSubscription } from "@/lib/plans";
import { z } from "zod";

const schema = z.object({
  tier: z.enum(["plus", "pro", "pro_max", "lifetime"]),
  billingPeriod: z.enum(["monthly", "annual", "lifetime"]),
  useCoins: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isRazorpayConfigured() || !razorpay) {
    return NextResponse.json({ error: "Razorpay not configured.", code: "NOT_CONFIGURED" }, { status: 503 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success || !isValidCheckout(parsed.data.tier, parsed.data.billingPeriod)) {
    return NextResponse.json({ error: "Invalid plan selection" }, { status: 400 });
  }

  const { tier, billingPeriod } = parsed.data;
  const cfg = getRazorpayPlan(tier, billingPeriod);
  const userId = (session.user as any).id as string;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, name: true, coins: true, plan: true, lifetimeAccess: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  if (!canPurchaseTier(user.plan, tier, user.lifetimeAccess)) {
    return NextResponse.json({ error: "This plan would not increase your current access.", code: "INVALID_DOWNGRADE" }, { status: 409 });
  }

  const priceRupees = Math.round(cfg.amount / 100);
  const spendableCoins = await availableCoins(user.id, user.coins);
  const coinsApplied = parsed.data.useCoins
    ? Math.min(spendableCoins, maxCoinsForSubscription(priceRupees))
    : 0;
  const amountFinal = (priceRupees - coinsApplied) * 100;

  try {
    const order = await razorpay.orders.create({
      amount: amountFinal,
      currency: cfg.currency,
      receipt: `LINGAUX_${userId}_${Date.now()}`,
      notes: {
        userId,
        tier,
        billingPeriod,
        provider: "razorpay",
        coinsApplied: String(coinsApplied),
      },
    });

    await createPendingSubscription({
      userId: user.id,
      provider: "razorpay",
      providerId: order.id,
      plan: tier,
      billingPeriod,
      amount: Number(order.amount),
      currency: order.currency,
      coinsApplied,
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      tier,
      billingPeriod,
      coinsApplied,
      user: { name: session.user.name, email: session.user.email },
    });
  } catch (e: any) {
    console.error("[razorpay order]", e);
    return NextResponse.json({ error: "Checkout could not start - try again." }, { status: 500 });
  }
}
