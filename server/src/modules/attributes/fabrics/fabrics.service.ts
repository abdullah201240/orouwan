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
  CreateFabricDto,
  UpdateFabricDto,
  FabricQueryDto,
} from './dto/fabric.dto';

@Injectable()
export class FabricsService {
  private readonly logger = new Logger(FabricsService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'fabrics:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(createDto: CreateFabricDto) {
    this.logger.log(
      'Creating fabric with DTO:',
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
    const existing = await this.prisma.fabric.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new ConflictException('Fabric with this slug already exists');
    }

    const fabric = await this.prisma.fabric.create({
      data: {
        name: createDto.name,
        slug,
        description: createDto.description,
        status: createDto.status || 'draft',
        sortOrder: createDto.sortOrder || 0,
      },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Fabric created: ${fabric.id}`);

    return fabric;
  }

  async findAll(query: FabricQueryDto) {
    // Try to get from cache first
    const cacheKey = `${this.CACHE_PREFIX}list:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for fabrics list');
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
      deletedAt: null, // Only show non-deleted fabrics
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { composition: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.status = status;
    }

    const [data, total] = await Promise.all([
      this.prisma.fabric.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.fabric.count({ where }),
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
      this.logger.debug('Cache hit for fabric single');
      return JSON.parse(cached);
    }

    const fabric = await this.prisma.fabric.findUnique({
      where: { id },
    });

    if (!fabric || fabric.deletedAt) {
      throw new NotFoundException(`Fabric with ID ${id} not found`);
    }

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(fabric), this.CACHE_TTL);

    return fabric;
  }

  async update(id: number, updateDto: UpdateFabricDto) {
    // Check if fabric exists
    const existingFabric = await this.prisma.fabric.findUnique({
      where: { id },
    });

    if (!existingFabric || existingFabric.deletedAt) {
      throw new NotFoundException(`Fabric with ID ${id} not found`);
    }

    // Check for duplicate slug if slug is being updated
    if (updateDto.slug && updateDto.slug !== existingFabric.slug) {
      const duplicate = await this.prisma.fabric.findUnique({
        where: { slug: updateDto.slug },
      });

      if (duplicate) {
        throw new ConflictException('Fabric with this slug already exists');
      }
    }

    const fabric = await this.prisma.fabric.update({
      where: { id },
      data: updateDto,
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Fabric updated: ${id}`);

    return fabric;
  }

  async remove(id: number) {
    const existingFabric = await this.prisma.fabric.findUnique({
      where: { id },
    });

    if (!existingFabric || existingFabric.deletedAt) {
      throw new NotFoundException(`Fabric with ID ${id} not found`);
    }

    // Soft delete
    await this.prisma.fabric.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Fabric deleted: ${id}`);

    return { message: 'Fabric deleted successfully' };
  }

  private async invalidateCache() {
    await this.cacheInvalidation.invalidateAttributeCache(this.CACHE_PREFIX);
  }
}
