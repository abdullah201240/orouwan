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
  CreateCategoryDto,
  UpdateCategoryDto,
  CategoryQueryDto,
} from './dto/category.dto';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'categories:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(createDto: CreateCategoryDto) {
    const existing = await this.prisma.category.findUnique({
      where: { slug: createDto.slug },
    });

    if (existing) {
      throw new ConflictException('Category with this slug already exists');
    }

    const category = await this.prisma.category.create({
      data: {
        name: createDto.name,
        slug: createDto.slug,
        description: createDto.description,
        pageTitle: createDto.pageTitle,
        status: createDto.status || 'draft',
        sortOrder: createDto.sortOrder || 0,
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Category created: ${category.id}`);

    return category;
  }

  async findAll(query: CategoryQueryDto) {
    // Try to get from cache first
    const cacheKey = `${this.CACHE_PREFIX}list:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for categories list');
      return JSON.parse(cached);
    }

    const {
      search,
      status,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Record<string, unknown> = {
      deletedAt: null, // Only show non-deleted categories
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status && status !== 'all') {
      where.status = status;
    }

    const [categories, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: {
            select: { subcategories: { where: { deletedAt: null } } },
          },
          subcategories: {
            where: { deletedAt: null },
            select: { id: true, name: true, slug: true },
          },
        },
      }),
      this.prisma.category.count({ where }),
    ]);

    const result = {
      data: categories.map((cat) => ({
        ...cat,
        image: this.storage.formatImageUrl(cat.image, cat.imageKitId),
        subcategoryCount: cat._count.subcategories,
        _count: undefined,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);

    return result;
  }

  async findOne(id: number) {
    // Try to get from cache first
    const cacheKey = `${this.CACHE_PREFIX}${id}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for category');
      return JSON.parse(cached);
    }

    const category = await this.prisma.category.findUnique({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: { subcategories: { where: { deletedAt: null } } },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const result = {
      ...category,
      image: this.storage.formatImageUrl(category.image, category.imageKitId),
      subcategoryCount: category._count.subcategories,
      _count: undefined,
    };

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);

    return result;
  }

  async update(id: number, updateDto: UpdateCategoryDto) {
    await this.findOne(id);

    if (updateDto.slug) {
      const existing = await this.prisma.category.findFirst({
        where: {
          slug: updateDto.slug,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException('Category with this slug already exists');
      }
    }

    const category = await this.prisma.category.update({
      where: { id },
      data: updateDto,
    });

    // Invalidate cache
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_PREFIX}${id}`);
    this.logger.log(`Category updated: ${id}`);

    return category;
  }

  async remove(id: number) {
    const category = await this.findOne(id);

    // Check if category has subcategories
    if (category.subcategoryCount > 0) {
      throw new ConflictException(
        `Cannot delete category with ${category.subcategoryCount} subcategories. Please delete subcategories first.`,
      );
    }

    // Soft delete - just set deletedAt timestamp
    const deleted = await this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Invalidate cache
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_PREFIX}${id}`);
    this.logger.log(`Category soft deleted: ${id}`);

    return deleted;
  }

  async uploadImage(id: number, file: Buffer, fileName: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.imageKitId) {
      try {
        await this.storage.deleteFile(category.imageKitId);
      } catch (error) {
        this.logger.warn(
          `Failed to delete old image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }

    const result = await this.storage.uploadFile(file, fileName, {
      folder: 'categories',
    });

    return this.prisma.category.update({
      where: { id },
      data: {
        image: result.url,
        imageKitId: result.path,
      },
    });
  }

  async deleteImage(id: number) {
    const category = await this.prisma.category.findUnique({ where: { id } });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.imageKitId) {
      try {
        await this.storage.deleteFile(category.imageKitId);
      } catch (error) {
        this.logger.warn(
          `Failed to delete image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: { image: null, imageKitId: null },
    });
  }

  async getNavigation() {
    // Try to get from cache
    const cacheKey = `${this.CACHE_PREFIX}navigation`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for category navigation');
      return JSON.parse(cached);
    }

    const categories = await this.prisma.category.findMany({
      where: {
        status: 'active',
        deletedAt: null,
      },
      orderBy: { sortOrder: 'asc' },
      include: {
        subcategories: {
          where: {
            status: 'active',
            deletedAt: null,
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    const result = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      image: this.storage.formatImageUrl(cat.image, cat.imageKitId),
      subcategories: cat.subcategories.map((sub) => ({
        id: sub.id,
        name: sub.name,
        slug: sub.slug,
      })),
    }));

    // Cache for 1 hour as navigation doesn't change frequently
    await this.redis.set(cacheKey, JSON.stringify(result), 3600);

    return result;
  }

  private async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidateNavigationCache();
  }
}
