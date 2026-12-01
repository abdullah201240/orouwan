import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const maxConnections = parseInt(process.env.DB_POOL_MAX || '3', 10);

    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: maxConnections,
      // Allow connections to close when idle so Neon can auto-suspend
      idleTimeoutMillis: 10000,       // close idle connections after 10s
      connectionTimeoutMillis: 5000,  // fail fast if can't connect in 5s
    });

    pool.on('error', (err) => {
      this.logger.error('Unexpected database pool error', err.stack);
    });

    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    const instanceId = process.env.NODE_APP_INSTANCE ?? '0';
    const maxConnections = process.env.DB_POOL_MAX || '20';
    this.logger.log(
      `Database connected - Instance ${instanceId} (pool: ${maxConnections} connections)`,
    );
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database disconnected');
  }
}
