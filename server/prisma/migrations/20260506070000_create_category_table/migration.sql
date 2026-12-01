-- CreateCategoryTable
CREATE TYPE "CategoryStatus" AS ENUM ('active', 'draft', 'inactive');

CREATE TABLE "Category" (
    "id" UUID NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL UNIQUE,
    "description" TEXT,
    "pageTitle" TEXT,
    "image" TEXT,
    "imageKitId" TEXT,
    "status" "CategoryStatus" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "Category_slug_idx" ON "Category"("slug");
CREATE INDEX "Category_status_idx" ON "Category"("status");