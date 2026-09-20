-- Run this in Supabase -> SQL Editor (production database).
-- LINGAUX : User.phone for payment receipts (Cashfree/Razorpay require customer_phone).
-- Safe to re-run? YES - idempotent.

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phone" TEXT;
