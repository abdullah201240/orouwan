import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
  ParseIntPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { BannersService } from './banners.service';
import type { Banner } from './banners.service';
import {
  CreateBannerDto,
  UpdateBannerDto,
  BannerQueryDto,
} from './dto/banner.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Banners')
@Controller('banners')
@Throttle({ default: { limit: 20, ttl: 60000 } })
export class BannersController {
  constructor(private readonly bannersService: BannersService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new banner' })
  @ApiResponse({ status: 201, description: 'Banner created successfully' })
  async create(@Body() createBannerDto: CreateBannerDto): Promise<Banner> {
    return this.bannersService.create(createBannerDto);
  }

  @Post('upload-image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a banner image to ImageKit' })
  @ApiResponse({ status: 201, description: 'Image uploaded successfully' })
  async uploadImage(
    @Req() request: FastifyRequest,
  ): Promise<{ url: string; path: string }> {
    try {
      const file = await request.file();

      if (!file) {
        throw new Error('No file provided');
      }

      const buffer = await file.toBuffer();
      const result = await this.bannersService.uploadImage(
        buffer,
        file.filename,
      );

      return {
        url: result.url,
        path: result.path,
      };
    } catch (error) {
      throw new Error(
        `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all banners with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Return paginated banners' })
  async findAll(@Query() query: BannerQueryDto): Promise<{
    data: Banner[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.bannersService.findAll(query);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get banner statistics' })
  @ApiResponse({ status: 200, description: 'Return banner statistics' })
  async getStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    scheduled: number;
  }> {
    return this.bannersService.getStats();
  }

  @Get('hero')
  @Public()
  @ApiOperation({ summary: 'Get active hero banner for homepage' })
  @ApiResponse({ status: 200, description: 'Return active hero banner' })
  async getHeroBanner(): Promise<{
    title: string;
    subtitle?: string;
    image: string;
    primaryLink?: string;
    primaryLabel?: string;
    secondaryLink?: string;
    secondaryLabel?: string;
  }> {
    return this.bannersService.getActiveHeroBanner();
  }

  @Get('top')
  @Public()
  @ApiOperation({ summary: 'Get active top banners for scrolling marquee' })
  @ApiResponse({ status: 200, description: 'Return active top banners' })
  async getTopBanners(): Promise<Banner[]> {
    return this.bannersService.getActiveTopBanners();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a single banner by ID' })
  @ApiResponse({ status: 200, description: 'Return the banner' })
  @ApiResponse({ status: 404, description: 'Banner not found' })
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<Banner> {
    return this.bannersService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a banner' })
  @ApiResponse({ status: 200, description: 'Banner updated successfully' })
  @ApiResponse({ status: 404, description: 'Banner not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateBannerDto: UpdateBannerDto,
  ): Promise<Banner> {
    return this.bannersService.update(id, updateBannerDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a banner' })
  @ApiResponse({ status: 204, description: 'Banner deleted successfully' })
  @ApiResponse({ status: 404, description: 'Banner not found' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.bannersService.remove(id);
  }
}
