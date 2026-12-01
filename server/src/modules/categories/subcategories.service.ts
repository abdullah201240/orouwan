import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import {
  CreateSubcategoryDto,
  UpdateSubcategoryDto,
  SubcategoryQueryDto,
} from './dto/subcategory.dto';

@Injectable()
export class SubcategoriesService {
  private readonly logger = new Logger(SubcategoriesService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'subcategories:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(createDto: CreateSubcategoryDto) {
    // Verify category exists
    const category = await this.prisma.category.findUnique({
      where: { id: createDto.categoryId, deletedAt: null },
    });

    if (!category) {
      throw new NotFoundException('Parent category not found');
    }

    // Check for duplicate slug within the same category
    const existing = await this.prisma.subcategory.findFirst({
      where: {
        slug: createDto.slug,
        categoryId: createDto.categoryId,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'Subcategory with this slug already exists in this category',
      );
    }

    const subcategory = await this.prisma.subcategory.create({
      data: {
        name: createDto.name,
        slug: createDto.slug,
        categoryId: createDto.categoryId,
        description: createDto.description,
        pageTitle: createDto.pageTitle,
        status: createDto.status || 'draft',
        sortOrder: createDto.sortOrder || 0,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Subcategory created: ${subcategory.id}`);

    return subcategory;
  }

  async findAll(query: SubcategoryQueryDto) {
    const {
      search,
      categoryId,
      status,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const cacheKey = `${this.CACHE_PREFIX}list:${categoryId || 'all'}:${status || 'all'}:${search || 'none'}:${sortBy}:${sortOrder}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for subcategories list');
      const cachedData = JSON.parse(cached);
      return {
        ...cachedData,
        meta: {
          ...cachedData.meta,
          page,
          limit,
          totalPages: Math.ceil(cachedData.meta.total / limit),
        },
        data: cachedData.data.slice((page - 1) * limit, page * limit),
      };
    }

    const where: Record<string, unknown> = {
      deletedAt: null,
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.status = status;
    }

    const [subcategories, total] = await Promise.all([
      this.prisma.subcategory.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              image: true,
              imageKitId: true,
            },
          },
        },
      }),
      this.prisma.subcategory.count({ where }),
    ]);

    const formattedSubcategories = subcategories.map((sub) => ({
      ...sub,
      image: this.storage.formatImageUrl(sub.image, sub.imageKitId),
    }));

    const result = {
      data: formattedSubcategories,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);

    return result;
  }

  async findOne(id: number) {
    // Try to get from cache first
    const cacheKey = `${this.CACHE_PREFIX}${id}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for subcategory');
      return JSON.parse(cached);
    }

    const subcategory = await this.prisma.subcategory.findUnique({
      where: { id, deletedAt: null },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
            image: true,
            imageKitId: true,
          },
        },
      },
    });

    if (!subcategory) {
      throw new NotFoundException('Subcategory not found');
    }

    const result = {
      ...subcategory,
      image: this.storage.formatImageUrl(
        subcategory.image,
        subcategory.imageKitId,
      ),
      category: subcategory.category
        ? {
            ...subcategory.category,
            image: this.storage.formatImageUrl(
              subcategory.category.image,
              subcategory.category.imageKitId,
            ),
          }
        : undefined,
    };

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);

    return result;
  }

  async findByCategoryId(categoryId: number) {
    return this.prisma.subcategory.findMany({
      where: {
        categoryId,
        deletedAt: null,
        status: 'active',
      },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        status: true,
        sortOrder: true,
      },
    });
  }

  async update(id: number, updateDto: UpdateSubcategoryDto) {
    const currentSubcategory = await this.findOne(id);

    if (updateDto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: updateDto.categoryId, deletedAt: null },
      });

      if (!category) {
        throw new NotFoundException('Parent category not found');
      }
    }

    if (updateDto.slug || updateDto.categoryId) {
      const targetSlug = updateDto.slug || currentSubcategory.slug;
      const targetCategoryId =
        updateDto.categoryId || currentSubcategory.categoryId;

      const existing = await this.prisma.subcategory.findFirst({
        where: {
          slug: targetSlug,
          categoryId: targetCategoryId,
          id: { not: id },
          deletedAt: null,
        },
      });

      if (existing) {
        throw new ConflictException(
          'Subcategory with this slug already exists in this category',
        );
      }
    }

    const subcategory = await this.prisma.subcategory.update({
      where: { id },
      data: updateDto,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_PREFIX}${id}`);

    // Invalidate old and new parent category caches
    if (
      updateDto.categoryId &&
      updateDto.categoryId !== currentSubcategory.categoryId
    ) {
      await this.redis.del(`categories:${currentSubcategory.categoryId}`);
      await this.redis.del(`categories:${updateDto.categoryId}`);
    } else {
      await this.redis.del(`categories:${currentSubcategory.categoryId}`);
    }

    this.logger.log(`Subcategory updated: ${id}`);

    return subcategory;
  }

  async remove(id: number) {
    const subcategory = await this.findOne(id);

    // Soft delete - just set deletedAt timestamp
    const deleted = await this.prisma.subcategory.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Invalidate cache
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_PREFIX}${id}`);

    // Invalidate parent category cache
    await this.redis.del(`categories:${subcategory.categoryId}`);
    this.logger.log(`Subcategory soft deleted: ${id}`);

    return deleted;
  }

  async uploadImage(id: number, file: Buffer, fileName: string) {
    const subcategory = await this.findOne(id);

    // Delete old image if exists
    if (subcategory.imageKitId) {
      try {
        await this.storage.deleteFile(subcategory.imageKitId);
      } catch (error) {
        this.logger.error(
          `Failed to delete old subcategory image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }

    const uploadResult = await this.storage.uploadFile(file, fileName, {
      folder: 'subcategories',
    });

    const updated = await this.prisma.subcategory.update({
      where: { id },
      data: {
        image: uploadResult.url,
        imageKitId: uploadResult.path,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_PREFIX}${id}`);

    return updated;
  }

  async removeImage(id: number) {
    const subcategory = await this.findOne(id);

    if (subcategory.imageKitId) {
      try {
        await this.storage.deleteFile(subcategory.imageKitId);
      } catch (error) {
        this.logger.error(
          `Failed to delete subcategory image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }

    const updated = await this.prisma.subcategory.update({
      where: { id },
      data: {
        image: null,
        imageKitId: null,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_PREFIX}${id}`);

    return updated;
  }

  private async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidateNavigationCache();
  }
}
