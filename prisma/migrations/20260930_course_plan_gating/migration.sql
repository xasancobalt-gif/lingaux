ALTER TABLE "Course"
  ADD COLUMN "minPlan" TEXT NOT NULL DEFAULT 'plus';

UPDATE "Course"
SET "minPlan" = CASE
  WHEN "free" = TRUE THEN 'free'
  WHEN LOWER("track") = 'leadership' THEN 'pro'
  ELSE 'plus'
END;
