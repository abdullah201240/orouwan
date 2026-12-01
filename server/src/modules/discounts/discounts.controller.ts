import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Query,
  Req,
  BadRequestException,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { DiscountsService } from './discounts.service';
import { PrismaService } from '../../config/prisma.service';
import { Prisma } from '../../../generated/prisma/client';
import { FastifyRequest } from 'fastify';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateDiscountDto } from './dto/create-discount.dto';
import { UpdateDiscountDto } from './dto/update-discount.dto';

@Controller('discounts')
export class DiscountsController {
  constructor(
    private readonly discountsService: DiscountsService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() data: CreateDiscountDto) {
    const { productIds, categoryIds, tiers, ...rest } = data;

    return this.prisma.discount.create({
      data: {
        ...rest,
        tiers:
          tiers !== undefined
            ? (tiers as unknown as Prisma.InputJsonValue)
            : undefined,
        startDate: rest.startDate ? new Date(rest.startDate) : null,
        endDate: rest.endDate ? new Date(rest.endDate) : null,
        value: rest.value ? Number(rest.value) : null,
        minSpend: rest.minSpend ? Number(rest.minSpend) : null,
        usageLimit: rest.usageLimit ? Number(rest.usageLimit) : null,
        buyQuantity: rest.buyQuantity ? Number(rest.buyQuantity) : null,
        getQuantity: rest.getQuantity ? Number(rest.getQuantity) : null,
        products: productIds
          ? {
              connect: productIds.map((id: number) => ({ id })),
            }
          : undefined,
        categories: categoryIds
          ? {
              connect: categoryIds.map((id: number) => ({ id })),
            }
          : undefined,
      },
    });
  }

  @Get()
  async findAll(@Query('isActive') isActive?: string) {
    const now = new Date();
    return this.prisma.discount.findMany({
      where: {
        isActive: isActive === 'true' ? true : undefined,
        ...(isActive === 'true'
          ? {
              OR: [{ startDate: null }, { startDate: { lte: now } }],
              AND: [{ OR: [{ endDate: null }, { endDate: { gte: now } }] }],
            }
          : {}),
      },
      include: {
        products: { select: { id: true, name: true } },
        categories: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.prisma.discount.findUnique({
      where: { id },
      include: {
        products: { select: { id: true, name: true } },
        categories: { select: { id: true, name: true } },
      },
    });
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateDiscountDto,
  ) {
    const {
      productIds,
      categoryIds,
      products: _products,
      categories: _categories,
      tiers,
      ...rest
    } = data as UpdateDiscountDto & {
      products?: unknown;
      categories?: unknown;
    };

    return this.prisma.discount.update({
      where: { id },
      data: {
        ...rest,
        tiers:
          tiers !== undefined
            ? (tiers as unknown as Prisma.InputJsonValue)
            : undefined,
        startDate: rest.startDate ? new Date(rest.startDate) : null,
        endDate: rest.endDate ? new Date(rest.endDate) : null,
        value: rest.value ? Number(rest.value) : null,
        minSpend: rest.minSpend ? Number(rest.minSpend) : null,
        usageLimit: rest.usageLimit ? Number(rest.usageLimit) : null,
        buyQuantity: rest.buyQuantity ? Number(rest.buyQuantity) : null,
        getQuantity: rest.getQuantity ? Number(rest.getQuantity) : null,
        products: productIds
          ? {
              set: productIds.map((id: number) => ({ id })),
            }
          : undefined,
        categories: categoryIds
          ? {
              set: categoryIds.map((id: number) => ({ id })),
            }
          : undefined,
      },
    });
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.prisma.discount.delete({
      where: { id },
    });
  }

  @Post(':id/upload-image')
  @UseGuards(JwtAuthGuard)
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: FastifyRequest,
  ) {
    try {
      const file = await req.file();

      if (!file) {
        throw new BadRequestException('No file provided');
      }

      // Validate file type
      const allowedMimeTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/avif',
      ];
      if (!allowedMimeTypes.includes(file.mimetype)) {
        throw new BadRequestException(
          'Only JPG, PNG, WebP, and AVIF images are allowed',
        );
      }

      // Validate file size (max 500KB)
      const maxSize = 500 * 1024; // 500KB
      const buffer = await file.toBuffer();
      if (buffer.length > maxSize) {
        throw new BadRequestException('File size must be less than 500KB');
      }

      return await this.discountsService.uploadImage(id, buffer, file.filename);
    } catch (error) {
      throw new BadRequestException(
        `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
