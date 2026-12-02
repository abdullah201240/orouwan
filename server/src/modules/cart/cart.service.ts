import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { DiscountsService } from '../discounts/discounts.service';
import {
  AddToCartDto,
  UpdateCartDto,
  CartResponseDto,
  CartItemResponseDto,
} from './dto/cart.dto';

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);
  private readonly CART_TTL = 7 * 24 * 60 * 60;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly discounts: DiscountsService,
  ) {}

  private getCacheKey(sessionId: string): string {
    return `cart:${sessionId}`;
  }

  async getCart(
    sessionId: string,
    couponCode?: string,
    email?: string,
    userId?: string,
  ): Promise<CartResponseDto> {
    // Skip cache if coupon code, email or userId is provided to ensure fresh calculation
    if (couponCode || email || userId) {
      return this.getCartFromDatabase(sessionId, couponCode, email, userId);
    }

    const cached = await this.redis.get(this.getCacheKey(sessionId));
    if (cached) {
      return JSON.parse(cached);
    }

    return this.getCartFromDatabase(sessionId);
  }

  private async getCartFromDatabase(
    sessionId: string,
    couponCode?: string,
    email?: string,
    userId?: string,
  ): Promise<CartResponseDto> {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { sessionId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (cartItems.length === 0) {
      // If a coupon code is provided, we must still validate it (e.g., in Buy Now flows)
      if (couponCode) {
        await this.discounts.calculateDiscounts([], couponCode, email, userId);
      }

      const response: CartResponseDto = {
        id: sessionId,
        sessionId,
        items: [],
        totalItems: 0,
        totalPrice: 0,
        discount: 0,
        appliedDiscounts: [],
        isFirstOrderDiscountAvailable: false,
        finalPrice: 0,
      };
      if (!couponCode) {
        await this.redis.set(
          this.getCacheKey(sessionId),
          JSON.stringify(response),
          this.CART_TTL,
        );
      }
      return response;
    }

    const variantIds = cartItems.map((item) => item.variantId);
    const variants = await this.prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        color: true,
        images: { where: { sortOrder: 0 }, take: 1 },
        inventory: true,
        product: {
          include: {
            category: true,
          },
        },
      },
    });

    const variantMap = new Map(variants.map((v) => [v.id, v]));
    const items: CartItemResponseDto[] = [];

    for (const item of cartItems) {
      const variant = variantMap.get(item.variantId);
      if (!variant || !variant.product) continue;

      const targetSize = item.size || variant.inventory[0]?.size || '';
      const invItem = variant.inventory.find((inv) => inv.size === targetSize);

      items.push({
        id: item.id,
        variantId: item.variantId,
        productId: variant.productId, // Add product ID for discount calculation
        categoryId: variant.product.categoryId,
        categoryName: (variant.product as any).category?.name || '',
        quantity: item.quantity,
        productName: variant.product.name,
        variantName: variant.color?.name || '',
        size: targetSize,
        price: Number(variant.product.price),
        image: variant.images[0]?.imageUrl || '',
        slug: variant.slug,
        sku: invItem?.sku || '',
      });
    }

    // Apply discounts
    const discountResult = await this.discounts.calculateDiscounts(
      items.map((i) => ({
        productId: i.productId, // Use actual product ID
        categoryId: i.categoryId,
        quantity: i.quantity,
        price: i.price,
      })),
      couponCode,
      email,
      userId,
    );

    const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const finalPrice = Math.max(0, totalPrice - discountResult.totalDiscount);

    // Check if first order discount is available (for promotional messaging)
    const hasFirstOrderDiscount = discountResult.appliedDiscounts.some(
      (d) =>
        d.name.toLowerCase().includes('first') ||
        d.name.toLowerCase().includes('welcome'),
    );

    const response: CartResponseDto = {
      id: sessionId,
      sessionId,
      items,
      totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice,
      discount: discountResult.totalDiscount,
      discountId: discountResult.appliedDiscounts[0]?.discountId,
      appliedDiscounts: discountResult.appliedDiscounts.map((d) => ({
        discountId: d.discountId,
        name: d.name,
        amount: d.amount,
        type: d.type,
        value: d.value,
      })),
      isFirstOrderDiscountAvailable: hasFirstOrderDiscount,
      finalPrice,
    };

    if (!couponCode) {
      await this.redis.set(
        this.getCacheKey(sessionId),
        JSON.stringify(response),
        this.CART_TTL,
      );
    }

    return response;
  }

  async addToCart(
    sessionId: string,
    dto: AddToCartDto,
  ): Promise<CartResponseDto> {
    if (!dto.items || dto.items.length === 0) {
      return this.getCartFromDatabase(sessionId);
    }

    const variantIds = dto.items.map((item) => item.variantId);
    const variants = await this.prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        inventory: true,
        product: { include: { category: true } },
      },
    });

    const variantMap = new Map(variants.map((v) => [v.id, v]));

    // Batch fetch existing cart items
    const existingItems = await this.prisma.cartItem.findMany({
      where: {
        sessionId,
        variantId: { in: variantIds },
        deletedAt: null,
      },
    });

    await this.prisma.$transaction(async (tx) => {
      for (const item of dto.items) {
        const variant = variantMap.get(item.variantId);
        if (
          !variant ||
          !variant.product ||
          (variant.product.status !== undefined &&
            variant.product.status !== 'active') ||
          variant.product.deletedAt != null ||
          variant.product.category?.deletedAt != null
        ) {
          throw new NotFoundException(`Variant ${item.variantId} not found`);
        }

        const totalStock = variant.inventory.reduce(
          (sum, inv) => sum + inv.stock,
          0,
        );
        if (totalStock < item.quantity) {
          throw new NotFoundException(`Insufficient stock for variant`);
        }

        const existingItem = existingItems.find(
          (existing) =>
            existing.variantId === item.variantId &&
            existing.size === (item.size || null),
        );

        if (existingItem) {
          await tx.cartItem.update({
            where: { id: existingItem.id },
            data: { quantity: existingItem.quantity + item.quantity },
          });
        } else {
          await tx.cartItem.create({
            data: {
              sessionId,
              variantId: item.variantId,
              quantity: item.quantity,
              size: item.size || null,
            },
          });
        }
      }
    });

    await this.redis.del(this.getCacheKey(sessionId));
    return this.getCartFromDatabase(sessionId);
  }

  async updateCart(
    sessionId: string,
    dto: UpdateCartDto,
  ): Promise<CartResponseDto> {
    if (!dto.items || dto.items.length === 0) {
      return this.getCartFromDatabase(sessionId);
    }

    const itemIds = dto.items.map((item) => item.itemId);
    const existingItems = await this.prisma.cartItem.findMany({
      where: { id: { in: itemIds } },
    });
    const existingMap = new Map(existingItems.map((item) => [item.id, item]));

    // Batch fetch all variants for stock validation
    const variantIds = [
      ...new Set(existingItems.map((item) => item.variantId)),
    ];
    const variants = await this.prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: { inventory: true, product: true },
    });
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    await this.prisma.$transaction(async (tx) => {
      for (const item of dto.items) {
        const existingItem = existingMap.get(item.itemId);

        if (!existingItem || existingItem.sessionId !== sessionId) {
          throw new NotFoundException(`Cart item not found`);
        }

        if (item.quantity <= 0) {
          await tx.cartItem.update({
            where: { id: item.itemId },
            data: { deletedAt: new Date() },
          });
        } else {
          // Validate stock availability
          const variant = variantMap.get(existingItem.variantId);
          if (variant) {
            const inventoryItem = variant.inventory.find(
              (inv) =>
                inv.size === (existingItem.size || variant.inventory[0]?.size),
            );

            if (!inventoryItem || inventoryItem.stock < item.quantity) {
              throw new BadRequestException(
                `Insufficient stock for ${variant.product?.name || 'product'}`,
              );
            }
          }

          await tx.cartItem.update({
            where: { id: item.itemId },
            data: { quantity: item.quantity },
          });
        }
      }
    });

    await this.redis.del(this.getCacheKey(sessionId));
    return this.getCartFromDatabase(sessionId);
  }

  async removeFromCart(
    sessionId: string,
    itemId: number,
  ): Promise<CartResponseDto> {
    const existingItem = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
    });

    if (!existingItem || existingItem.sessionId !== sessionId) {
      throw new NotFoundException(`Cart item not found`);
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { deletedAt: new Date() },
    });

    // Force cache invalidation
    await this.redis.del(this.getCacheKey(sessionId));

    // Fetch directly from database to avoid stale cache
    return this.getCartFromDatabase(sessionId);
  }

  async clearCart(sessionId: string): Promise<void> {
    await this.prisma.cartItem.updateMany({
      where: { sessionId, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    await this.redis.del(this.getCacheKey(sessionId));
  }

  async mergeCart(
    guestSessionId: string,
    userSessionId: string,
  ): Promise<CartResponseDto> {
    const guestItems = await this.prisma.cartItem.findMany({
      where: { sessionId: guestSessionId, deletedAt: null },
    });

    if (guestItems.length === 0) {
      return this.getCart(userSessionId);
    }

    const userItems = await this.prisma.cartItem.findMany({
      where: { sessionId: userSessionId, deletedAt: null },
    });

    const userItemMap = new Map(
      userItems.map((item) => [`${item.variantId}_${item.size || ''}`, item]),
    );

    await this.prisma.$transaction(async (tx) => {
      for (const guestItem of guestItems) {
        const key = `${guestItem.variantId}_${guestItem.size || ''}`;
        const existingUserItem = userItemMap.get(key);

        if (existingUserItem) {
          // Update quantity on user item
          await tx.cartItem.update({
            where: { id: existingUserItem.id },
            data: { quantity: existingUserItem.quantity + guestItem.quantity },
          });
          // Mark guest item as deleted
          await tx.cartItem.update({
            where: { id: guestItem.id },
            data: { deletedAt: new Date() },
          });
        } else {
          // Re-associate guest item to user session
          await tx.cartItem.update({
            where: { id: guestItem.id },
            data: { sessionId: userSessionId },
          });
        }
      }
    });

    // Invalidate Redis caches
    await this.redis.del(this.getCacheKey(guestSessionId));
    await this.redis.del(this.getCacheKey(userSessionId));

    return this.getCart(userSessionId);
  }
}
