-- AlterTable
-- This migration adds the is_first_order_only field to Discount table
-- Note: This column already exists in the database (was added via db push previously)
-- This migration is created to properly track it in the migration history
ALTER TABLE "Discount" ADD COLUMN IF NOT EXISTS "is_first_order_only" BOOLEAN NOT NULL DEFAULT false;
