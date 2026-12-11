import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { AuthenticatedRequest } from './authenticated-request';
import { AuthService, type AuthRole, type AuthSession } from './auth.service';
import { AUTHENTICATED_KEY } from './decorators/authenticated.decorator';
import { ROLES_KEY } from './roles.decorator';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let authService: Pick<AuthService, 'getSession'>;
  let reflector: Reflector;

  beforeEach(async () => {
    authService = {
      getSession: jest.fn<AuthService['getSession']>(),
    };
    reflector = new Reflector();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesGuard,
        { provide: AuthService, useValue: authService },
        { provide: Reflector, useValue: reflector },
      ],
    }).compile();

    guard = module.get(RolesGuard);
  });

  it('allows routes without role metadata without requiring authentication', async () => {
    const { context } = createExecutionContext();

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(authService.getSession).not.toHaveBeenCalled();
  });

  it('requires an authenticated session for routes with role metadata', async () => {
    const { context } = createExecutionContext({ roles: ['admin'] });
    jest.mocked(authService.getSession).mockResolvedValue(null);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(authService.getSession).toHaveBeenCalledWith(
      'Bearer firebase-id-token',
    );
  });

  it('rejects sessions without an allowed role', async () => {
    const { context } = createExecutionContext({ roles: ['admin'] });
    jest
      .mocked(authService.getSession)
      .mockResolvedValue(createSession('client'));

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      status: 403,
    });
  });

  it('allows sessions with an allowed role', async () => {
    const { context, request } = createExecutionContext({ roles: ['admin'] });
    const session = createSession('admin');
    jest.mocked(authService.getSession).mockResolvedValue(session);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.welloraUser).toEqual(session.user);
  });

  it('requires authentication for routes marked authenticated without a role restriction', async () => {
    const { context } = createExecutionContext({ authenticated: true });
    jest.mocked(authService.getSession).mockResolvedValue(null);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

function createExecutionContext(
  options: {
    roles?: AuthRole[];
    authenticated?: boolean;
  } = {},
): {
  context: ExecutionContext;
  request: AuthenticatedRequest;
} {
  const handler = () => undefined;
  if (options.roles) {
    Reflect.defineMetadata(ROLES_KEY, options.roles, handler);
  }
  if (options.authenticated) {
    Reflect.defineMetadata(AUTHENTICATED_KEY, true, handler);
  }

  const request = {
    headers: { authorization: 'Bearer firebase-id-token' },
  } as AuthenticatedRequest;

  const context = {
    getHandler: () => handler,
    getClass: () => class TestController {},
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => ({
      getData: () => ({}),
      getContext: () => ({}),
    }),
    switchToWs: () => ({
      getClient: () => ({}),
      getData: () => ({}),
      getContext: () => ({}),
    }),
    getType: () => 'http',
  } as unknown as ExecutionContext;

  return { context, request };
}

function createSession(role: AuthRole): AuthSession {
  return {
    user: {
      id: 'user-1',
      name: 'Test User',
      email: 'user@example.com',
      emailVerified: true,
      role,
      preferredLanguage: 'English',
    },
    session: {
      id: 'firebase-uid',
      expiresAt: new Date(),
    },
  };
}
