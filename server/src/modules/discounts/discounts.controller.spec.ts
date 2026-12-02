import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { DiscountsController } from './discounts.controller';
import { DiscountsService } from './discounts.service';
import { PrismaService } from '../../config/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateDiscountDto } from './dto/create-discount.dto';
import { UpdateDiscountDto } from './dto/update-discount.dto';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';

describe('DiscountsController', () => {
  let controller: DiscountsController;
  let discountsService: { [key: string]: jest.Mock };
  let prisma: { discount: { [key: string]: jest.Mock } };
  let cacheInvalidation: { invalidateDiscountCache: jest.Mock };

  beforeEach(async () => {
    discountsService = {
      uploadImage: jest.fn(),
    };

    prisma = {
      discount: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    cacheInvalidation = {
      invalidateDiscountCache: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DiscountsController],
      providers: [
        { provide: DiscountsService, useValue: discountsService },
        { provide: PrismaService, useValue: prisma },
        { provide: CacheInvalidationService, useValue: cacheInvalidation },
      ],
    }).compile();

    controller = module.get<DiscountsController>(DiscountsController);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── create ───────────────────────────────────────────────────────────

  describe('create', () => {
    it('creates discount with product relations', async () => {
      prisma.discount.create.mockResolvedValue({ id: 1 });

      await controller.create({
        name: 'Summer Sale',
        type: 'percentage',
        value: 15,
        minSpend: 100,
        usageLimit: 50,
        productIds: [1, 2],
        startDate: '2024-06-01',
      });

      expect(prisma.discount.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Summer Sale',
          type: 'percentage',
          value: 15,
          minSpend: 100,
          usageLimit: 50,
          startDate: new Date('2024-06-01'),
          products: { connect: [{ id: 1 }, { id: 2 }] },
        }),
      });
    });

    it('creates discount with category relations', async () => {
      prisma.discount.create.mockResolvedValue({ id: 2 });

      await controller.create({
        name: 'BOGO',
        type: 'bogo',
        buyQuantity: 2,
        getQuantity: 1,
        categoryIds: [3],
      });

      expect(prisma.discount.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          buyQuantity: 2,
          getQuantity: 1,
          categories: { connect: [{ id: 3 }] },
        }),
      });
    });

    it('handles null dates and numbers gracefully', async () => {
      prisma.discount.create.mockResolvedValue({ id: 3 });

      await controller.create({
        name: 'Basic',
        type: 'fixed_amount',
      });

      const callData = prisma.discount.create.mock.calls[0][0].data;
      expect(callData.startDate).toBeNull();
      expect(callData.endDate).toBeNull();
      expect(callData.value).toBeNull();
      expect(callData.products).toBeUndefined();
      expect(callData.categories).toBeUndefined();
    });
  });

  // ─── findAll ──────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('returns all discounts without active filter', async () => {
      prisma.discount.findMany.mockResolvedValue([{ id: 1 }]);

      await controller.findAll();

      expect(prisma.discount.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: undefined },
        }),
      );
    });

    it('applies date-based active filter when isActive=true', async () => {
      prisma.discount.findMany.mockResolvedValue([]);

      await controller.findAll('true');

      const callArgs = prisma.discount.findMany.mock.calls[0][0];
      expect(callArgs.where.isActive).toBe(true);
      expect(callArgs.where.OR).toBeDefined();
      expect(callArgs.where.AND).toBeDefined();
    });
  });

  // ─── findOne ──────────────────────────────────────────────────────────

  describe('findOne', () => {
    it('returns discount with relations', async () => {
      prisma.discount.findUnique.mockResolvedValue({ id: 1 });

      const result = await controller.findOne(1);

      expect(prisma.discount.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          products: { select: { id: true, name: true } },
          categories: { select: { id: true, name: true } },
        },
      });
      expect(result).toEqual({ id: 1 });
    });
  });

  // ─── update ───────────────────────────────────────────────────────────

  describe('update', () => {
    it('updates discount with relation set', async () => {
      prisma.discount.update.mockResolvedValue({ id: 1 });

      await controller.update(1, {
        name: 'Updated',
        value: 20,
        productIds: [5, 6],
        categoryIds: [7],
        startDate: '2024-07-01',
      });

      expect(prisma.discount.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({
          name: 'Updated',
          value: 20,
          startDate: new Date('2024-07-01'),
          products: { set: [{ id: 5 }, { id: 6 }] },
          categories: { set: [{ id: 7 }] },
        }),
      });
    });

    it('strips products and categories from rest data', async () => {
      prisma.discount.update.mockResolvedValue({ id: 1 });

      await controller.update(1, {
        name: 'Test',
        products: [{ id: 99 }],
        categories: [{ id: 88 }],
      } as UpdateDiscountDto);

      const callData = prisma.discount.update.mock.calls[0][0].data;
      // products and categories from body are destructured out, only productIds/categoryIds reconnect
      expect(callData.name).toBe('Test');
      expect(callData.products).toBeUndefined();
      expect(callData.categories).toBeUndefined();
    });
  });

  // ─── remove ───────────────────────────────────────────────────────────

  describe('remove', () => {
    it('deletes discount by id', async () => {
      prisma.discount.delete.mockResolvedValue({ id: 1 });

      const result = await controller.remove(1);

      expect(prisma.discount.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(result).toEqual({ id: 1 });
    });
  });

  // ─── uploadImage ──────────────────────────────────────────────────────

  describe('uploadImage', () => {
    it('uploads image after validation', async () => {
      const buffer = Buffer.alloc(100);
      const file = {
        mimetype: 'image/jpeg',
        filename: 'test.jpg',
        toBuffer: jest.fn().mockResolvedValue(buffer),
      };
      const req = { file: jest.fn().mockResolvedValue(file) } as any;
      discountsService.uploadImage.mockResolvedValue({ url: 'http://img' });

      const result = await controller.uploadImage(1, req);

      expect(discountsService.uploadImage).toHaveBeenCalledWith(
        1,
        buffer,
        'test.jpg',
      );
      expect(result).toEqual({ url: 'http://img' });
    });

    it('throws when no file provided', async () => {
      const req = { file: jest.fn().mockResolvedValue(null) } as any;

      await expect(controller.uploadImage(1, req)).rejects.toThrow(
        /Upload failed/,
      );
    });

    it('rejects invalid mime type', async () => {
      const file = {
        mimetype: 'text/plain',
        filename: 'test.txt',
        toBuffer: jest.fn().mockResolvedValue(Buffer.alloc(10)),
      };
      const req = { file: jest.fn().mockResolvedValue(file) } as any;

      await expect(controller.uploadImage(1, req)).rejects.toThrow(
        /Upload failed/,
      );
    });

    it('rejects files larger than 500KB', async () => {
      const bigBuffer = Buffer.alloc(600 * 1024); // 600KB
      const file = {
        mimetype: 'image/png',
        filename: 'big.png',
        toBuffer: jest.fn().mockResolvedValue(bigBuffer),
      };
      const req = { file: jest.fn().mockResolvedValue(file) } as any;

      await expect(controller.uploadImage(1, req)).rejects.toThrow(
        /Upload failed/,
      );
    });
  });

  // ─── auth guards ──────────────────────────────────────────────────────

  describe('auth guards', () => {
    it.each(['create', 'update', 'remove', 'uploadImage'] as const)(
      'protects admin mutation %s with JwtAuthGuard',
      (method) => {
        const guards = Reflect.getMetadata(
          '__guards__',
          DiscountsController.prototype[method],
        );
        expect(guards).toBeDefined();
        expect(guards).toContain(JwtAuthGuard);
      },
    );

    it.each(['findAll', 'findOne'] as const)(
      'keeps storefront read route %s public (no JwtAuthGuard)',
      (method) => {
        const classGuards = Reflect.getMetadata(
          '__guards__',
          DiscountsController,
        );
        const methodGuards = Reflect.getMetadata(
          '__guards__',
          DiscountsController.prototype[method],
        );
        expect(classGuards ?? []).not.toContain(JwtAuthGuard);
        expect(methodGuards ?? []).not.toContain(JwtAuthGuard);
      },
    );
  });

  // ─── DTO validation ───────────────────────────────────────────────────

  describe('DTO validation (live admin payload compatibility)', () => {
    const validationPipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    it('accepts full admin create payload including empty strings and string IDs', async () => {
      const adminPayload = {
        name: 'Eid Special',
        description: '',
        code: undefined,
        type: 'first_order',
        value: 15,
        valueType: 'percentage',
        buyQuantity: undefined,
        getQuantity: undefined,
        minSpend: undefined,
        startDate: '',
        endDate: '2026-12-31',
        usageLimit: 100,
        isActive: true,
        isFirstOrderOnly: true,
        applyToAll: false,
        tiers: [{ min: 2, value: 10 }],
        productIds: ['1', '2'],
        categoryIds: [3],
      };

      const result = await validationPipe.transform(adminPayload, {
        type: 'body',
        metatype: CreateDiscountDto,
      });

      expect(result).toBeInstanceOf(CreateDiscountDto);
      expect(result.productIds).toEqual([1, 2]);
      expect(result.categoryIds).toEqual([3]);
      expect(result.tiers).toEqual([{ min: 2, value: 10 }]);
    });

    it('accepts partial admin update payload', async () => {
      const updatePayload = {
        name: 'Updated Name',
        isActive: false,
        startDate: '',
        endDate: '',
        tiers: [],
        productIds: [],
        categoryIds: [],
      };

      const result = await validationPipe.transform(updatePayload, {
        type: 'body',
        metatype: UpdateDiscountDto,
      });

      expect(result).toBeInstanceOf(UpdateDiscountDto);
      expect(result.name).toBe('Updated Name');
      expect(result.isActive).toBe(false);
    });

    it('rejects non-whitelisted fields such as usedCount', async () => {
      await expect(
        validationPipe.transform(
          {
            name: 'Hack',
            type: 'percentage',
            usedCount: 999,
          },
          {
            type: 'body',
            metatype: CreateDiscountDto,
          },
        ),
      ).rejects.toThrow();
    });

    it('rejects invalid discount type', async () => {
      await expect(
        validationPipe.transform(
          {
            name: 'Invalid Type',
            type: 'not_a_real_type',
          },
          {
            type: 'body',
            metatype: CreateDiscountDto,
          },
        ),
      ).rejects.toThrow();
    });
  });
});
