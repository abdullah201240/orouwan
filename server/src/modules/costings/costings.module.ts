import { Module } from '@nestjs/common';
import { CostingsService } from './costings.service';
import { CostingsController } from './costings.controller';

@Module({
  controllers: [CostingsController],
  providers: [CostingsService],
  exports: [CostingsService],
})
export class CostingsModule {}
