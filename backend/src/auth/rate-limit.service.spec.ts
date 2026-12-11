import {
  ServiceUnavailableException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import IORedis from 'ioredis';
import { RateLimitService } from './rate-limit.service';

jest.mock('ioredis');

describe('RateLimitService', () => {
  let service: RateLimitService;
  let mockEval: jest.Mock;
  let mockQuit: jest.Mock;
  const originalRedisUrl = process.env.REDIS_URL;

  beforeEach(() => {
    process.env.REDIS_URL = 'redis://localhost:6379';
    mockEval = jest.fn();
    mockQuit = jest.fn();
    (IORedis as unknown as jest.Mock).mockImplementation(
      () =>
        ({
          eval: mockEval,
          quit: mockQuit,
        }) as unknown as IORedis,
    );
    service = new RateLimitService();
  });

  afterEach(async () => {
    await service.onModuleDestroy();
    jest.restoreAllMocks();
    if (originalRedisUrl === undefined) {
      delete process.env.REDIS_URL;
    } else {
      process.env.REDIS_URL = originalRedisUrl;
    }
  });

  it('allows requests under the IP limit', async () => {
    mockEval.mockResolvedValue([1, 60_000] as [number, number]);

    await expect(service.checkIp('203.0.113.1')).resolves.toBeUndefined();
  });

  it('rejects requests over the configured IP limit', async () => {
    process.env.RATE_LIMIT_IP_MAX = '1';
    mockEval.mockResolvedValue([2, 30_000] as [number, number]);

    await expect(service.checkIp('203.0.113.1')).rejects.toBeInstanceOf(
      HttpException,
    );
    await expect(service.checkIp('203.0.113.1')).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });
    delete process.env.RATE_LIMIT_IP_MAX;
  });

  it('fails closed when Redis is not configured', async () => {
    delete process.env.REDIS_URL;
    service = new RateLimitService();

    await expect(service.checkIp('203.0.113.1')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('uses the Firebase UID for user-scoped limits', async () => {
    mockEval.mockResolvedValue([1, 60_000] as [number, number]);

    await service.checkUser('firebase-uid');

    expect((mockEval.mock.calls[0] as unknown[])[2]).toMatch(
      /^wellora:rate-limit:[a-f0-9]{64}$/,
    );
  });
});