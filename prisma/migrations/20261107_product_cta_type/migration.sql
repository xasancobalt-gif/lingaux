-- Product call-to-action control: "buy" products run the payment flow;
-- "access" products open a direct link with no payment (e.g. the platform itself).
ALTER TABLE "Product" ADD COLUMN "ctaType" TEXT NOT NULL DEFAULT 'buy';
ALTER TABLE "Product" ADD COLUMN "ctaLabel" TEXT;