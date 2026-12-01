import {
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsEnum,
  Matches,
  IsArray,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum SizeUnit {
  cm = 'cm',
  inch = 'inch',
  both = 'both',
}

export enum SizeChartStatus {
  active = 'active',
  draft = 'draft',
  inactive = 'inactive',
}

export interface SizeMeasurement {
  size: string;
  [key: string]:
    | string
    | number
    | undefined
    | { cm?: string | number; inch?: string | number };
}

export class CreateSizeChartDto {
  @ApiProperty({
    description: 'Size chart name',
    example: 'T-Shirt Size Chart',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({
    description: 'URL-friendly slug (lowercase alphanumeric with hyphens)',
    example: 't-shirt-size-chart',
    minLength: 2,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens (e.g., t-shirt-size-chart)',
  })
  slug?: string;

  @ApiPropertyOptional({
    description: 'Size chart description',
    example: 'Standard size chart for t-shirts',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'Measurement unit',
    enum: SizeUnit,
    default: SizeUnit.cm,
  })
  @IsEnum(SizeUnit)
  unit!: SizeUnit;

  @ApiProperty({
    description: 'Array of measurement names (e.g., ["chest", "waist", "hip"])',
    example: ['chest', 'waist', 'hip', 'length'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  measurements!: string[];

  @ApiProperty({
    description: 'Array of size objects with measurements',
    example: [
      { size: 'S', chest: 36, waist: 30, hip: 36, length: 26 },
      { size: 'M', chest: 38, waist: 32, hip: 38, length: 27 },
    ],
    type: [Object],
  })
  @IsArray()
  sizes!: SizeMeasurement[];

  @ApiPropertyOptional({
    description: 'Fit guide image URL',
    example: 'https://example.com/fit-guide.jpg',
  })
  @IsOptional()
  @IsString()
  fitGuideImage?: string;

  @ApiPropertyOptional({
    description: 'Associated category ID',
    example: 1000,
  })
  @IsOptional()
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional({
    description: 'Size chart status',
    enum: SizeChartStatus,
    default: SizeChartStatus.draft,
  })
  @IsOptional()
  @IsEnum(SizeChartStatus)
  status?: SizeChartStatus;

  @ApiPropertyOptional({
    description: 'Sort order for display',
    example: 1,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateSizeChartDto {
  @ApiPropertyOptional({
    description: 'Size chart name',
    example: 'T-Shirt Size Chart',
    minLength: 2,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    description: 'URL-friendly slug (lowercase alphanumeric with hyphens)',
    example: 't-shirt-size-chart',
    minLength: 2,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens (e.g., t-shirt-size-chart)',
  })
  slug?: string;

  @ApiPropertyOptional({
    description: 'Size chart description',
    example: 'Standard size chart for t-shirts',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Measurement unit',
    enum: SizeUnit,
  })
  @IsOptional()
  @IsEnum(SizeUnit)
  unit?: SizeUnit;

  @ApiPropertyOptional({
    description: 'Array of measurement names (e.g., ["chest", "waist", "hip"])',
    example: ['chest', 'waist', 'hip', 'length'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  measurements?: string[];

  @ApiPropertyOptional({
    description: 'Array of size objects with measurements',
    example: [
      { size: 'S', chest: 36, waist: 30, hip: 36, length: 26 },
      { size: 'M', chest: 38, waist: 32, hip: 38, length: 27 },
    ],
    type: [Object],
  })
  @IsOptional()
  @IsArray()
  sizes?: SizeMeasurement[];

  @ApiPropertyOptional({
    description: 'Fit guide image URL',
    example: 'https://example.com/fit-guide.jpg',
  })
  @IsOptional()
  @IsString()
  fitGuideImage?: string;

  @ApiPropertyOptional({
    description: 'Associated category ID',
    example: 1000,
  })
  @IsOptional()
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional({
    description: 'Size chart status',
    enum: SizeChartStatus,
  })
  @IsOptional()
  @IsEnum(SizeChartStatus)
  status?: SizeChartStatus;

  @ApiPropertyOptional({
    description: 'Sort order for display',
    example: 1,
    minimum: 0,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class SizeChartQueryDto {
  @ApiPropertyOptional({
    description: 'Page number',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 10,
    minimum: 1,
    maximum: 100,
    default: 10,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Search term for name or slug',
    example: 't-shirt',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: SizeChartStatus,
  })
  @IsOptional()
  @IsEnum(SizeChartStatus)
  status?: SizeChartStatus;

  @ApiPropertyOptional({
    description: 'Filter by category ID',
    example: 1000,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: ['createdAt', 'name', 'updatedAt'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsString()
  sortBy?: 'createdAt' | 'name' | 'updatedAt' = 'createdAt';

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['asc', 'desc'],
    default: 'desc',
  })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
