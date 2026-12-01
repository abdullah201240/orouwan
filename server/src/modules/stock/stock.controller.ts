import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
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
import { StockService } from './stock.service';
import {
  StockQueryDto,
  StockAdjustmentDto,
  BulkStockAdjustmentDto,
  BulkStockEntryDto,
} from './dto/stock.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Stock')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stock')
@Throttle({ default: { limit: 20, ttl: 60000 } })
export class StockController {
  constructor(private readonly stockService: StockService) {}

  // ─── Get All Stock Items ─────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'Get all stock items with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Return paginated stock items' })
  async findAll(@Query() query: StockQueryDto) {
    return this.stockService.findAll(query);
  }

  // ─── Create Stock Entry ─────────────────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new stock entry' })
  @ApiResponse({ status: 201, description: 'Stock entry created successfully' })
  async create(@Body() data: BulkStockEntryDto) {
    return this.stockService.create(data);
  }

  // ─── Get Stock Statistics ───────────────────────────────────────────────

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get stock statistics' })
  @ApiResponse({ status: 200, description: 'Return stock statistics' })
  async getStats() {
    return this.stockService.getStats();
  }

  // ─── Get Low Stock Items ─────────────────────────────────────────────────

  @Get('low-stock')
  @ApiOperation({ summary: 'Get low stock items' })
  @ApiResponse({ status: 200, description: 'Return low stock items' })
  async getLowStock(@Query() query: StockQueryDto) {
    return this.stockService.getLowStock(query);
  }

  // ─── Get Single Stock Item ───────────────────────────────────────────────

  @Get(':id')
  @ApiOperation({ summary: 'Get single stock item by ID' })
  @ApiResponse({ status: 200, description: 'Return stock item' })
  @ApiResponse({ status: 404, description: 'Stock item not found' })
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.stockService.findById(id);
  }

  // ─── Adjust Stock ───────────────────────────────────────────────────────

  @Post(':id/adjust')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Adjust stock (IN/OUT/ADJUST)' })
  @ApiResponse({ status: 200, description: 'Stock adjusted successfully' })
  @ApiResponse({ status: 404, description: 'Stock item not found' })
  async adjustStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: StockAdjustmentDto,
    @Req() req: FastifyRequest,
  ) {
    const userId =
      ((
        (req as unknown as Record<string, unknown>).user as Record<
          string,
          unknown
        >
      )?.id as string) || 'system';
    return this.stockService.adjustStock(id, data, userId);
  }

  // ─── Get Stock Movements ─────────────────────────────────────────────────

  @Get('movements')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get stock movements' })
  @ApiResponse({ status: 200, description: 'Return stock movements' })
  async getMovements(@Query() query: Record<string, string>) {
    return this.stockService.getMovements(query);
  }

  // ─── Get Inventory Value ─────────────────────────────────────────────────

  @Get('inventory-value')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get inventory value report' })
  @ApiResponse({ status: 200, description: 'Return inventory value' })
  async getInventoryValue() {
    return this.stockService.getInventoryValue();
  }

  // ─── Bulk Adjust Stock ───────────────────────────────────────────────────

  @Post('bulk-adjust')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bulk adjust stock' })
  @ApiResponse({ status: 200, description: 'Stock adjusted successfully' })
  async bulkAdjust(
    @Body() data: BulkStockAdjustmentDto,
    @Req() req: FastifyRequest,
  ) {
    const userId =
      ((
        (req as unknown as Record<string, unknown>).user as Record<
          string,
          unknown
        >
      )?.id as string) || 'system';
    const results = [];

    for (const adjustment of data.adjustments) {
      try {
        const result = await this.stockService.adjustStock(
          adjustment.id,
          {
            movementType: adjustment.movementType,
            quantity: adjustment.quantity,
            reason: adjustment.reason,
            reference: adjustment.reference,
          },
          userId,
        );
        results.push({ id: adjustment.id, success: true, data: result });
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        results.push({
          id: adjustment.id,
          success: false,
          error: errorMessage,
        });
      }
    }

    return results;
  }
}
