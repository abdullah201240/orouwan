-- AlterTable
-- Add is_first_order_only field to Discount table
ALTER TABLE "Discount" ADD COLUMN IF NOT EXISTS "is_first_order_only" BOOLEAN NOT NULL DEFAULT false;
