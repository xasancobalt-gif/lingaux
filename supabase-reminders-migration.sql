-- Run this in Supabase -> SQL Editor (production database).
-- LINGAUX : email reminders (User.reminderOptIn + ReminderLog dedupe table).
-- Safe to re-run? YES - idempotent.

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "reminderOptIn" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS "ReminderLog" (
    "id"     TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type"   TEXT NOT NULL,
    "day"    TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReminderLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ReminderLog_userId_type_day_key" ON "ReminderLog"("userId", "type", "day");
CREATE INDEX IF NOT EXISTS "ReminderLog_userId_idx" ON "ReminderLog"("userId");

ALTER TABLE "ReminderLog" ADD CONSTRAINT "ReminderLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
