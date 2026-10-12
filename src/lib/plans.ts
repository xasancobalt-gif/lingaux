export const ACCESS_TIERS = ["free", "plus", "pro", "pro_max", "lifetime"] as const;
export type AccessTier = typeof ACCESS_TIERS[number];

export const BILLING_PERIODS = ["monthly", "annual", "lifetime"] as const;
export type BillingPeriod = typeof BILLING_PERIODS[number];

export type PaidTier = "plus" | "pro" | "pro_max";
export type CheckoutTier = PaidTier | "lifetime";

export const PLAN_PRICING = {
  plus: {
    monthly: { INR: 149, USD: 4.99 },
    annual: { INR: 1199, USD: 39.99 },
  },
  pro: {
    monthly: { INR: 299, USD: 8.99 },
    annual: { INR: 2399, USD: 71.99 },
  },
  pro_max: {
    monthly: { INR: 499, USD: 14.99 },
    annual: { INR: 3999, USD: 119.99 },
  },
  lifetime: {
    lifetime: { INR: 5999, USD: 79.99 },
  },
} as const;

export const PLAN_ENTITLEMENTS = {
  free: {
    tripleScansPerMonth: 2,
    peerSecondsPerDay: 180,
    peerChat: false,
    historyDays: 7,
    deepAI: false,
    aiCoachDepth: "brief",
    academyLevel: "starter",
    gamesLevel: "basic",
  },
  plus: {
    tripleScansPerMonth: 8,
    peerSecondsPerDay: 900,
    peerChat: false,
    historyDays: 90,
    deepAI: false,
    aiCoachDepth: "standard",
    academyLevel: "standard",
    gamesLevel: "full",
  },
  pro: {
    tripleScansPerMonth: 30,
    peerSecondsPerDay: null,
    peerChat: true,
    historyDays: null,
    deepAI: true,
    aiCoachDepth: "advanced",
    academyLevel: "full",
    gamesLevel: "full",
  },
  pro_max: {
    tripleScansPerMonth: 90,
    peerSecondsPerDay: null,
    peerChat: true,
    historyDays: null,
    deepAI: true,
    aiCoachDepth: "advanced",
    academyLevel: "full",
    gamesLevel: "full",
  },
  lifetime: {
    // Lifetime permanently receives Pro-level entitlements, not Pro Max.
    tripleScansPerMonth: 30,
    peerSecondsPerDay: null,
    peerChat: true,
    historyDays: null,
    deepAI: true,
    aiCoachDepth: "advanced",
    academyLevel: "full",
    gamesLevel: "full",
  },
} as const;

export function normalizeAccessTier(plan?: string | null): AccessTier {
  if (plan === "plus" || plan === "pro" || plan === "pro_max" || plan === "lifetime") return plan;
  return "free";
}

export function entitlementsFor(plan?: string | null) {
  return PLAN_ENTITLEMENTS[normalizeAccessTier(plan)];
}

/**
 * Compute effective access at the point of use. A JWT refresh is not a
 * guarantee that an API was called after payment expiry; some server routes
 * read User.plan directly. Lifetime access survives temporary upgrades.
 */
export function effectiveAccessTier(
  plan: string | null | undefined,
  expiresAt: Date | string | null | undefined,
  lifetimeAccess = false,
  now = Date.now(),
): AccessTier {
  const current = normalizeAccessTier(plan);
  if (current === "lifetime") return current;
  if (expiresAt && new Date(expiresAt).getTime() <= now) {
    return lifetimeAccess ? "lifetime" : "free";
  }
  return current;
}

const TIER_RANK: Record<AccessTier, number> = { free: 0, plus: 1, pro: 2, lifetime: 2, pro_max: 3 };

export function hasAtLeast(plan: string | null | undefined, minimum: "plus" | "pro" | "pro_max"): boolean {
  return TIER_RANK[normalizeAccessTier(plan)] >= TIER_RANK[minimum];
}

export function higherAccessTier(current: string | null | undefined, incoming: AccessTier): AccessTier {
  const a = normalizeAccessTier(current);
  return TIER_RANK[a] >= TIER_RANK[incoming] ? a : incoming;
}

export function canPurchaseTier(
  currentPlan: string | null | undefined,
  incoming: CheckoutTier,
  lifetimeAccess = false
): boolean {
  const current = normalizeAccessTier(currentPlan);

  // Lifetime may be added once beneath any temporary tier, including Pro Max.
  if (incoming === "lifetime") return !lifetimeAccess;

  // A Lifetime owner only has a meaningful recurring upgrade to Pro Max.
  if (lifetimeAccess || current === "lifetime") return incoming === "pro_max";

  // Same-tier renewal and upward upgrades are valid; downward purchases are not.
  return TIER_RANK[incoming] >= TIER_RANK[current];
}

export function isValidCheckout(tier: CheckoutTier, billingPeriod: BillingPeriod): boolean {
  return tier === "lifetime" ? billingPeriod === "lifetime" : billingPeriod === "monthly" || billingPeriod === "annual";
}

export function priceInr(tier: CheckoutTier, billingPeriod: BillingPeriod): number {
  if (tier === "lifetime") return PLAN_PRICING.lifetime.lifetime.INR;
  if (billingPeriod === "lifetime") throw new Error("Lifetime billing is only valid for lifetime tier");
  return PLAN_PRICING[tier][billingPeriod].INR;
}

export function priceUsd(tier: PaidTier, billingPeriod: "monthly" | "annual"): number {
  return PLAN_PRICING[tier][billingPeriod].USD;
}

export function subscriptionEnd(billingPeriod: BillingPeriod, from: Date = new Date()): Date | null {
  if (billingPeriod === "lifetime") return null;
  return new Date(from.getTime() + (billingPeriod === "annual" ? 365 : 30) * 24 * 60 * 60 * 1000);
}

export const MAX_SUBSCRIPTION_COIN_SHARE = 0.5;

export function maxCoinsForSubscription(inrPrice: number): number {
  return Math.floor(inrPrice * MAX_SUBSCRIPTION_COIN_SHARE);
}
