import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { UploadUtilityService } from './upload-utility.service';
import { CleanupService } from './cleanup.service';
import { RedisModule } from '../redis/redis.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [RedisModule, StorageModule],
  controllers: [ProductsController],
  providers: [ProductsService, UploadUtilityService, CleanupService],
  exports: [ProductsService, UploadUtilityService],
})
export class ProductsModule {}
