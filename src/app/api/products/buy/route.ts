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

  // Atomic balance check — concurrent checkout requests cannot spend the same
  // available coins twice or take the wallet below zero.
  try {
    const balance = await prisma.$transaction(async tx => {
      await tx.$queryRawUnsafe('SELECT "id" FROM "User" WHERE "id" = $1 FOR UPDATE', user.id);
      const latest=await tx.user.findUnique({where:{id:user.id},select:{coins:true}});
      if(!latest)return null;
      const reserved=await tx.subscription.aggregate({
        where:{userId:user.id,status:"pending_checkout",createdAt:{gte:new Date(Date.now()-24*60*60*1000)}},
        _sum:{coinsApplied:true},
      });
      const spendable=Math.max(0,latest.coins-(reserved._sum.coinsApplied||0));
      if(spendable<priceCoins)return null;
      const updated=await tx.user.update({where:{id:user.id},data:{coins:{decrement:priceCoins}},select:{coins:true}});
      await tx.coinTransaction.create({data:{userId:user.id,amount:-priceCoins,reason:"product",meta:product.slug}});
      return updated.coins;
    });
    if(balance===null)return NextResponse.json({error:"Insufficient available coins.",code:"INSUFFICIENT_COINS"},{status:402});
    return NextResponse.json({ok:true,product,priceCoins,remaining:balance});
  }catch{
    return NextResponse.json({error:"Unable to complete this purchase. Try again.",code:"CHECKOUT_FAILED"},{status:503});
  }
}
