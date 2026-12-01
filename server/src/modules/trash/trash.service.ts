import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';

export interface TrashItem {
  id: number | string;
  type: string;
  name: string;
  deletedAt: Date;
  deletedBy?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class TrashService {
  private readonly logger = new Logger(TrashService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getAllDeletedItems(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;
    const allTrash: TrashItem[] = [];

    // Per-table cap to prevent unbounded memory usage
    // Fetches more than needed per table to ensure adequate coverage after merge
    const perTableLimit = Math.max(skip + limit, 200);

    try {
      this.logger.log('Fetching all soft-deleted items...');

      // First: get counts for accurate total (cheap queries)
      const [
        catCount,
        subCount,
        colorCount,
        sizeChartCount,
        fabricCount,
        productCount,
      ] = await Promise.all([
        this.prisma.category.count({ where: { deletedAt: { not: null } } }),
        this.prisma.subcategory.count({ where: { deletedAt: { not: null } } }),
        this.prisma.color.count({ where: { deletedAt: { not: null } } }),
        this.prisma.sizeChart.count({ where: { deletedAt: { not: null } } }),
        this.prisma.fabric.count({ where: { deletedAt: { not: null } } }),
        this.prisma.product.count({ where: { deletedAt: { not: null } } }),
      ]);

      const total =
        catCount +
        subCount +
        colorCount +
        sizeChartCount +
        fabricCount +
        productCount;

      // Early return if no trash items
      if (total === 0) {
        return { items: [], total: 0, page, limit, totalPages: 0 };
      }

      // Fetch bounded sets from each table (only if they have deleted items)
      const fetchPromises = [
        catCount > 0
          ? this.prisma.category.findMany({
              where: { deletedAt: { not: null } },
              orderBy: { deletedAt: 'desc' },
              select: { id: true, name: true, deletedAt: true },
              take: perTableLimit,
            })
          : Promise.resolve([]),
        subCount > 0
          ? this.prisma.subcategory.findMany({
              where: { deletedAt: { not: null } },
              orderBy: { deletedAt: 'desc' },
              select: { id: true, name: true, deletedAt: true },
              take: perTableLimit,
            })
          : Promise.resolve([]),
        colorCount > 0
          ? this.prisma.color.findMany({
              where: { deletedAt: { not: null } },
              orderBy: { deletedAt: 'desc' },
              select: { id: true, name: true, deletedAt: true },
              take: perTableLimit,
            })
          : Promise.resolve([]),
        sizeChartCount > 0
          ? this.prisma.sizeChart.findMany({
              where: { deletedAt: { not: null } },
              orderBy: { deletedAt: 'desc' },
              select: { id: true, name: true, deletedAt: true },
              take: perTableLimit,
            })
          : Promise.resolve([]),
        fabricCount > 0
          ? this.prisma.fabric.findMany({
              where: { deletedAt: { not: null } },
              orderBy: { deletedAt: 'desc' },
              select: { id: true, name: true, deletedAt: true },
              take: perTableLimit,
            })
          : Promise.resolve([]),
        productCount > 0
          ? this.prisma.product.findMany({
              where: { deletedAt: { not: null } },
              orderBy: { deletedAt: 'desc' },
              select: { id: true, name: true, deletedAt: true },
              take: perTableLimit,
            })
          : Promise.resolve([]),
      ];

      const [categories, subcategories, colors, sizeCharts, fabrics, products] =
        await Promise.all(fetchPromises);

      this.logger.log(
        `Found: ${categories.length} categories, ${subcategories.length} subcategories, ` +
          `${colors.length} colors, ${sizeCharts.length} size charts, ${fabrics.length} fabrics, ${products.length} products`,
      );

      // Transform to unified format
      categories.forEach((item) =>
        allTrash.push({
          id: item.id,
          type: 'Category',
          name: item.name,
          deletedAt: item.deletedAt!,
        }),
      );

      subcategories.forEach((item) =>
        allTrash.push({
          id: item.id,
          type: 'Subcategory',
          name: item.name,
          deletedAt: item.deletedAt!,
        }),
      );

      colors.forEach((item) =>
        allTrash.push({
          id: item.id,
          type: 'Color',
          name: item.name,
          deletedAt: item.deletedAt!,
        }),
      );

      sizeCharts.forEach((item) =>
        allTrash.push({
          id: item.id,
          type: 'SizeChart',
          name: item.name,
          deletedAt: item.deletedAt!,
        }),
      );

      fabrics.forEach((item) =>
        allTrash.push({
          id: item.id,
          type: 'Fabric',
          name: item.name,
          deletedAt: item.deletedAt!,
        }),
      );

      products.forEach((item) =>
        allTrash.push({
          id: item.id,
          type: 'Product',
          name: item.name,
          deletedAt: item.deletedAt!,
        }),
      );

      // Sort by deletedAt (newest first)
      allTrash.sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());

      // Paginate
      const paginatedItems = allTrash.slice(skip, skip + limit);

      this.logger.log(
        `Returning ${paginatedItems.length} items (total: ${total})`,
      );

      return {
        items: paginatedItems,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      this.logger.error('Failed to fetch trash items', error);
      throw error;
    }
  }

  async permanentDelete(type: string, id: string) {
    this.logger.log(`🗑️ Permanently deleting ${type} with id ${id}`);
    const intId = parseInt(id, 10);

    switch (type) {
      case 'Category':
        return this.prisma.category.delete({ where: { id: intId } });

      case 'Subcategory':
        return this.prisma.subcategory.delete({ where: { id: intId } });

      case 'Color':
        return this.prisma.color.delete({ where: { id: intId } });

      case 'SizeChart':
        return this.prisma.sizeChart.delete({ where: { id: intId } });

      case 'Fabric':
        return this.prisma.fabric.delete({ where: { id: intId } });

      case 'Product':
        // Delete product and all related data
        return this.prisma.$transaction(async (tx) => {
          // Delete variants first (cascade will handle images)
          await tx.productVariant.deleteMany({
            where: { productId: intId },
          });
          // Delete product
          return tx.product.delete({ where: { id: intId } });
        });

      default:
        throw new BadRequestException(`Unknown type: ${type}`);
    }
  }

  async restoreItem(type: string, id: string) {
    this.logger.log(`♻️ Restoring ${type} with id ${id}`);
    const intId = parseInt(id, 10);

    switch (type) {
      case 'Category':
        return this.prisma.category.update({
          where: { id: intId },
          data: { deletedAt: null },
        });

      case 'Subcategory':
        return this.prisma.subcategory.update({
          where: { id: intId },
          data: { deletedAt: null },
        });

      case 'Color':
        return this.prisma.color.update({
          where: { id: intId },
          data: { deletedAt: null },
        });

      case 'SizeChart':
        return this.prisma.sizeChart.update({
          where: { id: intId },
          data: { deletedAt: null },
        });

      case 'Fabric':
        return this.prisma.fabric.update({
          where: { id: intId },
          data: { deletedAt: null },
        });

      case 'Product':
        return this.prisma.product.update({
          where: { id: intId },
          data: { deletedAt: null },
        });

      default:
        throw new BadRequestException(`Unknown type: ${type}`);
    }
  }

  async emptyTrash() {
    this.logger.warn(
      'Emptying entire trash - this will permanently delete ALL soft-deleted items',
    );

    const deletedCounts = await this.prisma.$transaction(async (tx) => {
      // Delete product variants first (products with deletedAt set),
      // then delete the products themselves — sequentially to maintain
      // referential integrity within the transaction
      const variantDeletion = await tx.productVariant.deleteMany({
        where: {
          product: { deletedAt: { not: null } },
        },
      });
      const products = await tx.product.deleteMany({
        where: { deletedAt: { not: null } },
      });

      // Delete remaining soft-deleted items in parallel
      const [categories, subcategories, colors, sizeCharts, fabrics] =
        await Promise.all([
          tx.category.deleteMany({ where: { deletedAt: { not: null } } }),
          tx.subcategory.deleteMany({ where: { deletedAt: { not: null } } }),
          tx.color.deleteMany({ where: { deletedAt: { not: null } } }),
          tx.sizeChart.deleteMany({ where: { deletedAt: { not: null } } }),
          tx.fabric.deleteMany({ where: { deletedAt: { not: null } } }),
        ]);

      return {
        categories: categories.count,
        subcategories: subcategories.count,
        colors: colors.count,
        sizeCharts: sizeCharts.count,
        fabrics: fabrics.count,
        products: products.count,
        total:
          categories.count +
          subcategories.count +
          colors.count +
          sizeCharts.count +
          fabrics.count +
          products.count,
      };
    });

    return deletedCounts;
  }
}
