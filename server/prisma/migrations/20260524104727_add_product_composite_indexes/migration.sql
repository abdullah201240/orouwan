-- Add composite indexes for product queries

CREATE INDEX IF NOT EXISTS "Product_categoryId_status_createdAt_idx" ON "Product"("categoryId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "Product_status_createdAt_idx" ON "Product"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "Product_categoryId_status_idx" ON "Product"("categoryId", "status");
CREATE INDEX IF NOT EXISTS "Product_isFeatured_status_idx" ON "Product"("isFeatured", "status");
CREATE INDEX IF NOT EXISTS "Product_fabricId_status_idx" ON "Product"("fabricId", "status");
