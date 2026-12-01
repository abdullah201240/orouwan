import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../config/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CacheInvalidationService } from '../../cache-invalidation/cache-invalidation.service';
import {
  CreateSizeChartDto,
  UpdateSizeChartDto,
  SizeChartQueryDto,
} from './dto/size-chart.dto';

@Injectable()
export class SizeChartsService {
  private readonly logger = new Logger(SizeChartsService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'size-charts:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(createDto: CreateSizeChartDto) {
    this.logger.log(
      'Creating size chart with DTO:',
      JSON.stringify(createDto, null, 2),
    );

    // Auto-generate slug if not provided
    let slug = createDto.slug;
    if (!slug) {
      slug = createDto.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      this.logger.log(`Auto-generated slug: ${slug}`);
    }

    // Check for duplicate slug
    const existing = await this.prisma.sizeChart.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new ConflictException('Size chart with this slug already exists');
    }

    const sizeChart = await this.prisma.sizeChart.create({
      data: {
        name: createDto.name,
        slug,
        description: createDto.description,
        unit: createDto.unit,
        measurements: createDto.measurements,
        sizes: createDto.sizes,
        fitGuideImage: createDto.fitGuideImage,
        categoryId: createDto.categoryId,
        status: createDto.status || 'draft',
        sortOrder: createDto.sortOrder || 0,
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Size chart created: ${sizeChart.id}`);

    return sizeChart;
  }

  async findAll(query: SizeChartQueryDto) {
    // Try to get from cache first
    const cacheKey = `${this.CACHE_PREFIX}list:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for size charts list');
      return JSON.parse(cached);
    }

    const {
      search,
      status,
      categoryId,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    // Ensure page and limit are numbers
    const pageNum = typeof page === 'string' ? parseInt(page, 10) : page;
    const limitNum = typeof limit === 'string' ? parseInt(limit, 10) : limit;

    const where: Record<string, unknown> = {
      deletedAt: null, // Only show non-deleted size charts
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

    if (categoryId) {
      where.categoryId = categoryId;
    }

    const [data, total] = await Promise.all([
      this.prisma.sizeChart.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: {
          [sortBy]: sortOrder,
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
      }),
      this.prisma.sizeChart.count({ where }),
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
      this.logger.debug('Cache hit for size chart single');
      return JSON.parse(cached);
    }

    const sizeChart = await this.prisma.sizeChart.findUnique({
      where: { id },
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

    if (!sizeChart || sizeChart.deletedAt) {
      throw new NotFoundException(`Size chart with ID ${id} not found`);
    }

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(sizeChart), this.CACHE_TTL);

    return sizeChart;
  }

  async update(id: number, updateDto: UpdateSizeChartDto) {
    // Check if size chart exists
    const existingSizeChart = await this.prisma.sizeChart.findUnique({
      where: { id },
    });

    if (!existingSizeChart || existingSizeChart.deletedAt) {
      throw new NotFoundException(`Size chart with ID ${id} not found`);
    }

    // Check for duplicate slug if slug is being updated
    if (updateDto.slug && updateDto.slug !== existingSizeChart.slug) {
      const duplicate = await this.prisma.sizeChart.findUnique({
        where: { slug: updateDto.slug },
      });

      if (duplicate) {
        throw new ConflictException('Size chart with this slug already exists');
      }
    }

    const sizeChart = await this.prisma.sizeChart.update({
      where: { id },
      data: updateDto,
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Size chart updated: ${id}`);

    return sizeChart;
  }

  async remove(id: number) {
    const existingSizeChart = await this.prisma.sizeChart.findUnique({
      where: { id },
    });

    if (!existingSizeChart || existingSizeChart.deletedAt) {
      throw new NotFoundException(`Size chart with ID ${id} not found`);
    }

    // Soft delete
    await this.prisma.sizeChart.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Size chart deleted: ${id}`);

    return { message: 'Size chart deleted successfully' };
  }

  private async invalidateCache() {
    await this.cacheInvalidation.invalidateAttributeCache(this.CACHE_PREFIX);
  }
}
