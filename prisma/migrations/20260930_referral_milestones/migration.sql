-- LINGAUX referral milestones: 20 verified + 20 first recording + 40 upgrade
ALTER TABLE "Referral" ALTER COLUMN "coins" SET DEFAULT 0;

ALTER TABLE "CoinTransaction"
  ADD COLUMN "eventKey" TEXT;

CREATE UNIQUE INDEX "CoinTransaction_eventKey_key"
  ON "CoinTransaction"("eventKey");
