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
