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

  const mockStorageService = {
    uploadFile: jest.fn(),
    deleteFile: jest.fn().mockResolvedValue(undefined),
    formatImageUrl: jest.fn().mockImplementation((img, path) => img || path),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: RedisService, useValue: mockRedisService },
        {
          provide: StorageService,
          useValue: mockStorageService,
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

  // ─── VARIANT PRESERVATION & UPLOAD ROLLBACK Tests ───────────────────

  describe('variant diff/upsert preservation & partial upload rollback', () => {
    const createTxMock = (existingVariants: any[]) => ({
      product: {
        update: jest.fn().mockResolvedValue({
          id: 1,
          name: 'Updated Product',
          slug: 'test-product',
          category: { id: 1, slug: 't-shirts' },
          fabric: null,
          sizeChart: null,
        }),
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          name: 'Updated Product',
          slug: 'test-product',
          category: { id: 1, slug: 't-shirts' },
          fabric: null,
          sizeChart: null,
          variants: [],
        }),
      },
      color: {
        findMany: jest.fn().mockResolvedValue([
          { id: 10, name: 'Black', slug: 'black' },
          { id: 20, name: 'White', slug: 'white' },
          { id: 30, name: 'Navy', slug: 'navy' },
        ]),
      },
      productVariant: {
        findMany: jest.fn().mockResolvedValue(existingVariants),
        update: jest.fn().mockResolvedValue({ id: 101 }),
        create: jest.fn().mockResolvedValue({ id: 103 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      inventoryItem: {
        update: jest.fn().mockResolvedValue({ id: 201 }),
        create: jest.fn().mockResolvedValue({ id: 203 }),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      productImage: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    });

    it('update() preserves existing ProductVariant.id, InventoryItem.id, and imageKitId without calling productVariant.deleteMany({ where: { productId } })', async () => {
      const existingVariants = [
        {
          id: 101,
          productId: 1,
          colorId: 10,
          slug: 'test-product-black',
          defaultImageIndex: 0,
          inventory: [
            {
              id: 201,
              variantId: 101,
              size: 'M',
              sku: 'TS-001-BK-M',
              stock: 25,
              buyingPrice: 500,
              barcode: 'BC-201',
            },
            {
              id: 202,
              variantId: 101,
              size: 'S',
              sku: 'TS-001-BK-S',
              stock: 5,
              buyingPrice: 500,
              barcode: 'BC-202',
            },
          ],
          images: [
            {
              id: 301,
              variantId: 101,
              imageUrl: 'https://ik.imagekit.io/demo/black-1.jpg',
              imageKitId: 'ik_file_black_1',
              sortOrder: 0,
            },
          ],
        },
        {
          id: 102,
          productId: 1,
          colorId: 20,
          slug: 'test-product-white',
          defaultImageIndex: 0,
          inventory: [],
          images: [],
        },
      ];

      const tx = createTxMock(existingVariants);
      mockPrismaService.$transaction.mockImplementationOnce((cb: any) =>
        cb(tx),
      );
      mockPrismaService.product.findUnique.mockResolvedValue({
        id: 1,
        name: 'Test Product',
        slug: 'test-product',
        categoryId: 1,
        category: { id: 1, slug: 't-shirts' },
      });
      mockPrismaService.product.count.mockResolvedValue(1);
      mockPrismaService.color.findMany.mockResolvedValue([
        { id: 10, name: 'Black', slug: 'black' },
        { id: 30, name: 'Navy', slug: 'navy' },
      ]);

      await service.update(1, {
        name: 'Updated Product',
        variants: [
          {
            colorId: 10,
            defaultImageIndex: 0,
            images: ['https://ik.imagekit.io/demo/black-1.jpg'],
            inventory: [
              { size: 'M', sku: 'TS-001-BK-M', stock: 0 },
              { size: 'L', sku: 'TS-001-BK-L', stock: 12 },
            ],
          },
          {
            colorId: 30,
            defaultImageIndex: 0,
            images: ['https://ik.imagekit.io/demo/navy-1.jpg'],
            inventory: [{ size: 'M', sku: 'TS-001-NV-M', stock: 8 }],
          },
        ],
      });

      // Must run inside a transaction and NEVER wipe all variants by productId
      expect(mockPrismaService.$transaction).toHaveBeenCalledTimes(1);
      expect(tx.productVariant.deleteMany).not.toHaveBeenCalledWith({
        where: { productId: 1 },
      });
      // Only the removed variant (id: 102, colorId: 20) is deleted
      expect(tx.productVariant.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: [102] } },
      });

      // Matched variant (id: 101) is updated in-place
      expect(tx.productVariant.update).toHaveBeenCalledWith({
        where: { id: 101 },
        data: expect.objectContaining({
          colorId: 10,
          slug: 'test-product-black',
        }),
      });

      // Existing size M (id: 201) is updated in-place preserving stock 25; removed size S (id: 202) deleted; new size L created
      expect(tx.inventoryItem.update).toHaveBeenCalledWith({
        where: { id: 201 },
        data: expect.objectContaining({
          sku: 'TS-001-BK-M',
          stock: 25,
          buyingPrice: 500,
          barcode: 'BC-201',
        }),
      });
      expect(tx.inventoryItem.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: [202] } },
      });
      expect(tx.inventoryItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          variantId: 101,
          size: 'L',
          sku: 'TS-001-BK-L',
          stock: 12,
        }),
      });

      // Kept image preserves its existing imageKitId
      expect(tx.productImage.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            variantId: 101,
            imageUrl: 'https://ik.imagekit.io/demo/black-1.jpg',
            imageKitId: 'ik_file_black_1',
            sortOrder: 0,
          }),
        ],
      });

      // New variant (colorId: 30) is created
      expect(tx.productVariant.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          productId: 1,
          colorId: 30,
          slug: 'test-product-navy',
        }),
      });
    });

    it('updateWithImages() preserves ProductVariant.id, InventoryItem.id, and existing imageKitId on kept images', async () => {
      const existingVariants = [
        {
          id: 101,
          productId: 1,
          colorId: 10,
          slug: 'test-product-black',
          defaultImageIndex: 0,
          inventory: [
            {
              id: 201,
              variantId: 101,
              size: 'M',
              sku: 'TS-001-BK-M',
              stock: 30,
              buyingPrice: 400,
              barcode: 'BC-201',
            },
          ],
          images: [
            {
              id: 301,
              variantId: 101,
              imageUrl: 'https://ik.imagekit.io/demo/black-kept.jpg',
              imageKitId: 'ik_kept_id_1',
              sortOrder: 0,
            },
          ],
        },
      ];

      const tx = createTxMock(existingVariants);
      mockPrismaService.$transaction.mockImplementationOnce((cb: any) =>
        cb(tx),
      );
      mockPrismaService.product.findUnique.mockResolvedValue({
        id: 1,
        name: 'Test Product',
        slug: 'test-product',
        categoryId: 1,
        variants: existingVariants,
      });
      mockStorageService.uploadFile.mockResolvedValueOnce({
        url: 'https://ik.imagekit.io/demo/black-new.jpg',
        path: 'ik_new_id_2',
        filePath: '/products/test-product/black-new.jpg',
      });

      await service.updateWithImages(
        1,
        {
          name: 'Updated Product',
          variants: [
            {
              colorId: 10,
              defaultImageIndex: 0,
              images: ['https://ik.imagekit.io/demo/black-kept.jpg'],
              inventory: [{ size: 'M', sku: 'TS-001-BK-M', stock: 0 }],
            },
          ],
        },
        [
          {
            buffer: Buffer.from('img'),
            fileName: 'black-new.jpg',
            colorId: '10',
            sortOrder: 1,
            isNew: true,
          },
        ],
      );

      // Must NOT wipe variants
      expect(tx.productVariant.deleteMany).not.toHaveBeenCalled();

      // Must update existing variant and inventory item in-place
      expect(tx.productVariant.update).toHaveBeenCalledWith({
        where: { id: 101 },
        data: expect.objectContaining({
          colorId: 10,
          slug: 'test-product-black',
        }),
      });
      expect(tx.inventoryItem.update).toHaveBeenCalledWith({
        where: { id: 201 },
        data: expect.objectContaining({
          sku: 'TS-001-BK-M',
          stock: 30,
        }),
      });

      // Kept image MUST keep 'ik_kept_id_1' (NOT null), new image gets 'ik_new_id_2'
      expect(tx.productImage.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            variantId: 101,
            imageUrl: 'https://ik.imagekit.io/demo/black-kept.jpg',
            imageKitId: 'ik_kept_id_1',
            sortOrder: 0,
          }),
          expect.objectContaining({
            variantId: 101,
            imageUrl: 'https://ik.imagekit.io/demo/black-new.jpg',
            imageKitId: 'ik_new_id_2',
            sortOrder: 1,
          }),
        ],
      });
    });

    it('updateWithImages() rolls back already-uploaded images on partial upload failure', async () => {
      mockPrismaService.product.findUnique.mockResolvedValue({
        id: 1,
        name: 'Test Product',
        slug: 'test-product',
        categoryId: 1,
        variants: [],
      });

      mockStorageService.uploadFile
        .mockResolvedValueOnce({
          url: 'https://ik.imagekit.io/demo/ok.jpg',
          path: 'ik_uploaded_1',
          filePath: '/products/test-product/ok.jpg',
        })
        .mockRejectedValueOnce(new Error('ImageKit upload failed'));

      await expect(
        service.updateWithImages(
          1,
          {
            name: 'Updated Product',
            variants: [
              {
                colorId: 10,
                inventory: [{ size: 'M', sku: 'TS-001-BK-M', stock: 5 }],
              },
            ],
          },
          [
            {
              buffer: Buffer.from('img1'),
              fileName: 'ok.jpg',
              colorId: '10',
              sortOrder: 0,
              isNew: true,
            },
            {
              buffer: Buffer.from('img2'),
              fileName: 'fail.jpg',
              colorId: '10',
              sortOrder: 1,
              isNew: true,
            },
          ],
        ),
      ).rejects.toThrow('ImageKit upload failed');

      expect(mockStorageService.deleteFile).toHaveBeenCalledWith(
        'ik_uploaded_1',
      );
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    it('createWithImages() rolls back already-uploaded images on partial upload failure', async () => {
      mockPrismaService.product.findUnique.mockResolvedValue(null);
      mockPrismaService.category.findUnique.mockResolvedValue({
        id: 1,
        name: 'T-Shirts',
        slug: 't-shirts',
      });
      mockPrismaService.color.findMany.mockResolvedValue([
        { id: 10, name: 'Black', slug: 'black' },
      ]);
      mockPrismaService.product.count.mockResolvedValue(0);

      mockStorageService.uploadFile
        .mockResolvedValueOnce({
          url: 'https://ik.imagekit.io/demo/ok.jpg',
          path: 'ik_create_uploaded_1',
          filePath: '/products/test-product/ok.jpg',
        })
        .mockRejectedValueOnce(new Error('ImageKit timeout'));

      await expect(
        service.createWithImages(
          {
            name: 'Test Product',
            price: 100,
            categoryId: 1,
            variants: [
              {
                colorId: 10,
                inventory: [{ size: 'M', stock: 5 }],
              },
            ],
          },
          [
            {
              buffer: Buffer.from('img1'),
              fileName: 'ok.jpg',
              colorId: '10',
              sortOrder: 0,
            },
            {
              buffer: Buffer.from('img2'),
              fileName: 'fail.jpg',
              colorId: '10',
              sortOrder: 1,
            },
          ],
        ),
      ).rejects.toThrow('ImageKit timeout');

      expect(mockStorageService.deleteFile).toHaveBeenCalledWith(
        'ik_create_uploaded_1',
      );
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('findAll offset pagination cache keys', () => {
    it('includes sortBy and sortOrder in list cache key', async () => {
      mockRedisService.get.mockResolvedValue(null);
      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.count.mockResolvedValue(0);

      await service.findAll({
        page: 2,
        limit: 20,
        sortBy: 'price',
        sortOrder: 'asc',
      });

      expect(mockRedisService.get).toHaveBeenCalledWith(
        'products:list:page:2:limit:20:sort:price:asc',
      );
      expect(mockRedisService.set).toHaveBeenCalledWith(
        'products:list:page:2:limit:20:sort:price:asc',
        expect.any(String),
        expect.any(Number),
      );
    });

    it('includes sortBy and sortOrder in category cache key', async () => {
      mockRedisService.get.mockResolvedValue(null);
      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.count.mockResolvedValue(0);

      await service.findAll({
        categoryId: 5,
        page: 1,
        limit: 12,
        sortBy: 'name',
        sortOrder: 'desc',
      });

      expect(mockRedisService.get).toHaveBeenCalledWith(
        'products:category:5:page:1:limit:12:sort:name:desc',
      );
    });
  });
});
