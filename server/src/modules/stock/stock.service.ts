import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  StockQueryDto,
  StockAdjustmentDto,
  BulkStockEntryDto,
} from './dto/stock.dto';

@Injectable()
export class StockService {
  private readonly logger = new Logger(StockService.name);
  private readonly CACHE_KEY = 'stock:stats';
  private readonly CACHE_TTL = 120; // 2 minutes - stock changes frequently

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private cacheInvalidation: CacheInvalidationService,
    private readonly notifications: NotificationsService,
  ) {}

  async findAll(query: StockQueryDto) {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      productId,
    } = query;

    const where: Record<string, unknown> = {};

    if (productId) {
      where.variant = { productId };
    }

    if (search) {
      where.OR = [
        { sku: { contains: search, mode: 'insensitive' } },
        {
          variant: {
            product: { name: { contains: search, mode: 'insensitive' } },
          },
        },
      ];
    }

    if (status) {
      if (status === 'in-stock') {
        where.stock = { gt: 10 };
      } else if (status === 'low-stock') {
        where.stock = { gt: 0, lte: 10 };
      } else if (status === 'out-of-stock') {
        where.stock = { lte: 0 };
      }
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy === 'stock' ? 'stock' : 'createdAt']: sortOrder,
        },
        include: {
          variant: {
            include: {
              product: {
                include: {
                  category: true,
                },
              },
              color: true,
            },
          },
        },
      }),
      this.prisma.inventoryItem.count({ where }),
    ]);

    // Transform data to match admin expectations
    const stockItems = items.map((item) => ({
      id: item.id,
      variantId: item.variant?.id,
      sku: item.sku,
      stock: item.stock,
      buyingPrice: item.buyingPrice,
      productId: item.variant?.product?.id,
      productName: item.variant?.product?.name,
      categoryName: item.variant?.product?.category?.name,
      colorName: item.variant?.color?.name,
      colorHex: item.variant?.color?.hexCode,
      size: item.size,
      totalValue: Number(item.buyingPrice || 0) * item.stock,
      status:
        item.stock > 10
          ? 'in-stock'
          : item.stock > 0
            ? 'low-stock'
            : 'out-of-stock',
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    return {
      stockItems,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: BulkStockEntryDto) {
    const { entries = [], notes, receivedDate } = data;

    if (!entries || entries.length === 0) {
      return { items: [], total: 0 };
    }

    // N+1 FIX: Batch fetch all existing data upfront
    const variantIds = [
      ...new Set(entries.map((e) => e.variantId).filter(Boolean)),
    ] as number[];

    // Batch fetch existing inventory items for all entries
    const existingItems = await this.prisma.inventoryItem.findMany({
      where: {
        OR: entries.map((e) => ({ variantId: e.variantId, size: e.size })),
      },
    });

    // Batch fetch all variants in one query
    const variants =
      variantIds.length > 0
        ? await this.prisma.productVariant.findMany({
            where: { id: { in: variantIds } },
            include: { product: true, color: true },
          })
        : [];

    // Batch fetch existing SKUs to avoid unique constraint violations
    const allSkus = await this.prisma.inventoryItem.findMany({
      select: { sku: true },
    });
    const existingSkus = new Set(allSkus.map((s) => s.sku));

    // Generate unique SKUs
    const generateUniqueSku = (baseSku: string): string => {
      if (!existingSkus.has(baseSku)) {
        existingSkus.add(baseSku);
        return baseSku;
      }
      let counter = 1;
      while (existingSkus.has(`${baseSku}-${counter}`)) {
        counter++;
      }
      const uniqueSku = `${baseSku}-${counter}`;
      existingSkus.add(uniqueSku);
      return uniqueSku;
    };

    // Build a map for quick lookups
    const existingMap = new Map(
      existingItems.map((e) => [`${e.variantId}-${e.size}`, e]),
    );
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    // Prepare result objects
    const results: Array<{
      id: number;
      sku: string;
      stock: number;
      productName?: string;
      colorName?: string;
      size: string;
    }> = [];
    const timestamp = receivedDate || new Date().toISOString();

    // Wrap all inventory mutations + stock movements in a single transaction
    // so a partial failure rolls back everything
    await this.prisma.$transaction(async (tx) => {
      for (const entry of entries) {
        const { variantId, size, sku, quantity = 0, buyingPrice } = entry;

        if (!variantId || !size) continue;
        if (quantity <= 0) continue;

        const existingKey = `${variantId}-${size}`;
        const existing = existingMap.get(existingKey);

        if (existing) {
          // Update existing inventory atomically
          const updated = await tx.inventoryItem.update({
            where: { id: existing.id },
            data: { stock: { increment: quantity } },
            include: { variant: { include: { product: true, color: true } } },
          });

          const newQuantity = updated.stock;
          const previousQuantity = newQuantity - quantity;

          await tx.stockMovement.create({
            data: {
              stockId: existing.id,
              movementType: 'IN',
              previousQuantity,
              newQuantity,
              quantity: quantity,
              reference: timestamp,
              reason: notes || 'Stock added',
              userId: 'system',
              timestamp: new Date(),
            },
          });

          results.push({
            id: updated.id,
            sku: updated.sku,
            stock: updated.stock,
            productName: updated.variant?.product?.name,
            colorName: updated.variant?.color?.name,
            size: updated.size,
          });
        } else {
          // Generate SKU
          let baseSku = sku;
          if (!baseSku) {
            const variant = variantMap.get(variantId);
            baseSku =
              `${variant?.product?.name?.substring(0, 3) || 'PRD'}-${variant?.color?.name?.substring(0, 3) || 'CLR'}-${size}`
                .toUpperCase()
                .replace(/\s+/g, '');
          }
          const finalSku = generateUniqueSku(baseSku);

          // Create new inventory item
          const item = await tx.inventoryItem.create({
            data: {
              variantId,
              size,
              sku: finalSku,
              stock: quantity,
              buyingPrice: buyingPrice || 0,
            },
            include: { variant: { include: { product: true, color: true } } },
          });

          await tx.stockMovement.create({
            data: {
              stockId: item.id,
              movementType: 'IN',
              previousQuantity: 0,
              newQuantity: quantity,
              quantity: quantity,
              reference: timestamp,
              reason: notes || 'Initial stock',
              userId: 'system',
              timestamp: new Date(),
            },
          });

          results.push({
            id: item.id,
            sku: item.sku,
            stock: item.stock,
            productName: item.variant?.product?.name,
            colorName: item.variant?.color?.name,
            size: item.size,
          });
        }
      }
    });

    // Invalidate stats cache after stock update
    await this.invalidateCache();

    return { items: results, total: results.length };
  }

  async getStats() {
    // Try cache first
    const cached = await this.redis.get(this.CACHE_KEY);
    if (cached) {
      return JSON.parse(cached) as {
        totalItems: number;
        inStockItems: number;
        lowStockItems: number;
        outOfStockItems: number;
        totalStock: number;
        totalValue: number;
      };
    }

    // Use aggregate queries instead of loading all items
    const [
      totalItemsAgg,
      inStockAgg,
      lowStockAgg,
      outOfStockAgg,
      totalStockAgg,
      totalValueRows,
    ] = await Promise.all([
      this.prisma.inventoryItem.count(),
      this.prisma.inventoryItem.count({ where: { stock: { gt: 10 } } }),
      this.prisma.inventoryItem.count({ where: { stock: { gt: 0, lte: 10 } } }),
      this.prisma.inventoryItem.count({ where: { stock: { lte: 0 } } }),
      this.prisma.inventoryItem.aggregate({ _sum: { stock: true } }),
      // Schema mapping (prisma/schema.prisma:242-258):
      // model InventoryItem (no @@map -> "InventoryItem"), stock (no @map -> "stock"), buyingPrice (@map("buying_price") -> "buying_price")
      this.prisma.$queryRaw<Array<{ totalValue: number | string | null }>>`
        SELECT COALESCE(SUM("stock" * COALESCE("buying_price", 0)), 0) AS "totalValue"
        FROM "InventoryItem"
        WHERE "stock" > 0
      `,
    ]);

    const totalStock = totalStockAgg._sum.stock || 0;
    const totalValue = Number(totalValueRows[0]?.totalValue || 0);

    const result = {
      totalItems: totalItemsAgg,
      inStockItems: inStockAgg,
      lowStockItems: lowStockAgg,
      outOfStockItems: outOfStockAgg,
      totalStock,
      totalValue,
    };

    // Cache for 2 minutes
    await this.redis.set(
      this.CACHE_KEY,
      JSON.stringify(result),
      this.CACHE_TTL,
    );

    return result;
  }

  async getLowStock(query: StockQueryDto) {
    const { page = 1, limit = 10 } = query;

    const where = {
      stock: { gt: 0, lte: 10 },
    };

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: { stock: 'asc' },
        include: {
          variant: {
            include: {
              product: {
                include: {
                  category: true,
                },
              },
              color: true,
            },
          },
        },
      }),
      this.prisma.inventoryItem.count({ where }),
    ]);

    const stockItems = items.map((item) => ({
      id: item.id,
      variantId: item.variant?.id,
      sku: item.sku,
      stock: item.stock,
      buyingPrice: item.buyingPrice,
      productId: item.variant?.product?.id,
      productName: item.variant?.product?.name,
      categoryName: item.variant?.product?.category?.name,
      colorName: item.variant?.color?.name,
      colorHex: item.variant?.color?.hexCode,
      size: item.size,
      status:
        item.stock > 10
          ? 'in-stock'
          : item.stock > 0
            ? 'low-stock'
            : 'out-of-stock',
    }));

    return {
      stockItems,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: number) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id },
      include: {
        variant: {
          include: {
            product: {
              include: {
                category: true,
              },
            },
            color: true,
          },
        },
        stockMovements: {
          orderBy: { timestamp: 'desc' },
          take: 10,
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Stock item not found');
    }

    return {
      id: item.id,
      sku: item.sku,
      stock: item.stock,
      buyingPrice: item.buyingPrice,
      productId: item.variant?.product?.id,
      productName: item.variant?.product?.name,
      categoryName: item.variant?.product?.category?.name,
      colorName: item.variant?.color?.name,
      colorHex: item.variant?.color?.hexCode,
      size: item.size,
      totalValue: Number(item.buyingPrice || 0) * item.stock,
      status:
        item.stock > 10
          ? 'in-stock'
          : item.stock > 0
            ? 'low-stock'
            : 'out-of-stock',
      receivedDate: item.createdAt,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  async adjustStock(id: number, data: StockAdjustmentDto, userId: string) {
    // Wrap inventory lookup + atomic update + stock movement in a transaction
    // so concurrent adjustments cannot lose updates and both succeed or fail together
    const { updated, previousQuantity, newQuantity } =
      await this.prisma.$transaction(async (tx) => {
        const item = await tx.inventoryItem.findUnique({
          where: { id },
        });

        if (!item) {
          throw new NotFoundException('Stock item not found');
        }

        let updatedItem: typeof item;
        let prevQty: number;
        let nextQty: number;

        switch (data.movementType) {
          case 'IN': {
            updatedItem = await tx.inventoryItem.update({
              where: { id },
              data: { stock: { increment: data.quantity } },
            });
            nextQty = updatedItem.stock;
            prevQty = nextQty - data.quantity;
            break;
          }
          case 'OUT': {
            updatedItem = await tx.inventoryItem.update({
              where: { id },
              data: { stock: { decrement: data.quantity } },
            });
            prevQty = updatedItem.stock + data.quantity;
            if (updatedItem.stock < 0) {
              updatedItem = await tx.inventoryItem.update({
                where: { id },
                data: { stock: 0 },
              });
            }
            nextQty = updatedItem.stock;
            break;
          }
          case 'ADJUST': {
            prevQty = item.stock;
            updatedItem = await tx.inventoryItem.update({
              where: { id },
              data: { stock: data.quantity },
            });
            nextQty = updatedItem.stock;
            break;
          }
          default: {
            prevQty = item.stock;
            nextQty = item.stock;
            updatedItem = item;
            break;
          }
        }

        await tx.stockMovement.create({
          data: {
            stockId: id,
            movementType: data.movementType,
            quantity: data.quantity,
            previousQuantity: prevQty,
            newQuantity: nextQty,
            reason: data.reason,
            reference: data.reference,
            userId,
          },
        });

        return {
          updated: updatedItem,
          previousQuantity: prevQty,
          newQuantity: nextQty,
        };
      });

    // Invalidate cache and trigger Next.js revalidation
    await this.invalidateCache();

    // Trigger low stock alert if it crossed the threshold (<= 10)
    if (newQuantity <= 10 && previousQuantity > 10) {
      this.prisma.inventoryItem
        .findUnique({
          where: { id },
          include: { variant: { include: { product: true } } },
        })
        .then((inv) => {
          if (inv?.variant?.product) {
            this.notifications
              .create({
                title: 'Low Stock Alert',
                message: `Product "${inv.variant.product.name}" (${inv.sku}) size ${inv.size} is running low (remaining: ${newQuantity})`,
                type: 'low_stock',
                link: '/stock-management',
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    return updated;
  }

  async getMovements(query: Record<string, string> = {}) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;

    const skip = (page - 1) * limit;

    const [movements, total] = await Promise.all([
      this.prisma.stockMovement.findMany({
        skip,
        take: limit,
        orderBy: { timestamp: 'desc' },
        include: {
          stock: {
            include: {
              variant: {
                include: {
                  product: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.stockMovement.count(),
    ]);

    const formattedMovements = movements.map((m) => ({
      id: m.id,
      sku: m.stock?.sku,
      movementType: m.movementType,
      quantity: m.quantity,
      previousQuantity: m.previousQuantity,
      newQuantity: m.newQuantity,
      reason: m.reason,
      timestamp: m.timestamp,
      reference: m.reference,
    }));

    return {
      movements: formattedMovements,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getInventoryValue() {
    const items = await this.prisma.inventoryItem.findMany({
      select: {
        id: true,
        sku: true,
        stock: true,
        buyingPrice: true,
        variant: {
          select: {
            product: {
              select: {
                name: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const totalValue = items.reduce(
      (sum, item) => sum + Number(item.buyingPrice || 0) * item.stock,
      0,
    );
    const totalQuantity = items.reduce((sum, item) => sum + item.stock, 0);
    const totalItems = items.length;

    const categoryBreakdown: Record<
      string,
      { value: number; quantity: number }
    > = {};
    items.forEach((item) => {
      const category = item.variant?.product?.category?.name || 'Other';
      if (!categoryBreakdown[category]) {
        categoryBreakdown[category] = { value: 0, quantity: 0 };
      }
      categoryBreakdown[category].value +=
        Number(item.buyingPrice || 0) * item.stock;
      categoryBreakdown[category].quantity += item.stock;
    });

    return {
      totalValue,
      totalQuantity,
      totalItems,
      categoryBreakdown,
      averageValuePerItem: totalItems > 0 ? totalValue / totalItems : 0,
      items: items.map((item) => ({
        id: item.id,
        sku: item.sku,
        productName: item.variant?.product?.name || 'Unknown',
        quantity: item.stock,
        value: Number(item.buyingPrice || 0) * item.stock,
      })),
    };
  }

  private async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidateStockCache();
  }
}
