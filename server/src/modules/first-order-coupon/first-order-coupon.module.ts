import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { FirstOrderCouponService } from './first-order-coupon.service';
import { FirstOrderCouponController } from './first-order-coupon.controller';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { getBullMQConnection } from '../../config/bullmq.config';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'email-queue',
      connection: getBullMQConnection(),
    }),
  ],
  controllers: [FirstOrderCouponController],
  providers: [FirstOrderCouponService, PrismaService, RedisService],
  exports: [FirstOrderCouponService],
})
export class FirstOrderCouponModule {}
