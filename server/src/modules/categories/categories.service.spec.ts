import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from './categories.service';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoryStatus } from './dto/category.dto';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: any;
  let storage: any;
  let redis: any;

  const mockCategory = {
    id: 1,
    name: 'T-Shirts',
    slug: 't-shirts',
    description: 'Comfortable t-shirts',
    pageTitle: 'Buy T-Shirts Online',
    image: 'https://example.com/image.jpg',
    imageKitId: 'categories/tshirt.jpg',
    status: 'active' as const,
    sortOrder: 0,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    _count: {
      subcategories: 3,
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
      category: {
        create: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue(null),
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
        delete: jest.fn().mockResolvedValue({}),
        count: jest.fn().mockResolvedValue(0),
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
        CategoriesService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
    prisma = module.get(PrismaService);
    storage = module.get(StorageService);
    redis = module.get(RedisService);
  });

  describe('create', () => {
    it('should create a category successfully', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      prisma.category.create.mockResolvedValue(mockCategory);
      redis.keys.mockResolvedValue([]);

      const result = await service.create({
        name: 'T-Shirts',
        slug: 't-shirts',
        description: 'Comfortable t-shirts',
        sortOrder: 0,
      });

      expect(result).toEqual(mockCategory);
      expect(prisma.category.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'T-Shirts',
          slug: 't-shirts',
          description: 'Comfortable t-shirts',
          status: 'draft',
          sortOrder: 0,
        }),
      });
      expect(
        mockCacheInvalidation.invalidateNavigationCache,
      ).toHaveBeenCalled();
    });

    it('should throw ConflictException if slug exists', async () => {
      prisma.category.findUnique.mockResolvedValue(mockCategory);

      await expect(
        service.create({
          name: 'T-Shirts',
          slug: 't-shirts',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create category with active status', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      prisma.category.create.mockResolvedValue({
        ...mockCategory,
        status: CategoryStatus.active,
      });
      redis.keys.mockResolvedValue([]);

      const result = await service.create({
        name: 'T-Shirts',
        slug: 't-shirts',
        status: CategoryStatus.active,
      });

      expect(result.status).toBe(CategoryStatus.active);
    });
  });

  describe('findAll', () => {
    it('should return paginated categories', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findMany.mockResolvedValue([mockCategory]);
      prisma.category.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.meta.page).toBe(1);
      expect(result.data[0].subcategoryCount).toBe(3);
    });

    it('should return cached result if available', async () => {
      const cachedData = {
        data: [{ ...mockCategory, _count: undefined, subcategoryCount: 3 }],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      redis.get.mockResolvedValue(JSON.stringify(cachedData));

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(prisma.category.findMany).not.toHaveBeenCalled();
    });

    it('should filter by search term', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findMany.mockResolvedValue([mockCategory]);
      prisma.category.count.mockResolvedValue(1);

      await service.findAll({ search: 't-shirt' });

      expect(prisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({
                name: { contains: 't-shirt', mode: 'insensitive' },
              }),
            ]),
            deletedAt: null,
          }),
        }),
      );
    });

    it('should filter by status', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findMany.mockResolvedValue([mockCategory]);
      prisma.category.count.mockResolvedValue(1);

      await service.findAll({ status: 'active' });

      expect(prisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active', deletedAt: null }),
        }),
      );
    });

    it('should only return non-deleted categories', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findMany.mockResolvedValue([mockCategory]);
      prisma.category.count.mockResolvedValue(1);

      await service.findAll({});

      expect(prisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ deletedAt: null }),
        }),
      );
    });

    it('should cache the result', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findMany.mockResolvedValue([mockCategory]);
      prisma.category.count.mockResolvedValue(1);

      await service.findAll({ page: 1, limit: 10 });

      expect(redis.set).toHaveBeenCalledWith(
        expect.stringContaining('categories:list:'),
        expect.any(String),
        300,
      );
    });
  });

  describe('findOne', () => {
    it('should return a category by id', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(mockCategory);

      const result = await service.findOne(mockCategory.id);

      expect(result).toEqual(
        expect.objectContaining({
          id: mockCategory.id,
          name: mockCategory.name,
          subcategoryCount: 3,
        }),
      );
    });

    it('should return cached result if available', async () => {
      const cachedData = {
        ...mockCategory,
        _count: undefined,
        subcategoryCount: 3,
      };
      redis.get.mockResolvedValue(JSON.stringify(cachedData));

      const result = await service.findOne(mockCategory.id);

      expect(result.id).toBe(cachedData.id);
      expect(result.name).toBe(cachedData.name);
      expect(prisma.category.findUnique).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if category not found', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if category is deleted', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.findOne(mockCategory.id)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should cache the result', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(mockCategory);

      await service.findOne(mockCategory.id);

      expect(redis.set).toHaveBeenCalledWith(
        expect.stringContaining('categories:'),
        expect.any(String),
        300,
      );
    });
  });

  describe('update', () => {
    it('should update a category', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique
        .mockResolvedValueOnce(mockCategory)
        .mockResolvedValueOnce(null);
      prisma.category.update.mockResolvedValue({
        ...mockCategory,
        name: 'Updated T-Shirts',
      });
      redis.keys.mockResolvedValue([]);

      const result = await service.update(mockCategory.id, {
        name: 'Updated T-Shirts',
      });

      expect(result.name).toBe('Updated T-Shirts');
      expect(
        mockCacheInvalidation.invalidateNavigationCache,
      ).toHaveBeenCalled();
    });

    it('should throw ConflictException if slug already exists', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(mockCategory);
      prisma.category.findFirst.mockResolvedValue({
        id: 2,
        slug: 'existing-slug',
      });

      await expect(
        service.update(mockCategory.id, { slug: 'existing-slug' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should invalidate cache after update', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique
        .mockResolvedValueOnce(mockCategory)
        .mockResolvedValueOnce(null);
      prisma.category.update.mockResolvedValue(mockCategory);
      redis.keys.mockResolvedValue(['categories:list:abc', 'categories:1']);

      await service.update(mockCategory.id, { name: 'Updated' });

      expect(redis.del).toHaveBeenCalledWith('categories:1');
    });
  });

  describe('remove', () => {
    it('should soft delete a category', async () => {
      const categoryWithZeroSubs = {
        ...mockCategory,
        _count: { subcategories: 0 },
        subcategoryCount: 0,
      };
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(categoryWithZeroSubs);
      prisma.category.update.mockResolvedValue({
        ...mockCategory,
        deletedAt: new Date(),
      });
      redis.keys.mockResolvedValue([]);

      await service.remove(mockCategory.id);

      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: mockCategory.id },
        data: expect.objectContaining({
          deletedAt: expect.any(Date),
        }),
      });
    });

    it('should throw ConflictException if category has subcategories', async () => {
      const categoryWithCount = { ...mockCategory, subcategoryCount: 5 };
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(categoryWithCount);

      await expect(service.remove(mockCategory.id)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.category.update).not.toHaveBeenCalled();
    });

    it('should invalidate cache after delete', async () => {
      const categoryWithZeroSubs = {
        ...mockCategory,
        _count: { subcategories: 0 },
        subcategoryCount: 0,
      };
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(categoryWithZeroSubs);
      prisma.category.update.mockResolvedValue(mockCategory);
      redis.keys.mockResolvedValue(['categories:1']);

      await service.remove(mockCategory.id);

      expect(redis.del).toHaveBeenCalledWith('categories:1');
    });
  });

  describe('uploadImage', () => {
    it('should upload and update category image', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(mockCategory);
      storage.deleteFile.mockResolvedValue(undefined);
      storage.uploadFile.mockResolvedValue({
        url: 'https://storage.example.com/new-image.jpg',
        path: 'categories/new-image.jpg',
      });
      prisma.category.update.mockResolvedValue({
        ...mockCategory,
        image: 'https://storage.example.com/new-image.jpg',
        imageKitId: 'categories/new-image.jpg',
      });
      redis.keys.mockResolvedValue([]);

      const buffer = Buffer.from('test-image');
      const result = await service.uploadImage(
        mockCategory.id,
        buffer,
        'image.jpg',
      );

      expect(result.image).toBe('https://storage.example.com/new-image.jpg');
      expect(result.imageKitId).toBe('categories/new-image.jpg');
    });

    it('should delete old image before uploading new one', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(mockCategory);
      storage.deleteFile.mockResolvedValue(undefined);
      storage.uploadFile.mockResolvedValue({
        url: 'https://storage.example.com/new-image.jpg',
        path: 'categories/new-image.jpg',
      });
      prisma.category.update.mockResolvedValue(mockCategory);
      redis.keys.mockResolvedValue([]);

      const buffer = Buffer.from('test-image');
      await service.uploadImage(mockCategory.id, buffer, 'image.jpg');

      expect(storage.deleteFile).toHaveBeenCalledWith('categories/tshirt.jpg');
    });
  });

  describe('deleteImage', () => {
    it('should delete category image', async () => {
      redis.get.mockResolvedValue(null);
      prisma.category.findUnique.mockResolvedValue(mockCategory);
      storage.deleteFile.mockResolvedValue(undefined);
      prisma.category.update.mockResolvedValue({
        ...mockCategory,
        image: null,
        imageKitId: null,
      });
      redis.keys.mockResolvedValue([]);

      await service.deleteImage(mockCategory.id);

      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: mockCategory.id },
        data: { image: null, imageKitId: null },
      });
    });
  });
});
