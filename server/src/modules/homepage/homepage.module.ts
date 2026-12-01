import { Module } from '@nestjs/common';
import { HomepageService } from './homepage.service';
import { HomepageController } from './homepage.controller';
import { ProductsModule } from '../products/products.module';
import { CategoriesModule } from '../categories/categories.module';
import { BannersModule } from '../banners/banners.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [ProductsModule, CategoriesModule, BannersModule, RedisModule],
  controllers: [HomepageController],
  providers: [HomepageService],
})
export class HomepageModule {}
