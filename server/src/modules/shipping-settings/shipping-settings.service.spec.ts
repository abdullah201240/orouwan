import { Test, TestingModule } from '@nestjs/testing';
import { ShippingSettingsService } from './shipping-settings.service';
import { PrismaService } from '../../config/prisma.service';

describe('ShippingSettingsService', () => {
  let service: ShippingSettingsService;

  const defaultSettings = {
    id: 1,
    freeShippingThreshold: 3000,
    dhakaRate: 80,
    subDhakaRate: 100,
    outsideDhakaRate: 130,
    isFreeShippingEnabled: true,
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockPrisma = {
    shippingSettings: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    order: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    mockPrisma.order.count.mockResolvedValue(0);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShippingSettingsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ShippingSettingsService>(ShippingSettingsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getSettings', () => {
    it('should return existing settings', async () => {
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(defaultSettings);
      mockPrisma.order.count.mockResolvedValue(10);

      const result = await service.getSettings();

      expect(result).toEqual({
        ...defaultSettings,
        freeShippingThreshold: 3000,
        dhakaRate: 80,
        subDhakaRate: 100,
        outsideDhakaRate: 130,
        freeShippingOrderLimit: 0,
        isFirstOrderFreeShippingEnabled: false,
        currentOrderCount: 10,
        isEligibleForFirstOrderFreeShipping: false,
      });
    });

    it('should create default settings if none exist', async () => {
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(null);
      mockPrisma.shippingSettings.create.mockResolvedValue(defaultSettings);
      mockPrisma.order.count.mockResolvedValue(0);

      const result = await service.getSettings();

      expect(mockPrisma.shippingSettings.create).toHaveBeenCalledWith({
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
      expect(result.dhakaRate).toBe(80);
    });

    it('should convert Decimal values to Number', async () => {
      const decimalSettings = {
        ...defaultSettings,
        freeShippingThreshold: { toNumber: () => 3000 } as any,
        dhakaRate: { toNumber: () => 80 } as any,
        subDhakaRate: { toNumber: () => 100 } as any,
        outsideDhakaRate: { toNumber: () => 130 } as any,
      };
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(decimalSettings);
      mockPrisma.order.count.mockResolvedValue(0);

      const result = await service.getSettings();

      expect(typeof result.freeShippingThreshold).toBe('number');
    });
  });

  describe('updateSettings', () => {
    it('should update and return settings', async () => {
      const updateDto = { dhakaRate: 90, freeShippingThreshold: 5000 };
      const updated = {
        ...defaultSettings,
        dhakaRate: 90,
        freeShippingThreshold: 5000,
      };

      mockPrisma.shippingSettings.findFirst
        .mockResolvedValueOnce(defaultSettings)
        .mockResolvedValueOnce(updated);
      mockPrisma.shippingSettings.update.mockResolvedValue(updated);
      mockPrisma.order.count.mockResolvedValue(0);

      const result = await service.updateSettings(updateDto);

      expect(result.dhakaRate).toBe(90);
      expect(result.freeShippingThreshold).toBe(5000);
      expect(mockPrisma.shippingSettings.update).toHaveBeenCalledWith({
        where: { id: defaultSettings.id },
        data: updateDto,
      });
    });
  });

  describe('calculateShippingCost', () => {
    beforeEach(() => {
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(defaultSettings);
    });

    it('should return 0 when subtotal meets free shipping threshold', async () => {
      const cost = await service.calculateShippingCost('dhaka', 3000);

      expect(cost).toBe(0);
    });

    it('should return 0 when subtotal exceeds free shipping threshold', async () => {
      const cost = await service.calculateShippingCost('dhaka', 5000);

      expect(cost).toBe(0);
    });

    it('should return dhaka rate for dhaka zone', async () => {
      const cost = await service.calculateShippingCost('dhaka', 1000);

      expect(cost).toBe(80);
    });

    it('should return sub-dhaka rate for sub-dhaka zone', async () => {
      const cost = await service.calculateShippingCost('sub-dhaka', 1000);

      expect(cost).toBe(100);
    });

    it('should return outside-dhaka rate for outside-dhaka zone', async () => {
      const cost = await service.calculateShippingCost('outside-dhaka', 1000);

      expect(cost).toBe(130);
    });

    it('should return 3x outside-dhaka rate for international zone', async () => {
      const cost = await service.calculateShippingCost('international', 1000);

      expect(cost).toBe(390);
    });

    it('should default to dhaka rate for unknown zone', async () => {
      const cost = await service.calculateShippingCost('unknown', 1000);

      expect(cost).toBe(80);
    });

    it('should charge shipping when free shipping is disabled', async () => {
      const disabledSettings = {
        ...defaultSettings,
        isFreeShippingEnabled: false,
      };
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(disabledSettings);

      const cost = await service.calculateShippingCost('dhaka', 5000);

      expect(cost).toBe(80);
    });

    it('should return 0 when global free shipping order limit is active and under limit', async () => {
      const limitSettings = {
        ...defaultSettings,
        freeShippingOrderLimit: 50,
        isFreeShippingEnabled: false,
      };
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(limitSettings);
      mockPrisma.order.count.mockResolvedValue(10);

      const cost = await service.calculateShippingCost('dhaka', 1000);

      expect(cost).toBe(0);
    });

    it('should return standard rate when global free shipping order limit is reached', async () => {
      const limitSettings = {
        ...defaultSettings,
        freeShippingOrderLimit: 50,
        isFreeShippingEnabled: false,
      };
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(limitSettings);
      mockPrisma.order.count.mockResolvedValue(55);

      const cost = await service.calculateShippingCost('dhaka', 1000);

      expect(cost).toBe(80);
    });

    it('should return 0 when first order free shipping is enabled and customer is eligible', async () => {
      const firstOrderSettings = {
        ...defaultSettings,
        isFirstOrderFreeShippingEnabled: true,
        isFreeShippingEnabled: false,
      };
      mockPrisma.shippingSettings.findFirst.mockResolvedValue(
        firstOrderSettings,
      );
      mockPrisma.order.count.mockResolvedValueOnce(10).mockResolvedValueOnce(0);

      const cost = await service.calculateShippingCost(
        'dhaka',
        1000,
        'test@example.com',
      );

      expect(cost).toBe(0);
    });
  });
});
