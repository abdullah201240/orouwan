-- CreateEnum
CREATE TYPE "SizeUnit" AS ENUM ('cm', 'inch', 'both');

-- CreateTable
CREATE TABLE "SizeChart" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "unit" "SizeUnit" NOT NULL DEFAULT 'cm',
    "sizes" JSONB NOT NULL,
    "measurements" JSONB NOT NULL,
    "fitGuideImage" TEXT,
    "fitGuideImageKitId" TEXT,
    "categoryId" TEXT,
    "status" "CategoryStatus" NOT NULL DEFAULT 'draft',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SizeChart_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SizeChart_slug_key" ON "SizeChart"("slug");

-- CreateIndex
CREATE INDEX "SizeChart_slug_idx" ON "SizeChart"("slug");

-- CreateIndex
CREATE INDEX "SizeChart_categoryId_idx" ON "SizeChart"("categoryId");

-- CreateIndex
CREATE INDEX "SizeChart_status_idx" ON "SizeChart"("status");

-- CreateIndex
CREATE INDEX "SizeChart_deletedAt_idx" ON "SizeChart"("deletedAt");

-- AddForeignKey
ALTER TABLE "SizeChart" ADD CONSTRAINT "SizeChart_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
