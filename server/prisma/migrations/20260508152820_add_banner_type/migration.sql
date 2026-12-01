-- CreateEnum
CREATE TYPE "BannerType" AS ENUM ('hero', 'top');

-- AlterTable
ALTER TABLE "Banner" ADD COLUMN     "type" "BannerType" NOT NULL DEFAULT 'hero';

-- CreateIndex
CREATE INDEX "Banner_type_idx" ON "Banner"("type");
