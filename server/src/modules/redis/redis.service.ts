import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private isShuttingDown = false;

  constructor(private config: ConfigService) {
    const redisUrl = config.get<string>('env.redisUrl');

    if (redisUrl) {
      this.client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 3,
        retryStrategy: (times) => {
          if (this.isShuttingDown) return null;
          const delay = Math.min(times * 500, 5000);
          this.logger.warn(
            `Redis reconnecting in ${delay}ms (attempt ${times})`,
          );
          return delay;
        },
        reconnectOnError: (err) => {
          this.logger.warn('Redis reconnecting on error:', err.message);
          return true;
        },
      });
      this.logger.log('Redis connected via URL');
    } else {
      const host = config.get<string>('env.redisHost') || 'localhost';
      const port = config.get<number>('env.redisPort') || 6379;
      const password = config.get<string>('env.redisPassword');

      this.client = new Redis({
        host,
        port,
        password,
        lazyConnect: true,
        maxRetriesPerRequest: 3,
        retryStrategy: (times) => {
          if (this.isShuttingDown) return null;
          const delay = Math.min(times * 500, 5000);
          this.logger.warn(
            `Redis reconnecting in ${delay}ms (attempt ${times})`,
          );
          return delay;
        },
        reconnectOnError: (err) => {
          this.logger.warn('Redis reconnecting on error:', err.message);
          return true;
        },
      });
      this.logger.log(`Redis connected to ${host}:${port}`);
    }

    this.client.on('error', (err) => {
      if (!this.isShuttingDown) {
        this.logger.error('Redis error:', err.message);
      }
    });

    this.client.on('connect', () => {
      this.logger.log('Redis connected');
    });

    this.client.on('ready', () => {
      this.logger.log('Redis ready');
    });

    this.client.on('close', () => {
      if (!this.isShuttingDown) {
        this.logger.warn('Redis connection closed');
      }
    });
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.client.setex(key, ttl, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async setIfNotExists(
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    const result = await this.client.set(key, value, 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  }

  async del(key: string): Promise<number> {
    return this.client.del(key);
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async incrWithExpiry(key: string, ttl: number): Promise<number> {
    const result = await this.client.incr(key);
    if (result === 1) {
      await this.client.expire(key, ttl);
    }
    return result;
  }

  async decr(key: string): Promise<number> {
    return this.client.decr(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  async expire(key: string, ttl: number): Promise<void> {
    await this.client.expire(key, ttl);
  }

  async ttl(key: string): Promise<number> {
    return this.client.ttl(key);
  }

  async keys(pattern: string): Promise<string[]> {
    return this.client.keys(pattern);
  }

  async scan(pattern: string, count: number = 100): Promise<string[]> {
    const keys: string[] = [];
    let cursor = '0';

    do {
      const [newCursor, batch] = await this.client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        count,
      );
      cursor = newCursor;
      keys.push(...batch);
    } while (cursor !== '0');

    return keys;
  }

  async delByPattern(pattern: string): Promise<number> {
    const keys = await this.scan(pattern);
    if (keys.length === 0) return 0;

    const BATCH_SIZE = 500;
    let deleted = 0;
    for (let i = 0; i < keys.length; i += BATCH_SIZE) {
      const chunk = keys.slice(i, i + BATCH_SIZE);
      deleted += await this.client.del(...chunk);
    }
    return deleted;
  }

  async hset(key: string, field: string, value: string): Promise<void> {
    await this.client.hset(key, field, value);
  }

  async hget(key: string, field: string): Promise<string | null> {
    return this.client.hget(key, field);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.client.hgetall(key);
  }

  async hdel(key: string, ...fields: string[]): Promise<number> {
    return this.client.hdel(key, ...fields);
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    return this.client.sadd(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    return this.client.smembers(key);
  }

  async sismember(key: string, member: string): Promise<boolean> {
    const result = await this.client.sismember(key, member);
    return result === 1;
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    return this.client.srem(key, ...members);
  }

  async zadd(key: string, score: number, member: string): Promise<number> {
    return this.client.zadd(key, score, member);
  }

  async zremrangebyscore(
    key: string,
    min: number,
    max: number,
  ): Promise<number> {
    return this.client.zremrangebyscore(key, min, max);
  }

  async isConnected(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch {
      return false;
    }
  }

  async onModuleDestroy() {
    this.isShuttingDown = true;
    await this.client.quit();
  }
}
