import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { AbandonedCartProcessor } from './abandoned-cart.processor';
import { RedisModule } from '../redis/redis.module';
import { DiscountsModule } from '../discounts/discounts.module';
import { EmailModule } from '../email/email.module';
import { getBullMQConnection } from '../../config/bullmq.config';

@Module({
  imports: [
    RedisModule,
    DiscountsModule,
    EmailModule,
    BullModule.registerQueue({
      name: 'abandoned-cart',
      connection: getBullMQConnection(),
    }),
  ],
  controllers: [CartController],
  providers: [CartService, AbandonedCartProcessor],
  exports: [CartService],
})
export class CartModule {}
