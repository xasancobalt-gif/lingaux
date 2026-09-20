-- Run this in Supabase -> SQL Editor (production database).
-- LINGAUX Games : GamePlay table for per-game XP ledger.
-- Safe to re-run? YES - idempotent.

CREATE TABLE IF NOT EXISTS "GamePlay" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "game" TEXT NOT NULL,
  "correct" INTEGER NOT NULL DEFAULT 0,
  "total" INTEGER NOT NULL DEFAULT 0,
  "xp" INTEGER NOT NULL DEFAULT 0,
  "perfect" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GamePlay_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "GamePlay_userId_createdAt_idx" ON "GamePlay"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "GamePlay_game_idx" ON "GamePlay"("game");