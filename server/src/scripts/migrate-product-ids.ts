import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import Redis from 'ioredis';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env
dotenv.config({ path: path.join(__dirname, '../../.env') });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function run() {
  console.log('Starting product ID migration script...');

  // 1. Fetch all products
  const products = await prisma.product.findMany({
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Found ${products.length} products total.`);

  // Filter products with UUID ids (length 36, contains '-')
  const uuidProducts = products.filter(
    (p: any) => p.id.length === 36 && p.id.includes('-'),
  );
  console.log(`Found ${uuidProducts.length} products using UUIDs to migrate.`);

  if (uuidProducts.length === 0) {
    console.log('No products to migrate. Exiting.');
    return;
  }

  // 2. Perform migrations one by one
  let migratedCount = 0;
  for (let i = 0; i < uuidProducts.length; i++) {
    const product = uuidProducts[i];
    const oldId = product.id;
    // Sequential IDs starting at 10001
    const newId = String(10001 + i);

    console.log(`Migrating "${product.name}": [${oldId}] -> [${newId}]`);

    try {
      await prisma.$transaction(async (tx: any) => {
        // 1. Rename the old product's slug temporarily to avoid unique constraint violations
        const tempSlug = `${product.slug}-temp-${Date.now()}`;
        await tx.product.update({
          where: { id: oldId },
          data: { slug: tempSlug },
        });

        // 2. Create duplicate product with new ID and the original slug
        await tx.product.create({
          data: {
            id: newId,
            name: product.name,
            slug: product.slug,
            description: product.description,
            price: product.price,
            categoryId: product.categoryId,
            subcategory: product.subcategory,
            fabricId: product.fabricId,
            sizeChartId: product.sizeChartId,
            status: product.status,
            pageTitle: product.pageTitle,
            metaDescription: product.metaDescription,
            metaKeywords: product.metaKeywords,
            sortOrder: product.sortOrder,
            deletedAt: product.deletedAt,
            createdAt: product.createdAt,
            updatedAt: product.updatedAt,
            isFeatured: product.isFeatured,
            shortDescription: product.shortDescription,
            longDescription: product.longDescription,
            uploadStatus: product.uploadStatus,
          },
        });

        // Update ProductVariant references
        await tx.productVariant.updateMany({
          where: { productId: oldId },
          data: { productId: newId },
        });

        // Update OrderItem references
        await tx.orderItem.updateMany({
          where: { productId: oldId },
          data: { productId: newId },
        });

        // Update Implicit Discount Join Table references
        await tx.$executeRawUnsafe(
          `UPDATE "_ProductDiscounts" SET "B" = $1 WHERE "B" = $2`,
          newId,
          oldId,
        );

        // Delete the old product
        await tx.product.delete({
          where: { id: oldId },
        });
      });
      migratedCount++;
    } catch (err) {
      console.error(
        `Failed to migrate product ${product.name} (${oldId}):`,
        err,
      );
      process.exit(1);
    }
  }

  console.log(`Successfully migrated ${migratedCount} products.`);

  // 3. Sync Redis counter so that next created product gets sequential ID correctly
  const redisUrl = process.env.REDIS_URL;
  if (redisUrl) {
    try {
      console.log('Connecting to Redis to sync serial counter...');
      const redis = new Redis(redisUrl);
      const dbCount = await prisma.product.count();
      await redis.set('products:serial_counter', dbCount.toString());
      console.log(
        `Redis 'products:serial_counter' successfully set to ${dbCount}.`,
      );
      await redis.quit();
    } catch (redisErr) {
      console.error('Failed to update Redis counter:', redisErr);
    }
  } else {
    console.log('REDIS_URL not found in env, skipping Redis counter sync.');
  }

  console.log('Migration finished successfully!');
}

run()
  .catch((err) => {
    console.error('Unexpected error in runner:', err);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
