export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { availableCoins, createPendingSubscription } from "@/lib/subscriptions";
import { canPurchaseTier, isValidCheckout, maxCoinsForSubscription, priceInr } from "@/lib/plans";
import { initiatePaytmTransaction, isPaytmConfigured, paytmMid, paytmMode, paytmBase } from "@/lib/paytm";
import { z } from "zod";

const schema = z.object({
  tier: z.enum(["plus","pro","pro_max","lifetime"]),
  billingPeriod: z.enum(["monthly","annual","lifetime"]),
  phone: z.string().regex(/^\+?\d{10,15}$/),
  useCoins: z.boolean().optional(),
});

function baseUrl(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "lingaux.online";
  return `${proto}://${host}`;
}

// POST /api/checkout/paytm — initiateTransaction → txnToken for Paytm.CheckoutJS.
export async function POST(req: NextRequest){
  const session = await auth();
  if(!session?.user?.email) return NextResponse.json({error:"Unauthorized"},{status:401});
  const parsed = schema.safeParse(await req.json().catch(()=>({})));
  if(!parsed.success || !isValidCheckout(parsed.data.tier, parsed.data.billingPeriod)) {
    return NextResponse.json({error:"Invalid plan selection"},{status:400});
  }
  if(!isPaytmConfigured()){
    return NextResponse.json({ error:"Paytm not configured.", code:"NOT_CONFIGURED" }, {status:503});
  }

  const user = await prisma.user.findUnique({ where:{ email: session.user.email.toLowerCase() } });
  if(!user) return NextResponse.json({error:"User not found"},{status:404});

  const { tier, billingPeriod, phone } = parsed.data;
  if (!canPurchaseTier(user.plan, tier, user.lifetimeAccess)) {
    return NextResponse.json({ error:"This plan would not increase your current access.", code:"INVALID_DOWNGRADE" }, { status:409 });
  }
  if(!user.phone){
    await prisma.user.update({ where:{ id: user.id }, data:{ phone } }).catch(()=>{});
  }

  const price = priceInr(tier, billingPeriod);
  const spendableCoins = await availableCoins(user.id, user.coins);
  const coinsApplied = parsed.data.useCoins
    ? Math.min(spendableCoins, maxCoinsForSubscription(price))
    : 0;
  const orderAmountFinal = price - coinsApplied;

  const orderId = `LXP_${tier.toUpperCase()}_${billingPeriod.toUpperCase()}_${Date.now()}_${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const callbackUrl = `${baseUrl(req)}/api/webhooks/paytm`;

  const init = await initiatePaytmTransaction(orderId, orderAmountFinal, user.id, callbackUrl, phone);
  if(!init?.txnToken){
    return NextResponse.json({error:"Paytm order failed — try again."},{status:502});
  }

  await createPendingSubscription({
    userId: user.id,
    provider: "paytm",
    providerId: orderId,
    plan: tier,
    billingPeriod,
    amount: Math.round(orderAmountFinal * 100),
    currency: "INR",
    coinsApplied,
  });

  return NextResponse.json({
    txnToken: init.txnToken,
    orderId,
    mid: paytmMid(),
    amount: orderAmountFinal,
    mode: paytmMode(),
    scriptBase: paytmBase(),
    tier, billingPeriod, coinsApplied,
  });
}
