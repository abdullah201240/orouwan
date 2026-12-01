import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsUUID,
  IsDateString,
  Min,
  Max,
  IsNotEmpty,
  Matches,
  Length,
  IsInt,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum CategoryStatus {
  active = 'active',
  draft = 'draft',
  inactive = 'inactive',
}

export class CreateCategoryDto {
  @ApiProperty({ example: 'T-Shirts', minLength: 2, maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @Length(2, 50, {
    message: 'Category name must be between 2 and 50 characters',
  })
  name!: string;

  @ApiProperty({ example: 't-shirts' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens only (e.g., t-shirts)',
  })
  @Length(2, 100, { message: 'Slug must be between 2 and 100 characters' })
  slug!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsString()
  @IsOptional()
  @Length(0, 500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({
    example: 'Premium T-Shirts Collection',
    maxLength: 100,
  })
  @IsString()
  @IsOptional()
  @Length(0, 100, { message: 'Page title must not exceed 100 characters' })
  pageTitle?: string;

  @ApiPropertyOptional({ enum: CategoryStatus, example: 'draft' })
  @IsEnum(CategoryStatus)
  @IsOptional()
  status?: CategoryStatus;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  sortOrder?: number;

  @ApiPropertyOptional({
    description: 'Shipping details for this category (HTML content)',
  })
  @IsString()
  @IsOptional()
  shippingDetails?: string;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 50 })
  @IsString()
  @IsOptional()
  @Length(2, 50, {
    message: 'Category name must be between 2 and 50 characters',
  })
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens only (e.g., t-shirts)',
  })
  @Length(2, 100, { message: 'Slug must be between 2 and 100 characters' })
  slug?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsString()
  @IsOptional()
  @Length(0, 500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsString()
  @IsOptional()
  @Length(0, 100, { message: 'Page title must not exceed 100 characters' })
  pageTitle?: string;

  @ApiPropertyOptional({ enum: CategoryStatus })
  @IsEnum(CategoryStatus)
  @IsOptional()
  status?: CategoryStatus;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  sortOrder?: number;

  @ApiPropertyOptional({
    description: 'Shipping details for this category (HTML content)',
  })
  @IsString()
  @IsOptional()
  shippingDetails?: string;
}

export class CategoryQueryDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ enum: ['active', 'draft', 'inactive', 'all'] })
  @IsEnum(['active', 'draft', 'inactive', 'all'])
  @IsOptional()
  status?: 'active' | 'draft' | 'inactive' | 'all';

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    enum: ['createdAt', 'name', 'updatedAt', 'sortOrder'],
  })
  @IsString()
  @IsOptional()
  sortBy?: 'createdAt' | 'name' | 'updatedAt' | 'sortOrder';

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc';
}
