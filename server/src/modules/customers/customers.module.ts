import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { BetterAuthGuard } from '../../common/guards/better-auth.guard';

@Module({
  controllers: [CustomersController],
  providers: [CustomersService, BetterAuthGuard],
  exports: [CustomersService],
})
export class CustomersModule {}
