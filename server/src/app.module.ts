import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './config/prisma.module';
import { envConfig } from './config/env.config';
import { RedisModule } from './modules/redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { DepartmentsModule } from './modules/departments/departments.module';
import { DesignationsModule } from './modules/designations/designations.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ColorsModule } from './modules/attributes/colors/colors.module';
import { SizeChartsModule } from './modules/attributes/size-charts/size-charts.module';
import { FabricsModule } from './modules/attributes/fabrics/fabrics.module';
import { ProductsModule } from './modules/products/products.module';
import { StorageModule } from './modules/storage/storage.module';
import { HealthModule } from './modules/health/health.module';
import { StockModule } from './modules/stock/stock.module';
import { LoggingService } from './modules/logging/logging.service';
import { HomepageModule } from './modules/homepage/homepage.module';
import { BannersModule } from './modules/banners/banners.module';
import { CartModule } from './modules/cart/cart.module';
import { BetterAuthModule } from './modules/better-auth/better-auth.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PopupModule } from './modules/popup/popup.module';
import { DiscountsModule } from './modules/discounts/discounts.module';
import { InvestmentsModule } from './modules/investments/investments.module';
import { CostingsModule } from './modules/costings/costings.module';
import { ShippingSettingsModule } from './modules/shipping-settings/shipping-settings.module';
import { EmailModule } from './modules/email/email.module';
import { FirstOrderCouponModule } from './modules/first-order-coupon/first-order-coupon.module';
import { TrashModule } from './modules/trash/trash.module';
import { ContactMessagesModule } from './modules/contact-messages/contact-messages.module';
import { CustomersModule } from './modules/customers/customers.module';
import { CacheInvalidationModule } from './modules/cache-invalidation/cache-invalidation.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [envConfig],
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 300 }]),
    ScheduleModule.forRoot(), // Required for cron jobs
    PrismaModule,
    RedisModule,
    AuthModule,
    EmployeesModule,
    DepartmentsModule,
    DesignationsModule,
    CategoriesModule,
    ColorsModule,
    SizeChartsModule,
    FabricsModule,
    ProductsModule,
    HealthModule,
    StorageModule,
    StockModule,
    HomepageModule,
    BannersModule,
    CartModule,
    BetterAuthModule,
    OrdersModule,
    PopupModule,
    DiscountsModule,
    InvestmentsModule,
    CostingsModule,
    ShippingSettingsModule,
    EmailModule,
    FirstOrderCouponModule,
    TrashModule,
    ContactMessagesModule,
    CustomersModule,
    CacheInvalidationModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    LoggingService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
