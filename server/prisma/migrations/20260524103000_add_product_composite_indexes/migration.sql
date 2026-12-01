-- CreateProductCompositeIndexes
-- PERFORMANCE OPTIMIZATION: Add composite indexes for collection page queries

-- Index 1: Collection pages filter by categoryId + status + sort by createdAt
-- This is the MOST IMPORTANT index for /collections/{slug} pages
CREATE INDEX "Product_categoryId_status_createdAt_idx" ON "Product"("categoryId", "status", "createdAt" DESC);

-- Index 2: General product listings filter by status + sort by createdAt
-- Used for /collections/all, new arrivals, featured products
CREATE INDEX "Product_status_createdAt_idx" ON "Product"("status", "createdAt" DESC);

-- Index 3: Category + status filtering (without sorting)
-- Used for category product counts and filtered queries
CREATE INDEX "Product_categoryId_status_idx" ON "Product"("categoryId", "status");

-- Index 4: Featured products query optimization
-- Used for homepage featured products section
CREATE INDEX "Product_isFeatured_status_idx" ON "Product"("isFeatured", "status");

-- Index 5: Fabric filtering optimization
-- Used for fabric-based filtering
CREATE INDEX "Product_fabricId_status_idx" ON "Product"("fabricId", "status") WHERE "fabricId" IS NOT NULL;
