import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsArray,
  ValidateNested,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsNumber,
  IsInt,
  Min,
  Max,
  MaxLength,
  MinLength,
  ArrayMinSize,
  ArrayMaxSize,
  Matches,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ShippingAddressDto {
  @ApiProperty({ description: 'Street address', maxLength: 300 })
  @IsString()
  @IsNotEmpty({ message: 'Street address is required' })
  @MinLength(10, { message: 'Address must be at least 10 characters' })
  @MaxLength(300, { message: 'Address cannot exceed 300 characters' })
  address!: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  apartment?: string;

  @ApiProperty({
    required: false,
    enum: [
      'dhaka',
      'sub-dhaka',
      'outside-dhaka',
      'subDhaka',
      'outsideDhaka',
      'international',
    ],
  })
  @IsString()
  @IsOptional()
  @IsEnum(
    [
      'dhaka',
      'sub-dhaka',
      'outside-dhaka',
      'subDhaka',
      'outsideDhaka',
      'international',
    ],
    {
      message:
        'shippingZone must be dhaka, sub-dhaka, outside-dhaka, subDhaka, outsideDhaka, or international',
    },
  )
  shippingZone?: string;
}

export class OrderItemDto {
  @ApiProperty()
  @IsInt({ message: 'variantId must be an integer' })
  @Min(1, { message: 'variantId must be a positive integer' })
  @Type(() => Number)
  variantId!: number;

  @ApiProperty({ minimum: 1, maximum: 99 })
  @IsInt({ message: 'quantity must be an integer' })
  @Min(1, { message: 'Quantity must be at least 1' })
  @Max(99, { message: 'Quantity cannot exceed 99' })
  @Type(() => Number)
  quantity!: number;

  @ApiProperty({ description: 'Size label (e.g. S, M, L, XL, Twin, Queen)' })
  @IsString()
  @IsNotEmpty({ message: 'Size is required' })
  @MaxLength(20, { message: 'Size cannot exceed 20 characters' })
  size!: string;
}

export class CreateOrderDto {
  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one item is required' })
  @ArrayMaxSize(50, { message: 'Order cannot contain more than 50 items' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @ApiProperty({ type: () => ShippingAddressDto })
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;

  @ApiProperty({ maxLength: 100 })
  @IsString()
  @IsNotEmpty({ message: 'Customer name is required' })
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  @MaxLength(100, { message: 'Name cannot exceed 100 characters' })
  customerName!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @ValidateIf((o) => o.customerEmail !== '')
  @IsEmail({}, { message: 'A valid email address is required' })
  @MaxLength(254)
  customerEmail?: string;

  @ApiProperty({ description: 'Phone number (local or international)' })
  @IsString()
  @IsNotEmpty({ message: 'Phone number is required' })
  @Matches(/^(?:\+?8801[3-9]\d{8}|01[3-9]\d{8}|\+?[1-9]\d{1,14})$/, {
    message:
      'Invalid phone number. Provide a valid local or international phone number.',
  })
  customerPhone!: string;

  @ApiProperty({ enum: ['cod', 'online'] })
  @IsEnum(['cod', 'online'], { message: 'paymentMethod must be cod or online' })
  paymentMethod!: 'cod' | 'online';

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'Notes cannot exceed 500 characters' })
  notes?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  couponCode?: string;

  /**
   * Idempotency key to prevent duplicate orders from retries/double-clicks.
   * Client generates a UUID; server rejects if key was already used.
   */
  @ApiProperty({
    required: false,
    description: 'UUID idempotency key to prevent duplicate orders',
  })
  @IsString()
  @IsOptional()
  @IsUUID('4', { message: 'idempotencyKey must be a valid UUID v4' })
  idempotencyKey?: string;
}
