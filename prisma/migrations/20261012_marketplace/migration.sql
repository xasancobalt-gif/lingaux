-- Run in Supabase -> SQL Editor (one-time; also committed as a Prisma migration
-- so production deploys apply it automatically).
-- LINGAUX Marketplace: expanded Product catalog + ProductOrder + Category.

ALTER TABLE "Product" ADD COLUMN "shortDesc" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN "fullDesc" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'general';
ALTER TABLE "Product" ADD COLUMN "subcategory" TEXT;
ALTER TABLE "Product" ADD COLUMN "gallery" TEXT;
ALTER TABLE "Product" ADD COLUMN "filePath" TEXT;
ALTER TABLE "Product" ADD COLUMN "fileName" TEXT;
ALTER TABLE "Product" ADD COLUMN "regularPrice" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN "salePrice" INTEGER;
ALTER TABLE "Product" ADD COLUMN "format" TEXT NOT NULL DEFAULT 'PDF';
ALTER TABLE "Product" ADD COLUMN "whatsIncluded" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN "targetAudience" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN "benefits" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN "requirements" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN "license" TEXT NOT NULL DEFAULT 'Personal use';
ALTER TABLE "Product" ADD COLUMN "relatedSlugs" TEXT;
ALTER TABLE "Product" ADD COLUMN "bumpSlug" TEXT;
ALTER TABLE "Product" ADD COLUMN "seoTitle" TEXT;
ALTER TABLE "Product" ADD COLUMN "seoDescription" TEXT;
ALTER TABLE "Product" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'draft';
ALTER TABLE "Product" ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Product" SET "regularPrice" = "price", "fullDesc" = COALESCE("description", '') WHERE true;

CREATE TABLE IF NOT EXISTS "ProductOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "provider" TEXT NOT NULL,
    "providerId" TEXT,
    "coinsApplied" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductOrder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductOrder_providerId_key" ON "ProductOrder"("providerId");
CREATE INDEX "ProductOrder_userId_idx" ON "ProductOrder"("userId");

ALTER TABLE "ProductOrder" ADD CONSTRAINT "ProductOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductOrder" ADD CONSTRAINT "ProductOrder_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Retire the stale subscription-era product rows (replaced by marketplace catalog).
UPDATE "Product" SET "isActive" = false WHERE "slug" IN ('pro-monthly','pro-annual','plus-monthly','plus-annual','pro-max-monthly','lifetime');
