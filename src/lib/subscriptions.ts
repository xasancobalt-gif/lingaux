import { prisma } from "@/lib/prisma";
import { higherAccessTier, normalizeAccessTier, subscriptionEnd, type AccessTier, type BillingPeriod } from "@/lib/plans";

const RESERVATION_MS = 24 * 60 * 60 * 1000;

export async function availableCoins(userId: string, currentBalance: number): Promise<number> {
  const cutoff = new Date(Date.now() - RESERVATION_MS);
  const reserved = await prisma.subscription.aggregate({
    _sum: { coinsApplied: true },
    where: {
      userId,
      status: "pending_checkout",
      createdAt: { gte: cutoff },
    },
  });
  return Math.max(0, currentBalance - (reserved._sum.coinsApplied || 0));
}

export async function createPendingSubscription(args: {
  userId: string;
  provider: string;
  providerId: string;
  plan: AccessTier;
  billingPeriod: BillingPeriod;
  amount: number;
  currency: string;
  coinsApplied?: number;
}) {
  return prisma.subscription.upsert({
    where: { provider_providerId: { provider: args.provider, providerId: args.providerId } },
    update: {
      plan: args.plan,
      billingPeriod: args.billingPeriod,
      status: "pending_checkout",
      amount: args.amount,
      currency: args.currency,
      coinsApplied: args.coinsApplied || 0,
    },
    create: {
      userId: args.userId,
      provider: args.provider,
      providerId: args.providerId,
      plan: args.plan,
      billingPeriod: args.billingPeriod,
      status: "pending_checkout",
      amount: args.amount,
      currency: args.currency,
      coinsApplied: args.coinsApplied || 0,
    },
  });
}

export async function activatePendingSubscription(provider: string, providerId: string) {
  let activated = false;
  const result = await prisma.$transaction(async (tx) => {
    let sub = await tx.subscription.findUnique({
      where: { provider_providerId: { provider, providerId } },
    });
    if (!sub) throw new Error("PENDING_SUBSCRIPTION_NOT_FOUND");
    // The user row is our wallet + entitlement mutex. Re-read the subscription
    // after obtaining it to prevent simultaneous callbacks consuming coins or
    // activating the same provider order twice.
    await tx.$queryRawUnsafe('SELECT "id" FROM "User" WHERE "id" = $1 FOR UPDATE',sub.userId);
    sub=await tx.subscription.findUnique({
      where:{provider_providerId:{provider,providerId}},
    });
    if(!sub)throw new Error("PENDING_SUBSCRIPTION_NOT_FOUND");
    if (sub.status === "active") return sub;
    if (sub.status !== "pending_checkout") throw new Error("SUBSCRIPTION_NOT_PENDING_CHECKOUT");
    if (!sub.providerId || sub.amount == null || sub.amount <= 0 || !["INR", "USD"].includes(sub.currency || "")) {
      throw new Error("SUBSCRIPTION_PAYMENT_DETAILS_INVALID");
    }

    const user = await tx.user.findUnique({ where: { id: sub.userId } });
    if (!user) throw new Error("USER_NOT_FOUND");

    if (sub.coinsApplied > 0) {
      if (user.coins < sub.coinsApplied) throw new Error("RESERVED_COINS_UNAVAILABLE");
      await tx.user.update({
        where: { id: user.id },
        data: { coins: { decrement: sub.coinsApplied } },
      });
      await tx.coinTransaction.create({
        data: {
          userId: user.id,
          amount: -sub.coinsApplied,
          reason: "subscription-partial",
          meta: `${sub.plan}:${sub.billingPeriod}`,
          eventKey: `subscription:${provider}:${providerId}:coins`,
        },
      });
    }

    const incoming = normalizeAccessTier(sub.plan);
    const buyingLifetime = incoming === "lifetime";
    const lifetimeAccess = user.lifetimeAccess || buyingLifetime;
    const current = normalizeAccessTier(user.plan);
    const currentStillActive = !!user.planExpiresAt && user.planExpiresAt.getTime() > Date.now();
    const renewalBase =
      current === incoming && currentStillActive && user.planExpiresAt
        ? user.planExpiresAt
        : new Date();
    const periodEnd = subscriptionEnd(sub.billingPeriod as BillingPeriod, renewalBase);

    // A temporary higher tier can coexist with permanent Lifetime.
    // Example: active Pro Max + Lifetime purchase keeps Max until its paid
    // period ends, then Auth.js falls back to Lifetime automatically.
    const keepCurrentMax = buyingLifetime && current === "pro_max" && currentStillActive;
    const nextTier = keepCurrentMax ? "pro_max" : higherAccessTier(user.plan, incoming);
    const nextExpiry =
      nextTier === "lifetime" || nextTier === "free"
        ? null
        : (nextTier === incoming ? periodEnd : user.planExpiresAt);

    await tx.subscription.update({
      where: { id: sub.id },
      data: { status: "active", currentPeriodEnd: periodEnd },
    });
    await tx.user.update({
      where: { id: user.id },
      data: { plan: nextTier, planExpiresAt: nextExpiry, lifetimeAccess },
    });
    activated = true;
    return { ...sub, status: "active", currentPeriodEnd: periodEnd };
  });

  if (activated) {
    try {
      const { awardReferralMilestone } = await import("@/lib/referral");
      await awardReferralMilestone(result.userId, "upgrade");
    } catch {}
    try {
      const user = await prisma.user.findUnique({ where: { id: result.userId }, select: { email: true } });
      if (user?.email) {
        const { sendUpgradeEmail } = await import("@/lib/email");
        await sendUpgradeEmail(user.email, `${result.plan} ${result.billingPeriod}`);
      }
    } catch {}
  }
  return result;
}

export async function expirePaidPlanIfNeeded(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, plan: true, planExpiresAt: true, lifetimeAccess: true, role: true },
  });
  if (!user) return null;
  if (!user.planExpiresAt || user.plan === "free" || user.plan === "lifetime") return user.plan;
  if (user.planExpiresAt.getTime() > Date.now()) return user.plan;
  // Staff/manual grants with no expiry are preserved; paid expired access falls back to free.
  const fallback = user.lifetimeAccess ? "lifetime" : "free";
  await prisma.user.update({
    where: { id: user.id },
    data: { plan: fallback, planExpiresAt: null },
  });
  return fallback;
}
