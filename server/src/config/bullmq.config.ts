import { BullRootModuleOptions } from '@nestjs/bullmq';

/**
 * Shared Redis connection configuration for BullMQ queues
 * Uses REDIS_URL if available, otherwise falls back to host/port/password
 */
export function getBullMQConnection(): BullRootModuleOptions['connection'] {
  const redisUrl = process.env.REDIS_URL;

  if (redisUrl) {
    return {
      url: redisUrl,
    };
  }

  return {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
  };
}
