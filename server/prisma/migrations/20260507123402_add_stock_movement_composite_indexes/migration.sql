-- CreateIndex
CREATE INDEX "StockMovement_stock_id_timestamp_idx" ON "StockMovement"("stock_id", "timestamp");

-- CreateIndex
CREATE INDEX "StockMovement_stock_id_movement_type_timestamp_idx" ON "StockMovement"("stock_id", "movement_type", "timestamp");
