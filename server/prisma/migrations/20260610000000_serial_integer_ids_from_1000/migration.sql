-- =============================================================
-- SERIAL INTEGER IDs MIGRATION (Data-preserving)
-- Strategy: add _new_id INT columns, assign sequential values
-- starting from 1000, update all FK columns, drop old UUID
-- columns, rename new columns, restore PKs and FKs.
-- Sequences are created so future inserts auto-increment.
-- =============================================================

-- -------------------------------------------------------
-- STEP 1: Drop all FK constraints to allow column changes
-- -------------------------------------------------------
ALTER TABLE "Designation" DROP CONSTRAINT IF EXISTS "Designation_departmentId_fkey";
ALTER TABLE "Employee" DROP CONSTRAINT IF EXISTS "Employee_departmentId_fkey";
ALTER TABLE "Employee" DROP CONSTRAINT IF EXISTS "Employee_designationId_fkey";
ALTER TABLE "Subcategory" DROP CONSTRAINT IF EXISTS "Subcategory_categoryId_fkey";
ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_categoryId_fkey";
ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_fabricId_fkey";
ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_sizeChartId_fkey";
ALTER TABLE "ProductVariant" DROP CONSTRAINT IF EXISTS "ProductVariant_productId_fkey";
ALTER TABLE "ProductVariant" DROP CONSTRAINT IF EXISTS "ProductVariant_colorId_fkey";
ALTER TABLE "ProductImage" DROP CONSTRAINT IF EXISTS "ProductImage_variantId_fkey";
ALTER TABLE "InventoryItem" DROP CONSTRAINT IF EXISTS "InventoryItem_variantId_fkey";
ALTER TABLE "StockMovement" DROP CONSTRAINT IF EXISTS "StockMovement_stock_id_fkey";
ALTER TABLE "CartItem" DROP CONSTRAINT IF EXISTS "CartItem_variant_id_fkey";
ALTER TABLE "OrderItem" DROP CONSTRAINT IF EXISTS "OrderItem_order_id_fkey";
ALTER TABLE "SizeChart" DROP CONSTRAINT IF EXISTS "SizeChart_categoryId_fkey";
ALTER TABLE "Order" DROP CONSTRAINT IF EXISTS "Order_discount_id_fkey";
ALTER TABLE "_CategoryDiscounts" DROP CONSTRAINT IF EXISTS "_CategoryDiscounts_A_fkey";
ALTER TABLE "_CategoryDiscounts" DROP CONSTRAINT IF EXISTS "_CategoryDiscounts_B_fkey";
ALTER TABLE "_ProductDiscounts" DROP CONSTRAINT IF EXISTS "_ProductDiscounts_A_fkey";
ALTER TABLE "_ProductDiscounts" DROP CONSTRAINT IF EXISTS "_ProductDiscounts_B_fkey";

-- Also drop the unique constraint on Designation that includes departmentId
ALTER TABLE "Designation" DROP CONSTRAINT IF EXISTS "Designation_title_departmentId_key";

-- -------------------------------------------------------
-- STEP 2: Add _new_id INTEGER to all PK-changing tables
-- -------------------------------------------------------
ALTER TABLE "Department"      ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Designation"     ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Category"        ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Subcategory"     ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Color"           ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "SizeChart"       ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Fabric"          ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Product"         ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "ProductVariant"  ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "ProductImage"    ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "InventoryItem"   ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "StockMovement"   ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Banner"          ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Popup"           ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "ShippingSettings" ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "CartItem"        ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Order"           ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "OrderItem"       ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "Discount"        ADD COLUMN "_new_id" INTEGER;
ALTER TABLE "ContactMessage"  ADD COLUMN "_new_id" INTEGER;

