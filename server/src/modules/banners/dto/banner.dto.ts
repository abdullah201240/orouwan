import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, IsEnum, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export enum BannerStatus {
  active = 'active',
  inactive = 'inactive',
  scheduled = 'scheduled',
}

export enum BannerType {
  hero = 'hero',
  top = 'top',
}

export class CreateBannerDto {
  @ApiProperty({ enum: BannerType, default: BannerType.hero })
  @IsEnum(BannerType)
  type?: BannerType;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  primaryLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  primaryLabel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  secondaryLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  secondaryLabel?: string;

  @ApiProperty({ enum: BannerStatus, default: BannerStatus.inactive })
  @IsEnum(BannerStatus)
  status?: BannerStatus;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateBannerDto {
  @ApiPropertyOptional({ enum: BannerType })
  @IsOptional()
  @IsEnum(BannerType)
  type?: BannerType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  primaryLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  primaryLabel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  secondaryLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  secondaryLabel?: string;

  @ApiPropertyOptional({ enum: BannerStatus })
  @IsOptional()
  @IsEnum(BannerStatus)
  status?: BannerStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class BannerQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: BannerType })
  @IsOptional()
  @IsEnum(BannerType)
  type?: BannerType;

  @ApiPropertyOptional({ enum: BannerStatus })
  @IsOptional()
  @IsEnum(BannerStatus)
  status?: BannerStatus;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  limit?: number;

  @ApiPropertyOptional({ default: 'sortOrder' })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ default: 'asc' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}
