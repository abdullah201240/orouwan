import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EmailService } from './email.service';
import { EmailController } from './email.controller';
import { EmailQueueProcessor } from './email-queue.processor';
import { EmailQueueController } from './email-queue.controller';
import { getBullMQConnection } from '../../config/bullmq.config';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'email-queue',
      connection: getBullMQConnection(),
      // Ensure proper job processing in PM2 cluster mode
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    }),
  ],
  controllers: [EmailController, EmailQueueController],
  providers: [EmailService, EmailQueueProcessor],
  exports: [EmailService, BullModule],
})
export class EmailModule {}
