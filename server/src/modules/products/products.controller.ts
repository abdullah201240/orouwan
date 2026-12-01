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
  Header,
  ParseIntPipe,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { ProductsService } from './products.service';
import {
  CreateProductDto,
  UpdateProductDto,
  ProductQueryDto,
} from './dto/product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StorageService } from '../storage/storage.service';
import { Public } from '../../common/decorators/public.decorator';
import { CleanupService } from './cleanup.service';

@ApiTags('Products')
@Controller('products')
@Throttle({ default: { limit: 20, ttl: 60000 } })
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly storageService: StorageService,
    private readonly cleanupService: CleanupService,
  ) {}

  // ─── Create Product ───────────────────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new product with variants' })
  @ApiResponse({ status: 201, description: 'Product created successfully' })
  @ApiResponse({
    status: 409,
    description: 'Product with this slug already exists',
  })
  async create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  // ─── Create Product with Images (Atomic Upload) ───────────────────────
  @Post('create-with-images')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create product with images in a single atomic request',
  })
  @ApiResponse({
    status: 201,
    description: 'Product created with images successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - missing data or files',
  })
  async createWithImages(@Req() request: FastifyRequest) {
    try {
      // Parse multipart form data
      const parts = request.parts();

      let productData: CreateProductDto | null = null;
      let imagesMetadataStr: string | null = null;
      const files: Array<{
        buffer: Buffer;
        fileName: string;
        colorId: string;
        sortOrder: number;
      }> = [];

      for await (const part of parts) {
        if (part.type === 'field') {
          if (part.fieldname === 'productData') {
            productData = JSON.parse(part.value as string) as CreateProductDto;
          } else if (part.fieldname === 'imagesMetadata') {
            imagesMetadataStr = part.value as string;
          }
        } else if (part.type === 'file') {
          const buffer = await part.toBuffer();
          files.push({
            buffer,
            fileName: part.filename,
            colorId: '', // Will be set from metadata
            sortOrder: 0, // Will be set from metadata
          });
        }
      }

      if (!productData) {
        throw new BadRequestException('Missing productData in form');
      }

      if (!imagesMetadataStr) {
        throw new BadRequestException('Missing imagesMetadata in form');
      }

      const imagesMetadata = JSON.parse(imagesMetadataStr) as Array<{
        fieldname: string;
        colorId: string;
        sortOrder: number;
      }>;

      // Match files with metadata
      if (files.length !== imagesMetadata.length) {
        throw new BadRequestException(
          `File count mismatch: ${files.length} files but ${imagesMetadata.length} metadata entries`,
        );
      }

      // Update files with metadata
      for (let i = 0; i < files.length; i++) {
        files[i].colorId = imagesMetadata[i].colorId;
        files[i].sortOrder = imagesMetadata[i].sortOrder;
      }

      return this.productsService.createWithImages(productData, files);
    } catch (error) {
      throw new InternalServerErrorException(
        `Create with images failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  // ─── Create Product Draft (Phase 1) ───────────────────────────────────
  @Post('draft')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create product draft without images (Phase 1)' })
  @ApiResponse({ status: 201, description: 'Draft created successfully' })
  @ApiResponse({
    status: 409,
    description: 'Product with this slug already exists',
  })
  async createDraft(@Body() createProductDto: CreateProductDto) {
    return this.productsService.createDraft(createProductDto);
  }

  // ─── Upload Product Images (Phase 2) ──────────────────────────────────
  @Post(':productId/upload-images')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload images for draft product (Phase 2)' })
  @ApiResponse({ status: 201, description: 'Images uploaded successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async uploadProductImages(
    @Param('productId', ParseIntPipe) productId: number,
    @Req() request: FastifyRequest,
  ) {
    try {
      const files = request.files();
      const uploadedFiles: Array<{
        file: Buffer;
        fileName: string;
        variantId: string;
      }> = [];

      for await (const file of files) {
        const body = request.body as Record<string, unknown>;
        const fieldname = file.fieldname;

        let variantId = '';
        if (fieldname.startsWith('image-')) {
          variantId = fieldname.substring(6);
        } else {
          variantId = (body['variantId'] as string) || '';
        }

        if (!variantId) {
          throw new BadRequestException(
            `Variant ID not found for file ${file.filename}. Use fieldname format: image-{variantId}`,
          );
        }

        const buffer = await file.toBuffer();
        uploadedFiles.push({
          file: buffer,
          fileName: file.filename,
          variantId,
        });
      }

      if (uploadedFiles.length === 0) {
        throw new BadRequestException('No files provided');
      }

      return this.productsService.uploadProductImages(productId, uploadedFiles);
    } catch (error) {
      throw new InternalServerErrorException(
        `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  // ─── Finalize Product ─────────────────────────────────────────────────
  @Post(':productId/finalize')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Finalize and publish draft product' })
  @ApiResponse({ status: 200, description: 'Product published successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async finalizeProduct(@Param('productId', ParseIntPipe) productId: number) {
    return this.productsService.finalizeProduct(productId);
  }

  // ─── Manual Cleanup ───────────────────────────────────────────────────
  @Post('cleanup')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Manually trigger cleanup of orphaned files' })
  @ApiResponse({ status: 200, description: 'Cleanup completed' })
  async manualCleanup() {
    return this.cleanupService.manualCleanup();
  }

  // ─── Get All Products ─────────────────────────────────────────────────

  @Get()
  @Public()
  @Header('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=30')
  @ApiOperation({ summary: 'Get all products with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Return paginated products' })
  async findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  // ─── Get Product Statistics ───────────────────────────────────────────

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get product statistics' })
  @ApiResponse({ status: 200, description: 'Return product statistics' })
  async getStats() {
    return this.productsService.getStats();
  }

  // ─── Get Search Index ─────────────────────────────────────────────────

  @Get('search-index')
  @Public()
  @Header('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=59')
  @ApiOperation({
    summary: 'Get a comprehensive lightweight index for O(1) instant search',
  })
  @ApiResponse({ status: 200, description: 'Return search index data' })
  async getSearchIndex() {
    return this.productsService.getSearchIndex();
  }

  // ─── Get Product by ID (Admin) ──────────────────────────────────────────

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a single product by ID (admin endpoint)' })
  @ApiResponse({ status: 200, description: 'Return the product' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  // ─── BFF: Collection Data Aggregation (Single Endpoint) ─────────────

  @Get('collection-data')
  @Public()
  @Header('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=30')
  @ApiOperation({
    summary:
      'Get all data needed for collection page in a single request (BFF)',
  })
  @ApiResponse({
    status: 200,
    description: 'Return aggregated collection data',
  })
  async getCollectionData(
    @Query('slug') slug: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
    @Query('take') take?: string,
    @Query('cursor') cursor?: string,
    @Query('daysAgo') daysAgo?: string,
  ) {
    return this.productsService.getCollectionData({
      slug: slug || 'all',
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc',
      take: take ? parseInt(take, 10) : 24,
      cursor,
      daysAgo: daysAgo ? parseInt(daysAgo, 10) : undefined,
    });
  }

  // ─── Get Product by Slug (Public) ─────────────────────────────────────
  // MUST be before :id route to prevent routing conflicts

  @Get(':slug')
  @Public()
  @Header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=30')
  @ApiOperation({ summary: 'Get a single product by slug (public endpoint)' })
  @ApiResponse({ status: 200, description: 'Return the product' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.productsService.findBySlug(slug);
  }

  // ─── Update Product ───────────────────────────────────────────────────

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a product' })
  @ApiResponse({ status: 200, description: 'Product updated successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  @ApiResponse({
    status: 409,
    description: 'Product with this slug already exists',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productsService.update(id, updateProductDto);
  }

  // ─── Update Product with Images (Atomic Upload) ───────────────────────
  @Patch(':id/update-with-images')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update product with images in a single atomic request',
  })
  @ApiResponse({
    status: 200,
    description: 'Product updated with images successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - missing data or files',
  })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async updateWithImages(
    @Param('id', ParseIntPipe) productId: number,
    @Req() request: FastifyRequest,
  ) {
    try {
      // Parse multipart form data
      const parts = request.parts();

      let productData: UpdateProductDto | null = null;
      let imagesMetadataStr: string | null = null;
      const files: Array<{
        buffer: Buffer;
        fileName: string;
        colorId: string;
        sortOrder: number;
        isNew: boolean;
        url?: string; // For existing images
      }> = [];

      for await (const part of parts) {
        if (part.type === 'field') {
          if (part.fieldname === 'productData') {
            productData = JSON.parse(part.value as string) as UpdateProductDto;
          } else if (part.fieldname === 'imagesMetadata') {
            imagesMetadataStr = part.value as string;
          }
        } else if (part.type === 'file') {
          const buffer = await part.toBuffer();
          files.push({
            buffer,
            fileName: part.filename,
            colorId: '', // Will be set from metadata
            sortOrder: 0, // Will be set from metadata
            isNew: true,
          });
        }
      }

      if (!productData) {
        throw new BadRequestException('Missing productData in form');
      }

      // Get images metadata (includes both new files and existing image markers)
      let imagesMetadata: Array<{
        fieldname: string;
        colorId: string;
        sortOrder: number;
        isNew: boolean;
        url?: string;
      }> = [];

      if (imagesMetadataStr) {
        imagesMetadata = JSON.parse(imagesMetadataStr) as Array<{
          fieldname: string;
          colorId: string;
          sortOrder: number;
          isNew: boolean;
          url?: string;
        }>;

        // Separate new files and existing image markers
        const newFileEntries = imagesMetadata.filter((m) => m.isNew);
        const existingImageEntries = imagesMetadata.filter((m) => !m.isNew);

        // Only validate file count against NEW file entries (not existing markers)
        if (files.length !== newFileEntries.length) {
          throw new BadRequestException(
            `File count mismatch: ${files.length} files but ${newFileEntries.length} new image metadata entries`,
          );
        }

        // Match files with their metadata (only new files, skip existing markers)
        let fileIdx = 0;
        for (const metadata of imagesMetadata) {
          if (metadata.isNew && fileIdx < files.length) {
            files[fileIdx].colorId = metadata.colorId;
            files[fileIdx].sortOrder = metadata.sortOrder;
            files[fileIdx].isNew = true;
            fileIdx++;
          }
        }
      }

      return this.productsService.updateWithImages(
        productId,
        productData,
        files,
      );
    } catch (error) {
      throw new InternalServerErrorException(
        `Update with images failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  // ─── Delete Product (Soft Delete) ─────────────────────────────────────

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a product' })
  @ApiResponse({ status: 204, description: 'Product deleted successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.productsService.remove(id);
  }

  // ─── Upload Product Image ─────────────────────────────────────────────

  @Post('upload-image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a product image to ImageKit' })
  @ApiResponse({ status: 201, description: 'Image uploaded successfully' })
  async uploadImage(@Req() request: FastifyRequest) {
    try {
      const file = await request.file();

      if (!file) {
        throw new BadRequestException('No file provided');
      }

      const buffer = await file.toBuffer();
      const result = await this.storageService.uploadFile(
        buffer,
        file.filename,
        {
          folder: 'products',
          ...(file.mimetype ? { mimeType: file.mimetype } : {}),
        },
      );

      return {
        url: result.url,
        path: result.path,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  // ─── Delete Orphaned Product Image ────────────────────────────────────

  @Delete('images/:filePath')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an uploaded product image (cleanup orphaned files)',
  })
  @ApiResponse({ status: 204, description: 'Image deleted successfully' })
  async deleteImage(@Param('filePath') filePath: string) {
    try {
      const decodedPath = decodeURIComponent(filePath);
      await this.storageService.deleteFile(decodedPath);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Silently ignore deletion errors (file may already be deleted)
    }
  }
}
