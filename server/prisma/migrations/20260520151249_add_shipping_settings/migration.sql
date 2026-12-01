-- CreateTable
CREATE TABLE "ShippingSettings" (
    "id" TEXT NOT NULL,
    "free_shipping_threshold" DECIMAL(10,2) NOT NULL DEFAULT 3000.00,
    "dhaka_rate" DECIMAL(10,2) NOT NULL DEFAULT 80.00,
    "sub_dhaka_rate" DECIMAL(10,2) NOT NULL DEFAULT 100.00,
    "outside_dhaka_rate" DECIMAL(10,2) NOT NULL DEFAULT 130.00,
    "is_free_shipping_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShippingSettings_pkey" PRIMARY KEY ("id")
);
