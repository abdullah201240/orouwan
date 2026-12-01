import { Test, TestingModule } from '@nestjs/testing';
import { SubcategoriesService } from './subcategories.service';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoryStatus } from './dto/category.dto';

describe('SubcategoriesService', () => {
  let service: SubcategoriesService;
  let prisma: any;
  let storage: any;
  let redis: any;

  const mockSubcategory = {
    id: 1,
    name: 'Polo Shirts',
    slug: 'polo-shirts',
    categoryId: 10,
    description: 'Premium polo shirts',
    pageTitle: 'Buy Polo Shirts',
    image: 'https://example.com/polo.jpg',
    imageKitId: 'subcategories/polo.jpg',
    status: CategoryStatus.active,
    sortOrder: 0,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    category: {
      id: 10,
      name: 'T-Shirts',
      slug: 't-shirts',
      status: CategoryStatus.active,
    },
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    keys: jest.fn(),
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
    const mockPrisma = {
      subcategory: {
        create: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue(null),
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
        delete: jest.fn().mockResolvedValue({}),
        count: jest.fn().mockResolvedValue(0),
      },
      category: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          name: 'T-Shirts',
          slug: 't-shirts',
        }),
      },
    };

    const mockStorage = {
      uploadFile: jest.fn().mockResolvedValue({ url: '', path: '' }),
      deleteFile: jest.fn().mockResolvedValue(undefined),
      getBaseUrl: jest.fn().mockReturnValue('https://storage.example.com'),
      formatImageUrl: jest.fn().mockImplementation((img, path) => {
        if (!img && !path) return null;
        if (img) return img;
        return `https://storage.example.com/uploads/${path}`;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubcategoriesService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<SubcategoriesService>(SubcategoriesService);
    prisma = module.get(PrismaService);
    storage = module.get(StorageService);
    redis = module.get(RedisService);
  });

  describe('create', () => {
    it('should create a subcategory successfully', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: 10,
        name: 'T-Shirts',
      });
      prisma.subcategory.findFirst.mockResolvedValue(null);
      prisma.subcategory.create.mockResolvedValue(mockSubcategory);
      redis.keys.mockResolvedValue([]);

      const result = await service.create({
        name: 'Polo Shirts',
        slug: 'polo-shirts',
        categoryId: 10,
        description: 'Premium polo shirts',
      });

      expect(result).toEqual(mockSubcategory);
      expect(prisma.subcategory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Polo Shirts',
          slug: 'polo-shirts',
          categoryId: 10,
          status: 'draft',
        }),
        include: expect.any(Object),
      });
    });

    it('should throw NotFoundException if category not found', async () => {
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          name: 'Polo Shirts',
          slug: 'polo-shirts',
          categoryId: 999,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if slug exists in same category', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 10 });
      prisma.subcategory.findFirst.mockResolvedValue(mockSubcategory);

      await expect(
        service.create({
          name: 'Polo Shirts',
          slug: 'polo-shirts',
          categoryId: 10,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated subcategories', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findMany.mockResolvedValue([mockSubcategory]);
      prisma.subcategory.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0].category).toBeDefined();
    });

    it('should return cached result if available', async () => {
      const cachedData = {
        data: [mockSubcategory],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      redis.get.mockResolvedValue(JSON.stringify(cachedData));

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(prisma.subcategory.findMany).not.toHaveBeenCalled();
    });

    it('should filter by categoryId', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findMany.mockResolvedValue([mockSubcategory]);
      prisma.subcategory.count.mockResolvedValue(1);

      await service.findAll({
        categoryId: 10,
      });

      expect(prisma.subcategory.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            categoryId: 10,
            deletedAt: null,
          }),
        }),
      );
    });

    it('should filter by search term', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findMany.mockResolvedValue([mockSubcategory]);
      prisma.subcategory.count.mockResolvedValue(1);

      await service.findAll({ search: 'polo' });

      expect(prisma.subcategory.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({
                name: { contains: 'polo', mode: 'insensitive' },
              }),
            ]),
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a subcategory by id', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValue(mockSubcategory);

      const result = await service.findOne(mockSubcategory.id);

      expect(result).toEqual(
        expect.objectContaining({
          id: mockSubcategory.id,
          name: mockSubcategory.name,
        }),
      );
    });

    it('should throw NotFoundException if subcategory not found', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByCategoryId', () => {
    it('should return active subcategories for a category', async () => {
      prisma.subcategory.findMany.mockResolvedValue([mockSubcategory]);

      const result = await service.findByCategoryId(10);

      expect(result).toHaveLength(1);
      expect(prisma.subcategory.findMany).toHaveBeenCalledWith({
        where: {
          categoryId: 10,
          deletedAt: null,
          status: 'active',
        },
        orderBy: { sortOrder: 'asc' },
        select: expect.any(Object),
      });
    });
  });

  describe('update', () => {
    it('should update a subcategory', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValueOnce(mockSubcategory);
      prisma.subcategory.findFirst.mockResolvedValue(null);
      prisma.subcategory.update.mockResolvedValue({
        ...mockSubcategory,
        name: 'Updated Polo Shirts',
      });
      redis.keys.mockResolvedValue([]);

      const result = await service.update(mockSubcategory.id, {
        name: 'Updated Polo Shirts',
      });

      expect(result.name).toBe('Updated Polo Shirts');
    });

    it('should throw ConflictException if slug exists', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValueOnce(mockSubcategory);
      prisma.subcategory.findFirst.mockResolvedValue({
        id: 2,
        slug: 'existing-slug',
      });

      await expect(
        service.update(mockSubcategory.id, { slug: 'existing-slug' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should update categoryId successfully', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValueOnce(mockSubcategory);
      prisma.category.findUnique.mockResolvedValueOnce({
        id: 20,
        name: 'New Parent Category',
      });
      prisma.subcategory.findFirst.mockResolvedValue(null);
      prisma.subcategory.update.mockResolvedValue({
        ...mockSubcategory,
        categoryId: 20,
      });

      const result = await service.update(mockSubcategory.id, {
        categoryId: 20,
      });

      expect(result.categoryId).toBe(20);
      expect(prisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: 20, deletedAt: null },
      });
    });

    it('should throw NotFoundException if new category does not exist', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValueOnce(mockSubcategory);
      prisma.category.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.update(mockSubcategory.id, {
          categoryId: 999,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if slug already exists in the new category', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValueOnce(mockSubcategory);
      prisma.category.findUnique.mockResolvedValueOnce({
        id: 20,
        name: 'New Parent Category',
      });
      prisma.subcategory.findFirst.mockResolvedValue({
        id: 2,
        slug: mockSubcategory.slug,
        categoryId: 20,
      });

      await expect(
        service.update(mockSubcategory.id, {
          categoryId: 20,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should soft delete a subcategory', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValue(mockSubcategory);
      prisma.subcategory.update.mockResolvedValue({
        ...mockSubcategory,
        deletedAt: new Date(),
      });
      redis.keys.mockResolvedValue([]);

      await service.remove(mockSubcategory.id);

      expect(prisma.subcategory.update).toHaveBeenCalledWith({
        where: { id: mockSubcategory.id },
        data: expect.objectContaining({
          deletedAt: expect.any(Date),
        }),
      });
    });
  });

  describe('uploadImage', () => {
    it('should upload and update subcategory image', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValue(mockSubcategory);
      storage.deleteFile.mockResolvedValue(undefined);
      storage.uploadFile.mockResolvedValue({
        url: 'https://storage.example.com/new-image.jpg',
        path: 'subcategories/new-image.jpg',
      });
      prisma.subcategory.update.mockResolvedValue({
        ...mockSubcategory,
        image: 'https://storage.example.com/new-image.jpg',
        imageKitId: 'subcategories/new-image.jpg',
      });
      redis.keys.mockResolvedValue([]);

      const buffer = Buffer.from('test-image');
      const result = await service.uploadImage(
        mockSubcategory.id,
        buffer,
        'image.jpg',
      );

      expect(result.image).toBe('https://storage.example.com/new-image.jpg');
    });
  });

  describe('removeImage', () => {
    it('should delete subcategory image', async () => {
      redis.get.mockResolvedValue(null);
      prisma.subcategory.findUnique.mockResolvedValue(mockSubcategory);
      storage.deleteFile.mockResolvedValue(undefined);
      const updatedSubcategory = {
        ...mockSubcategory,
        image: null,
        imageKitId: null,
        category: {
          id: 10,
          name: 'T-Shirts',
          slug: 't-shirts',
        },
      };
      prisma.subcategory.update.mockResolvedValue(updatedSubcategory);
      redis.keys.mockResolvedValue([]);

      await service.removeImage(mockSubcategory.id);

      expect(prisma.subcategory.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockSubcategory.id },
          data: { image: null, imageKitId: null },
        }),
      );
    });
  });
});
