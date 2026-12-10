import {
  Injectable,
  Logger,
  HttpException,
  HttpStatus,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import IORedis from 'ioredis';
import { createHash } from 'node:crypto';

const INCREMENT_RATE_LIMIT_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
return { count, redis.call('PTTL', KEYS[1]) }
`;

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_IP_LIMIT = 120;
const DEFAULT_USER_LIMIT = 60;

@Injectable()
export class RateLimitService implements OnModuleDestroy {
  private readonly logger = new Logger(RateLimitService.name);
  private connection?: IORedis;

  async checkIp(ip: string): Promise<void> {
    await this.check(`ip:${ip}`, 'RATE_LIMIT_IP_MAX', DEFAULT_IP_LIMIT);
  }

  async checkUser(firebaseUid: string): Promise<void> {
    await this.check(
      `user:${firebaseUid}`,
      'RATE_LIMIT_USER_MAX',
      DEFAULT_USER_LIMIT,
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.quit();
    }
  }

  private async check(
    subject: string,
    limitVariable: string,
    defaultLimit: number,
  ): Promise<void> {
    const windowMs = readPositiveInteger(
      'RATE_LIMIT_WINDOW_MS',
      DEFAULT_WINDOW_MS,
    );
    const limit = readPositiveInteger(limitVariable, defaultLimit);
    const key = `wellora:rate-limit:${createHash('sha256')
      .update(subject)
      .digest('hex')}`;

    try {
      const result = await this.getConnection().eval(
        INCREMENT_RATE_LIMIT_SCRIPT,
        1,
        key,
        windowMs,
      );
      if (!Array.isArray(result) || result.length !== 2) {
        throw new Error('Redis returned an invalid rate-limit result');
      }

      const count = Number(result[0]);
      const ttlMs = Number(result[1]);
      if (!Number.isFinite(count) || !Number.isFinite(ttlMs)) {
        throw new Error('Redis returned an invalid rate-limit count');
      }

      if (count > limit) {
        throw new HttpException(
          {
            error: {
              code: 'RATE_LIMIT_EXCEEDED',
              message: 'Too many requests. Try again shortly.',
            },
            retryAfterSeconds: Math.max(1, Math.ceil(ttlMs / 1000)),
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } catch (error) {
      if (
        error instanceof HttpException &&
        error.getStatus() === HttpStatus.TOO_MANY_REQUESTS
      ) {
        throw error;
      }

      this.logger.error(
        `Rate limiting unavailable (${error instanceof Error ? error.name : 'UnknownError'})`,
      );
      throw new ServiceUnavailableException({
        error: {
          code: 'RATE_LIMITING_UNAVAILABLE',
          message: 'This request cannot be processed right now',
        },
      });
    }
  }

  private getConnection(): IORedis {
    if (this.connection) {
      return this.connection;
    }

    const redisUrl = process.env.REDIS_URL?.trim();
    if (!redisUrl) {
      throw new ServiceUnavailableException({
        error: {
          code: 'RATE_LIMITING_UNAVAILABLE',
          message: 'This request cannot be processed right now',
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

function readPositiveInteger(name: string, defaultValue: number): number {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) {
    return defaultValue;
  }

  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}
