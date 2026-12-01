import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { UpdateShippingSettingsDto } from './dto/update-shipping-settings.dto';
import { ShippingSettingsResponseDto } from './dto/shipping-settings-response.dto';

@Injectable()
export class ShippingSettingsService {
  constructor(private prisma: PrismaService) {}

  async getSettings(
    email?: string,
    userId?: string,
    excludeOrderId?: number,
    phone?: string,
  ): Promise<ShippingSettingsResponseDto> {
    let settings = await this.prisma.shippingSettings.findFirst({
      where: { isActive: true },
    });

    // Create default settings if not exists
    if (!settings) {
      settings = await this.prisma.shippingSettings.create({
        data: {
          freeShippingThreshold: 3000,
          dhakaRate: 80,
          subDhakaRate: 100,
          outsideDhakaRate: 130,
          isFreeShippingEnabled: true,
          freeShippingOrderLimit: 0,
          isFirstOrderFreeShippingEnabled: false,
          isActive: true,
        },
      });
    }

    // Calculate overall non-cancelled order count
    const currentOrderCount = await this.prisma.order.count({
      where: {
        status: { not: 'cancelled' },
        ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}),
      },
    });

    // Check first order eligibility if enabled
    let isEligibleForFirstOrderFreeShipping = false;
    if (settings.isFirstOrderFreeShippingEnabled && (email || userId || phone)) {
      const conditions = [];
      if (userId) {
        conditions.push({ userId });
      }
      if (email) {
        conditions.push({
          customerEmail: { equals: email.trim(), mode: 'insensitive' as const },
        });
      }
      if (phone) {
        conditions.push({
          customerPhone: phone.trim(),
        });
      }

      const userOrderCount = await this.prisma.order.count({
        where: {
          OR: conditions,
          status: { not: 'cancelled' },
        },
      });
      isEligibleForFirstOrderFreeShipping = userOrderCount === 0;
    }

    return {
      ...settings,
      freeShippingThreshold: Number(settings.freeShippingThreshold),
      dhakaRate: Number(settings.dhakaRate),
      subDhakaRate: Number(settings.subDhakaRate),
      outsideDhakaRate: Number(settings.outsideDhakaRate),
      freeShippingOrderLimit: settings.freeShippingOrderLimit ?? 0,
      isFirstOrderFreeShippingEnabled:
        !!settings.isFirstOrderFreeShippingEnabled,
      currentOrderCount,
      isEligibleForFirstOrderFreeShipping,
    };
  }

  async updateSettings(
    dto: UpdateShippingSettingsDto,
  ): Promise<ShippingSettingsResponseDto> {
    const settings = await this.getSettings();

    await this.prisma.shippingSettings.update({
      where: { id: settings.id },
      data: dto,
    });

    return this.getSettings();
  }

  async calculateShippingCost(
    shippingZone: string,
    subtotal: number,
    email?: string,
    userId?: string,
    excludeOrderId?: number,
    phone?: string,
  ): Promise<number> {
    const settings = await this.getSettings(email, userId, excludeOrderId, phone);

    // 1. Check if eligible for first order free shipping
    if (
      settings.isFirstOrderFreeShippingEnabled &&
      settings.isEligibleForFirstOrderFreeShipping
    ) {
      return 0;
    }

    // 2. Check if global free shipping limit applies
    if (
      settings.freeShippingOrderLimit &&
      settings.freeShippingOrderLimit > 0 &&
      settings.currentOrderCount < settings.freeShippingOrderLimit
    ) {
      return 0;
    }

    // 3. Fallback to normal threshold check
    // If free shipping is disabled or subtotal doesn't meet threshold
    if (
      !settings.isFreeShippingEnabled ||
      subtotal < Number(settings.freeShippingThreshold)
    ) {
      // Normalize zone (lowercase and remove hyphens)
      const normalizedZone = (shippingZone || '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      switch (normalizedZone) {
        case 'dhaka':
          return Number(settings.dhakaRate);
        case 'subdhaka':
          return Number(settings.subDhakaRate);
        case 'outsidedhaka':
          return Number(settings.outsideDhakaRate);
        case 'international':
          // Standard international rate is calculated as 3x the outside-Dhaka rate
          return Number(settings.outsideDhakaRate) * 3;
        default:
          return Number(settings.dhakaRate);
      }
    }

    // Free shipping
    return 0;
  }
}
