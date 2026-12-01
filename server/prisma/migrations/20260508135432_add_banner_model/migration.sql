-- CreateEnum
CREATE TYPE "BannerStatus" AS ENUM ('active', 'inactive', 'scheduled');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Banner" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "description" TEXT,
    "image" TEXT,
    "imageKitId" TEXT,
    "primary_link" TEXT NOT NULL,
    "primary_label" TEXT NOT NULL,
    "secondary_link" TEXT,
    "secondary_label" TEXT,
    "status" "BannerStatus" NOT NULL DEFAULT 'inactive',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Banner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Banner_status_idx" ON "Banner"("status");

-- CreateIndex
CREATE INDEX "Banner_sort_order_idx" ON "Banner"("sort_order");

-- CreateIndex
CREATE INDEX "Banner_start_date_end_date_idx" ON "Banner"("start_date", "end_date");
