export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { availableCoins, createPendingSubscription } from "@/lib/subscriptions";
import { canPurchaseTier, isValidCheckout, maxCoinsForSubscription, priceInr } from "@/lib/plans";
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

export async function POST(req: NextRequest){
  const session = await auth();
  if(!session?.user?.email) return NextResponse.json({error:"Unauthorized"},{status:401});
  const parsed = schema.safeParse(await req.json().catch(()=>({})));
  if(!parsed.success || !isValidCheckout(parsed.data.tier, parsed.data.billingPeriod)) {
    return NextResponse.json({error:"Invalid plan selection"},{status:400});
  }

  const appId = process.env.CASHFREE_APP_ID;
  const secret = process.env.CASHFREE_SECRET_KEY;
  if(!appId || !secret){
    return NextResponse.json({ error:"Cashfree not configured.", code:"NOT_CONFIGURED" }, {status:503});
  }
  const mode = process.env.CASHFREE_ENV === "production" ? "production" : "sandbox";
  const apiBase = mode === "production" ? "https://api.cashfree.com" : "https://sandbox.cashfree.com";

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

  const orderId = `LX_${tier.toUpperCase()}_${billingPeriod.toUpperCase()}_${Date.now()}_${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const returnUrl = `${baseUrl(req)}/subscription/success?provider=cashfree&order_id=${orderId}`;

  try{
    const res = await fetch(`${apiBase}/pg/orders`,{
      method:"POST",
      headers:{ "Content-Type":"application/json", "x-client-id":appId, "x-client-secret":secret, "x-api-version":"2023-08-01" },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: orderAmountFinal,
        order_currency: "INR",
        customer_details: { customer_id: user.id, customer_email: user.email, customer_name: user.name || undefined, customer_phone: phone },
        order_meta: { return_url: returnUrl },
        order_note: `LINGAUX ${tier} ${billingPeriod}`,
      }),
    });
    const j = await res.json().catch(()=>({}));
    if(!res.ok || !j?.payment_session_id){
      console.error("[cashfree] order failed", res.status, j);
      return NextResponse.json({error: j?.message || "Cashfree order failed"},{status:502});
    }

    await createPendingSubscription({
      userId: user.id,
      provider: "cashfree",
      providerId: orderId,
      plan: tier,
      billingPeriod,
      amount: Math.round(orderAmountFinal * 100),
      currency: "INR",
      coinsApplied,
    });

    return NextResponse.json({ paymentSessionId: j.payment_session_id, orderId, mode, tier, billingPeriod, coinsApplied });
  }catch(e:any){
    console.error("[cashfree]", e?.message || e);
    return NextResponse.json({error:"Cashfree unreachable"},{status:502});
  }
}
