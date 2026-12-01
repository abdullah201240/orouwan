import { Controller, Get, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check API health status' })
  async check(@Req() req: { id?: string }) {
    const health = await this.healthService.check();

    return {
      status: health.status,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      requestId: req.id || 'N/A',
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks: {
        database: {
          status: health.checks.database.status,
          responseTime: health.checks.database.responseTime,
        },
        redis: {
          status: health.checks.redis.status,
          responseTime: health.checks.redis.responseTime,
        },
        memory: {
          status: health.checks.memory.status,
          usedMB: health.checks.memory.usedMB,
          totalMB: health.checks.memory.totalMB,
          percentage: health.checks.memory.percentage,
        },
      },
    };
  }
}
