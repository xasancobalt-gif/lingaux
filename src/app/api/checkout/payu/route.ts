export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { availableCoins, createPendingSubscription } from "@/lib/subscriptions";
import { canPurchaseTier, isValidCheckout, maxCoinsForSubscription } from "@/lib/plans";
import { createPayURequestHash, getPayUEnvironment, getPayUPaymentUrl, getPayUPlan, isPayUConfigured } from "@/lib/payu";
import { z } from "zod";
import { appOrigin } from "@/lib/app-origin";

const schema = z.object({
  tier: z.enum(["plus", "pro", "pro_max", "lifetime"]),
  billingPeriod: z.enum(["monthly", "annual", "lifetime"]),
  phone: z.string().regex(/^\d{10}$/),
  useCoins: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isPayUConfigured()) return NextResponse.json({ error: "PayU not configured.", code: "NOT_CONFIGURED" }, { status: 503 });

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success || !isValidCheckout(parsed.data.tier, parsed.data.billingPeriod)) {
    return NextResponse.json({ error: "Invalid checkout details" }, { status: 400 });
  }

  const { tier, billingPeriod, phone } = parsed.data;
  const userId = (session.user as any).id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, coins: true, plan: true, lifetimeAccess: true },
  });
  if (!user?.email) return NextResponse.json({ error: "User not found" }, { status: 404 });
  if (!canPurchaseTier(user.plan, tier, user.lifetimeAccess)) {
    return NextResponse.json({ error: "This plan would not increase your current access.", code: "INVALID_DOWNGRADE" }, { status: 409 });
  }

  const cfg = getPayUPlan(tier, billingPeriod);
  const spendableCoins = await availableCoins(user.id, user.coins);
  const coinsApplied = parsed.data.useCoins ? Math.min(spendableCoins, maxCoinsForSubscription(cfg.amount)) : 0;
  const finalRupees = cfg.amount - coinsApplied;
  if (finalRupees <= 0) return NextResponse.json({ error: "Invalid payable amount" }, { status: 400 });

  const txnid = `LINGAUX_${Date.now()}_${user.id.slice(-8)}`;
  const amount = finalRupees.toFixed(2);
  const firstname = (user.name || session.user.name || "LINGAUX User").trim().split(/\s+/)[0].slice(0, 60);
  // Use the exact origin that started checkout. PayU POSTs to surl/furl, so an
  // intermediate www/apex/auth-url redirect can turn the return into a 405.
  const origin = appOrigin();
  const callback = `${origin}/api/checkout/payu/callback`;
  const key = process.env.PAYU_KEY!;

  const fields: Record<string, string> = {
    key,
    txnid,
    amount,
    productinfo: cfg.productInfo,
    firstname,
    email: user.email,
    phone,
    surl: callback,
    furl: callback,
    udf1: user.id,
    udf2: tier,
    udf3: billingPeriod,
    udf4: String(coinsApplied),
    udf5: "",
  };
  fields.hash = createPayURequestHash(fields as any);

  await createPendingSubscription({
    userId: user.id,
    provider: "payu",
    providerId: txnid,
    plan: tier,
    billingPeriod,
    amount: Math.round(finalRupees * 100),
    currency: "INR",
    coinsApplied,
  });

  await prisma.user.update({ where: { id: user.id }, data: { phone } }).catch(() => {});

  return NextResponse.json({
    action: getPayUPaymentUrl(),
    method: "POST",
    fields,
    mode: getPayUEnvironment(),
    txnid,
    coinsApplied,
  });
}
