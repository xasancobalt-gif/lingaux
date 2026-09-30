export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { availableCoins } from "@/lib/subscriptions";
const schema = z.object({ slug: z.string() });

// POST /api/products/buy { slug } — pay for non-subscription products with platform coins
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const product = await prisma.product.findUnique({ where: { slug: parsed.data.slug } });
  if (!product || !product.isActive) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const isSubscriptionSku =
    /^(plus|pro|pro-max)-(monthly|annual)$/.test(product.slug) ||
    product.slug === "pro-lifetime" ||
    product.slug === "lifetime";

  if (isSubscriptionSku) {
    return NextResponse.json({
      error: "Subscription plans must use checkout. Referral coins can cover up to 50% there.",
      code: "SUBSCRIPTION_CHECKOUT_REQUIRED",
    }, { status: 400 });
  }

  const priceCoins = Math.round(product.price / 100);
  const spendable = await availableCoins(user.id, user.coins);
  if (spendable < priceCoins) {
    return NextResponse.json({ error: `Not enough available coins. Need ${priceCoins}, you have ${spendable} available.`, code: "INSUFFICIENT_COINS" }, { status: 402 });
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { coins: { decrement: priceCoins } } }),
    prisma.coinTransaction.create({ data: { userId: user.id, amount: -priceCoins, reason: "product", meta: product.slug } }),
  ]);

  return NextResponse.json({ ok: true, product, priceCoins, remaining: user.coins - priceCoins });
}
