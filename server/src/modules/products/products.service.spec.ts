import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { StorageService } from '../storage/storage.service';
import { UploadUtilityService } from './upload-utility.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import {
  CreateProductDto,
  UpdateProductDto,
  ProductStatus,
} from './dto/product.dto';

describe('ProductsService', () => {
  let service: ProductsService;

  const categoryMock = {
    findUnique: jest.fn(),
  };

  const colorMock = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
  };

  const mockPrismaService: any = {
    $transaction: jest.fn((callback) => {
      const tx = {
        product: {
          create: jest.fn().mockResolvedValue({
            id: 1,
            name: 'Test Product',
            slug: 'test-product',
            variants: [],
          }),
        },
        category: categoryMock,
        color: colorMock,
      };
      return callback(tx);
    }),
    product: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
    },
    category: categoryMock,
    color: colorMock,
    inventoryItem: {
      aggregate: jest.fn(),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    productVariant: {
      findUnique: jest.fn(),
    },
  };

  const mockRedisService = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    keys: jest.fn().mockResolvedValue([]),
    delByPattern: jest.fn().mockResolvedValue(0),
  };

  const mockCacheInvalidation = {
    invalidateNavigationCache: jest.fn().mockResolvedValue(undefined),
    invalidateProductCache: jest.fn().mockResolvedValue(undefined),
    invalidateHomepageCache: jest.fn().mockResolvedValue(undefined),
    invalidateDiscountCache: jest.fn().mockResolvedValue(undefined),
    invalidateStockCache: jest.fn().mockResolvedValue(undefined),
    invalidatePopupCache: jest.fn().mockResolvedValue(undefined),
    invalidateBannerCache: jest.fn().mockResolvedValue(undefined),
    invalidateAttributeCache: jest.fn().mockResolvedValue(undefined),
    deleteKeys: jest.fn().mockResolvedValue(undefined),
    deleteByPatterns: jest.fn().mockResolvedValue(undefined),
    revalidatePages: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: RedisService, useValue: mockRedisService },
        {
          provide: StorageService,
          useValue: {
            uploadFile: jest.fn(),
            deleteFile: jest.fn(),
            formatImageUrl: jest
              .fn()
              .mockImplementation((img, path) => img || path),
          },
        },
        {
          provide: UploadUtilityService,
          useValue: {
            batchUploadToTemp: jest.fn(),
            commitAllUploads: jest.fn(),
          },
        },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockRedisService.get.mockResolvedValue(null); // Clear cache between tests
  });

  // ─── CREATE Tests ───────────────────────────────────────────────────

  describe('create', () => {
    it('should create a product with variants successfully', async () => {
      const createDto: CreateProductDto = {
        name: 'Test Product',
        price: 100,
        categoryId: 1,
        variants: [
          {
            colorId: 1,
            inventory: [{ size: 'M', stock: 10 }],
          },
        ],
      };

      mockPrismaService.product.findUnique.mockResolvedValue(null);
      mockPrismaService.category.findUnique.mockResolvedValue({
        name: 'T-Shirts',
        slug: 't-shirts',
      });
      mockPrismaService.color.findMany.mockResolvedValue([
        { id: 1, name: 'Black', slug: 'black' },
      ]);
      mockPrismaService.product.count.mockResolvedValue(0);
      mockPrismaService.product.create.mockResolvedValue({
        id: 1,
        ...createDto,
        slug: 'test-product',
        variants: [],
      });

      const result = await service.create(createDto);

      expect(result).toBeDefined();
      expect(result.slug).toBe('test-product');
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should throw ConflictException if slug already exists', async () => {
      const createDto: CreateProductDto = {
        name: 'Test Product',
        slug: 'existing-slug',
        price: 100,
        categoryId: 1,
        variants: [
          {
            colorId: 1,
            inventory: [{ size: 'M', stock: 10 }],
          },
        ],
      };

      mockPrismaService.product.findUnique.mockResolvedValue({
        id: 1,
        slug: 'existing-slug',
      });

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw NotFoundException if category not found', async () => {
      const createDto: CreateProductDto = {
        name: 'Test Product',
        price: 100,
        categoryId: 999,
        variants: [
          {
            colorId: 1,
            inventory: [{ size: 'M', stock: 10 }],
          },
        ],
      };

      mockPrismaService.product.findUnique.mockResolvedValue(null);
      mockPrismaService.category.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ─── FIND ALL Tests ─────────────────────────────────────────────────

  describe('findAll', () => {
    it('should return paginated products', async () => {
      const mockProducts = [
        { id: 1, name: 'Product 1', variants: [] },
        { id: 2, name: 'Product 2', variants: [] },
      ];

      mockPrismaService.product.findMany.mockResolvedValue(mockProducts);
      mockPrismaService.product.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result).toBeDefined();
      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
      expect(result.meta.totalPages).toBe(1);
    });

    it('should filter products by status', async () => {
      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.count.mockResolvedValue(0);

      await service.findAll({ status: ProductStatus.active });

      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'active',
          }),
        }),
      );
    });

    it('should search products by name', async () => {
      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.count.mockResolvedValue(0);

      await service.findAll({ search: 'test' });

      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({
                name: expect.objectContaining({ contains: 'test' }),
              }),
            ]),
          }),
        }),
      );
    });

    it('should return cached result if available', async () => {
      const cachedResult = {
        data: [],
        meta: {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
        },
      };
      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedResult));

      const result = await service.findAll({});

      expect(result).toEqual(cachedResult);
      expect(mockPrismaService.product.findMany).not.toHaveBeenCalled();
    });
  });

  // ─── FIND ONE Tests ─────────────────────────────────────────────────

  describe('findOne', () => {
    it('should return a product by id', async () => {
      const mockProduct = {
        id: 1,
        name: 'Test Product',
        variants: [],
      };

      mockPrismaService.product.findUnique.mockResolvedValue(mockProduct);

      const result = await service.findOne(1);

      expect(result).toEqual(expect.objectContaining(mockProduct));
      expect(mockPrismaService.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1, deletedAt: null },
        include: expect.any(Object),
      });
    });

    it('should throw NotFoundException if product not found', async () => {
      mockPrismaService.product.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('should return cached result if available', async () => {
      const cachedProduct = { id: 1, name: 'Cached Product' };
      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedProduct));

      const result = await service.findOne(1);

      expect(result).toEqual(cachedProduct);
      expect(mockPrismaService.product.findUnique).not.toHaveBeenCalled();
    });
  });

  // ─── FIND BY SLUG Tests ─────────────────────────────────────────────

  describe('findBySlug', () => {
    it('should return a product by slug', async () => {
      const mockProduct = {
        id: 1,
        slug: 'test-product',
        status: 'active',
        variants: [],
      };

      mockPrismaService.product.findFirst.mockResolvedValue(mockProduct);

      const result = await service.findBySlug('test-product');

      expect(result).toEqual(expect.objectContaining(mockProduct));
      expect(mockPrismaService.product.findFirst).toHaveBeenCalledWith({
        where: { slug: 'test-product', deletedAt: null, status: 'active' },
        select: expect.any(Object),
      });
    });

    it('should throw NotFoundException if product not found', async () => {
      mockPrismaService.product.findFirst.mockResolvedValue(null);

      await expect(service.findBySlug('invalid-slug')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ─── UPDATE Tests ───────────────────────────────────────────────────

  describe('update', () => {
    it('should update a product successfully', async () => {
      const updateDto: UpdateProductDto = {
        name: 'Updated Product',
        price: 150,
      };

      mockPrismaService.product.findUnique.mockResolvedValue({
        id: 1,
        name: 'Test Product',
        slug: 'test-product',
        categoryId: 1,
      });

      mockPrismaService.product.update.mockResolvedValue({
        id: 1,
        ...updateDto,
        slug: 'test-product',
      });

      const result = await service.update(1, updateDto);

      expect(result).toBeDefined();
      expect(mockPrismaService.product.update).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException if product not found', async () => {
      mockPrismaService.product.findUnique.mockResolvedValue(null);

      await expect(service.update(999, { name: 'Updated' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if new slug already exists', async () => {
      mockPrismaService.product.findUnique
        .mockResolvedValueOnce({
          id: 1,
          slug: 'old-slug',
          categoryId: 1,
        })
        .mockResolvedValueOnce({ id: 2, slug: 'new-slug' });

      await expect(service.update(1, { slug: 'new-slug' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  // ─── REMOVE Tests ───────────────────────────────────────────────────

  describe('remove', () => {
    it('should soft delete a product', async () => {
      mockPrismaService.product.findUnique.mockResolvedValue({
        id: 1,
        name: 'Test Product',
      });

      mockPrismaService.product.update.mockResolvedValue({
        id: 1,
        deletedAt: new Date(),
      });

      const result = await service.remove(1);

      expect(result).toBeDefined();
      expect(result.deletedAt).toBeDefined();
      expect(mockPrismaService.product.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({
          deletedAt: expect.any(Date),
        }),
      });
    });

    it('should throw NotFoundException if product not found', async () => {
      mockPrismaService.product.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ─── GET STATS Tests ────────────────────────────────────────────────

  describe('getStats', () => {
    it('should return product statistics', async () => {
      mockPrismaService.product.count
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(70) // active
        .mockResolvedValueOnce(20) // draft
        .mockResolvedValueOnce(10); // archived

      mockPrismaService.inventoryItem.aggregate.mockResolvedValue({
        _sum: { stock: 5000 },
      });

      const result = await service.getStats();

      expect(result).toBeDefined();
      expect(result.totalProducts).toBe(100);
      expect(result.activeProducts).toBe(70);
      expect(result.draftProducts).toBe(20);
      expect(result.archivedProducts).toBe(10);
      expect(result.totalStock).toBe(5000);
    });

    it('should handle zero stock gracefully', async () => {
      mockPrismaService.product.count.mockResolvedValue(0);
      mockPrismaService.inventoryItem.aggregate.mockResolvedValue({
        _sum: { stock: null },
      });

      const result = await service.getStats();

      expect(result.totalStock).toBe(0);
    });
  });

  // ─── Additional Edge Case Tests ─────────────────────────────────────

  describe('edge cases', () => {
    it('should filter products by categoryId', async () => {
      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.count.mockResolvedValue(0);

      await service.findAll({ categoryId: 1 });

      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            categoryId: 1,
          }),
        }),
      );
    });

    it('should filter products by fabricId', async () => {
      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.count.mockResolvedValue(0);

      await service.findAll({ fabricId: 1 });

      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            fabricId: 1,
          }),
        }),
      );
    });
  });
});
