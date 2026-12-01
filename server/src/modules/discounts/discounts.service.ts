import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { StorageService } from '../storage/storage.service';
import { DiscountType } from '../../../generated/prisma/client';

export interface DiscountItem {
  productId: number;
  categoryId: number;
  quantity: number;
  price: number;
}

export interface DiscountResult {
  totalDiscount: number;
  appliedDiscounts: Array<{
    discountId: number;
    name: string;
    amount: number;
    type: string; // 'percentage' or 'fixed'
    value?: number; // The actual percentage or fixed amount
  }>;
}

interface DiscountWithRelations {
  id: number;
  name: string;
  description: string | null;
  code: string | null;
  type: DiscountType;
  value: number | null;
  buyQuantity: number | null;
  getQuantity: number | null;
  tiers: unknown;
  minSpend: number | null;
  startDate: Date | null;
  endDate: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  applyToAll: boolean;
  createdAt: Date;
  updatedAt: Date;
  image: string | null;
  imageKitId: string | null;
  isFirstOrderOnly: boolean;
  valueType: string | null;
  products: Array<{ id: number }>;
  categories: Array<{ id: number }>;
}

@Injectable()
export class DiscountsService {
  private readonly logger = new Logger(DiscountsService.name);
  private readonly CACHE_TTL = 60; // 1 minute - discounts can change and affect cart/checkout
  private readonly CACHE_PREFIX = 'discounts:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
    private readonly storage: StorageService,
  ) {}

  /**
   * Main entry point for calculating discounts on a set of items
   */
  async calculateDiscounts(
    items: DiscountItem[],
    couponCode?: string,
    email?: string,
    userId?: string,
    phone?: string,
  ): Promise<DiscountResult> {
    const result: DiscountResult = {
      totalDiscount: 0,
      appliedDiscounts: [],
    };

    // 1. Fetch active automatic discounts (with caching)
    const automaticDiscounts = await this.getActiveAutomaticDiscounts();

    // 2. Fetch coupon discount if code provided (with caching)
    let couponDiscount = null;
    if (couponCode) {
      couponDiscount = await this.getCouponDiscount(couponCode);

      if (!couponDiscount) {
        throw new NotFoundException('Invalid or expired coupon code');
      }

      // Check date validity — ensure dates are proper Date objects
      // (Redis cache deserializes dates as strings)
      const now = new Date();
      const startDate = couponDiscount.startDate
        ? new Date(couponDiscount.startDate)
        : null;
      const endDate = couponDiscount.endDate
        ? new Date(couponDiscount.endDate)
        : null;
      if (
        (startDate && startDate.getTime() > now.getTime()) ||
        (endDate && endDate.getTime() < now.getTime())
      ) {
        throw new NotFoundException('Coupon code is not valid at this time');
      }

      // Check usage limit
      if (
        couponDiscount.usageLimit !== null &&
        couponDiscount.usedCount >= couponDiscount.usageLimit
      ) {
        throw new NotFoundException('Coupon code usage limit reached');
      }
    }

    const allDiscounts = [...automaticDiscounts];
    if (couponDiscount) allDiscounts.push(couponDiscount);

    let hasOrderCountFetched = false;
    let orderCount = 0;

    const getOrderCount = async (): Promise<number> => {
      if (hasOrderCountFetched) return orderCount;
      const conditions = [];
      if (userId) conditions.push({ userId });
      if (email) conditions.push({ customerEmail: email });
      if (phone) conditions.push({ customerPhone: phone });

      if (conditions.length > 0) {
        orderCount = await this.prisma.order.count({
          where: {
            OR: conditions,
            status: { not: 'cancelled' },
          },
        });
      }
      hasOrderCountFetched = true;
      return orderCount;
    };

    // 3. Process each discount
    for (const discount of allDiscounts) {
      // Check if it's first order only (either by flag or by type)
      const isFirstOrderRestricted =
        discount.isFirstOrderOnly || discount.type === DiscountType.first_order;

      if (isFirstOrderRestricted) {
        this.logger.debug(
          `First-order coupon detected: ${discount.name} (${discount.code}), type: ${discount.type}, isFirstOrderOnly: ${discount.isFirstOrderOnly}`,
        );

        if (userId || email || phone) {
          const count = await getOrderCount();
          this.logger.debug(
            `Order count for customer (userId: ${userId}, email: ${email}, phone: ${phone}): ${count}`,
          );

          if (count > 0) {
            this.logger.debug(
              `User has ${count} previous orders, rejecting first-order coupon`,
            );
            // If it's the coupon the user entered, throw error
            // Compare case-insensitively since coupon codes are case-insensitive
            if (
              couponCode &&
              discount.code &&
              discount.code.toUpperCase() === couponCode.trim().toUpperCase()
            ) {
              throw new BadRequestException(
                'This coupon is only valid for your first order',
              );
            }
            // If it's an automatic discount, just skip it
            continue;
          } else {
            this.logger.debug(
              `User has 0 previous orders, allowing first-order coupon`,
            );
          }
        } else {
          this.logger.debug(
            `No userId or email provided, skipping first-order coupon`,
          );
          // If neither email nor userId is provided, we can't verify first order.
          // For safety, skip applying first-order-only discounts.
          continue;
        }
      }

      let discountAmount = 0;

      switch (discount.type) {
        case DiscountType.percentage:
          discountAmount = this.applyPercentageDiscount(discount, items);
          break;
        case DiscountType.fixed_amount:
          discountAmount = this.applyFixedAmountDiscount(discount, items);
          break;
        case DiscountType.bogo:
          discountAmount = this.applyBogoDiscount(discount, items);
          break;
        case DiscountType.tiered:
          discountAmount = this.applyTieredDiscount(discount, items);
          break;
        case DiscountType.cart_total:
          discountAmount = this.applyCartTotalDiscount(discount, items);
          break;
        case DiscountType.first_order:
          discountAmount = this.applyFirstOrderDiscount(discount, items);
          break;
      }

      if (discountAmount > 0) {
        // Determine discount type for display
        let discountType = 'fixed';
        let displayValue: number | undefined = undefined;

        if (discount.type === DiscountType.percentage) {
          discountType = 'percentage';
          displayValue = Number(discount.value);
        } else if (discount.type === DiscountType.first_order) {
          // For first_order, check valueType
          discountType = discount.valueType || 'percentage';
          displayValue = Number(discount.value);
        } else if (discount.type === DiscountType.tiered) {
          discountType = 'tiered';
          // Tiered discounts don't have a single value to display
        } else if (discount.type === DiscountType.fixed_amount) {
          discountType = 'fixed';
          displayValue = Number(discount.value);
        }

        result.totalDiscount += discountAmount;
        result.appliedDiscounts.push({
          discountId: discount.id,
          name: discount.name,
          amount: discountAmount,
          type: discountType,
          value: displayValue,
        });
      }
    }

    return result;
  }

  private applyPercentageDiscount(
    discount: any,
    items: DiscountItem[],
  ): number {
    let totalDiscount = 0;
    const value = Number(discount.value);

    // Security: Cap percentage at 100% to prevent negative prices
    const cappedValue = Math.min(value, 100);

    for (const item of items) {
      if (this.isApplicable(discount, item)) {
        totalDiscount +=
          (Number(item.price) * item.quantity * cappedValue) / 100;
      }
    }

    return Math.round(totalDiscount * 100) / 100;
  }

  private applyFixedAmountDiscount(
    discount: any,
    items: DiscountItem[],
  ): number {
    const value = Number(discount.value);

    // If applied to all or cart, it's a flat deduction (one-time per order)
    if (discount.applyToAll) {
      const cartTotal = items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0,
      );
      return Math.round(Math.min(value, cartTotal) * 100) / 100;
    }

    // If applied to specific items, deduct once per matching line item (not per quantity)
    // Capped at the actual line item cost to prevent negative-price value leaks to non-matching items
    let totalDiscount = 0;
    for (const item of items) {
      if (this.isApplicable(discount, item)) {
        const itemCost = Number(item.price) * item.quantity;
        totalDiscount += Math.min(value, itemCost);
      }
    }

    return Math.round(totalDiscount * 100) / 100;
  }

  private applyBogoDiscount(discount: any, items: DiscountItem[]): number {
    const buyQ = discount.buyQuantity || 1;
    const getQ = discount.getQuantity || 1;
    const setSize = buyQ + getQ;

    // Flatten all applicable items into individual item prices to support cross-variant BOGO
    const prices: number[] = [];
    for (const item of items) {
      if (this.isApplicable(discount, item)) {
        for (let i = 0; i < item.quantity; i++) {
          prices.push(Number(item.price));
        }
      }
    }

    if (prices.length < setSize) {
      return 0;
    }

    // Sort prices descending to discount the cheapest items in each set
    prices.sort((a, b) => b - a);

    let totalDiscount = 0;
    for (let i = 0; i + setSize <= prices.length; i += setSize) {
      for (let j = 0; j < getQ; j++) {
        const discountIndex = i + buyQ + j;
        if (discountIndex < prices.length) {
          totalDiscount += prices[discountIndex];
        }
      }
    }

    return Math.round(totalDiscount * 100) / 100;
  }

  private applyTieredDiscount(discount: any, items: DiscountItem[]): number {
    const tiers = discount.tiers as any[];
    if (!tiers || !Array.isArray(tiers)) return 0;

    const applicableItems = items.filter((item) =>
      this.isApplicable(discount, item),
    );
    if (applicableItems.length === 0) return 0;

    // Aggregate quantity across all matching items (cross-variant support)
    const totalQuantity = applicableItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    const sortedTiers = [...tiers].sort((a, b) => b.min - a.min);
    const applicableTier = sortedTiers.find((t) => totalQuantity >= t.min);

    if (!applicableTier) return 0;

    const cappedValue = Math.min(Number(applicableTier.value), 100);
    let totalDiscount = 0;
    for (const item of applicableItems) {
      totalDiscount += (Number(item.price) * item.quantity * cappedValue) / 100;
    }

    return Math.round(totalDiscount * 100) / 100;
  }

  private applyCartTotalDiscount(discount: any, items: DiscountItem[]): number {
    const cartTotal = items.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );
    const minSpend = Number(discount.minSpend);
    const value = Number(discount.value);
    const valueType = discount.valueType || 'fixed';

    if (cartTotal >= minSpend) {
      if (valueType === 'percentage') {
        const cappedValue = Math.min(value, 100);
        return Math.round(((cartTotal * cappedValue) / 100) * 100) / 100;
      } else {
        return Math.round(Math.min(value, cartTotal) * 100) / 100;
      }
    }

    return 0;
  }

  private applyFirstOrderDiscount(
    discount: any,
    items: DiscountItem[],
  ): number {
    const value = Number(discount.value);
    const valueType = discount.valueType || 'percentage';

    if (valueType === 'percentage') {
      let totalDiscount = 0;
      const cappedValue = Math.min(value, 100);

      for (const item of items) {
        if (this.isApplicable(discount, item)) {
          totalDiscount +=
            (Number(item.price) * item.quantity * cappedValue) / 100;
        }
      }
      return Math.round(totalDiscount * 100) / 100;
    } else {
      if (discount.applyToAll) {
        const cartTotal = items.reduce(
          (sum, item) => sum + Number(item.price) * item.quantity,
          0,
        );
        return Math.round(Math.min(value, cartTotal) * 100) / 100;
      }

      let totalDiscount = 0;
      for (const item of items) {
        if (this.isApplicable(discount, item)) {
          const itemCost = Number(item.price) * item.quantity;
          totalDiscount += Math.min(value, itemCost);
        }
      }
      return Math.round(totalDiscount * 100) / 100;
    }
  }

  private isApplicable(discount: any, item: DiscountItem): boolean {
    if (discount.applyToAll) return true;

    if (discount.products?.some((p: any) => p.id === item.productId)) {
      return true;
    }

    if (discount.categories?.some((c: any) => c.id === item.categoryId)) {
      return true;
    }

    return false;
  }

  /**
   * Get active automatic discounts with Redis caching
   */
  private async getActiveAutomaticDiscounts(): Promise<
    DiscountWithRelations[]
  > {
    const cacheKey = `${this.CACHE_PREFIX}active:automatic`;

    // Try cache first
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      this.logger.debug('Cache hit for active automatic discounts');
      return JSON.parse(cached);
    }

    // Fetch from database
    const discounts = await this.prisma.discount.findMany({
      where: {
        isActive: true,
        code: null, // Automatic discounts don't have codes
        OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
        AND: [{ OR: [{ endDate: null }, { endDate: { gte: new Date() } }] }],
      },
      include: {
        products: true,
        categories: true,
      },
    });

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(discounts), this.CACHE_TTL);
    this.logger.debug(`Cached ${discounts.length} active automatic discounts`);

    return discounts as unknown as DiscountWithRelations[];
  }

  /**
   * Get coupon discount by code with Redis caching
   * Uses case-insensitive lookup and properly handles date deserialization from cache
   */
  private async getCouponDiscount(
    code: string,
  ): Promise<DiscountWithRelations | null> {
    // Normalize code to uppercase for consistent cache keys
    const normalizedCode = code.trim().toUpperCase();
    const cacheKey = `${this.CACHE_PREFIX}coupon:${normalizedCode}`;

    // Try cache first
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for coupon: ${normalizedCode}`);
      const discount = JSON.parse(cached) as DiscountWithRelations;

      // Log coupon details for debugging
      this.logger.debug(
        `Coupon details - isFirstOrderOnly: ${discount.isFirstOrderOnly}, type: ${discount.type}, code: ${discount.code}`,
      );

      // IMPORTANT: JSON.parse deserializes dates as strings, NOT Date objects.
      // We must convert them before comparison.
      const now = new Date();
      const startDate = discount.startDate
        ? new Date(discount.startDate)
        : null;
      const endDate = discount.endDate ? new Date(discount.endDate) : null;

      if (
        (startDate && startDate.getTime() > now.getTime()) ||
        (endDate && endDate.getTime() < now.getTime())
      ) {
        // Cache is stale, delete it
        await this.redis.del(cacheKey);
        return null;
      }

      if (
        discount.usageLimit !== null &&
        discount.usedCount >= discount.usageLimit
      ) {
        return null;
      }

      return discount;
    }

    // Fetch from database — use findFirst with case-insensitive mode
    // since findUnique doesn't support mode: 'insensitive'
    const discount = await this.prisma.discount.findFirst({
      where: {
        code: { equals: code.trim(), mode: 'insensitive' },
        isActive: true,
      },
      include: {
        products: true,
        categories: true,
      },
    });

    if (discount) {
      // Log coupon details for debugging
      this.logger.debug(
        `Database coupon - isFirstOrderOnly: ${discount.isFirstOrderOnly}, type: ${discount.type}, code: ${discount.code}`,
      );

      // Cache for 60 seconds using normalized key
      await this.redis.set(cacheKey, JSON.stringify(discount), this.CACHE_TTL);
      this.logger.debug(`Cached coupon: ${normalizedCode}`);
    }

    return discount as unknown as DiscountWithRelations | null;
  }

  /**
   * Invalidate all discount caches
   * Called when discounts are created, updated, or deleted
   */
  private async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidateDiscountCache();
  }

  async uploadImage(id: number, buffer: Buffer, fileName: string) {
    const discount = await this.prisma.discount.findUnique({ where: { id } });

    if (!discount) {
      throw new NotFoundException('Discount not found');
    }

    // Delete old image if exists
    if (discount.imageKitId) {
      try {
        await this.storage.deleteFile(discount.imageKitId);
      } catch (error) {
        // Silently ignore deletion errors (file may already be deleted)
      }
    }

    const result = await this.storage.uploadFile(buffer, fileName, {
      folder: 'discounts',
    });

    const updated = await this.prisma.discount.update({
      where: { id },
      data: {
        image: result.url,
        imageKitId: result.path,
      },
    });

    return {
      url: result.url,
      path: result.path,
    };
  }
}
