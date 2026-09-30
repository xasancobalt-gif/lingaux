-- Run this in Supabase -> SQL Editor (production database).
-- LINGAUX : 5-tier system migrations (bundled from prisma/migrations/20260930_*).
-- One final manual run; future migrations auto-apply on production deploys.

-- ===== 20260930_referral_milestones =====
-- LINGAUX referral milestones: 20 verified + 20 first recording + 40 upgrade
ALTER TABLE "Referral" ALTER COLUMN "coins" SET DEFAULT 0;

ALTER TABLE "CoinTransaction"
  ADD COLUMN "eventKey" TEXT;

CREATE UNIQUE INDEX "CoinTransaction_eventKey_key"
  ON "CoinTransaction"("eventKey");

-- ===== 20260930_plan_tiers =====
ALTER TABLE "Subscription"
  ADD COLUMN "billingPeriod" TEXT NOT NULL DEFAULT 'monthly';

UPDATE "Subscription"
SET "billingPeriod" = CASE
  WHEN "plan" IN ('monthly', 'annual', 'lifetime') THEN "plan"
  ELSE "billingPeriod"
END;

UPDATE "Subscription"
SET "plan" = CASE
  WHEN "billingPeriod" = 'lifetime' THEN 'lifetime'
  WHEN "plan" IN ('monthly', 'annual') THEN 'pro'
  ELSE "plan"
END;

UPDATE "User"
SET "plan" = 'pro'
WHERE "plan" NOT IN ('free', 'plus', 'pro', 'pro_max', 'lifetime');

-- ===== 20260930_lifetime_entitlement =====
ALTER TABLE "User" ADD COLUMN "lifetimeAccess" BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE "User" SET "lifetimeAccess" = TRUE WHERE "plan" = 'lifetime';

-- ===== 20260930_course_plan_gating =====
ALTER TABLE "Course"
  ADD COLUMN "minPlan" TEXT NOT NULL DEFAULT 'plus';

UPDATE "Course"
SET "minPlan" = CASE
  WHEN "free" = TRUE THEN 'free'
  WHEN LOWER("track") = 'leadership' THEN 'pro'
  ELSE 'plus'
END;

-- ===== 20260930_subscription_lifecycle =====
ALTER TABLE "User" ADD COLUMN "planExpiresAt" TIMESTAMP(3);
ALTER TABLE "Subscription" ADD COLUMN "coinsApplied" INTEGER NOT NULL DEFAULT 0;

UPDATE "User" u
SET "planExpiresAt" = s."currentPeriodEnd"
FROM (
  SELECT DISTINCT ON ("userId") "userId", "currentPeriodEnd"
  FROM "Subscription"
  WHERE "status" = 'active' AND "currentPeriodEnd" IS NOT NULL
  ORDER BY "userId", "currentPeriodEnd" DESC
) s
WHERE u.id = s."userId" AND u."plan" <> 'lifetime';

