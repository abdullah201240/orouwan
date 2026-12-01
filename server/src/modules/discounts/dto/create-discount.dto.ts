import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { DiscountType } from '../../../../generated/prisma/client';

const toOptionalNumber = ({ value }: { value: unknown }) =>
  value === '' || value === null || value === undefined
    ? undefined
    : Number(value);

export class DiscountTierDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  min!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value!: number;
}

export class CreateDiscountDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  code?: string | null;

  @IsEnum(DiscountType)
  type!: DiscountType;

  @IsOptional()
  @Transform(toOptionalNumber)
  @IsNumber()
  @Min(0)
  value?: number | null;

  @IsOptional()
  @IsString()
  valueType?: string | null;

  @IsOptional()
  @Transform(toOptionalNumber)
  @IsInt()
  @Min(0)
  buyQuantity?: number | null;

  @IsOptional()
  @Transform(toOptionalNumber)
  @IsInt()
  @Min(0)
  getQuantity?: number | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DiscountTierDto)
  tiers?: DiscountTierDto[] | null;

  @IsOptional()
  @Transform(toOptionalNumber)
  @IsNumber()
  @Min(0)
  minSpend?: number | null;

  @IsOptional()
  @IsString()
  startDate?: string | null;

  @IsOptional()
  @IsString()
  endDate?: string | null;

  @IsOptional()
  @Transform(toOptionalNumber)
  @IsInt()
  @Min(0)
  usageLimit?: number | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFirstOrderOnly?: boolean;

  @IsOptional()
  @IsBoolean()
  applyToAll?: boolean;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map((v) => Number(v)) : value,
  )
  @IsInt({ each: true })
  productIds?: number[];

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map((v) => Number(v)) : value,
  )
  @IsInt({ each: true })
  categoryIds?: number[];
}
