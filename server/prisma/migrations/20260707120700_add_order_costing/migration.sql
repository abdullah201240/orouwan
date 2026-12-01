-- CreateTable
CREATE TABLE "order_costing" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "product_cost" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "marketing_cost" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "actual_shipping_cost" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "other_costs" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_costing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_costing_order_id_key" ON "order_costing"("order_id");

-- AddForeignKey
ALTER TABLE "order_costing" ADD CONSTRAINT "order_costing_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
