-- Check orphaned OrderItem variant_id values
SELECT oi.id, oi.variant_id as old_variant_id
FROM "OrderItem" oi
LEFT JOIN "ProductVariant" pv ON oi.variant_id = pv.id
WHERE pv.id IS NULL
LIMIT 20;

-- Also check orphaned OrderItem product_id values
SELECT oi.id, oi.product_id as old_product_id
FROM "OrderItem" oi
LEFT JOIN "Product" p ON oi.product_id = p.id
WHERE p.id IS NULL
LIMIT 20;

-- Check orphaned OrderItem order_id values
SELECT oi.id, oi.order_id as old_order_id
FROM "OrderItem" oi
LEFT JOIN "Order" o ON oi.order_id = o.id
WHERE o.id IS NULL
LIMIT 20;
