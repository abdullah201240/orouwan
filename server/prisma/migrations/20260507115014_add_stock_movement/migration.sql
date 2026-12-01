-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "stock_id" TEXT NOT NULL,
    "movement_type" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "previous_quantity" INTEGER NOT NULL,
    "new_quantity" INTEGER NOT NULL,
    "buying_price" DECIMAL(10,2),
    "selling_price" DECIMAL(10,2),
    "reason" TEXT NOT NULL,
    "reference" TEXT,
    "user_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StockMovement_stock_id_idx" ON "StockMovement"("stock_id");

-- CreateIndex
CREATE INDEX "StockMovement_movement_type_idx" ON "StockMovement"("movement_type");

-- CreateIndex
CREATE INDEX "StockMovement_timestamp_idx" ON "StockMovement"("timestamp");

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_stock_id_fkey" FOREIGN KEY ("stock_id") REFERENCES "InventoryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
