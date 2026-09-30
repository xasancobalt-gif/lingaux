ALTER TABLE "User" ADD COLUMN "lifetimeAccess" BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE "User" SET "lifetimeAccess" = TRUE WHERE "plan" = 'lifetime';
