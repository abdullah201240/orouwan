import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { FirstOrderCouponEmailData } from '../email/email.interface';
import { EmailType } from '../email/email.interface';

@Injectable()
export class FirstOrderCouponService {
  private readonly logger = new Logger(FirstOrderCouponService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    @InjectQueue('email-queue') private readonly emailQueue: Queue,
  ) {}

  /**
   * Check if an email has existing orders
   */
  async hasExistingOrders(email: string): Promise<boolean> {
    const orderCount = await this.prisma.order.count({
      where: {
        customerEmail: {
          equals: email,
          mode: 'insensitive',
        },
      },
    });
    return orderCount > 0;
  }

  /**
   * Get the active first-order coupon from database
   */
  async getFirstOrderCoupon(): Promise<{
    code: string;
    name: string;
    value: number;
    type: string;
    valueType: string | null;
  } | null> {
    const now = new Date();

    const coupon = await this.prisma.discount.findFirst({
      where: {
        isActive: true,
        type: 'first_order', // Must be first_order type
        isFirstOrderOnly: true, // AND must have isFirstOrderOnly flag
        OR: [{ endDate: null }, { endDate: { gt: now } }],
        AND: [
          {
            OR: [{ startDate: null }, { startDate: { lte: now } }],
          },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!coupon) {
      return null;
    }

    return {
      code: coupon.code || 'FIRSTORDER',
      name: coupon.name,
      value: Number(coupon.value) || 10,
      type: coupon.type,
      valueType: coupon.valueType,
    };
  }

  /**
   * Send first-order coupon to email
   */
  async sendFirstOrderCoupon(
    email: string,
  ): Promise<{ success: boolean; message: string; couponCode?: string }> {
    // Check if email has existing orders
    const hasOrders = await this.hasExistingOrders(email);
    if (hasOrders) {
      throw new BadRequestException(
        'This offer is only available for first-time customers. You have already placed an order with this email.',
      );
    }

    // Get the first-order coupon
    const coupon = await this.getFirstOrderCoupon();
    if (!coupon) {
      throw new BadRequestException(
        'No active first-order coupon available at the moment. Please check back later!',
      );
    }

    // Prepare email data
    const emailData: FirstOrderCouponEmailData = {
      email,
      couponCode: coupon.code,
      discountValue: coupon.value.toString(),
      discountType: coupon.valueType || 'percentage',
      websiteUrl: process.env.FRONTEND_URL || 'https://orouwan.com',
      expiresInDays: 30,
    };

    // Queue the email
    await this.emailQueue.add('first-order-coupon', {
      data: emailData,
    });

    this.logger.log(`First-order coupon email queued for ${email}`);

    return {
      success: true,
      message: `Coupon code ${coupon.code} has been sent to ${email}!`,
      couponCode: coupon.code,
    };
  }

  /**
   * Check eligibility without sending email
   */
  async checkEligibility(
    email: string,
  ): Promise<{ eligible: boolean; reason?: string }> {
    const hasOrders = await this.hasExistingOrders(email);
    if (hasOrders) {
      return {
        eligible: false,
        reason: 'This offer is only available for first-time customers.',
      };
    }

    const coupon = await this.getFirstOrderCoupon();
    if (!coupon) {
      return {
        eligible: false,
        reason: 'No active first-order coupon available at the moment.',
      };
    }

    return { eligible: true };
  }
}
