import {
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsEnum,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ColorStatus {
  active = 'active',
  draft = 'draft',
  inactive = 'inactive',
}

export class CreateColorDto {
  @ApiProperty({
    description: 'Color name',
    example: 'Navy Blue',
    minLength: 2,
    maxLength: 50,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name!: string;

  @ApiProperty({
    description: 'URL-friendly slug (lowercase alphanumeric with hyphens)',
    example: 'navy-blue',
    minLength: 2,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens (e.g., navy-blue)',
  })
  slug?: string;

  @ApiProperty({
    description: 'Hex color code',
    example: '#1E3A5F',
    pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$',
  })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: 'Hex code must be a valid color code (e.g., #000000 or #FFF)',
  })
  hexCode!: string;

  @ApiPropertyOptional({
    description: 'Color description',
    example: 'Deep navy blue shade',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Color status',
    enum: ColorStatus,
    default: ColorStatus.draft,
  })
  @IsOptional()
  @IsEnum(ColorStatus)
  status?: ColorStatus;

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

export class UpdateColorDto {
  @ApiPropertyOptional({
    description: 'Color name',
    example: 'Navy Blue',
    minLength: 2,
    maxLength: 50,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name?: string;

  @ApiPropertyOptional({
    description: 'URL-friendly slug (lowercase alphanumeric with hyphens)',
    example: 'navy-blue',
    minLength: 2,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message:
      'Slug must be lowercase alphanumeric with hyphens (e.g., navy-blue)',
  })
  slug?: string;

  @ApiPropertyOptional({
    description: 'Hex color code',
    example: '#1E3A5F',
    pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$',
  })
  @IsOptional()
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: 'Hex code must be a valid color code (e.g., #000000 or #FFF)',
  })
  hexCode?: string;

  @ApiPropertyOptional({
    description: 'Color description',
    example: 'Deep navy blue shade',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Color status',
    enum: ColorStatus,
  })
  @IsOptional()
  @IsEnum(ColorStatus)
  status?: ColorStatus;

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

export class ColorQueryDto {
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
    example: 'navy',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: ColorStatus,
  })
  @IsOptional()
  @IsEnum(ColorStatus)
  status?: ColorStatus;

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
