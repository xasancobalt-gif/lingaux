export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canPurchaseTier, isValidCheckout, priceInr } from "@/lib/plans";
import { z } from "zod";

const schema = z.object({
  provider: z.literal("bank"),
  tier: z.enum(["plus","pro","pro_max","lifetime"]),
  billingPeriod: z.enum(["monthly","annual","lifetime"]),
});

export async function POST(req: NextRequest){
  const session = await auth();
  if(!session?.user?.email) return NextResponse.json({error:"Unauthorized"},{status:401});
  const user = await prisma.user.findUnique({where:{email:session.user.email.toLowerCase()}});
  if(!user) return NextResponse.json({error:"User not found"},{status:404});

  const parsed = schema.safeParse(await req.json().catch(()=>({})));
  if(!parsed.success || !isValidCheckout(parsed.data.tier, parsed.data.billingPeriod)) {
    return NextResponse.json({error:"Invalid plan selection"},{status:400});
  }

  const { tier, billingPeriod } = parsed.data;
  if (!canPurchaseTier(user.plan, tier, user.lifetimeAccess)) {
    return NextResponse.json({ error:"This plan would not increase your current access.", code:"INVALID_DOWNGRADE" }, { status:409 });
  }
  const providerId = `BANK_${user.id}_${Date.now()}`;
  const price = priceInr(tier, billingPeriod);

  const sub = await prisma.subscription.create({
    data:{
      userId: user.id,
      provider: "bank",
      providerId,
      plan: tier,
      billingPeriod,
      status: "pending_bank",
      amount: price * 100,
      currency: "INR",
      coinsApplied: 0,
      currentPeriodEnd: null,
    }
  });

  return NextResponse.json({subscription: sub, status:"pending_bank", plan:user.plan}, {status:201});
}

export async function GET(){
  const session = await auth();
  if(!session?.user?.email) return NextResponse.json({error:"Unauthorized"},{status:401});
  const user = await prisma.user.findUnique({where:{email:session.user.email.toLowerCase()}});
  const subs = await prisma.subscription.findMany({where:{userId:user?.id}, orderBy:{createdAt:"desc"}});
  return NextResponse.json({subscriptions: subs});
}
