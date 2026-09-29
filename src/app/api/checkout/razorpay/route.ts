export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { razorpay, getRazorpayPlan, isRazorpayConfigured } from "@/lib/razorpay";
import { z } from "zod";
const schema = z.object({
  plan: z.enum(["monthly", "annual", "lifetime"]),
  useCoins: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isRazorpayConfigured() || !razorpay) {
    return NextResponse.json(
      { error: "Razorpay not configured.", code: "NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan" }, { status: 400 });

  const plan = parsed.data.plan;
  const cfg = getRazorpayPlan(plan);
  const userId = (session.user as any).id as string;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, name: true, coins: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Coins applied BEFORE checkout: deduct server-side, shrink the order amount.
  // Full cover (coins >= price) grants Pro directly — no checkout at all.
  let amountFinal = cfg.amount;
  if (parsed.data.useCoins && user.coins > 0 && cfg.currency === "INR") {
    const priceRupees = Math.round(cfg.amount / 100); // paise -> rupees
    const coinsUsed = Math.min(user.coins, priceRupees);
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { coins: { decrement: coinsUsed } } }),
      prisma.coinTransaction.create({ data: { userId: user.id, amount: -coinsUsed, reason: "subscription-partial", meta: plan } }),
    ]);
    const remaining = priceRupees - coinsUsed;
    if (remaining <= 0) {
      await prisma.subscription.create({ data: { userId: user.id, provider: "coins", plan, status: "active", currency: "INR", amount: 0, currentPeriodEnd: plan === "lifetime" ? null : new Date(Date.now() + (plan === "annual" ? 365 : 30) * 24 * 60 * 60 * 1000) } });
      await prisma.user.update({ where: { id: user.id }, data: { plan: "pro" } });
      try {
        const { sendUpgradeEmail } = await import("@/lib/email");
        await sendUpgradeEmail(user.email!, plan);
      } catch {}
      return NextResponse.json({ covered: true });
    }
    amountFinal = remaining * 100; // back to paise
  }

  try {
    const order = await razorpay!.orders.create({
      amount: amountFinal,
      currency: cfg.currency,
      receipt: `LINGAUX_${userId}_${Date.now()}`,
      notes: { userId, plan, provider: "razorpay", email: session.user.email!, coinsApplied: parsed.data.useCoins ? "true" : "false" },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      plan,
      user: { name: session.user.name, email: session.user.email },
    });
  } catch (e: any) {
    console.error("[razorpay order]", e);
    return NextResponse.json({ error: "Checkout could not start - try again." }, { status: 500 });
  }
}
