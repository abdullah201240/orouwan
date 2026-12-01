import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  IsArray,
  ValidateNested,
  IsOptional,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AddToCartItemDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  variantId!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  size?: string;
}

export class AddToCartDto {
  @ApiProperty({ type: [AddToCartItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddToCartItemDto)
  items!: AddToCartItemDto[];
}

export class UpdateCartItemDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  itemId!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  quantity!: number;
}

export class UpdateCartDto {
  @ApiProperty({ type: [UpdateCartItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateCartItemDto)
  items!: UpdateCartItemDto[];
}

export class CartItemResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  variantId!: number;

  @ApiProperty()
  productId!: number;

  @ApiProperty()
  categoryId!: number;

  @ApiProperty({ required: false })
  categoryName?: string;

  @ApiProperty()
  quantity!: number;

  @ApiProperty()
  productName!: string;

  @ApiProperty()
  variantName!: string;

  @ApiProperty()
  size!: string;

  @ApiProperty()
  price!: number;

  @ApiProperty()
  image!: string;

  @ApiProperty()
  slug!: string;

  @ApiProperty({ required: false })
  sku?: string;
}

export class CartResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  sessionId!: string;

  @ApiProperty({ type: [CartItemResponseDto] })
  items!: CartItemResponseDto[];

  @ApiProperty()
  totalItems!: number;

  @ApiProperty()
  totalPrice!: number;

  @ApiProperty({ required: false })
  discount?: number;

  @ApiProperty({ required: false })
  discountId?: number;

  @ApiProperty({ required: false, type: [Object] })
  appliedDiscounts?: Array<{
    discountId: number;
    name: string;
    amount: number;
    type: string; // 'percentage', 'fixed', or 'tiered'
    value?: number; // The discount value (percentage or amount)
    code?: string;
  }>;

  @ApiProperty({ required: false })
  isFirstOrderDiscountAvailable?: boolean;

  @ApiProperty()
  finalPrice!: number;
}
