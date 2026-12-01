import { ApiProperty } from '@nestjs/swagger';

export class ShippingSettingsResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty({ description: 'Free shipping threshold amount' })
  freeShippingThreshold!: number;

  @ApiProperty({ description: 'Shipping rate for Dhaka' })
  dhakaRate!: number;

  @ApiProperty({ description: 'Shipping rate for Sub Dhaka' })
  subDhakaRate!: number;

  @ApiProperty({ description: 'Shipping rate for Outside Dhaka' })
  outsideDhakaRate!: number;

  @ApiProperty({ description: 'Is free shipping enabled' })
  isFreeShippingEnabled!: boolean;

  @ApiProperty({ description: 'Is shipping settings active' })
  isActive!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ description: 'Free shipping order count limit' })
  freeShippingOrderLimit!: number | null;

  @ApiProperty({ description: 'Is first order free shipping enabled' })
  isFirstOrderFreeShippingEnabled!: boolean;

  @ApiProperty({ description: 'Current total non-cancelled order count' })
  currentOrderCount!: number;

  @ApiProperty({ description: 'Is eligible for first order free shipping' })
  isEligibleForFirstOrderFreeShipping!: boolean;
}
