import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import {
  closeSharedPgPool,
  getSharedPgPool,
  getSharedPgPoolMax,
} from './pg-pool';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const adapter = new PrismaPg(getSharedPgPool());
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    const instanceId = process.env.NODE_APP_INSTANCE ?? '0';
    const maxConnections = getSharedPgPoolMax();
    this.logger.log(
      `Database connected - Instance ${instanceId} (pool: ${maxConnections} connections)`,
    );
  }

  async onModuleDestroy() {
    await this.$disconnect();
    await closeSharedPgPool();
    this.logger.log('Database disconnected');
  }
}
