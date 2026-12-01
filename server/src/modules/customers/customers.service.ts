import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

export interface CustomerListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  verified?: string;
}

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getCustomers(query: CustomerListQuery) {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      verified,
    } = query;

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (verified !== undefined && verified !== 'all') {
      where.emailVerified = verified === 'true';
    }

    // Determine sort field
    const orderBy: Record<string, unknown> = {};
    if (sortBy === 'name' || sortBy === 'email' || sortBy === 'createdAt') {
      orderBy[sortBy] = sortOrder;
    } else if (sortBy === 'totalOrders') {
      orderBy._count = { orders: sortOrder };
    } else {
      orderBy.createdAt = sortOrder;
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          image: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { orders: true },
          },
          orders: {
            select: {
              total: true,
              createdAt: true,
              status: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          accounts: {
            select: {
              providerId: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    // Compute lifetime value per user with aggregation
    const userIds = users.map((u) => u.id);
    const lifetimeValues = await this.prisma.order.groupBy({
      by: ['userId'],
      where: {
        userId: { in: userIds },
      },
      _sum: { total: true },
    });
    const lifetimeMap = new Map(
      lifetimeValues.map((lv) => [lv.userId, Number(lv._sum.total) || 0]),
    );

    const customers = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      emailVerified: u.emailVerified,
      image: u.image,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      totalOrders: u._count.orders,
      lifetimeValue: lifetimeMap.get(u.id) || 0,
      lastOrderDate: u.orders[0]?.createdAt || null,
      lastOrderStatus: u.orders[0]?.status || null,
      providers: u.accounts.map((a) => a.providerId),
    }));

    return {
      customers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCustomerStats() {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalCustomers, newThisMonth, revenueData, usersWithOrders] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({
          where: { createdAt: { gte: firstDayOfMonth } },
        }),
        this.prisma.order.aggregate({
          where: { userId: { not: null } },
          _sum: { total: true },
          _avg: { total: true },
          _count: { id: true },
        }),
        this.prisma.user.count({
          where: {
            orders: { some: {} },
          },
        }),
      ]);

    return {
      totalCustomers,
      newThisMonth,
      activeCustomers: usersWithOrders,
      totalRevenue: Number(revenueData._sum.total) || 0,
      averageOrderValue: Number(revenueData._avg.total) || 0,
      totalOrdersFromCustomers: revenueData._count.id || 0,
    };
  }

  async getCustomerById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        image: true,
        createdAt: true,
        updatedAt: true,
        accounts: {
          select: {
            id: true,
            providerId: true,
            createdAt: true,
          },
        },
        sessions: {
          where: { expiresAt: { gt: new Date() } },
          select: {
            id: true,
            createdAt: true,
            ipAddress: true,
            userAgent: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        orders: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            paymentMethod: true,
            paymentStatus: true,
            subtotal: true,
            shippingCost: true,
            discount: true,
            total: true,
            createdAt: true,
            deliveredAt: true,
            cancelledAt: true,
            shippingAddress: true,
            items: {
              select: {
                id: true,
                productName: true,
                variantName: true,
                size: true,
                color: true,
                imageUrl: true,
                quantity: true,
                price: true,
                totalPrice: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!user) return null;

    const lifetimeValue = user.orders.reduce(
      (acc, o) => acc + Number(o.total),
      0,
    );
    const totalOrders = user.orders.length;
    const deliveredOrders = user.orders.filter(
      (o) => o.status === 'delivered',
    ).length;
    const avgOrderValue = totalOrders > 0 ? lifetimeValue / totalOrders : 0;

    return {
      ...user,
      totalOrders,
      lifetimeValue,
      avgOrderValue,
      deliveredOrders,
      activeSessions: user.sessions.length,
    };
  }

  async getActiveCarts() {
    const activeCartItems = await this.prisma.cartItem.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      take: 5000, // Bounded limit to prevent unbounded memory usage
      include: {
        variant: {
          include: {
            product: true,
            color: true,
            images: {
              where: { sortOrder: 0 },
              take: 1,
            },
          },
        },
      },
    });

    // Group items by sessionId
    const cartsMap = new Map<string, typeof activeCartItems>();
    for (const item of activeCartItems) {
      let cart = cartsMap.get(item.sessionId);
      if (!cart) {
        cart = [];
        cartsMap.set(item.sessionId, cart);
      }
      cart.push(item);
    }

    const sessionIds = Array.from(cartsMap.keys());
    const userIds = sessionIds.filter((id) => !id.startsWith('session-'));
    const guestIds = sessionIds.filter((id) => id.startsWith('session-'));

    // Fetch users for user-associated carts in batch
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
      },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    // Fetch guest info from Redis in parallel
    const guestInfoMap = new Map<string, { email: string; name?: string }>();
    await Promise.all(
      guestIds.map(async (sessionId) => {
        try {
          const cached = await this.redis.get(`checkout-email:${sessionId}`);
          if (cached) {
            guestInfoMap.set(sessionId, JSON.parse(cached));
          }
        } catch (e) {
          // ignore cache errors
        }
      }),
    );

    const carts = sessionIds.map((sessionId) => {
      const items = cartsMap.get(sessionId) || [];
      const isGuest = sessionId.startsWith('session-');

      let customer = null;
      if (!isGuest) {
        const user = userMap.get(sessionId);
        if (user) {
          customer = {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            isRegistered: true,
          };
        }
      } else {
        const guestInfo = guestInfoMap.get(sessionId);
        if (guestInfo) {
          customer = {
            id: sessionId,
            name: guestInfo.name || 'Guest Customer',
            email: guestInfo.email,
            image: null,
            isRegistered: false,
          };
        }
      }

      // If no customer details found (e.g. anonymous guest session)
      if (!customer) {
        customer = {
          id: sessionId,
          name: 'Anonymous Guest',
          email: null,
          image: null,
          isRegistered: false,
        };
      }

      const cartItemsMapped = items.map((item) => {
        const variant = item.variant;
        const product = variant?.product;
        const price = product ? Number(product.price) : 0;
        return {
          id: item.id,
          variantId: item.variantId,
          productId: variant?.productId,
          productName: product?.name || 'Unknown Product',
          variantName: variant?.color?.name || '',
          size: item.size || '',
          color: variant?.color?.name || '',
          imageUrl: variant?.images[0]?.imageUrl || '',
          quantity: item.quantity,
          price,
          totalPrice: price * item.quantity,
        };
      });

      const totalPrice = cartItemsMapped.reduce(
        (sum, item) => sum + item.totalPrice,
        0,
      );
      const totalItems = cartItemsMapped.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );

      // Cart dates based on items
      const itemDates = items.map((i) => i.updatedAt.getTime());
      const updatedAt = new Date(Math.max(...itemDates));
      const createdAt = new Date(
        Math.min(...items.map((i) => i.createdAt.getTime())),
      );

      return {
        sessionId,
        customer,
        isGuest,
        itemsCount: totalItems,
        totalPrice,
        createdAt,
        updatedAt,
        items: cartItemsMapped,
      };
    });

    // Sort by most recently updated cart
    return carts.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async getActiveCheckouts() {
    // 1. Scan Redis keys for checkout sessions
    const keys = await this.redis.scan('checkout-session:*');

    interface CheckoutSession {
      sessionId: string;
      email?: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
      address?: string;
      apartment?: string;
      shippingZone?: string;
      paymentMethod?: string;
      couponCode?: string;
      updatedAt?: string;
    }

    const sessions: CheckoutSession[] = [];
    for (const key of keys) {
      try {
        const raw = await this.redis.get(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          const sessionId = key.replace('checkout-session:', '');
          sessions.push({
            sessionId,
            ...parsed,
          });
        }
      } catch (e) {
        this.logger.warn(
          `Failed to parse checkout session ${key}: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }

    if (sessions.length === 0) return [];

    const sessionIds = sessions.map((s) => s.sessionId);
    const emails = sessions.map((s) => s.email).filter((e): e is string => !!e);

    // 2. Fetch active CartItems for these sessionIds in batch
    const activeCartItems = await this.prisma.cartItem.findMany({
      where: {
        sessionId: { in: sessionIds },
        deletedAt: null,
      },
      include: {
        variant: {
          include: {
            product: true,
            color: true,
            images: {
              where: { sortOrder: 0 },
              take: 1,
            },
          },
        },
      },
    });

    // Group items by sessionId
    const cartsMap = new Map<string, typeof activeCartItems>();
    for (const item of activeCartItems) {
      let cart = cartsMap.get(item.sessionId);
      if (!cart) {
        cart = [];
        cartsMap.set(item.sessionId, cart);
      }
      cart.push(item);
    }

    // 3. Query Order table to check conversion status
    const orders = await this.prisma.order.findMany({
      where: {
        OR: [
          { sessionId: { in: sessionIds } },
          { customerEmail: { in: emails } },
        ],
      },
      select: {
        id: true,
        orderNumber: true,
        sessionId: true,
        customerEmail: true,
        createdAt: true,
      },
    });

    const checkouts = sessions.map((session) => {
      const {
        sessionId,
        email,
        firstName,
        lastName,
        phone,
        address,
        apartment,
        shippingZone,
        paymentMethod,
        couponCode,
        updatedAt,
      } = session;

      const items = cartsMap.get(sessionId) || [];
      const cartItemsMapped = items.map((item) => {
        const variant = item.variant;
        const product = variant?.product;
        const price = product ? Number(product.price) : 0;
        return {
          id: item.id,
          variantId: item.variantId,
          productId: variant?.productId,
          productName: product?.name || 'Unknown Product',
          variantName: variant?.color?.name || '',
          size: item.size || '',
          color: variant?.color?.name || '',
          imageUrl: variant?.images[0]?.imageUrl || '',
          quantity: item.quantity,
          price,
          totalPrice: price * item.quantity,
        };
      });

      const totalPrice = cartItemsMapped.reduce(
        (sum, item) => sum + item.totalPrice,
        0,
      );
      const totalItems = cartItemsMapped.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );

      // Check conversion
      const matchingOrder = orders.find(
        (o) =>
          o.sessionId === sessionId ||
          (email && o.customerEmail.toLowerCase() === email.toLowerCase()),
      );

      return {
        sessionId,
        customer: {
          name:
            firstName || lastName
              ? `${firstName || ''} ${lastName || ''}`.trim()
              : 'Guest Customer',
          email: email || null,
          phone: phone || null,
          address: address || null,
          apartment: apartment || null,
          shippingZone: shippingZone || 'dhaka',
          paymentMethod: paymentMethod || 'cod',
          couponCode: couponCode || null,
        },
        isGuest: sessionId.startsWith('session-'),
        itemsCount: totalItems,
        totalPrice,
        updatedAt: new Date(updatedAt || new Date()),
        items: cartItemsMapped,
        converted: !!matchingOrder,
        orderNumber: matchingOrder?.orderNumber || null,
        orderId: matchingOrder?.id || null,
      };
    });

    // Sort by most recently updated
    return checkouts.sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
    );
  }

  // ==================== ADDRESS MANAGEMENT ====================

  async getAddresses(userId: string) {
    const addresses = await this.prisma.userAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    return { addresses };
  }

  async createAddress(userId: string, dto: CreateAddressDto) {
    // Check the user exists
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // If this will be default, clear existing defaults first
    if (dto.isDefault) {
      await this.prisma.userAddress.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    // If this is the user's first address, auto-set as default
    const count = await this.prisma.userAddress.count({ where: { userId } });
    const shouldBeDefault = dto.isDefault || count === 0;

    if (shouldBeDefault && !dto.isDefault) {
      await this.prisma.userAddress.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    const address = await this.prisma.userAddress.create({
      data: {
        userId,
        label: dto.label || 'Home',
        name: dto.name,
        phone: dto.phone,
        address: dto.address,
        apartment: dto.apartment,
        city: dto.city,
        shippingZone: dto.shippingZone || 'dhaka',
        isDefault: shouldBeDefault,
      },
    });

    return address;
  }

  async updateAddress(
    userId: string,
    addressId: string,
    dto: UpdateAddressDto,
  ) {
    const existing = await this.prisma.userAddress.findUnique({
      where: { id: addressId },
    });

    if (!existing) throw new NotFoundException('Address not found');
    if (existing.userId !== userId)
      throw new ForbiddenException('Access denied');

    // If setting as default, clear other defaults
    if (dto.isDefault) {
      await this.prisma.userAddress.updateMany({
        where: { userId, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    const updated = await this.prisma.userAddress.update({
      where: { id: addressId },
      data: {
        ...(dto.label !== undefined && { label: dto.label }),
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.apartment !== undefined && { apartment: dto.apartment }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.shippingZone !== undefined && {
          shippingZone: dto.shippingZone,
        }),
        ...(dto.isDefault !== undefined && { isDefault: dto.isDefault }),
      },
    });

    return updated;
  }

  async deleteAddress(userId: string, addressId: string) {
    const existing = await this.prisma.userAddress.findUnique({
      where: { id: addressId },
    });

    if (!existing) throw new NotFoundException('Address not found');
    if (existing.userId !== userId)
      throw new ForbiddenException('Access denied');

    await this.prisma.userAddress.delete({ where: { id: addressId } });

    // If deleted address was default, make the oldest remaining address default
    if (existing.isDefault) {
      const next = await this.prisma.userAddress.findFirst({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });
      if (next) {
        await this.prisma.userAddress.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    }

    return { message: 'Address deleted successfully' };
  }

  async setDefaultAddress(userId: string, addressId: string) {
    const existing = await this.prisma.userAddress.findUnique({
      where: { id: addressId },
    });

    if (!existing) throw new NotFoundException('Address not found');
    if (existing.userId !== userId)
      throw new ForbiddenException('Access denied');

    // Clear all defaults for this user
    await this.prisma.userAddress.updateMany({
      where: { userId },
      data: { isDefault: false },
    });

    // Set new default
    const updated = await this.prisma.userAddress.update({
      where: { id: addressId },
      data: { isDefault: true },
    });

    return updated;
  }

  // ==================== ACCOUNT DELETION ====================

  async deleteAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });

    if (!user) throw new NotFoundException('User not found');

    // Check for any pending/active orders before deletion
    const activeOrders = await this.prisma.order.count({
      where: {
        userId,
        status: { in: ['pending', 'confirmed', 'processing', 'shipped'] },
      },
    });

    if (activeOrders > 0) {
      throw new BadRequestException(
        `Cannot delete account with ${activeOrders} active order(s). Please wait for them to be delivered or contact support.`,
      );
    }

    // Cascade delete: sessions, accounts, addresses — Prisma handles via onDelete: Cascade
    // But we delete the user which cascades to all related records
    await this.prisma.user.delete({ where: { id: userId } });

    return { message: 'Account deleted successfully' };
  }
}
