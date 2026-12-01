-- CreateTable
CREATE TABLE "Fabric" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "composition" TEXT,
    "weight" TEXT,
    "width" TEXT,
    "image" TEXT,
    "imageKitId" TEXT,
    "status" "CategoryStatus" NOT NULL DEFAULT 'draft',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Fabric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Fabric_slug_key" ON "Fabric"("slug");

-- CreateIndex
CREATE INDEX "Fabric_slug_idx" ON "Fabric"("slug");

-- CreateIndex
CREATE INDEX "Fabric_status_idx" ON "Fabric"("status");

-- CreateIndex
CREATE INDEX "Fabric_deletedAt_idx" ON "Fabric"("deletedAt");
