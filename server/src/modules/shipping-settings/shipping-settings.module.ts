import { Module } from '@nestjs/common';
import { ShippingSettingsService } from './shipping-settings.service';
import { ShippingSettingsController } from './shipping-settings.controller';

@Module({
  controllers: [ShippingSettingsController],
  providers: [ShippingSettingsService],
  exports: [ShippingSettingsService],
})
export class ShippingSettingsModule {}
