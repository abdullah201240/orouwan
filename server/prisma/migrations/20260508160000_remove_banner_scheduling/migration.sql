-- Migration: Remove banner scheduling columns
-- Created at: 2026-05-08

BEGIN;

-- Drop the start_date and end_date columns from Banner table
ALTER TABLE "Banner" DROP COLUMN IF EXISTS "start_date";
ALTER TABLE "Banner" DROP COLUMN IF EXISTS "end_date";

-- Drop the composite index on startDate and endDate
DROP INDEX IF EXISTS "Banner_startDate_endDate_idx";

COMMIT;