-- -------------------------------------------------------
-- STEP 3: Assign sequential values starting at 1000
-- -------------------------------------------------------
WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "Department"
)
UPDATE "Department" d SET "_new_id" = n.rn FROM numbered n WHERE d.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "Designation"
)
UPDATE "Designation" d SET "_new_id" = n.rn FROM numbered n WHERE d.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "Category"
)
UPDATE "Category" c SET "_new_id" = n.rn FROM numbered n WHERE c.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "Subcategory"
)
UPDATE "Subcategory" s SET "_new_id" = n.rn FROM numbered n WHERE s.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "Color"
)
UPDATE "Color" c SET "_new_id" = n.rn FROM numbered n WHERE c.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "SizeChart"
)
UPDATE "SizeChart" s SET "_new_id" = n.rn FROM numbered n WHERE s.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "Fabric"
)
UPDATE "Fabric" f SET "_new_id" = n.rn FROM numbered n WHERE f.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "Product"
)
UPDATE "Product" p SET "_new_id" = n.rn FROM numbered n WHERE p.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY id) + 999)::INTEGER AS rn FROM "ProductVariant"
)
UPDATE "ProductVariant" v SET "_new_id" = n.rn FROM numbered n WHERE v.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "ProductImage"
)
UPDATE "ProductImage" i SET "_new_id" = n.rn FROM numbered n WHERE i.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "InventoryItem"
)
UPDATE "InventoryItem" i SET "_new_id" = n.rn FROM numbered n WHERE i.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "timestamp") + 999)::INTEGER AS rn FROM "StockMovement"
)
UPDATE "StockMovement" s SET "_new_id" = n.rn FROM numbered n WHERE s.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "Banner"
)
UPDATE "Banner" b SET "_new_id" = n.rn FROM numbered n WHERE b.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "Popup"
)
UPDATE "Popup" p SET "_new_id" = n.rn FROM numbered n WHERE p.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "ShippingSettings"
)
UPDATE "ShippingSettings" s SET "_new_id" = n.rn FROM numbered n WHERE s.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "CartItem"
)
UPDATE "CartItem" c SET "_new_id" = n.rn FROM numbered n WHERE c.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "Order"
)
UPDATE "Order" o SET "_new_id" = n.rn FROM numbered n WHERE o.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY id) + 999)::INTEGER AS rn FROM "OrderItem"
)
UPDATE "OrderItem" i SET "_new_id" = n.rn FROM numbered n WHERE i.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "created_at") + 999)::INTEGER AS rn FROM "Discount"
)
UPDATE "Discount" d SET "_new_id" = n.rn FROM numbered n WHERE d.id = n.id;

WITH numbered AS (
  SELECT id, (ROW_NUMBER() OVER (ORDER BY "createdAt") + 999)::INTEGER AS rn FROM "ContactMessage"
)
UPDATE "ContactMessage" c SET "_new_id" = n.rn FROM numbered n WHERE c.id = n.id;

-- -------------------------------------------------------
-- STEP 4: Add new FK INTEGER columns to referencing tables
-- -------------------------------------------------------
ALTER TABLE "Designation"    ADD COLUMN "_new_departmentId" INTEGER;
ALTER TABLE "Employee"       ADD COLUMN "_new_departmentId" INTEGER;
ALTER TABLE "Employee"       ADD COLUMN "_new_designationId" INTEGER;
ALTER TABLE "Subcategory"    ADD COLUMN "_new_categoryId" INTEGER;
ALTER TABLE "Product"        ADD COLUMN "_new_categoryId" INTEGER;
ALTER TABLE "Product"        ADD COLUMN "_new_fabricId" INTEGER;
ALTER TABLE "Product"        ADD COLUMN "_new_sizeChartId" INTEGER;
ALTER TABLE "ProductVariant" ADD COLUMN "_new_productId" INTEGER;
ALTER TABLE "ProductVariant" ADD COLUMN "_new_colorId" INTEGER;
ALTER TABLE "ProductImage"   ADD COLUMN "_new_variantId" INTEGER;
ALTER TABLE "InventoryItem"  ADD COLUMN "_new_variantId" INTEGER;
ALTER TABLE "StockMovement"  ADD COLUMN "_new_stockId" INTEGER;
ALTER TABLE "CartItem"       ADD COLUMN "_new_variantId" INTEGER;
ALTER TABLE "OrderItem"      ADD COLUMN "_new_orderId" INTEGER;
ALTER TABLE "OrderItem"      ADD COLUMN "_new_productId" INTEGER;
ALTER TABLE "OrderItem"      ADD COLUMN "_new_variantId" INTEGER;
ALTER TABLE "SizeChart"      ADD COLUMN "_new_categoryId" INTEGER;
ALTER TABLE "Order"          ADD COLUMN "_new_discountId" INTEGER;
ALTER TABLE "_CategoryDiscounts" ADD COLUMN "_new_A" INTEGER;
ALTER TABLE "_CategoryDiscounts" ADD COLUMN "_new_B" INTEGER;
ALTER TABLE "_ProductDiscounts"  ADD COLUMN "_new_A" INTEGER;
ALTER TABLE "_ProductDiscounts"  ADD COLUMN "_new_B" INTEGER;

