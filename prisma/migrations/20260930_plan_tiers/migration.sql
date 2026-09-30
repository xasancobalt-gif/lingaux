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
