import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  Req,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { SubcategoriesService } from './subcategories.service';
import {
  CreateSubcategoryDto,
  UpdateSubcategoryDto,
  SubcategoryQueryDto,
} from './dto/subcategory.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('subcategories')
@ApiBearerAuth()
@Controller('subcategories')
@UseGuards(JwtAuthGuard)
export class SubcategoriesController {
  constructor(private readonly subcategoriesService: SubcategoriesService) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new subcategory' })
  @ApiResponse({ status: 201, description: 'Subcategory created' })
  @ApiResponse({ status: 404, description: 'Parent category not found' })
  @ApiResponse({
    status: 409,
    description: 'Subcategory with slug already exists',
  })
  create(@Body() createDto: CreateSubcategoryDto) {
    return this.subcategoriesService.create(createDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all subcategories' })
  @ApiResponse({ status: 200, description: 'List of subcategories' })
  findAll(@Query() query: SubcategoryQueryDto) {
    return this.subcategoriesService.findAll(query);
  }

  @Get('category/:categoryId')
  @Public()
  @ApiOperation({ summary: 'Get active subcategories by category ID' })
  @ApiResponse({ status: 200, description: 'List of active subcategories' })
  findByCategoryId(@Param('categoryId', ParseIntPipe) categoryId: number) {
    return this.subcategoriesService.findByCategoryId(categoryId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get subcategory by ID' })
  @ApiResponse({ status: 200, description: 'Subcategory found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.subcategoriesService.findOne(id);
  }

  @Put(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Update subcategory' })
  @ApiResponse({ status: 200, description: 'Subcategory updated' })
  @ApiResponse({ status: 404, description: 'Subcategory not found' })
  @ApiResponse({
    status: 409,
    description: 'Subcategory with slug already exists',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateSubcategoryDto,
  ) {
    return this.subcategoriesService.update(id, updateDto);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete subcategory (soft delete)' })
  @ApiResponse({ status: 204, description: 'Subcategory deleted' })
  @ApiResponse({ status: 404, description: 'Subcategory not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.subcategoriesService.remove(id);
  }

  @Post(':id/image')
  @ApiOperation({ summary: 'Upload subcategory image' })
  @ApiResponse({ status: 201, description: 'Image uploaded' })
  @ApiResponse({ status: 400, description: 'Invalid file type or size' })
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: FastifyRequest,
  ) {
    const data = await req.file();
    if (!data) {
      throw new BadRequestException('No file uploaded');
    }

    // Validate file type
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(data.mimetype)) {
      throw new BadRequestException(
        'Only JPG, PNG, and WebP images are allowed',
      );
    }

    // Validate file size (max 500KB)
    const maxSize = 500 * 1024; // 500KB
    const buffer = await data.toBuffer();
    if (buffer.length > maxSize) {
      throw new BadRequestException('Image size must be less than 500KB');
    }

    return this.subcategoriesService.uploadImage(id, buffer, data.filename);
  }

  @Delete(':id/image')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete subcategory image' })
  @ApiResponse({ status: 204, description: 'Image deleted' })
  @ApiResponse({ status: 404, description: 'Subcategory not found' })
  removeImage(@Param('id', ParseIntPipe) id: number) {
    return this.subcategoriesService.removeImage(id);
  }
}
