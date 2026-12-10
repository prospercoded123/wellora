import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest } from './authenticated-request';
import { RateLimitGuard } from './rate-limit.guard';
import { RateLimitService } from './rate-limit.service';

describe('RateLimitGuard', () => {
  let guard: RateLimitGuard;
  let checkIp: ReturnType<typeof jest.fn<RateLimitService['checkIp']>>;

  beforeEach(() => {
    checkIp = jest
      .fn<RateLimitService['checkIp']>()
      .mockResolvedValue(undefined);
    guard = new RateLimitGuard({ checkIp });
  });

  it('applies the IP limit to API routes', async () => {
    const request = { path: '/v1/auth/profile', ip: '203.0.113.1' };

    await expect(
      guard.canActivate(createContext(request, { setHeader: jest.fn() })),
    ).resolves.toBe(true);
    expect(checkIp).toHaveBeenCalledWith('203.0.113.1');
  });

  it('does not apply the API limit to the health route', async () => {
    await expect(
      guard.canActivate(createContext({ path: '/health', ip: '203.0.113.1' })),
    ).resolves.toBe(true);
    expect(checkIp).not.toHaveBeenCalled();
  });
});

function createContext(
  request: Partial<AuthenticatedRequest>,
  response = { setHeader: jest.fn() },
): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as ExecutionContext;
}
