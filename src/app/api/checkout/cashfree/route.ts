export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({ plan: z.enum(["monthly","annual","lifetime"]), phone: z.string().regex(/^\+?\d{10,15}$/), useCoins: z.boolean().optional() });
// Must match subscription priceMap (INR).
const AMOUNTS: Record<string, number> = { monthly: 199, annual: 1600, lifetime: 3999 };

function baseUrl(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "lingaux.online";
  return `${proto}://${host}`;
}

// POST /api/checkout/cashfree { plan } — create a Cashfree PG order and
// return its paymentSessionId for cashfree.js checkout.
// Env: CASHFREE_APP_ID, CASHFREE_SECRET_KEY, CASHFREE_ENV=sandbox|production.
export async function POST(req: NextRequest){
  const session = await auth();
  if(!session?.user?.email) return NextResponse.json({error:"Unauthorized"},{status:401});
  const parsed = schema.safeParse(await req.json().catch(()=>({})));
  if(!parsed.success) return NextResponse.json({error:"Invalid plan"},{status:400});

  const appId = process.env.CASHFREE_APP_ID;
  const secret = process.env.CASHFREE_SECRET_KEY;
  if(!appId || !secret){
    return NextResponse.json({ error:"Cashfree not configured.", code:"NOT_CONFIGURED" }, {status:503});
  }
  const mode = process.env.CASHFREE_ENV === "production" ? "production" : "sandbox";
  const apiBase = mode === "production" ? "https://api.cashfree.com" : "https://sandbox.cashfree.com";

  const user = await prisma.user.findUnique({ where:{ email: session.user.email.toLowerCase() } });
  if(!user) return NextResponse.json({error:"User not found"},{status:404});

  const { plan, phone } = parsed.data;
  // Persist phone for receipts (first time only keeps existing values)
  if(!user.phone){
    await prisma.user.update({ where:{ id: user.id }, data:{ phone } }).catch(()=>{});
  }

  // Coins applied BEFORE checkout: deduct server-side, shrink the order amount.
  // Full cover (coins >= price) grants Pro directly — no checkout at all.
  if (parsed.data.useCoins && user.coins > 0) {
    const price = AMOUNTS[plan];
    const coinsUsed = Math.min(user.coins, price);
    await prisma.$transaction([
      prisma.user.update({ where:{ id: user.id }, data:{ coins: { decrement: coinsUsed } } }),
      prisma.coinTransaction.create({ data:{ userId: user.id, amount: -coinsUsed, reason: "subscription-partial", meta: plan } }),
    ]);
    const remaining = price - coinsUsed;
    if (remaining <= 0) {
      await prisma.subscription.create({ data:{ userId: user.id, provider: "coins", plan, status: "active", currency: "INR", amount: 0, currentPeriodEnd: plan==="lifetime" ? null : new Date(Date.now() + (plan==="annual"?365:30)*24*60*60*1000) } });
      await prisma.user.update({ where:{ id: user.id }, data:{ plan: "pro" } });
      try {
        const { sendUpgradeEmail } = await import("@/lib/email");
        await sendUpgradeEmail(user.email!, plan);
      } catch {}
      return NextResponse.json({ covered: true });
    }
    var orderAmountFinal = remaining;
  } else {
    var orderAmountFinal = AMOUNTS[plan];
  }
  const orderId = `LX${Date.now()}${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const returnUrl = `${baseUrl(req)}/subscription/success?provider=cashfree&order_id=${orderId}&plan=${plan}`;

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
      }),
    });
    const j = await res.json().catch(()=>({}));
    if(!res.ok || !j?.payment_session_id){
      console.error("[cashfree] order failed", res.status, j);
      return NextResponse.json({error: j?.message || "Cashfree order failed"},{status:502});
    }
    return NextResponse.json({ paymentSessionId: j.payment_session_id, orderId, mode });
  }catch(e:any){
    console.error("[cashfree]", e?.message || e);
    return NextResponse.json({error:"Cashfree unreachable"},{status:502});
  }
}
