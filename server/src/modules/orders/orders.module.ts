import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { RedisModule } from '../redis/redis.module';
import { DiscountsModule } from '../discounts/discounts.module';
import { ShippingSettingsModule } from '../shipping-settings/shipping-settings.module';
import { EmailModule } from '../email/email.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FacebookCapiModule } from '../facebook-capi/facebook-capi.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    AuthModule,
    RedisModule,
    DiscountsModule,
    ShippingSettingsModule,
    EmailModule,
    NotificationsModule,
    FacebookCapiModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
