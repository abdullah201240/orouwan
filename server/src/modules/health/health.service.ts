import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';

export interface HealthCheckResult {
  status: 'ok' | 'degraded' | 'error';
  checks: {
    database: HealthStatus;
    redis: HealthStatus;
    memory: MemoryStatus;
  };
}

export interface HealthStatus {
  status: 'ok' | 'error';
  responseTime?: number;
  message?: string;
}

export interface MemoryStatus {
  status: 'ok' | 'warning' | 'critical';
  usedMB: number;
  totalMB: number;
  percentage: number;
}

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async check(): Promise<HealthCheckResult> {
    const database = await this.checkDatabase();
    const redis = await this.checkRedis();
    const memory = this.checkMemory();

    const hasError = database.status === 'error' || redis.status === 'error';
    const hasWarning =
      memory.status === 'warning' || memory.status === 'critical';

    return {
      status: hasError ? 'error' : hasWarning ? 'degraded' : 'ok',
      checks: {
        database,
        redis,
        memory,
      },
    };
  }

  private async checkDatabase(): Promise<HealthStatus> {
    const startTime = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const responseTime = Date.now() - startTime;

      return {
        status: 'ok',
        responseTime,
        message: 'Database connection healthy',
      };
    } catch (error) {
      return {
        status: 'error',
        message: `Database connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  private async checkRedis(): Promise<HealthStatus> {
    const startTime = Date.now();
    try {
      const isConnected = await this.redis.isConnected();
      const responseTime = Date.now() - startTime;

      if (!isConnected) {
        return {
          status: 'error',
          message: 'Redis connection failed',
        };
      }

      return {
        status: 'ok',
        responseTime,
        message: 'Redis connection healthy',
      };
    } catch (error) {
      return {
        status: 'error',
        message: `Redis connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  private checkMemory(): MemoryStatus {
    const used = process.memoryUsage().heapUsed;
    const total = process.memoryUsage().rss;
    const percentage = (used / total) * 100;

    let status: 'ok' | 'warning' | 'critical';
    if (percentage > 90) {
      status = 'critical';
    } else if (percentage > 75) {
      status = 'warning';
    } else {
      status = 'ok';
    }

    return {
      status,
      usedMB: Math.round(used / 1024 / 1024),
      totalMB: Math.round(total / 1024 / 1024),
      percentage: Math.round(percentage * 100) / 100,
    };
  }
}