-- -------------------------------------------------------
-- STEP 5: Populate FK columns from parent _new_id values
-- -------------------------------------------------------
UPDATE "Designation" t SET "_new_departmentId" = p."_new_id"
  FROM "Department" p WHERE t."departmentId" = p.id;

UPDATE "Employee" t SET "_new_departmentId" = p."_new_id"
  FROM "Department" p WHERE t."departmentId" = p.id;

UPDATE "Employee" t SET "_new_designationId" = p."_new_id"
  FROM "Designation" p WHERE t."designationId" = p.id;

UPDATE "Subcategory" t SET "_new_categoryId" = p."_new_id"
  FROM "Category" p WHERE t."categoryId" = p.id;

UPDATE "Product" t SET "_new_categoryId" = p."_new_id"
  FROM "Category" p WHERE t."categoryId" = p.id;

UPDATE "Product" t SET "_new_fabricId" = p."_new_id"
  FROM "Fabric" p WHERE t."fabricId" = p.id;

UPDATE "Product" t SET "_new_sizeChartId" = p."_new_id"
  FROM "SizeChart" p WHERE t."sizeChartId" = p.id;

UPDATE "ProductVariant" t SET "_new_productId" = p."_new_id"
  FROM "Product" p WHERE t."productId" = p.id;

UPDATE "ProductVariant" t SET "_new_colorId" = p."_new_id"
  FROM "Color" p WHERE t."colorId" = p.id;

UPDATE "ProductImage" t SET "_new_variantId" = p."_new_id"
  FROM "ProductVariant" p WHERE t."variantId" = p.id;

UPDATE "InventoryItem" t SET "_new_variantId" = p."_new_id"
  FROM "ProductVariant" p WHERE t."variantId" = p.id;

UPDATE "StockMovement" t SET "_new_stockId" = p."_new_id"
  FROM "InventoryItem" p WHERE t."stock_id" = p.id;

UPDATE "CartItem" t SET "_new_variantId" = p."_new_id"
  FROM "ProductVariant" p WHERE t."variant_id" = p.id;

UPDATE "OrderItem" t SET "_new_orderId" = p."_new_id"
  FROM "Order" p WHERE t."order_id" = p.id;

UPDATE "OrderItem" t SET "_new_productId" = p."_new_id"
  FROM "Product" p WHERE t."product_id" = p.id;

UPDATE "OrderItem" t SET "_new_variantId" = p."_new_id"
  FROM "ProductVariant" p WHERE t."variant_id" = p.id;

UPDATE "SizeChart" t SET "_new_categoryId" = p."_new_id"
  FROM "Category" p WHERE t."categoryId" = p.id;

UPDATE "Order" t SET "_new_discountId" = p."_new_id"
  FROM "Discount" p WHERE t."discount_id" = p.id;

UPDATE "_CategoryDiscounts" t SET "_new_A" = p."_new_id"
  FROM "Category" p WHERE t."A" = p.id;

UPDATE "_CategoryDiscounts" t SET "_new_B" = p."_new_id"
  FROM "Discount" p WHERE t."B" = p.id;

UPDATE "_ProductDiscounts" t SET "_new_A" = p."_new_id"
  FROM "Discount" p WHERE t."A" = p.id;

UPDATE "_ProductDiscounts" t SET "_new_B" = p."_new_id"
  FROM "Product" p WHERE t."B" = p.id;

