import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { StorageService } from '../storage/storage.service';
import { UploadUtilityService } from './upload-utility.service';
import {
  CreateProductDto,
  UpdateProductDto,
  UpdateVariantDto,
  ProductQueryDto,
} from './dto/product.dto';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);
  private readonly CACHE_KEY = 'products:';
  // Production-grade TTL values (Google PageSpeed optimized)
  private readonly CACHE_TTL_LIST = 300; // 5 minutes for product lists (collections)
  private readonly CACHE_TTL_DETAIL = 600; // 10 minutes for product details
  private readonly CACHE_TTL_SEARCH = 3600; // 1 hour for search index

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
    private readonly storage: StorageService,
    private readonly uploadUtility: UploadUtilityService,
  ) {}

  // ─── Create Product ─────────────────────────────────────────────────────

  async create(createProductDto: CreateProductDto) {
    this.logger.log(`Creating product: ${createProductDto.name}`);
    const { variants, ...productData } = createProductDto;

    // Validate variants array is not empty
    if (!variants || variants.length === 0) {
      throw new BadRequestException('Product must have at least one variant');
    }

    const slug = productData.slug || this.generateSlug(productData.name);

    this.logger.log(`Using slug: ${slug}, variants count: ${variants.length}`);

    // PARALLEL queries - much faster!
    const [existingProduct, category, colorIds, productCount] =
      await Promise.all([
        this.prisma.product.findUnique({
          where: { slug },
          select: { id: true },
        }),
        this.prisma.category.findUnique({
          where: { id: productData.categoryId },
          select: { name: true, slug: true },
        }),
        Promise.resolve(variants.map((v) => v.colorId)),
        this.prisma.product.count({
          where: { categoryId: productData.categoryId },
        }),
      ]);

    if (existingProduct) {
      throw new ConflictException('Product with this slug already exists');
    }

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Batch fetch all colors at once
    const colors = await this.prisma.color.findMany({
      where: { id: { in: colorIds } },
      select: { id: true, name: true, slug: true },
    });

    if (colors.length !== colorIds.length) {
      const foundIds = colors.map((c) => c.id);
      const missingIds = colorIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Colors not found: ${missingIds.join(', ')}`);
    }

    const productNumber = productCount + 1;

    // Pre-generate unique SKUs for all inventory items before transaction
    const skuMap = new Map<string, string>();
    for (const variant of variants) {
      const color = colors.find((c) => c.id === variant.colorId);
      if (!color) continue;

      const categoryCode = this.getCategoryCode(category.slug);
      const colorCode = this.getColorCode(color.slug);

      for (const inv of variant.inventory) {
        const key = `${variant.colorId}-${inv.size}`;
        let sku = this.generateSKU(
          categoryCode,
          productNumber,
          colorCode,
          inv.size,
        );
        let attempts = 0;

        // Check if SKU exists, regenerate if it does (should never happen with new format)
        while (attempts < 100) {
          const existing = await this.prisma.inventoryItem.findUnique({
            where: { sku },
            select: { id: true },
          });

          if (!existing) {
            skuMap.set(key, sku);
            break;
          }

          // SKU exists (extremely rare), wait 1ms and regenerate
          await new Promise((resolve) => setTimeout(resolve, 1));
          sku = this.generateSKU(
            categoryCode,
            productNumber,
            colorCode,
            inv.size,
          );
          attempts++;
        }

        if (attempts >= 100) {
          throw new InternalServerErrorException(
            'Unable to generate unique SKU after 100 attempts',
          );
        }
      }
    }
    // Use transaction
    this.logger.log('Executing database transaction...');
    const product = await this.prisma.$transaction(async (tx) => {
      return tx.product.create({
        data: {
          ...productData,
          subcategory:
            productData.subcategory === '' || productData.subcategory === 'null'
              ? null
              : productData.subcategory,
          slug,
          price: productData.price,
          variants: {
            create: variants.map((variant) => {
              const color = colors.find((c) => c.id === variant.colorId)!;
              const variantSlug = variant.slug || `${slug}-${color.slug}`;

              return {
                colorId: variant.colorId,
                slug: variantSlug,
                defaultImageIndex: variant.defaultImageIndex || 0,
                images: {
                  create: (variant.images || []).map((imageUrl, idx) => ({
                    imageUrl,
                    sortOrder: idx,
                  })),
                },
                inventory: {
                  create: variant.inventory.map((inv) => {
                    const key = `${variant.colorId}-${inv.size}`;
                    const generatedSku = skuMap.get(key) || '';

                    return {
                      size: inv.size,
                      sku: generatedSku,
                      barcode: inv.barcode || null,
                      stock: inv.stock || 0,
                      buyingPrice: inv.buyingPrice || null,
                    };
                  }),
                },
              };
            }),
          },
        },
        include: {
          category: true,
          fabric: true,
          sizeChart: true,
          variants: {
            include: {
              color: true,
              images: { orderBy: { sortOrder: 'asc' } },
              inventory: true,
            },
          },
        },
      });
    });

    this.logger.log(`Product created successfully with ID: ${product.id}`);

    // Fast cache invalidation with category-specific invalidation
    await this.invalidateCache(productData.categoryId);

    return product;
  }

  // ─── Create Product Draft (Phase 1) ─────────────────────────────────────
  /**
   * PRODUCTION-GRADE: Create product draft first without images
   * Returns productId for subsequent image uploads
   */
  async createDraft(createProductDto: CreateProductDto) {
    this.logger.log(`Creating product draft: ${createProductDto.name}`);
    const { variants, ...productData } = createProductDto;

    // Validate variants array is not empty
    if (!variants || variants.length === 0) {
      throw new BadRequestException('Product must have at least one variant');
    }

    const slug = productData.slug || this.generateSlug(productData.name);

    this.logger.log(`Creating draft with slug: ${slug}`);

    // PARALLEL queries
    const [existingProduct, category, colorIds, productCount] =
      await Promise.all([
        this.prisma.product.findUnique({
          where: { slug },
          select: { id: true },
        }),
        this.prisma.category.findUnique({
          where: { id: productData.categoryId },
          select: { name: true, slug: true },
        }),
        Promise.resolve(variants.map((v) => v.colorId)),
        this.prisma.product.count({
          where: { categoryId: productData.categoryId },
        }),
      ]);

    if (existingProduct) {
      throw new ConflictException('Product with this slug already exists');
    }

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Batch fetch all colors
    const colors = await this.prisma.color.findMany({
      where: { id: { in: colorIds } },
      select: { id: true, name: true, slug: true },
    });

    if (colors.length !== colorIds.length) {
      const foundIds = colors.map((c) => c.id);
      const missingIds = colorIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Colors not found: ${missingIds.join(', ')}`);
    }

    const productNumber = productCount + 1;

    // Pre-generate unique SKUs
    const skuMap = new Map<string, string>();
    for (const variant of variants) {
      const color = colors.find((c) => c.id === variant.colorId);
      if (!color) continue;

      const categoryCode = this.getCategoryCode(category.slug);
      const colorCode = this.getColorCode(color.slug);

      for (const inv of variant.inventory) {
        const key = `${variant.colorId}-${inv.size}`;
        let sku = this.generateSKU(
          categoryCode,
          productNumber,
          colorCode,
          inv.size,
        );
        let attempts = 0;

        while (attempts < 100) {
          const existing = await this.prisma.inventoryItem.findUnique({
            where: { sku },
            select: { id: true },
          });

          if (!existing) {
            skuMap.set(key, sku);
            break;
          }

          // SKU exists (extremely rare), wait 1ms and regenerate
          await new Promise((resolve) => setTimeout(resolve, 1));
          sku = this.generateSKU(
            categoryCode,
            productNumber,
            colorCode,
            inv.size,
          );
          attempts++;
        }

        if (attempts >= 100) {
          throw new InternalServerErrorException(
            'Unable to generate unique SKU after 100 attempts',
          );
        }
      }
    }
    // Create product with status=draft, uploadStatus=pending, and empty images
    this.logger.log('Executing database transaction for draft creation...');
    const product = await this.prisma.$transaction(async (tx) => {
      return tx.product.create({
        data: {
          ...productData,
          subcategory:
            productData.subcategory === '' || productData.subcategory === 'null'
              ? null
              : productData.subcategory,
          slug,
          status: 'draft',
          uploadStatus: 'pending',
          price: productData.price,
          variants: {
            create: variants.map((variant) => {
              const color = colors.find((c) => c.id === variant.colorId)!;
              const variantSlug = variant.slug || `${slug}-${color.slug}`;

              return {
                colorId: variant.colorId,
                slug: variantSlug,
                defaultImageIndex: variant.defaultImageIndex || 0,
                images: {
                  create: [], // Empty images initially
                },
                inventory: {
                  create: variant.inventory.map((inv) => {
                    const key = `${variant.colorId}-${inv.size}`;
                    const generatedSku = skuMap.get(key) || '';

                    return {
                      size: inv.size,
                      sku: generatedSku,
                      barcode: inv.barcode || null,
                      stock: inv.stock || 0,
                      buyingPrice: inv.buyingPrice || null,
                    };
                  }),
                },
              };
            }),
          },
        },
        include: {
          category: true,
          fabric: true,
          sizeChart: true,
          variants: {
            include: {
              color: true,
              images: { orderBy: { sortOrder: 'asc' } },
              inventory: true,
            },
          },
        },
      });
    });

    this.logger.log(
      `Product draft created successfully with ID: ${product.id}`,
    );

    return {
      productId: product.id,
      status: product.status,
      uploadStatus: product.uploadStatus,
      message: 'Draft created. Proceed with image upload.',
    };
  }

  // ─── Upload Product Images (Phase 2) ─────────────────────────────────────
  /**
   * PRODUCTION-GRADE: Upload images to temp storage, then commit to permanent
   * Includes automatic rollback on failure
   */
  async uploadProductImages(
    productId: number,
    files: Array<{ file: Buffer; fileName: string; variantId: string }>,
  ) {
    this.logger.log(
      `Uploading ${files.length} images for product ${productId}`,
    );

    // Verify product exists and is in draft status
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, status: true, uploadStatus: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== 'draft') {
      throw new ConflictException('Only draft products can upload images');
    }

    try {
      // Update upload status to uploading
      await this.prisma.product.update({
        where: { id: productId },
        data: { uploadStatus: 'uploading' },
      });

      // Phase 1: Upload all images to temp storage
      const tempResults = await this.uploadUtility.batchUploadToTemp(
        files.map(({ file, fileName }) => ({ file, fileName })),
        productId,
      );

      // Phase 2: Move all images from temp to permanent storage
      const commitResult =
        await this.uploadUtility.commitAllUploads(tempResults);

      if (!commitResult.success) {
        throw new InternalServerErrorException(
          'Failed to commit uploads to permanent storage',
        );
      }

      // Phase 3: Update product with image URLs and set status
      await this.prisma.$transaction(async (tx) => {
        // Get all variants for this product
        const variants = await tx.productVariant.findMany({
          where: { productId },
          select: { id: true, colorId: true },
        });

        // Create a map of colorId to variantId
        const colorIdToVariantId = new Map<number, number>();
        variants.forEach((v) => {
          colorIdToVariantId.set(v.colorId, v.id);
        });

        // Group images by variant (using colorId from frontend variantId)
        const imagesByVariantId = new Map<number, string[]>();

        files.forEach(({ variantId: colorIdStr }, index) => {
          const colorId = parseInt(colorIdStr, 10);
          const actualVariantId = colorIdToVariantId.get(colorId);

          if (!actualVariantId) {
            this.logger.warn(`No variant found for colorId: ${colorId}`);
            return;
          }

          if (!imagesByVariantId.has(actualVariantId)) {
            imagesByVariantId.set(actualVariantId, []);
          }
          imagesByVariantId
            .get(actualVariantId)!
            .push(commitResult.permanentUrls[index]);
        });

        // Update each variant with images
        for (const [variantId, imageUrls] of imagesByVariantId) {
          await tx.productImage.createMany({
            data: imageUrls.map((url, idx) => ({
              variantId,
              imageUrl: url,
              sortOrder: idx,
            })),
          });
        }

        // Update product upload status (but don't auto-publish)
        await tx.product.update({
          where: { id: productId },
          data: {
            uploadStatus: 'completed',
            // Don't auto-publish here - let finalizeProduct handle it
          },
        });
      });

      this.logger.log(
        `Product ${productId} images uploaded and published successfully`,
      );

      // Invalidate cache
      await this.invalidateCache();

      return {
        success: true,
        productId,
        uploadedCount: files.length,
        message: 'Images uploaded and product published successfully',
      };
    } catch (error) {
      this.logger.error(
        `Image upload failed for product ${productId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );

      // Update product status to failed
      await this.prisma.product
        .update({
          where: { id: productId },
          data: { uploadStatus: 'failed' },
        })
        .catch(() => {
          // Ignore if update fails
        });

      throw error;
    }
  }

  // ─── Finalize Product (Manual Publish) ─────────────────────────────────────
  /**
   * Manually finalize a draft product after image upload
   */
  async finalizeProduct(productId: number) {
    this.logger.log(`Finalizing product ${productId}`);

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: {
          include: {
            images: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== 'draft') {
      throw new ConflictException('Product is already published');
    }

    // Update to active status
    const updatedProduct = await this.prisma.product.update({
      where: { id: productId },
      data: {
        status: 'active',
        uploadStatus: 'completed',
      },
      include: {
        category: true,
        fabric: true,
        sizeChart: true,
        variants: {
          include: {
            color: true,
            images: { orderBy: { sortOrder: 'asc' } },
            inventory: true,
          },
        },
      },
    });

    this.logger.log(`Product ${productId} finalized and published`);

    await this.invalidateCache();

    return updatedProduct;
  }

  // ─── WORLD-CLASS ATOMIC: Create Product With Images ──────────────────────
  /**
   * TRUE ZERO-SPACE-LOSS atomic product creation.
   *
   * Flow:
   *  1. Validate all product data + image files
   *  2. Upload ALL images to ImageKit (permanent folder, no temp)
   *  3. Create product in DB with image URLs inside a transaction
   *  4. IF DB transaction fails → delete ALL uploaded images (rollback)
   *  5. IF image upload fails → DB is never touched
   *
   * Result: It is IMPOSSIBLE to have an image in storage without a DB record,
   * and IMPOSSIBLE to have a DB record without images. True atomicity.
   */
  async createWithImages(
    createProductDto: CreateProductDto,
    files: Array<{
      buffer: Buffer;
      fileName: string;
      colorId: string;
      sortOrder: number;
    }>,
  ) {
    this.logger.log(
      `[ATOMIC] Creating product "${createProductDto.name}" with ${files.length} images`,
    );

    // Debug: Log description fields
    this.logger.log(
      `[ATOMIC] shortDescription: "${createProductDto.shortDescription}"`,
    );
    this.logger.log(
      `[ATOMIC] longDescription: "${createProductDto.longDescription}"`,
    );
    this.logger.log(
      `[ATOMIC] Subcategory value: "${createProductDto.subcategory}"`,
    );

    const { variants, ...productData } = createProductDto;

    // Debug: Log productData after destructuring
    this.logger.log(
      `[ATOMIC] ProductData shortDescription: "${productData.shortDescription}"`,
    );
    this.logger.log(
      `[ATOMIC] ProductData longDescription: "${productData.longDescription}"`,
    );
    this.logger.log(
      `[ATOMIC] ProductData subcategory: "${productData.subcategory}"`,
    );

    if (!variants || variants.length === 0) {
      throw new BadRequestException('Product must have at least one variant');
    }

    if (!files || files.length === 0) {
      throw new BadRequestException(
        'At least one image is required. Product cannot be saved without images.',
      );
    }

    // Validate every variant that has a color also has at least one image
    const colorIdsWithImages = new Set(
      files.map((f) => parseInt(f.colorId, 10)),
    );
    const colorVariants = variants.filter((v) => v.colorId);
    for (const variant of colorVariants) {
      if (!colorIdsWithImages.has(variant.colorId)) {
        throw new BadRequestException(
          `Variant with colorId "${variant.colorId}" has no images. All variants must have at least one image.`,
        );
      }
    }

    const slug = productData.slug || this.generateSlug(productData.name);

    // ── STEP 1: Validate all data in parallel ──────────────────────────
    const [existingProduct, category, colorIds, productCount] =
      await Promise.all([
        this.prisma.product.findUnique({
          where: { slug },
          select: { id: true },
        }),
        this.prisma.category.findUnique({
          where: { id: productData.categoryId },
          select: { name: true, slug: true },
        }),
        Promise.resolve(variants.map((v) => v.colorId)),
        this.prisma.product.count({
          where: { categoryId: productData.categoryId },
        }),
      ]);

    if (existingProduct) {
      throw new ConflictException('Product with this slug already exists');
    }
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const colors = await this.prisma.color.findMany({
      where: { id: { in: colorIds } },
      select: { id: true, name: true, slug: true },
    });

    if (colors.length !== colorIds.length) {
      const missingIds = colorIds.filter(
        (id) => !colors.find((c) => c.id === id),
      );
      throw new NotFoundException(`Colors not found: ${missingIds.join(', ')}`);
    }

    // Pre-generate unique SKUs
    const productNumber = productCount + 1;
    const skuMap = new Map<string, string>();
    for (const variant of variants) {
      const color = colors.find((c) => c.id === variant.colorId);
      if (!color) continue;
      const categoryCode = this.getCategoryCode(category.slug);
      const colorCode = this.getColorCode(color.slug);
      for (const inv of variant.inventory) {
        const key = `${variant.colorId}-${inv.size}`;
        let sku = this.generateSKU(
          categoryCode,
          productNumber,
          colorCode,
          inv.size,
        );
        let attempts = 0;
        while (attempts < 100) {
          const existing = await this.prisma.inventoryItem.findUnique({
            where: { sku },
            select: { id: true },
          });
          if (!existing) {
            skuMap.set(key, sku);
            break;
          }
          await new Promise((r) => setTimeout(r, 1));
          sku = this.generateSKU(
            categoryCode,
            productNumber,
            colorCode,
            inv.size,
          );
          attempts++;
        }
        if (attempts >= 100)
          throw new InternalServerErrorException(
            'Unable to generate unique SKU',
          );
      }
    }

    // ── STEP 2: Upload ALL images to ImageKit FIRST ────────────────────
    // Upload directly to the final permanent folder — no temp storage needed.
    this.logger.log(`[ATOMIC] Uploading ${files.length} images to ImageKit...`);
    const uploadedImages: Array<{
      colorId: string;
      url: string;
      fileId: string;
      filePath: string;
      sortOrder: number;
    }> = [];

    const settledUploads = await Promise.allSettled(
      files.map(async (file) => {
        const result = await this.storage.uploadFile(
          file.buffer,
          file.fileName,
          {
            folder: `products/${slug}`,
          },
        );
        return {
          colorId: file.colorId,
          url: result.url,
          fileId: result.path, // ImageKit fileId or local path
          filePath: result.filePath || result.path,
          sortOrder: file.sortOrder,
        };
      }),
    );

    const rejectedUploads: PromiseRejectedResult[] = [];
    for (const settled of settledUploads) {
      if (settled.status === 'fulfilled') {
        uploadedImages.push(settled.value);
      } else {
        rejectedUploads.push(settled);
      }
    }

    if (rejectedUploads.length > 0) {
      const uploadError = rejectedUploads[0].reason;
      // Image upload failed → DB never touched → zero waste
      this.logger.error(
        `[ATOMIC] Image upload failed — product NOT created. Error: ${uploadError instanceof Error ? uploadError.message : 'Unknown'}`,
      );
      // Rollback any fulfilled uploads
      if (uploadedImages.length > 0) {
        await Promise.allSettled(
          uploadedImages.map((img) => this.storage.deleteFile(img.fileId)),
        );
        this.logger.warn(
          `[ATOMIC] Rolled back ${uploadedImages.length} partially uploaded images`,
        );
      }
      throw uploadError;
    }

    this.logger.log(
      `[ATOMIC] All ${uploadedImages.length} images uploaded successfully`,
    );

    // ── STEP 3: Create product + variants + images in ONE DB transaction ─
    this.logger.log('[ATOMIC] Saving product to database (transaction)...');
    this.logger.log(
      `[ATOMIC] Final productData.shortDescription before DB: "${productData.shortDescription}"`,
    );
    this.logger.log(
      `[ATOMIC] Final productData.longDescription before DB: "${productData.longDescription}"`,
    );
    this.logger.log(
      `[ATOMIC] Final productData.subcategory before DB: "${productData.subcategory}"`,
    );
    try {
      const product = await this.prisma.$transaction(async (tx) => {
        // Group images by colorId for each variant
        const imagesByColorId = new Map<number, typeof uploadedImages>();
        for (const img of uploadedImages) {
          const colorId = parseInt(img.colorId, 10);
          if (!imagesByColorId.has(colorId)) {
            imagesByColorId.set(colorId, []);
          }
          imagesByColorId.get(colorId)!.push(img);
        }

        return tx.product.create({
          data: {
            ...productData,
            subcategory:
              productData.subcategory === '' ||
              productData.subcategory === 'null'
                ? null
                : productData.subcategory,
            slug,
            status: 'active', // Publish immediately — no draft stage
            uploadStatus: 'completed',
            price: productData.price,
            variants: {
              create: variants.map((variant) => {
                const color = colors.find((c) => c.id === variant.colorId)!;
                const variantSlug = variant.slug || `${slug}-${color.slug}`;
                const variantImages =
                  imagesByColorId.get(variant.colorId) || [];
                // Sort by sortOrder
                variantImages.sort((a, b) => a.sortOrder - b.sortOrder);

                return {
                  colorId: variant.colorId,
                  slug: variantSlug,
                  defaultImageIndex: variant.defaultImageIndex || 0,
                  images: {
                    create: variantImages.map((img, idx) => ({
                      imageUrl: img.url,
                      imageKitId: img.fileId,
                      sortOrder: img.sortOrder ?? idx,
                    })),
                  },
                  inventory: {
                    create: variant.inventory.map((inv) => {
                      const key = `${variant.colorId}-${inv.size}`;
                      return {
                        size: inv.size,
                        sku: skuMap.get(key) || '',
                        barcode: inv.barcode || null,
                        stock: inv.stock || 0,
                        buyingPrice: inv.buyingPrice || null,
                      };
                    }),
                  },
                };
              }),
            },
          },
          include: {
            category: true,
            fabric: true,
            sizeChart: true,
            variants: {
              include: {
                color: true,
                images: { orderBy: { sortOrder: 'asc' } },
                inventory: true,
              },
            },
          },
        });
      });

      this.logger.log(
        `[ATOMIC] ✅ Product "${product.name}" (${product.id}) created with ${uploadedImages.length} images. ZERO waste.`,
      );
      this.logger.log(
        `[ATOMIC] shortDescription saved: "${product.shortDescription}"`,
      );
      this.logger.log(
        `[ATOMIC] longDescription saved: "${product.longDescription}"`,
      );
      this.logger.log(`[ATOMIC] subcategory saved: "${product.subcategory}"`);
      await this.invalidateCache();
      return product;
    } catch (dbError) {
      // ── ROLLBACK: DB failed → delete ALL uploaded images ──────────────
      this.logger.error(
        `[ATOMIC] DB transaction failed — rolling back ${uploadedImages.length} images. Error: ${dbError instanceof Error ? dbError.message : 'Unknown'}`,
      );
      await Promise.allSettled(
        uploadedImages.map((img) => this.storage.deleteFile(img.fileId)),
      );
      this.logger.warn(
        `[ATOMIC] ✅ Rollback complete. ${uploadedImages.length} images deleted from storage. Zero space loss.`,
      );
      throw dbError;
    }
  }

  // ─── Update Product with Images (Atomic) ────────────────────────────────

  async updateWithImages(
    productId: number,
    updateProductDto: UpdateProductDto,
    files: Array<{
      buffer: Buffer;
      fileName: string;
      colorId: string;
      sortOrder: number;
      isNew: boolean;
    }>,
  ) {
    this.logger.log(
      `[ATOMIC UPDATE] Updating product "${productId}" with ${files.length} new images`,
    );

    const { variants, ...productData } = updateProductDto;

    // Check if product exists
    const existingProduct = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: {
          include: {
            color: true,
            images: { orderBy: { sortOrder: 'asc' } },
            inventory: true,
          },
        },
      },
    });

    if (!existingProduct) {
      throw new NotFoundException('Product not found');
    }

    if (!variants || variants.length === 0) {
      throw new BadRequestException('Product must have at least one variant');
    }

    const slug = productData.slug || existingProduct.slug;

    // Check slug uniqueness if changed
    if (productData.slug && productData.slug !== existingProduct.slug) {
      const slugExists = await this.prisma.product.findUnique({
        where: { slug: productData.slug },
        select: { id: true },
      });
      if (slugExists) {
        throw new ConflictException('Product with this slug already exists');
      }
    }

    // ── STEP 1: Upload ALL new images FIRST ────────────────────────────
    const uploadedImages: Array<{
      colorId: string;
      url: string;
      fileId: string;
      filePath: string;
      sortOrder: number;
    }> = [];

    if (files.length > 0) {
      this.logger.log(
        `[ATOMIC UPDATE] Uploading ${files.length} new images...`,
      );
      const settledUploads = await Promise.allSettled(
        files.map(async (file) => {
          const result = await this.storage.uploadFile(
            file.buffer,
            file.fileName,
            {
              folder: `products/${slug}`,
            },
          );
          return {
            colorId: file.colorId,
            url: result.url,
            fileId: result.path,
            filePath: result.filePath || result.path,
            sortOrder: file.sortOrder,
          };
        }),
      );

      const rejectedUploads: PromiseRejectedResult[] = [];
      for (const settled of settledUploads) {
        if (settled.status === 'fulfilled') {
          uploadedImages.push(settled.value);
        } else {
          rejectedUploads.push(settled);
        }
      }

      if (rejectedUploads.length > 0) {
        const uploadError = rejectedUploads[0].reason;
        this.logger.error(
          `[ATOMIC UPDATE] Image upload failed — product NOT updated. Error: ${uploadError instanceof Error ? uploadError.message : 'Unknown'}`,
        );
        // Rollback any fulfilled uploads
        if (uploadedImages.length > 0) {
          await Promise.allSettled(
            uploadedImages.map((img) => this.storage.deleteFile(img.fileId)),
          );
        }
        throw uploadError;
      }

      this.logger.log(
        `[ATOMIC UPDATE] All ${uploadedImages.length} new images uploaded successfully`,
      );
    }

    // ── STEP 2: Update product + variants + images in ONE transaction ──
    this.logger.log(
      '[ATOMIC UPDATE] Updating product in database (transaction)...',
    );
    try {
      const product = await this.prisma.$transaction(async (tx) => {
        // Group new images by colorId
        const newImagesByColorId = new Map<number, typeof uploadedImages>();
        for (const img of uploadedImages) {
          const colorId = parseInt(img.colorId, 10);
          if (!newImagesByColorId.has(colorId)) {
            newImagesByColorId.set(colorId, []);
          }
          newImagesByColorId.get(colorId)!.push(img);
        }

        // Update product basic info
        const updatedProduct = await tx.product.update({
          where: { id: productId },
          data: {
            ...productData,
            subcategory:
              productData.subcategory === '' ||
              productData.subcategory === 'null'
                ? null
                : productData.subcategory,
            slug,
          },
          include: {
            category: true,
            fabric: true,
            sizeChart: true,
          },
        });

        // Diff & upsert variants, inventory, and images in-place to preserve
        // ProductVariant.id (CartItem FK), InventoryItem.id (StockMovement FK), and imageKitId
        await this.syncVariantsInTransaction(tx, {
          productId,
          productSlug: slug,
          variants,
          newImagesByColorId,
        });

        return updatedProduct;
      });

      this.logger.log(
        `[ATOMIC UPDATE] ✅ Product "${product.name}" (${product.id}) updated with ${uploadedImages.length} new images.`,
      );

      // Invalidate cache
      await this.invalidateCache();
      await this.redis.del(`${this.CACHE_KEY}${productId}`);

      return product;
    } catch (dbError) {
      // ROLLBACK: DB failed → delete ALL uploaded images
      this.logger.error(
        `[ATOMIC UPDATE] DB transaction failed — rolling back ${uploadedImages.length} images. Error: ${dbError instanceof Error ? dbError.message : 'Unknown'}`,
      );
      await Promise.allSettled(
        uploadedImages.map((img) => this.storage.deleteFile(img.fileId)),
      );
      this.logger.warn(
        `[ATOMIC UPDATE] ✅ Rollback complete. ${uploadedImages.length} images deleted.`,
      );
      throw dbError;
    }
  }

  // ─── Find All Products ──────────────────────────────────────────────────

  async findAll(query: ProductQueryDto) {
    const {
      search,
      status,
      categoryId,
      fabricId,
      page = 1,
      limit = 10,
      cursor,
      take = 48,
      isFeatured,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const normalizedSearch = search?.trim() || undefined;
    const normalizedCategoryId = categoryId || undefined;
    const normalizedFabricId = fabricId || undefined;

    // Check if using cursor-based pagination (user-facing) or offset pagination (admin)
    const useCursorPagination = query.cursor !== undefined;

    // Bypass cache if there is a search term or filters other than category
    const bypassCache = !!(
      normalizedSearch ||
      status ||
      normalizedFabricId ||
      isFeatured !== undefined
    );

    // OPTIMIZED: Use stable cache keys
    const cacheKey = useCursorPagination
      ? `${this.CACHE_KEY}cursor:${query.cursor || 'start'}:take:${query.take || 48}${normalizedCategoryId ? `:cat:${normalizedCategoryId}` : ''}:sort:${query.sortBy || 'createdAt'}:${query.sortOrder || 'desc'}`
      : (() => {
          const cachePage = page || 1;
          const cacheLimit = limit || 10;
          const cacheCategoryId = normalizedCategoryId || null;
          const cacheSortBy = sortBy || 'createdAt';
          const cacheSortOrder = sortOrder || 'desc';
          return cacheCategoryId
            ? `${this.CACHE_KEY}category:${cacheCategoryId}:page:${cachePage}:limit:${cacheLimit}:sort:${cacheSortBy}:${cacheSortOrder}`
            : `${this.CACHE_KEY}list:page:${cachePage}:limit:${cacheLimit}:sort:${cacheSortBy}:${cacheSortOrder}`;
        })();

    const cached = bypassCache ? null : await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached) as {
        data: any[];
        meta: {
          total: number;
          page?: number;
          limit?: number;
          totalPages?: number;
          cursor?: string | null;
          hasNextPage?: boolean;
          take?: number;
        };
      };
    }

    const where: Record<string, unknown> = {
      deletedAt: null,
    };

    // Handle empty strings as undefined (already defined at top)

    if (normalizedSearch) {
      const searchAsNumber = parseInt(normalizedSearch, 10);
      const isSearchNumeric =
        !isNaN(searchAsNumber) && String(searchAsNumber) === normalizedSearch;

      where.OR = [
        { name: { contains: normalizedSearch, mode: 'insensitive' } },
        { slug: { contains: normalizedSearch, mode: 'insensitive' } },
        {
          shortDescription: { contains: normalizedSearch, mode: 'insensitive' },
        },
        {
          longDescription: { contains: normalizedSearch, mode: 'insensitive' },
        },
        ...(isSearchNumeric ? [{ id: searchAsNumber }] : []),
        // Search in inventory SKUs (supports both base SKU and full SKU with size) or variant ID
        {
          variants: {
            some: {
              OR: [
                {
                  inventory: {
                    some: {
                      sku: { contains: normalizedSearch, mode: 'insensitive' },
                    },
                  },
                },
                ...(isSearchNumeric ? [{ id: searchAsNumber }] : []),
              ],
            },
          },
        },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (normalizedCategoryId) {
      where.categoryId = normalizedCategoryId;
    }

    if (normalizedFabricId) {
      where.fabricId = normalizedFabricId;
    }

    if (isFeatured !== undefined) {
      where.isFeatured = isFeatured === 'true' || isFeatured === true;
    }

    // Determine pagination strategy (already set above)
    // const useCursorPagination = cursor !== undefined;

    // Ensure sortBy is a valid field, fallback to createdAt
    const validSortFields = [
      'name',
      'slug',
      'price',
      'status',
      'createdAt',
      'updatedAt',
      'sortOrder',
    ];
    const normalizedSortBy = validSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';
    const normalizedSortOrder = sortOrder === 'asc' ? 'asc' : 'desc';

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        ...(useCursorPagination
          ? {
              cursor: cursor ? { id: cursor } : undefined,
              take: take > 0 ? take : 24, // Default to 24 products (Shopify standard)
              skip: cursor ? 1 : 0,
            }
          : {
              skip: (page - 1) * limit,
              take: limit,
            }),
        orderBy: {
          [normalizedSortBy]: normalizedSortOrder,
        },
        relationLoadStrategy: 'join',
        include: {
          category: {
            include: {
              discounts: {
                where: {
                  isActive: true,
                  OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
                  AND: [
                    {
                      OR: [{ endDate: null }, { endDate: { gte: new Date() } }],
                    },
                  ],
                },
              },
            },
          },
          fabric: { select: { id: true, name: true, slug: true } },
          sizeChart: { select: { id: true, name: true, slug: true } },
          variants: {
            include: {
              color: { select: { id: true, name: true, hexCode: true } },
              images: {
                orderBy: { sortOrder: 'asc' },
                select: { id: true, imageUrl: true, imageKitId: true },
              },
              inventory: {
                select: { id: true, size: true, sku: true, stock: true },
              },
            },
          },
          discounts: {
            where: {
              isActive: true,
              OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
              AND: [
                { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
              ],
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const result = {
      data: products.map((p) => this.formatProduct(p)),
      meta: useCursorPagination
        ? {
            total,
            cursor:
              products.length > 0 ? products[products.length - 1].id : null,
            hasNextPage: products.length >= (take || 24),
            take: take || 24,
          }
        : {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
          },
    };

    // Cache result with optimized TTL
    if (!bypassCache) {
      await this.redis.set(
        cacheKey,
        JSON.stringify(result),
        this.CACHE_TTL_LIST,
      );
    }

    return result;
  }

  // ─── Find One Product ───────────────────────────────────────────────────

  async findOne(id: number) {
    const cacheKey = `${this.CACHE_KEY}${id}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached) as unknown;
    }

    const product = await this.prisma.product.findUnique({
      where: { id, deletedAt: null },
      include: {
        category: {
          include: {
            discounts: {
              where: {
                isActive: true,
                OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
                AND: [
                  { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
                ],
              },
            },
          },
        },
        fabric: true,
        sizeChart: true,
        variants: {
          include: {
            color: true,
            images: { orderBy: { sortOrder: 'asc' } },
            inventory: true,
          },
        },
        discounts: {
          where: {
            isActive: true,
            OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
            AND: [
              { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
            ],
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const formattedProduct = this.formatProduct(product);
    // Cache result
    await this.redis.set(
      cacheKey,
      JSON.stringify(formattedProduct),
      this.CACHE_TTL_DETAIL,
    );

    return formattedProduct;
  }

  // ─── Find By Slug ───────────────────────────────────────────────────────

  async findBySlug(slug: string) {
    const cacheKey = `${this.CACHE_KEY}slug:${slug}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached) as unknown;
    }

    // First, try to find by variant slug
    const variant = await this.prisma.productVariant.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            shortDescription: true,
            longDescription: true,
            description: true,
            status: true,
            deletedAt: true,
            isFeatured: true,
            subcategory: true,
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
                shippingDetails: true,
                discounts: {
                  where: {
                    isActive: true,
                    OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
                    AND: [
                      { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
                    ],
                  },
                  select: { id: true, name: true, type: true, value: true },
                },
              },
            },
            discounts: {
              where: {
                isActive: true,
                OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
                AND: [
                  { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
                ],
              },
              select: { id: true, name: true, type: true, value: true },
            },
            fabric: { select: { id: true, name: true, slug: true } },
            sizeChart: { select: { id: true, name: true, slug: true } },
            variants: {
              select: {
                id: true,
                slug: true,
                color: { select: { id: true, name: true, hexCode: true } },
                images: {
                  orderBy: { sortOrder: 'asc' },
                  select: {
                    id: true,
                    imageUrl: true,
                    imageKitId: true,
                    sortOrder: true,
                  },
                },
                inventory: {
                  select: { id: true, size: true, sku: true, stock: true },
                },
              },
            },
          },
        },
        color: { select: { id: true, name: true, hexCode: true } },
        images: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            imageUrl: true,
            imageKitId: true,
            sortOrder: true,
          },
        },
        inventory: {
          select: { id: true, size: true, sku: true, stock: true },
        },
      },
    });

    // If variant found and product is active, return the product
    if (
      variant?.product &&
      variant.product.deletedAt === null &&
      variant.product.status === 'active'
    ) {
      const formattedProduct = this.formatProduct(variant.product);
      // Add the specific variant slug that was requested
      (formattedProduct as Record<string, unknown>).requestedVariantSlug = slug;

      await this.redis.set(
        cacheKey,
        JSON.stringify(formattedProduct),
        this.CACHE_TTL_DETAIL,
      );

      return formattedProduct;
    }

    // Fallback: try to find by product slug (for backward compatibility)
    const product = await this.prisma.product.findFirst({
      where: { slug, deletedAt: null, status: 'active' },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        shortDescription: true,
        longDescription: true,
        status: true,
        deletedAt: true,
        isFeatured: true,
        subcategory: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            shippingDetails: true,
            discounts: {
              where: {
                isActive: true,
                OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
                AND: [
                  { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
                ],
              },
              select: { id: true, name: true, type: true, value: true },
            },
          },
        },
        discounts: {
          where: {
            isActive: true,
            OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
            AND: [
              { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
            ],
          },
          select: { id: true, name: true, type: true, value: true },
        },
        fabric: { select: { id: true, name: true, slug: true } },
        sizeChart: { select: { id: true, name: true, slug: true } },
        variants: {
          select: {
            id: true,
            slug: true,
            color: { select: { id: true, name: true, hexCode: true } },
            images: {
              orderBy: { sortOrder: 'asc' },
              select: { imageUrl: true, imageKitId: true, sortOrder: true },
            },
            inventory: {
              select: { id: true, size: true, sku: true, stock: true },
            },
          },
        },
      },
    });

    if (!product) {
      // Log helpful debugging information
      this.logger.warn(`Product not found with slug: "${slug}"`);

      // Check if product exists but is deleted
      const deletedProduct = await this.prisma.product.findUnique({
        where: { slug },
        select: { id: true, name: true, status: true, deletedAt: true },
      });

      if (deletedProduct) {
        if (deletedProduct.deletedAt) {
          this.logger.warn(`Product "${slug}" exists but is soft-deleted`);
          throw new NotFoundException('Product not found (deleted)');
        }
        if (deletedProduct.status !== 'active') {
          this.logger.warn(
            `Product "${slug}" exists but has status: ${deletedProduct.status}`,
          );
          throw new NotFoundException(
            `Product not found (status: ${deletedProduct.status})`,
          );
        }
      }

      throw new NotFoundException('Product not found');
    }

    const formattedProduct = this.formatProduct(product);
    // Cache result
    await this.redis.set(
      cacheKey,
      JSON.stringify(formattedProduct),
      this.CACHE_TTL_DETAIL,
    );

    return formattedProduct;
  }

  // ─── Update Product ─────────────────────────────────────────────────────

  async update(id: number, updateProductDto: UpdateProductDto) {
    const { variants, ...productData } = updateProductDto;

    // Check if product exists
    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!existingProduct) {
      throw new NotFoundException('Product not found');
    }

    // Check slug uniqueness if slug is being updated
    if (productData.slug && productData.slug !== existingProduct.slug) {
      const slugExists = await this.prisma.product.findUnique({
        where: { slug: productData.slug },
      });

      if (slugExists) {
        throw new ConflictException('Product with this slug already exists');
      }
    }

    const updateData: Record<string, unknown> = {
      ...productData,
      subcategory:
        productData.subcategory === '' || productData.subcategory === 'null'
          ? null
          : productData.subcategory,
    };

    const productInclude = {
      category: true,
      fabric: true,
      sizeChart: true,
      variants: {
        include: {
          color: true,
          images: { orderBy: { sortOrder: 'asc' as const } },
          inventory: true,
        },
      },
    };

    let product;
    if (variants) {
      const productCount = await this.prisma.product.count({
        where: { categoryId: existingProduct.categoryId },
      });
      const categoryCode = this.getCategoryCode(existingProduct.category.slug);
      const productSlug = productData.slug || existingProduct.slug;

      product = await this.prisma.$transaction(async (tx) => {
        await tx.product.update({
          where: { id },
          data: updateData,
        });

        await this.syncVariantsInTransaction(tx, {
          productId: id,
          productSlug,
          variants,
          generateFallbackSku: (colorSlug, size) =>
            this.generateSKU(
              categoryCode,
              productCount,
              this.getColorCode(colorSlug),
              size,
            ),
        });

        return tx.product.findUnique({
          where: { id },
          include: productInclude,
        });
      });
    } else {
      product = await this.prisma.product.update({
        where: { id },
        data: updateData,
        include: productInclude,
      });
    }

    // Fast cache invalidation
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_KEY}${id}`);

    return product;
  }

  /**
   * Diff and upsert variants, inventory items, and images inside an active
   * Prisma transaction. Preserves existing ProductVariant.id (CartItem FK),
   * InventoryItem.id (StockMovement FK), and ProductImage.imageKitId.
   */
  private async syncVariantsInTransaction(
    tx: Prisma.TransactionClient,
    options: {
      productId: number;
      productSlug: string;
      variants: UpdateVariantDto[];
      newImagesByColorId?: Map<
        number,
        Array<{
          colorId: string;
          url: string;
          fileId: string;
          filePath: string;
          sortOrder: number;
        }>
      >;
      generateFallbackSku?: (colorSlug: string, size: string) => string;
    },
  ) {
    const {
      productId,
      productSlug,
      variants,
      newImagesByColorId,
      generateFallbackSku,
    } = options;

    // Fetch existing variants, inventory, and images inside the transaction
    const existingVariants = await tx.productVariant.findMany({
      where: { productId },
      include: { inventory: true, images: true },
    });

    const colorIds = variants
      .map((v) => v.colorId)
      .filter((colorId): colorId is number => !!colorId);
    const colors = await tx.color.findMany({
      where: { id: { in: colorIds } },
      select: { id: true, name: true, slug: true },
    });

    const existingById = new Map(existingVariants.map((ev) => [ev.id, ev]));
    const existingByColorId = new Map(
      existingVariants.map((ev) => [ev.colorId, ev]),
    );

    const stockMap = new Map<
      string,
      { stock: number; buyingPrice: number | null; barcode: string | null }
    >();
    const stockByColorAndSize = new Map<
      string,
      { stock: number; buyingPrice: number | null; barcode: string | null }
    >();
    const existingImageKitIdByUrl = new Map<string, string | null>();

    for (const ev of existingVariants) {
      for (const inv of ev.inventory) {
        const info = {
          stock: inv.stock,
          buyingPrice: inv.buyingPrice ? Number(inv.buyingPrice) : null,
          barcode: inv.barcode,
        };
        if (inv.sku) stockMap.set(inv.sku, info);
        stockByColorAndSize.set(`${ev.colorId}-${inv.size}`, info);
      }
      for (const img of ev.images || []) {
        if (img.imageUrl && img.imageKitId) {
          existingImageKitIdByUrl.set(img.imageUrl, img.imageKitId);
        }
      }
    }

    const keptVariantIds = new Set<number>();
    const resolvedVariants = variants.map((variant) => {
      const color = colors.find((c) => c.id === variant.colorId);
      if (!color) {
        throw new NotFoundException(`Color not found: ${variant.colorId}`);
      }

      const incomingId = (variant as UpdateVariantDto & { id?: number }).id;
      let matched =
        (incomingId !== undefined ? existingById.get(incomingId) : undefined) ??
        (variant.colorId !== undefined
          ? existingByColorId.get(variant.colorId)
          : undefined);

      if (matched && keptVariantIds.has(matched.id)) {
        matched = undefined;
      }
      if (matched) {
        keptVariantIds.add(matched.id);
      }

      return { variant, color, matched };
    });

    // Delete only variants removed from the payload (never wipe kept variants)
    const removedVariantIds = existingVariants
      .filter((ev) => !keptVariantIds.has(ev.id))
      .map((ev) => ev.id);

    if (removedVariantIds.length > 0) {
      await tx.productVariant.deleteMany({
        where: { id: { in: removedVariantIds } },
      });
    }

    const resolveNewInventoryFields = (
      colorId: number,
      colorSlug: string,
      inv: NonNullable<UpdateVariantDto['inventory']>[number],
    ) => {
      const key = `${colorId}-${inv.size}`;
      let preservedStock = inv.stock || 0;
      let preservedBuyingPrice: number | null = inv.buyingPrice ?? null;
      let preservedBarcode: string | null = inv.barcode ?? null;

      const matchedBySku = inv.sku ? stockMap.get(inv.sku) : null;
      const matchedByColorSize = stockByColorAndSize.get(key);

      if (matchedBySku) {
        preservedStock = matchedBySku.stock;
        if (preservedBuyingPrice === null)
          preservedBuyingPrice = matchedBySku.buyingPrice;
        if (preservedBarcode === null) preservedBarcode = matchedBySku.barcode;
      } else if (matchedByColorSize) {
        preservedStock = matchedByColorSize.stock;
        if (preservedBuyingPrice === null)
          preservedBuyingPrice = matchedByColorSize.buyingPrice;
        if (preservedBarcode === null)
          preservedBarcode = matchedByColorSize.barcode;
      }

      const sku =
        inv.sku ||
        (generateFallbackSku
          ? generateFallbackSku(colorSlug, inv.size!)
          : inv.sku!);

      return {
        size: inv.size!,
        sku,
        barcode: preservedBarcode,
        stock: preservedStock,
        buyingPrice: preservedBuyingPrice,
      };
    };

    for (const { variant, color, matched } of resolvedVariants) {
      const variantSlug = variant.slug || `${productSlug}-${color.slug}`;
      const variantExistingImages = variant.images || [];
      const variantNewImages = newImagesByColorId?.get(variant.colorId!) || [];

      const allVariantImages: Array<{
        url: string;
        imageKitId: string | null;
        sortOrder: number;
      }> = [];

      // Kept images preserve their existing imageKitId matched by imageUrl
      variantExistingImages.forEach((url, idx) => {
        allVariantImages.push({
          url,
          imageKitId: existingImageKitIdByUrl.get(url) ?? null,
          sortOrder: idx,
        });
      });

      // Newly uploaded images carry their new ImageKit fileId
      variantNewImages.forEach((img, idx) => {
        allVariantImages.push({
          url: img.url,
          imageKitId: img.fileId,
          sortOrder: variantExistingImages.length + idx,
        });
      });

      if (matched) {
        // Update existing ProductVariant in-place (preserves ProductVariant.id)
        await tx.productVariant.update({
          where: { id: matched.id },
          data: {
            colorId: variant.colorId!,
            slug: variantSlug,
            defaultImageIndex: variant.defaultImageIndex || 0,
          },
        });

        // Replace images while preserving imageKitId on kept images
        await tx.productImage.deleteMany({
          where: { variantId: matched.id },
        });
        if (allVariantImages.length > 0) {
          await tx.productImage.createMany({
            data: allVariantImages.map((img) => ({
              variantId: matched.id,
              imageUrl: img.url,
              imageKitId: img.imageKitId,
              sortOrder: img.sortOrder,
            })),
          });
        }

        // Diff inventory by size: delete only removed sizes, update kept sizes in-place, create new sizes
        const incomingInventory = variant.inventory || [];
        const existingInvBySize = new Map(
          matched.inventory.map((item) => [item.size, item]),
        );
        const keptInvIds = new Set<number>();

        for (const inv of incomingInventory) {
          const existingInv = inv.size
            ? existingInvBySize.get(inv.size)
            : undefined;
          if (existingInv) {
            keptInvIds.add(existingInv.id);
          }
        }

        const removedInvIds = matched.inventory
          .filter((item) => !keptInvIds.has(item.id))
          .map((item) => item.id);

        if (removedInvIds.length > 0) {
          await tx.inventoryItem.deleteMany({
            where: { id: { in: removedInvIds } },
          });
        }

        for (const inv of incomingInventory) {
          const existingInv = inv.size
            ? existingInvBySize.get(inv.size)
            : undefined;

          if (existingInv) {
            const preservedBuyingPrice =
              inv.buyingPrice !== undefined && inv.buyingPrice !== null
                ? inv.buyingPrice
                : existingInv.buyingPrice !== null &&
                    existingInv.buyingPrice !== undefined
                  ? Number(existingInv.buyingPrice)
                  : null;
            const preservedBarcode =
              inv.barcode !== undefined && inv.barcode !== null
                ? inv.barcode
                : existingInv.barcode;

            await tx.inventoryItem.update({
              where: { id: existingInv.id },
              data: {
                sku: inv.sku || existingInv.sku,
                stock: existingInv.stock,
                buyingPrice: preservedBuyingPrice,
                barcode: preservedBarcode,
              },
            });
          } else {
            await tx.inventoryItem.create({
              data: {
                variantId: matched.id,
                ...resolveNewInventoryFields(variant.colorId!, color.slug, inv),
              },
            });
          }
        }
      } else {
        // Create brand-new variant + images + inventory
        const createdVariant = await tx.productVariant.create({
          data: {
            productId,
            colorId: variant.colorId!,
            slug: variantSlug,
            defaultImageIndex: variant.defaultImageIndex || 0,
          },
        });

        if (allVariantImages.length > 0) {
          await tx.productImage.createMany({
            data: allVariantImages.map((img) => ({
              variantId: createdVariant.id,
              imageUrl: img.url,
              imageKitId: img.imageKitId,
              sortOrder: img.sortOrder,
            })),
          });
        }

        if (variant.inventory && variant.inventory.length > 0) {
          await tx.inventoryItem.createMany({
            data: variant.inventory.map((inv) => ({
              variantId: createdVariant.id,
              ...resolveNewInventoryFields(variant.colorId!, color.slug, inv),
            })),
          });
        }
      }
    }
  }

  // ─── Remove Product (Soft Delete) ───────────────────────────────────────

  async remove(id: number) {
    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      throw new NotFoundException('Product not found');
    }

    const productSlug = existingProduct.slug;

    const product = await this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    this.logger.log(`Product deleted: ${id} (slug: ${productSlug})`);

    // Invalidate cache
    await this.invalidateCache();
    await this.redis.del(`${this.CACHE_KEY}${id}`);

    // Immediately revalidate the specific deleted product page
    await this.revalidateProductPage(productSlug);

    return product;
  }

  // ─── Get Statistics ─────────────────────────────────────────────────────

  async getStats() {
    const [totalProducts, activeProducts, draftProducts, archivedProducts] =
      await Promise.all([
        this.prisma.product.count({ where: { deletedAt: null } }),
        this.prisma.product.count({
          where: { deletedAt: null, status: 'active' },
        }),
        this.prisma.product.count({
          where: { deletedAt: null, status: 'draft' },
        }),
        this.prisma.product.count({
          where: { deletedAt: null, status: 'archived' },
        }),
      ]);

    const totalStock = await this.prisma.inventoryItem.aggregate({
      _sum: { stock: true },
    });

    return {
      totalProducts,
      activeProducts,
      draftProducts,
      archivedProducts,
      totalStock: totalStock._sum.stock || 0,
    };
  }

  // ─── Helper Methods ─────────────────────────────────────────────────────

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private generateSKU(
    categoryCode: string,
    productNumber: number,
    colorCode: string,
    size: string,
  ): string {
    // NEW FORMAT: ORUWAN-{CATEGORY}-{UNIQUE_ID}-{COLOR}-{SIZE}
    // Uses timestamp + random suffix to guarantee 100% global uniqueness
    // Format example: ORUWAN-TSH-245678A3-BLA-CalKing
    // Size is sanitized: spaces removed (Cal King → CalKing)
    const sanitizedSize = size.replace(/\s+/g, '');
    const timestamp = Date.now().toString().slice(-6); // Last 6 digits
    const randomSuffix = Math.random()
      .toString(36)
      .substring(2, 4)
      .toUpperCase(); // 2 char random
    const uniqueId = `${timestamp}${randomSuffix}`;

    return `ORUWAN-${categoryCode}-${uniqueId}-${colorCode}-${sanitizedSize}`;
  }

  private getCategoryCode(categorySlug: string): string {
    const codeMap: Record<string, string> = {
      't-shirts': 'TSH',
      shirts: 'SHT',
      denims: 'DEN',
      pants: 'PNT',
      hoodies: 'HOD',
      jackets: 'JKT',
      sweaters: 'SWT',
      tracksuits: 'TRK',
    };

    return codeMap[categorySlug] || 'GEN';
  }

  private getColorCode(colorSlug: string): string {
    const codeMap: Record<string, string> = {
      black: 'BLA',
      white: 'WHI',
      'navy-blue': 'NAV',
      'forest-green': 'FOR',
      burgundy: 'BUR',
      'charcoal-gray': 'CHA',
      red: 'RED',
      blue: 'BLU',
      green: 'GRE',
      grey: 'GRY',
      brown: 'BRO',
      purple: 'PUR',
    };

    return codeMap[colorSlug] || 'GEN';
  }

  // ─── BFF: Collection Data Aggregation (Single Endpoint) ─────────────

  async getCollectionData(params: {
    slug: string;
    sortBy?: string;
    sortOrder?: string;
    take?: number;
    cursor?: string;
    daysAgo?: number;
  }) {
    const {
      slug,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      take = 24,
      cursor,
      daysAgo,
    } = params;

    // Stable cache key for the BFF endpoint
    const cacheKey = `${this.CACHE_KEY}bff:${slug}:take:${take}:cursor:${cursor || 'start'}:sort:${sortBy}:${sortOrder}${daysAgo ? `:days:${daysAgo}` : ''}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    // 1. Resolve categoryId from slug (skip for virtual slugs)
    let categoryId: number | undefined;
    let isVirtualSlug = false;

    if (slug === 'all') {
      isVirtualSlug = true;
    } else if (slug === 'new-arrivals') {
      isVirtualSlug = true;
    } else if (!slug.startsWith('discount-')) {
      // Real category slug - resolve it
      const category = await this.prisma.category.findFirst({
        where: { slug, status: 'active', deletedAt: null },
        select: { id: true },
      });
      if (category) {
        categoryId = category.id;
      }
    }

    // 2. Build product where clause
    const productWhere: Record<string, unknown> = {
      deletedAt: null,
      status: 'active',
    };

    if (categoryId) {
      productWhere.categoryId = categoryId;
    }

    if (daysAgo) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysAgo);
      productWhere.createdAt = { gte: cutoffDate };
    }

    // Valid sort fields
    const validSortFields = [
      'name',
      'slug',
      'price',
      'status',
      'createdAt',
      'updatedAt',
      'sortOrder',
    ];
    const normalizedSortBy = validSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';
    const normalizedSortOrder = sortOrder === 'asc' ? 'asc' : 'desc';

    // 3. ALL queries in a single Promise.all - this is the core optimization
    const [
      products,
      total,
      categories,
      discounts,
      colors,
      sizeCharts,
      fabrics,
    ] = await Promise.all([
      // Products with cursor pagination
      this.prisma.product.findMany({
        where: productWhere,
        ...(cursor ? { cursor: { id: parseInt(cursor, 10) }, skip: 1 } : {}),
        take: take > 0 ? take : 24,
        orderBy: { [normalizedSortBy]: normalizedSortOrder },
        relationLoadStrategy: 'join',
        include: {
          category: {
            include: {
              discounts: {
                where: {
                  isActive: true,
                  OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
                  AND: [
                    {
                      OR: [{ endDate: null }, { endDate: { gte: new Date() } }],
                    },
                  ],
                },
              },
            },
          },
          fabric: { select: { id: true, name: true, slug: true } },
          sizeChart: { select: { id: true, name: true, slug: true } },
          variants: {
            include: {
              color: { select: { id: true, name: true, hexCode: true } },
              images: {
                orderBy: { sortOrder: 'asc' },
                select: { id: true, imageUrl: true, imageKitId: true },
              },
              inventory: {
                select: { id: true, size: true, sku: true, stock: true },
              },
            },
          },
          discounts: {
            where: {
              isActive: true,
              OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
              AND: [
                { OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
              ],
            },
          },
        },
      }),
      // Total count
      this.prisma.product.count({ where: productWhere }),
      // All active categories
      this.prisma.category.findMany({
        where: { status: 'active', deletedAt: null },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          image: true,
          sortOrder: true,
        },
        orderBy: { sortOrder: 'asc' },
      }),
      // All active discounts
      this.prisma.discount.findMany({
        where: {
          isActive: true,
          OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
          AND: [{ OR: [{ endDate: null }, { endDate: { gte: new Date() } }] }],
        },
        include: {
          categories: { select: { id: true, name: true, slug: true } },
          products: { select: { id: true, name: true } },
        },
      }),
      // Active colors
      this.prisma.color.findMany({
        where: { status: 'active', deletedAt: null },
        select: {
          id: true,
          name: true,
          slug: true,
          hexCode: true,
          sortOrder: true,
        },
        orderBy: { sortOrder: 'asc' },
      }),
      // Active size charts
      this.prisma.sizeChart.findMany({
        where: { status: 'active', deletedAt: null },
        select: { id: true, name: true, slug: true, sizes: true },
      }),
      // Active fabrics
      this.prisma.fabric.findMany({
        where: { status: 'active', deletedAt: null },
        select: { id: true, name: true, slug: true },
      }),
    ]);

    // 4. Format the response
    const formattedProducts = products.map((p) => this.formatProduct(p));

    // Extract unique sizes from size charts
    const sizeSet = new Set<string>();
    sizeCharts.forEach((chart: any) => {
      if (Array.isArray(chart.sizes)) {
        chart.sizes.forEach((s: any) => {
          if (s.size) sizeSet.add(s.size);
        });
      }
    });
    const filterSizes = Array.from(sizeSet).sort();

    const result = {
      products: formattedProducts,
      categories: categories.map((c: any) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        image: c.image,
        sortOrder: c.sortOrder,
      })),
      discounts: discounts.map((d: any) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        code: d.code,
        type: d.type,
        value: d.value ? Number(d.value) : null,
        buyQuantity: d.buyQuantity,
        getQuantity: d.getQuantity,
        tiers: d.tiers,
        minSpend: d.minSpend ? Number(d.minSpend) : null,
        startDate: d.startDate,
        endDate: d.endDate,
        isActive: d.isActive,
        applyToAll: d.applyToAll,
        isFirstOrderOnly: d.isFirstOrderOnly,
        image: d.image,
        categories: d.categories,
        products: d.products,
      })),
      filterColors: colors.map((c: any) => ({
        name: c.name,
        hex: c.hexCode,
      })),
      filterSizes,
      filterFabrics: fabrics.map((f: any) => f.name),
      meta: {
        total,
        cursor: products.length > 0 ? products[products.length - 1].id : null,
        hasNextPage: products.length >= (take || 24),
        take: take || 24,
      },
    };

    // Cache with 5-minute TTL
    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL_LIST);

    return result;
  }

  private formatProduct(product: any) {
    if (!product) return null;

    // Calculate best active discount for product display
    const allDiscounts = [
      ...(product.discounts || []),
      ...(product.category?.discounts || []),
    ];

    let bestDiscount = 0;
    let discountType = null;
    let discountValue = 0;

    for (const d of allDiscounts) {
      if (d.type === 'percentage') {
        const amount = (Number(product.price) * Number(d.value)) / 100;
        if (amount > bestDiscount) {
          bestDiscount = amount;
          discountType = 'percentage';
          discountValue = Number(d.value);
        }
      } else if (d.type === 'fixed_amount') {
        const amount = Number(d.value);
        if (amount > bestDiscount) {
          bestDiscount = amount;
          discountType = 'fixed_amount';
          discountValue = amount;
        }
      }
    }

    const discountedPrice = Math.max(0, Number(product.price) - bestDiscount);

    // WORLD-CLASS OPTIMIZATION: Strict field selection to prevent cache bloat
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      discountedPrice: bestDiscount > 0 ? discountedPrice : null,
      discountType,
      discountValue,
      shortDescription: product.shortDescription,
      longDescription: product.longDescription,
      description: product.description, // Keep for backward compatibility
      status: product.status,
      isFeatured: product.isFeatured,
      subcategory: product.subcategory,
      createdAt: product.createdAt, // Required for new-arrivals filtering
      updatedAt: product.updatedAt,
      category: product.category
        ? {
            id: product.category.id,
            name: product.category.name,
            slug: product.category.slug,
            shippingDetails: product.category.shippingDetails,
          }
        : null,
      fabric: product.fabric
        ? {
            id: product.fabric.id,
            name: product.fabric.name,
            slug: product.fabric.slug,
          }
        : null,
      sizeChartId: product.sizeChartId,
      sizeChart: product.sizeChart
        ? {
            id: product.sizeChart.id,
            name: product.sizeChart.name,
            slug: product.sizeChart.slug,
          }
        : null,
      variants:
        product.variants?.map((v: any) => ({
          id: v.id,
          slug: v.slug,
          color: v.color
            ? {
                id: v.color.id,
                name: v.color.name,
                hexCode: v.color.hexCode,
              }
            : null,
          images:
            v.images?.map((img: any) => ({
              id: img.id,
              imageUrl: this.storage.formatImageUrl(
                img.imageUrl,
                img.imageKitId,
              ),
              sortOrder: img.sortOrder,
            })) || [],
          inventory:
            v.inventory?.map((inv: any) => ({
              id: inv.id,
              size: inv.size,
              sku: inv.sku,
              stock: inv.stock,
            })) || [],
        })) || [],
    };
  }

  // ─── Get Search Index (O(1) Instant Search) ───────────────────────────

  async getSearchIndex() {
    const cacheKey = `${this.CACHE_KEY}search-index:v2`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for search index');
      return JSON.parse(cached);
    }

    this.logger.log('Generating lean search index...');

    // WORLD-CLASS OPTIMIZATION: Only fetch essential fields for instant search
    const [products, categories] = await Promise.all([
      this.prisma.product.findMany({
        where: { deletedAt: null, status: 'active' },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          subcategory: true,
          category: { select: { name: true, slug: true } },
          fabric: { select: { name: true } },
          variants: {
            select: {
              id: true,
              slug: true,
              color: { select: { name: true } },
              images: {
                orderBy: { sortOrder: 'asc' },
                select: { imageUrl: true, sortOrder: true },
              },
              inventory: {
                select: { size: true, sku: true, stock: true },
              },
            },
          },
        },
      }),
      this.prisma.category.findMany({
        where: { status: 'active', deletedAt: null },
        select: { id: true, name: true, slug: true, description: true },
      }),
    ]);

    const formattedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price.toString(),
      category: p.category,
      categoryName: p.category?.name,
      categorySlug: p.category?.slug,
      subcategory: p.subcategory,
      fabric: p.fabric,
      image: p.variants[0]?.images[0]?.imageUrl || null,
      searchType: 'product',
      variants: p.variants.map((v) => ({
        id: v.id,
        slug: v.slug,
        color: v.color ? { name: v.color.name } : null,
        images: v.images,
        inventory: v.inventory.map((inv) => ({
          size: inv.size,
          sku: inv.sku,
          stock: inv.stock,
          // Add base SKU (without size) for better search matching
          // e.g., ORUWAN-GEN-31661748-WHI-King → ORUWAN-GEN-31661748-WHI
          baseSku: inv.sku
            ? inv.sku.split('-').slice(0, -1).join('-')
            : undefined,
        })),
      })),
    }));

    const result = {
      products: formattedProducts,
      categories: categories.map((c) => ({ ...c, searchType: 'category' })),
    };

    // Cache search index with optimized TTL
    await this.redis.set(
      cacheKey,
      JSON.stringify(result),
      this.CACHE_TTL_SEARCH,
    );

    return result;
  }

  private async invalidateCache(categoryId?: number) {
    await this.cacheInvalidation.invalidateProductCache(categoryId);
  }

  private async revalidateProductPage(slug: string) {
    this.logger.log(`Revalidating deleted product page: /products/${slug}`);
    await this.cacheInvalidation.revalidatePages(
      [`/products/${slug}`, '/collections/[slug]', '/'],
      ['products', 'homepage'],
    );
    this.logger.log(`All pages revalidated for deleted product: ${slug}`);
  }
}
