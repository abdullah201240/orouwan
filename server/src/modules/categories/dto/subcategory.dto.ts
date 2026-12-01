import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  IsNotEmpty,
  Matches,
  Length,
  Min,
  Max,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryStatus } from './category.dto';

export class CreateSubcategoryDto {
  @ApiProperty({ example: 'Polo Shirts', minLength: 2, maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @Length(2, 50, {
    message: 'Subcategory name must be between 2 and 50 characters',
  })
  name!: string;

  @ApiProperty({ example: 'polo-shirts' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens only (e.g., polo-shirts)',
  })
  @Length(2, 100, { message: 'Slug must be between 2 and 100 characters' })
  slug!: string;

  @ApiProperty({
    example: 1000,
    description: 'Parent category ID',
  })
  @IsInt()
  @IsNotEmpty()
  @Type(() => Number)
  categoryId!: number;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsString()
  @IsOptional()
  @Length(0, 500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({ example: 'Premium Polo Shirts', maxLength: 100 })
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
}

export class UpdateSubcategoryDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 50 })
  @IsString()
  @IsOptional()
  @Length(2, 50, {
    message: 'Subcategory name must be between 2 and 50 characters',
  })
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens only (e.g., polo-shirts)',
  })
  @Length(2, 100, { message: 'Slug must be between 2 and 100 characters' })
  slug?: string;

  @ApiPropertyOptional({
    example: 1000,
    description: 'Parent category ID',
  })
  @IsInt()
  @IsOptional()
  @Type(() => Number)
  categoryId?: number;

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
}

export class SubcategoryQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by category ID' })
  @IsInt()
  @IsOptional()
  @Type(() => Number)
  @Transform(({ value }) => parseInt(value, 10))
  categoryId?: number;

  @ApiPropertyOptional({ enum: CategoryStatus })
  @IsEnum(CategoryStatus)
  @IsOptional()
  status?: CategoryStatus;

  @ApiPropertyOptional({
    enum: ['createdAt', 'name', 'updatedAt'],
    default: 'createdAt',
  })
  @IsString()
  @IsOptional()
  sortBy?: 'createdAt' | 'name' | 'updatedAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc';
}