-- -------------------------------------------------------
-- STEP 6: Drop old PK constraints
-- -------------------------------------------------------
ALTER TABLE "Department"      DROP CONSTRAINT "Department_pkey";
ALTER TABLE "Designation"     DROP CONSTRAINT "Designation_pkey";
ALTER TABLE "Category"        DROP CONSTRAINT "Category_pkey";
ALTER TABLE "Subcategory"     DROP CONSTRAINT "Subcategory_pkey";
ALTER TABLE "Color"           DROP CONSTRAINT "Color_pkey";
ALTER TABLE "SizeChart"       DROP CONSTRAINT "SizeChart_pkey";
ALTER TABLE "Fabric"          DROP CONSTRAINT "Fabric_pkey";
ALTER TABLE "Product"         DROP CONSTRAINT "Product_pkey";
ALTER TABLE "ProductVariant"  DROP CONSTRAINT "ProductVariant_pkey";
ALTER TABLE "ProductImage"    DROP CONSTRAINT "ProductImage_pkey";
ALTER TABLE "InventoryItem"   DROP CONSTRAINT "InventoryItem_pkey";
ALTER TABLE "StockMovement"   DROP CONSTRAINT "StockMovement_pkey";
ALTER TABLE "Banner"          DROP CONSTRAINT "Banner_pkey";
ALTER TABLE "Popup"           DROP CONSTRAINT "Popup_pkey";
ALTER TABLE "ShippingSettings" DROP CONSTRAINT "ShippingSettings_pkey";
ALTER TABLE "CartItem"        DROP CONSTRAINT "CartItem_pkey";
ALTER TABLE "Order"           DROP CONSTRAINT "Order_pkey";
ALTER TABLE "OrderItem"       DROP CONSTRAINT "OrderItem_pkey";
ALTER TABLE "Discount"        DROP CONSTRAINT "Discount_pkey";
ALTER TABLE "ContactMessage"  DROP CONSTRAINT "ContactMessage_pkey";

-- Drop the implicit PK on join tables
ALTER TABLE "_CategoryDiscounts" DROP CONSTRAINT IF EXISTS "_CategoryDiscounts_AB_pkey";
ALTER TABLE "_ProductDiscounts"  DROP CONSTRAINT IF EXISTS "_ProductDiscounts_AB_pkey";

-- Drop unique indexes on join tables
DROP INDEX IF EXISTS "_CategoryDiscounts_AB_unique";
DROP INDEX IF EXISTS "_ProductDiscounts_AB_unique";
DROP INDEX IF EXISTS "_CategoryDiscounts_B_index";
DROP INDEX IF EXISTS "_ProductDiscounts_B_index";

-- -------------------------------------------------------
-- STEP 7: Drop old PK id columns and old FK columns
-- -------------------------------------------------------
ALTER TABLE "Department"     DROP COLUMN "id";
ALTER TABLE "Designation"    DROP COLUMN "id", DROP COLUMN "departmentId";
ALTER TABLE "Category"       DROP COLUMN "id";
ALTER TABLE "Subcategory"    DROP COLUMN "id", DROP COLUMN "categoryId";
ALTER TABLE "Color"          DROP COLUMN "id";
ALTER TABLE "SizeChart"      DROP COLUMN "id", DROP COLUMN "categoryId";
ALTER TABLE "Fabric"         DROP COLUMN "id";
ALTER TABLE "Product"        DROP COLUMN "id", DROP COLUMN "categoryId", DROP COLUMN "fabricId", DROP COLUMN "sizeChartId";
ALTER TABLE "ProductVariant" DROP COLUMN "id", DROP COLUMN "productId", DROP COLUMN "colorId";
ALTER TABLE "ProductImage"   DROP COLUMN "id", DROP COLUMN "variantId";
ALTER TABLE "InventoryItem"  DROP COLUMN "id", DROP COLUMN "variantId";
ALTER TABLE "StockMovement"  DROP COLUMN "id", DROP COLUMN "stock_id";
ALTER TABLE "Banner"         DROP COLUMN "id";
ALTER TABLE "Popup"          DROP COLUMN "id";
ALTER TABLE "ShippingSettings" DROP COLUMN "id";
ALTER TABLE "CartItem"       DROP COLUMN "id", DROP COLUMN "variant_id";
ALTER TABLE "Order"          DROP COLUMN "id", DROP COLUMN "discount_id";
ALTER TABLE "OrderItem"      DROP COLUMN "id", DROP COLUMN "order_id", DROP COLUMN "product_id", DROP COLUMN "variant_id";
ALTER TABLE "Discount"       DROP COLUMN "id";
ALTER TABLE "ContactMessage" DROP COLUMN "id";
ALTER TABLE "Employee"       DROP COLUMN "departmentId", DROP COLUMN "designationId";
ALTER TABLE "_CategoryDiscounts" DROP COLUMN "A", DROP COLUMN "B";
ALTER TABLE "_ProductDiscounts"  DROP COLUMN "A", DROP COLUMN "B";

