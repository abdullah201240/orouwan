import { Test, TestingModule } from '@nestjs/testing';
import { DiscountsController } from './discounts.controller';
import { DiscountsService } from './discounts.service';
import { PrismaService } from '../../config/prisma.service';

describe('DiscountsController', () => {
  let controller: DiscountsController;
  let discountsService: { [key: string]: jest.Mock };
  let prisma: { discount: { [key: string]: jest.Mock } };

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

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DiscountsController],
      providers: [
        { provide: DiscountsService, useValue: discountsService },
        { provide: PrismaService, useValue: prisma },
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
        type: 'PERCENTAGE',
        value: '15',
        minSpend: '100',
        usageLimit: '50',
        productIds: [1, 2],
        startDate: '2024-06-01',
      });

      expect(prisma.discount.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Summer Sale',
          type: 'PERCENTAGE',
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
        type: 'BOGO',
        buyQuantity: '2',
        getQuantity: '1',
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
        type: 'FIXED',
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
        value: '20',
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
      });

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
});
