-- =============================================================================
-- Zero-Downtime Hot-Path Indexes (Non-Blocking)
-- =============================================================================
-- Creates hot-path indexes declared in server/prisma/schema.prisma using
-- `CREATE INDEX CONCURRENTLY IF NOT EXISTS` so live reads and writes are never
-- blocked by table locks.
--
-- IMPORTANT:
--   * Must be executed OUTSIDE a transaction block (do NOT wrap in BEGIN/COMMIT
--     and do NOT run through `prisma migrate deploy`, which wraps SQL in a
--     transaction).
--   * Idempotent and safe to re-run.
--   * Run directly against PostgreSQL with:
--       psql "$DATABASE_URL" -f server/prisma/scripts/add-hot-path-indexes-concurrently.sql
--   * If an index build is interrupted, PostgreSQL may leave an INVALID index.
--     Verify with:
--       SELECT indexrelid::regclass, indisvalid FROM pg_index WHERE NOT indisvalid;
--     and drop/re-run if needed:
--       DROP INDEX CONCURRENTLY IF EXISTS "<index_name>";
-- =============================================================================

-- Order hot paths (recent orders, status-filtered dashboards, phone lookup)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_created_at_idx"
  ON "Order" ("created_at");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_status_created_at_idx"
  ON "Order" ("status", "created_at");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_customer_phone_idx"
  ON "Order" ("customer_phone");

-- InventoryItem hot path (low-stock / out-of-stock queries)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "InventoryItem_stock_idx"
  ON "InventoryItem" ("stock");

-- CartItem hot path (active cart lookup by session excluding soft-deleted rows)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "CartItem_session_id_deleted_at_idx"
  ON "CartItem" ("session_id", "deleted_at");

-- Notification hot path (active unread notifications ordered by recency)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Notification_deletedAt_isRead_createdAt_idx"
  ON "Notification" ("deletedAt", "isRead", "createdAt");