-- -------------------------------------------------------
-- STEP 8: Rename _new_* columns to original names
-- -------------------------------------------------------
ALTER TABLE "Department"     RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Designation"    RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Designation"    RENAME COLUMN "_new_departmentId" TO "departmentId";
ALTER TABLE "Category"       RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Subcategory"    RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Subcategory"    RENAME COLUMN "_new_categoryId" TO "categoryId";
ALTER TABLE "Color"          RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "SizeChart"      RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "SizeChart"      RENAME COLUMN "_new_categoryId" TO "categoryId";
ALTER TABLE "Fabric"         RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Product"        RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Product"        RENAME COLUMN "_new_categoryId" TO "categoryId";
ALTER TABLE "Product"        RENAME COLUMN "_new_fabricId" TO "fabricId";
ALTER TABLE "Product"        RENAME COLUMN "_new_sizeChartId" TO "sizeChartId";
ALTER TABLE "ProductVariant" RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "ProductVariant" RENAME COLUMN "_new_productId" TO "productId";
ALTER TABLE "ProductVariant" RENAME COLUMN "_new_colorId" TO "colorId";
ALTER TABLE "ProductImage"   RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "ProductImage"   RENAME COLUMN "_new_variantId" TO "variantId";
ALTER TABLE "InventoryItem"  RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "InventoryItem"  RENAME COLUMN "_new_variantId" TO "variantId";
ALTER TABLE "StockMovement"  RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "StockMovement"  RENAME COLUMN "_new_stockId" TO "stock_id";
ALTER TABLE "Banner"         RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Popup"          RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "ShippingSettings" RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "CartItem"       RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "CartItem"       RENAME COLUMN "_new_variantId" TO "variant_id";
ALTER TABLE "Order"          RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Order"          RENAME COLUMN "_new_discountId" TO "discount_id";
ALTER TABLE "OrderItem"      RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "OrderItem"      RENAME COLUMN "_new_orderId" TO "order_id";
ALTER TABLE "OrderItem"      RENAME COLUMN "_new_productId" TO "product_id";
ALTER TABLE "OrderItem"      RENAME COLUMN "_new_variantId" TO "variant_id";
ALTER TABLE "Discount"       RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "ContactMessage" RENAME COLUMN "_new_id" TO "id";
ALTER TABLE "Employee"       RENAME COLUMN "_new_departmentId" TO "departmentId";
ALTER TABLE "Employee"       RENAME COLUMN "_new_designationId" TO "designationId";
ALTER TABLE "_CategoryDiscounts" RENAME COLUMN "_new_A" TO "A";
ALTER TABLE "_CategoryDiscounts" RENAME COLUMN "_new_B" TO "B";
ALTER TABLE "_ProductDiscounts"  RENAME COLUMN "_new_A" TO "A";
ALTER TABLE "_ProductDiscounts"  RENAME COLUMN "_new_B" TO "B";

-- -------------------------------------------------------
-- STEP 9: Add NOT NULL constraints to required FK columns
-- -------------------------------------------------------
ALTER TABLE "Designation"    ALTER COLUMN "departmentId" SET NOT NULL;
ALTER TABLE "Subcategory"    ALTER COLUMN "categoryId"   SET NOT NULL;
ALTER TABLE "Product"        ALTER COLUMN "categoryId"   SET NOT NULL;
ALTER TABLE "ProductVariant" ALTER COLUMN "productId"    SET NOT NULL;
ALTER TABLE "ProductVariant" ALTER COLUMN "colorId"      SET NOT NULL;
ALTER TABLE "ProductImage"   ALTER COLUMN "variantId"    SET NOT NULL;
ALTER TABLE "InventoryItem"  ALTER COLUMN "variantId"    SET NOT NULL;
ALTER TABLE "StockMovement"  ALTER COLUMN "stock_id"     SET NOT NULL;
ALTER TABLE "CartItem"       ALTER COLUMN "variant_id"   SET NOT NULL;
ALTER TABLE "OrderItem"      ALTER COLUMN "order_id"     SET NOT NULL;
ALTER TABLE "OrderItem"      ALTER COLUMN "product_id"   SET NOT NULL;
ALTER TABLE "OrderItem"      ALTER COLUMN "variant_id"   SET NOT NULL;

