import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsArray,
  ValidateNested,
  IsOptional,
  IsInt,
  IsNumber,
  Min,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class EditOrderAddressDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  apartment?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  shippingZone?: string; // e.g. 'dhaka' | 'sub_dhaka' | 'outside_dhaka'
}

export class EditOrderItemDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  variantId!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  quantity!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  size!: string;
}

export class EditOrderDto {
  @ApiProperty({ type: [EditOrderItemDto], required: false })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => EditOrderItemDto)
  items?: EditOrderItemDto[];

  @ApiProperty({ type: () => EditOrderAddressDto, required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => EditOrderAddressDto)
  shippingAddress?: EditOrderAddressDto;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  customerName?: string;

  @ApiProperty({ required: false })
  @IsEmail()
  @IsOptional()
  customerEmail?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  customerPhone?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  couponCode?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  discount?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  shippingCost?: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  paymentMethod?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  paymentStatus?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  receivedAmount?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  productCost?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  marketingCost?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  actualShippingCost?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  otherCosts?: number;
}
