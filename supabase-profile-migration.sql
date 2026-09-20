-- Run this in Supabase -> SQL Editor (production database).
-- LINGAUX : profile fields (phone + birthDate + address).
-- Safe to re-run? YES - idempotent.

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phone" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "birthDate" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "address" TEXT;
