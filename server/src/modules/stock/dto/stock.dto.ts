import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsNumber,
  IsEnum,
  Min,
  IsInt,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class StockQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  productId?: number;

  @ApiPropertyOptional({ enum: ['in-stock', 'low-stock', 'out-of-stock'] })
  @IsOptional()
  @IsEnum(['in-stock', 'low-stock', 'out-of-stock'])
  status?: 'in-stock' | 'low-stock' | 'out-of-stock';

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  lowStock?: boolean;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 10;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class StockAdjustmentDto {
  @ApiProperty({ enum: ['IN', 'OUT', 'ADJUST'] })
  @IsEnum(['IN', 'OUT', 'ADJUST'])
  movementType!: 'IN' | 'OUT' | 'ADJUST';

  @ApiProperty()
  @IsNumber()
  @Min(1)
  quantity!: number;

  @ApiProperty()
  @IsString()
  reason!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;
}

export interface StockEntryItem {
  variantId: number;
  size: string;
  sku?: string;
  quantity?: number;
  buyingPrice?: number;
}

export interface BulkStockEntryDto {
  entries?: StockEntryItem[];
  notes?: string;
  receivedDate?: string;
}

export class BulkStockAdjustmentDto {
  @ApiProperty({ type: [StockAdjustmentDto] })
  @IsOptional()
  adjustments!: Array<{
    id: number;
    movementType: 'IN' | 'OUT' | 'ADJUST';
    quantity: number;
    reason: string;
    reference?: string;
  }>;
}