-- -------------------------------------------------------
-- STEP 10: Add PK constraints back
-- -------------------------------------------------------
ALTER TABLE "Department"      ADD CONSTRAINT "Department_pkey"      PRIMARY KEY ("id");
ALTER TABLE "Designation"     ADD CONSTRAINT "Designation_pkey"     PRIMARY KEY ("id");
ALTER TABLE "Category"        ADD CONSTRAINT "Category_pkey"        PRIMARY KEY ("id");
ALTER TABLE "Subcategory"     ADD CONSTRAINT "Subcategory_pkey"     PRIMARY KEY ("id");
ALTER TABLE "Color"           ADD CONSTRAINT "Color_pkey"           PRIMARY KEY ("id");
ALTER TABLE "SizeChart"       ADD CONSTRAINT "SizeChart_pkey"       PRIMARY KEY ("id");
ALTER TABLE "Fabric"          ADD CONSTRAINT "Fabric_pkey"          PRIMARY KEY ("id");
ALTER TABLE "Product"         ADD CONSTRAINT "Product_pkey"         PRIMARY KEY ("id");
ALTER TABLE "ProductVariant"  ADD CONSTRAINT "ProductVariant_pkey"  PRIMARY KEY ("id");
ALTER TABLE "ProductImage"    ADD CONSTRAINT "ProductImage_pkey"    PRIMARY KEY ("id");
ALTER TABLE "InventoryItem"   ADD CONSTRAINT "InventoryItem_pkey"   PRIMARY KEY ("id");
ALTER TABLE "StockMovement"   ADD CONSTRAINT "StockMovement_pkey"   PRIMARY KEY ("id");
ALTER TABLE "Banner"          ADD CONSTRAINT "Banner_pkey"          PRIMARY KEY ("id");
ALTER TABLE "Popup"           ADD CONSTRAINT "Popup_pkey"           PRIMARY KEY ("id");
ALTER TABLE "ShippingSettings" ADD CONSTRAINT "ShippingSettings_pkey" PRIMARY KEY ("id");
ALTER TABLE "CartItem"        ADD CONSTRAINT "CartItem_pkey"        PRIMARY KEY ("id");
ALTER TABLE "Order"           ADD CONSTRAINT "Order_pkey"           PRIMARY KEY ("id");
ALTER TABLE "OrderItem"       ADD CONSTRAINT "OrderItem_pkey"       PRIMARY KEY ("id");
ALTER TABLE "Discount"        ADD CONSTRAINT "Discount_pkey"        PRIMARY KEY ("id");
ALTER TABLE "ContactMessage"  ADD CONSTRAINT "ContactMessage_pkey"  PRIMARY KEY ("id");

-- Recreate join table PKs and indexes
ALTER TABLE "_CategoryDiscounts" ADD CONSTRAINT "_CategoryDiscounts_AB_pkey" PRIMARY KEY ("A", "B");
ALTER TABLE "_ProductDiscounts"  ADD CONSTRAINT "_ProductDiscounts_AB_pkey"  PRIMARY KEY ("A", "B");
CREATE INDEX "_CategoryDiscounts_B_index" ON "_CategoryDiscounts"("B");
CREATE INDEX "_ProductDiscounts_B_index"  ON "_ProductDiscounts"("B");

