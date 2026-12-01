import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../config/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CacheInvalidationService } from '../../cache-invalidation/cache-invalidation.service';
import { CreateColorDto, UpdateColorDto, ColorQueryDto } from './dto/color.dto';

@Injectable()
export class ColorsService {
  private readonly logger = new Logger(ColorsService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'colors:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(createDto: CreateColorDto) {
    this.logger.log(
      'Creating color with DTO:',
      JSON.stringify(createDto, null, 2),
    );

    // Auto-generate slug if not provided or invalid
    let slug = createDto.slug;
    if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      slug = createDto.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      this.logger.log(`Auto-generated slug: ${slug}`);
    }

    // Check for duplicate slug
    const existing = await this.prisma.color.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new ConflictException('Color with this slug already exists');
    }

    const color = await this.prisma.color.create({
      data: {
        name: createDto.name,
        slug,
        hexCode: createDto.hexCode,
        description: createDto.description,
        status: createDto.status || 'draft',
        sortOrder: createDto.sortOrder || 0,
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Color created: ${color.id}`);

    return color;
  }

  async findAll(query: ColorQueryDto) {
    // Try to get from cache first
    const cacheKey = `${this.CACHE_PREFIX}list:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for colors list');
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

    // Ensure page and limit are numbers
    const pageNum = typeof page === 'string' ? parseInt(page, 10) : page;
    const limitNum = typeof limit === 'string' ? parseInt(limit, 10) : limit;

    const where: Record<string, unknown> = {
      deletedAt: null, // Only show non-deleted colors
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.status = status;
    }

    const [data, total] = await Promise.all([
      this.prisma.color.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.color.count({ where }),
    ]);

    const result = {
      data,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    };

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);

    return result;
  }

  async findOne(id: number) {
    // Try to get from cache first
    const cacheKey = `${this.CACHE_PREFIX}single:${id}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for color single');
      return JSON.parse(cached);
    }

    const color = await this.prisma.color.findUnique({
      where: { id },
    });

    if (!color || color.deletedAt) {
      throw new NotFoundException(`Color with ID ${id} not found`);
    }

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(color), this.CACHE_TTL);

    return color;
  }

  async update(id: number, updateDto: UpdateColorDto) {
    // Check if color exists
    const existingColor = await this.prisma.color.findUnique({
      where: { id },
    });

    if (!existingColor || existingColor.deletedAt) {
      throw new NotFoundException(`Color with ID ${id} not found`);
    }

    // Check for duplicate slug if slug is being updated
    if (updateDto.slug && updateDto.slug !== existingColor.slug) {
      const duplicateSlug = await this.prisma.color.findUnique({
        where: { slug: updateDto.slug },
      });

      if (duplicateSlug) {
        throw new ConflictException('Color with this slug already exists');
      }
    }

    const color = await this.prisma.color.update({
      where: { id },
      data: {
        ...updateDto,
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Color updated: ${color.id}`);

    return color;
  }

  async remove(id: number) {
    // Check if color exists
    const existingColor = await this.prisma.color.findUnique({
      where: { id },
    });

    if (!existingColor || existingColor.deletedAt) {
      throw new NotFoundException(`Color with ID ${id} not found`);
    }

    // Soft delete by setting deletedAt
    const color = await this.prisma.color.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Color soft deleted: ${color.id}`);

    return color;
  }

  private async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidateAttributeCache(this.CACHE_PREFIX);
  }
}
