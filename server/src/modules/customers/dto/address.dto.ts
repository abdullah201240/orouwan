import {
  IsString,
  IsBoolean,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAddressDto {
  @ApiPropertyOptional({
    example: 'Home',
    enum: ['Home', 'Office', 'Billing', 'Other'],
  })
  @IsString()
  @IsOptional()
  @IsIn(['Home', 'Office', 'Billing', 'Other'])
  label?: string;

  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: '+8801700000000' })
  @IsString()
  @MinLength(6)
  @MaxLength(20)
  phone!: string;

  @ApiProperty({ example: 'House 12, Road 5, Dhanmondi' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  address!: string;

  @ApiPropertyOptional({ example: 'Flat 3B' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  apartment?: string;

  @ApiPropertyOptional({ example: 'Dhaka' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({
    example: 'dhaka',
    enum: ['dhaka', 'subDhaka', 'outsideDhaka'],
  })
  @IsString()
  @IsOptional()
  @IsIn(['dhaka', 'subDhaka', 'outsideDhaka'])
  shippingZone?: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

export class UpdateAddressDto extends CreateAddressDto {}
