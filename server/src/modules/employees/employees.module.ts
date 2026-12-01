import { Module } from '@nestjs/common';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { StorageService } from '../storage/storage.service';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [EmailModule],
  controllers: [EmployeesController],
  providers: [EmployeesService, StorageService],
})
export class EmployeesModule {}