-- -------------------------------------------------------
-- STEP 11: Create sequences starting after existing data
-- (sequence will continue from max existing id + 1)
-- -------------------------------------------------------
CREATE SEQUENCE "Department_id_seq";
ALTER TABLE "Department" ALTER COLUMN "id" SET DEFAULT nextval('"Department_id_seq"');
ALTER SEQUENCE "Department_id_seq" OWNED BY "Department"."id";
SELECT setval('"Department_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Department";

CREATE SEQUENCE "Designation_id_seq";
ALTER TABLE "Designation" ALTER COLUMN "id" SET DEFAULT nextval('"Designation_id_seq"');
ALTER SEQUENCE "Designation_id_seq" OWNED BY "Designation"."id";
SELECT setval('"Designation_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Designation";

CREATE SEQUENCE "Category_id_seq";
ALTER TABLE "Category" ALTER COLUMN "id" SET DEFAULT nextval('"Category_id_seq"');
ALTER SEQUENCE "Category_id_seq" OWNED BY "Category"."id";
SELECT setval('"Category_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Category";

CREATE SEQUENCE "Subcategory_id_seq";
ALTER TABLE "Subcategory" ALTER COLUMN "id" SET DEFAULT nextval('"Subcategory_id_seq"');
ALTER SEQUENCE "Subcategory_id_seq" OWNED BY "Subcategory"."id";
SELECT setval('"Subcategory_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Subcategory";

CREATE SEQUENCE "Color_id_seq";
ALTER TABLE "Color" ALTER COLUMN "id" SET DEFAULT nextval('"Color_id_seq"');
ALTER SEQUENCE "Color_id_seq" OWNED BY "Color"."id";
SELECT setval('"Color_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Color";

CREATE SEQUENCE "SizeChart_id_seq";
ALTER TABLE "SizeChart" ALTER COLUMN "id" SET DEFAULT nextval('"SizeChart_id_seq"');
ALTER SEQUENCE "SizeChart_id_seq" OWNED BY "SizeChart"."id";
SELECT setval('"SizeChart_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "SizeChart";

CREATE SEQUENCE "Fabric_id_seq";
ALTER TABLE "Fabric" ALTER COLUMN "id" SET DEFAULT nextval('"Fabric_id_seq"');
ALTER SEQUENCE "Fabric_id_seq" OWNED BY "Fabric"."id";
SELECT setval('"Fabric_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Fabric";

CREATE SEQUENCE "Product_id_seq";
ALTER TABLE "Product" ALTER COLUMN "id" SET DEFAULT nextval('"Product_id_seq"');
ALTER SEQUENCE "Product_id_seq" OWNED BY "Product"."id";
SELECT setval('"Product_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Product";

CREATE SEQUENCE "ProductVariant_id_seq";
ALTER TABLE "ProductVariant" ALTER COLUMN "id" SET DEFAULT nextval('"ProductVariant_id_seq"');
ALTER SEQUENCE "ProductVariant_id_seq" OWNED BY "ProductVariant"."id";
SELECT setval('"ProductVariant_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "ProductVariant";

CREATE SEQUENCE "ProductImage_id_seq";
ALTER TABLE "ProductImage" ALTER COLUMN "id" SET DEFAULT nextval('"ProductImage_id_seq"');
ALTER SEQUENCE "ProductImage_id_seq" OWNED BY "ProductImage"."id";
SELECT setval('"ProductImage_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "ProductImage";

CREATE SEQUENCE "InventoryItem_id_seq";
ALTER TABLE "InventoryItem" ALTER COLUMN "id" SET DEFAULT nextval('"InventoryItem_id_seq"');
ALTER SEQUENCE "InventoryItem_id_seq" OWNED BY "InventoryItem"."id";
SELECT setval('"InventoryItem_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "InventoryItem";

CREATE SEQUENCE "StockMovement_id_seq";
ALTER TABLE "StockMovement" ALTER COLUMN "id" SET DEFAULT nextval('"StockMovement_id_seq"');
ALTER SEQUENCE "StockMovement_id_seq" OWNED BY "StockMovement"."id";
SELECT setval('"StockMovement_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "StockMovement";

CREATE SEQUENCE "Banner_id_seq";
ALTER TABLE "Banner" ALTER COLUMN "id" SET DEFAULT nextval('"Banner_id_seq"');
ALTER SEQUENCE "Banner_id_seq" OWNED BY "Banner"."id";
SELECT setval('"Banner_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Banner";

CREATE SEQUENCE "Popup_id_seq";
ALTER TABLE "Popup" ALTER COLUMN "id" SET DEFAULT nextval('"Popup_id_seq"');
ALTER SEQUENCE "Popup_id_seq" OWNED BY "Popup"."id";
SELECT setval('"Popup_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Popup";

CREATE SEQUENCE "ShippingSettings_id_seq";
ALTER TABLE "ShippingSettings" ALTER COLUMN "id" SET DEFAULT nextval('"ShippingSettings_id_seq"');
ALTER SEQUENCE "ShippingSettings_id_seq" OWNED BY "ShippingSettings"."id";
SELECT setval('"ShippingSettings_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "ShippingSettings";

CREATE SEQUENCE "CartItem_id_seq";
ALTER TABLE "CartItem" ALTER COLUMN "id" SET DEFAULT nextval('"CartItem_id_seq"');
ALTER SEQUENCE "CartItem_id_seq" OWNED BY "CartItem"."id";
SELECT setval('"CartItem_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "CartItem";

CREATE SEQUENCE "Order_id_seq";
ALTER TABLE "Order" ALTER COLUMN "id" SET DEFAULT nextval('"Order_id_seq"');
ALTER SEQUENCE "Order_id_seq" OWNED BY "Order"."id";
SELECT setval('"Order_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Order";

CREATE SEQUENCE "OrderItem_id_seq";
ALTER TABLE "OrderItem" ALTER COLUMN "id" SET DEFAULT nextval('"OrderItem_id_seq"');
ALTER SEQUENCE "OrderItem_id_seq" OWNED BY "OrderItem"."id";
SELECT setval('"OrderItem_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "OrderItem";

CREATE SEQUENCE "Discount_id_seq";
ALTER TABLE "Discount" ALTER COLUMN "id" SET DEFAULT nextval('"Discount_id_seq"');
ALTER SEQUENCE "Discount_id_seq" OWNED BY "Discount"."id";
SELECT setval('"Discount_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "Discount";

CREATE SEQUENCE "ContactMessage_id_seq";
ALTER TABLE "ContactMessage" ALTER COLUMN "id" SET DEFAULT nextval('"ContactMessage_id_seq"');
ALTER SEQUENCE "ContactMessage_id_seq" OWNED BY "ContactMessage"."id";
SELECT setval('"ContactMessage_id_seq"', GREATEST(COALESCE(MAX("id"), 999), 999)) FROM "ContactMessage";

-- -------------------------------------------------------
-- STEP 12: Restore all FK constraints
-- -------------------------------------------------------
ALTER TABLE "Designation" ADD CONSTRAINT "Designation_departmentId_fkey"
  FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE;

ALTER TABLE "Employee" ADD CONSTRAINT "Employee_departmentId_fkey"
  FOREIGN KEY ("departmentId") REFERENCES "Department"("id");

ALTER TABLE "Employee" ADD CONSTRAINT "Employee_designationId_fkey"
  FOREIGN KEY ("designationId") REFERENCES "Designation"("id");

ALTER TABLE "Subcategory" ADD CONSTRAINT "Subcategory_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE;

ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id");

ALTER TABLE "Product" ADD CONSTRAINT "Product_fabricId_fkey"
  FOREIGN KEY ("fabricId") REFERENCES "Fabric"("id");

ALTER TABLE "Product" ADD CONSTRAINT "Product_sizeChartId_fkey"
  FOREIGN KEY ("sizeChartId") REFERENCES "SizeChart"("id");

ALTER TABLE "SizeChart" ADD CONSTRAINT "SizeChart_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id");

ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE;

ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_colorId_fkey"
  FOREIGN KEY ("colorId") REFERENCES "Color"("id");

ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_variantId_fkey"
  FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE;

ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_variantId_fkey"
  FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE;

ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_stock_id_fkey"
  FOREIGN KEY ("stock_id") REFERENCES "InventoryItem"("id") ON DELETE CASCADE;

ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_variant_id_fkey"
  FOREIGN KEY ("variant_id") REFERENCES "ProductVariant"("id") ON DELETE CASCADE;

ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "Order"("id") ON DELETE CASCADE;

ALTER TABLE "Order" ADD CONSTRAINT "Order_discount_id_fkey"
  FOREIGN KEY ("discount_id") REFERENCES "Discount"("id");

ALTER TABLE "_CategoryDiscounts" ADD CONSTRAINT "_CategoryDiscounts_A_fkey"
  FOREIGN KEY ("A") REFERENCES "Category"("id") ON DELETE CASCADE;

ALTER TABLE "_CategoryDiscounts" ADD CONSTRAINT "_CategoryDiscounts_B_fkey"
  FOREIGN KEY ("B") REFERENCES "Discount"("id") ON DELETE CASCADE;

ALTER TABLE "_ProductDiscounts" ADD CONSTRAINT "_ProductDiscounts_A_fkey"
  FOREIGN KEY ("A") REFERENCES "Discount"("id") ON DELETE CASCADE;

ALTER TABLE "_ProductDiscounts" ADD CONSTRAINT "_ProductDiscounts_B_fkey"
  FOREIGN KEY ("B") REFERENCES "Product"("id") ON DELETE CASCADE;

-- -------------------------------------------------------
-- STEP 13: Restore unique constraints
-- -------------------------------------------------------
ALTER TABLE "Designation" ADD CONSTRAINT "Designation_title_departmentId_key"
  UNIQUE ("title", "departmentId");
