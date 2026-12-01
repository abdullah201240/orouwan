import { IsNumber, IsBoolean, IsOptional, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UpdateShippingSettingsDto {
  @ApiPropertyOptional({ description: 'Free shipping threshold amount' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  freeShippingThreshold?: number;

  @ApiPropertyOptional({ description: 'Shipping rate for Dhaka' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  dhakaRate?: number;

  @ApiPropertyOptional({ description: 'Shipping rate for Sub Dhaka' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  subDhakaRate?: number;

  @ApiPropertyOptional({ description: 'Shipping rate for Outside Dhaka' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  outsideDhakaRate?: number;

  @ApiPropertyOptional({ description: 'Enable/disable free shipping' })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isFreeShippingEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable/disable shipping settings' })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Free shipping order count limit' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  freeShippingOrderLimit?: number;

  @ApiPropertyOptional({
    description: 'Enable/disable first order free shipping',
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isFirstOrderFreeShippingEnabled?: boolean;
}
