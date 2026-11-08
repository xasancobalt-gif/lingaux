-- Persuasion hooks for product landing pages (admin-controlled, optional).
ALTER TABLE "Product" ADD COLUMN "urgencyNote" TEXT;
ALTER TABLE "Product" ADD COLUMN "socialProofNote" TEXT;
ALTER TABLE "Product" ADD COLUMN "guaranteeNote" TEXT;