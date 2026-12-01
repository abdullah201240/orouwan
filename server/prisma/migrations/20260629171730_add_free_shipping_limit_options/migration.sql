-- AlterTable
ALTER TABLE "ShippingSettings" ADD COLUMN     "free_shipping_order_limit" INTEGER DEFAULT 0,
ADD COLUMN     "is_first_order_free_shipping_enabled" BOOLEAN NOT NULL DEFAULT false;
