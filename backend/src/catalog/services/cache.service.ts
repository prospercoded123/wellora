import {
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import IORedis from 'ioredis';

const DEFAULT_TTL_SECONDS = 60;

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private connection?: IORedis;

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.quit();
    }
  }

  async get<T>(key: string): Promise<T | null> {
    const conn = this.getConnection();
    const value = await conn.get(key);
    if (!value) {
      return null;
    }
    try {
      return JSON.parse(value) as T;
    } catch {
      this.logger.warn(`Cache key ${key} contains invalid JSON`);
      return null;
    }
  }

  async set(
    key: string,
    value: unknown,
    ttlSeconds = DEFAULT_TTL_SECONDS,
  ): Promise<void> {
    const conn = this.getConnection();
    await conn.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }

  async del(key: string): Promise<void> {
    const conn = this.getConnection();
    await conn.del(key);
  }

  async delPattern(pattern: string): Promise<void> {
    const conn = this.getConnection();
    let cursor = '0';
    do {
      const [newCursor, keys] = await conn.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = newCursor;
      if (keys.length > 0) {
        await conn.del(...keys);
      }
    } while (cursor !== '0');
  }

  private getConnection(): IORedis {
    if (this.connection) {
      return this.connection;
    }

    const redisUrl = process.env.REDIS_URL?.trim();
    if (!redisUrl) {
      throw new ServiceUnavailableException({
        error: {
          code: 'CACHE_UNAVAILABLE',
          message: 'Cache service is not available',
        },
      });
    }

    this.connection = new IORedis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 2_000,
      lazyConnect: true,
    });
    return this.connection;
  }
}
