import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { Mock } from 'jest-mock';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request } from 'express';
import { AuthController } from './auth.controller';
import { AuthService, type AuthSession } from './auth.service';
import { AccountDeletionService } from './account-deletion.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    createProfile: Mock<
      (
        authorizationHeader: string | undefined,
        input: Parameters<AuthService['createProfile']>[1],
      ) => Promise<AuthSession>
    >;
    getSession: Mock<
      (authorizationHeader?: string) => Promise<AuthSession | null>
    >;
  };
  let accountDeletionService: {
    requestDeletion: ReturnType<typeof jest.fn>;
  };

  beforeEach(async () => {
    authService = {
      createProfile:
        jest.fn<
          (
            authorizationHeader: string | undefined,
            input: Parameters<AuthService['createProfile']>[1],
          ) => Promise<AuthSession>
        >(),
      getSession:
        jest.fn<
          (authorizationHeader?: string) => Promise<AuthSession | null>
        >(),
    };
    accountDeletionService = {
      requestDeletion: jest
        .fn<() => Promise<{ requestId: string; status: string }>>()
        .mockResolvedValue({
          requestId: 'deletion-request-1',
          status: 'pending',
        }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        {
          provide: AccountDeletionService,
          useValue: accountDeletionService,
        },
      ],
    }).compile();

    controller = module.get(AuthController);
  });

  it('requires age confirmation before creating a Neon profile', async () => {
    await expect(
      controller.createProfile(
        { headers: { authorization: 'Bearer firebase-id-token' } } as Request,
        {
          name: 'Ada Lovelace',
          ageConfirmed: false,
          termsAcceptedAt: new Date().toISOString(),
          termsVersion: '2026-12-09',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(authService.createProfile).not.toHaveBeenCalled();
  });

  it('passes the Firebase ID token and accepted profile data to the service', async () => {
    const authorization = 'Bearer firebase-id-token';
    const termsAcceptedAt = new Date().toISOString();
    authService.createProfile.mockResolvedValue({
      user: {
        id: 'profile-1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        emailVerified: false,
        role: 'client',
        preferredLanguage: 'English',
      },
      session: {
        id: 'firebase-uid',
        expiresAt: new Date(),
      },
    });

    await controller.createProfile({ headers: { authorization } } as Request, {
      name: 'Ada Lovelace',
      preferredLanguage: 'English',
      ageConfirmed: true,
      termsAcceptedAt,
      termsVersion: '2026-12-09',
    });

    expect(authService.createProfile).toHaveBeenCalledWith(authorization, {
      name: 'Ada Lovelace',
      preferredLanguage: 'English',
      ageConfirmed: true,
      termsAcceptedAt,
      termsVersion: '2026-12-09',
    });
  });

  it('requires a verified Firebase session', async () => {
    authService.getSession.mockResolvedValue(null);

    await expect(
      controller.getSession({
        headers: { authorization: 'Bearer firebase-id-token' },
      } as Request),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('requires explicit confirmation before requesting account deletion', async () => {
    await expect(
      controller.deleteAccount(
        {
          id: 'profile-1',
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          emailVerified: true,
          role: 'client',
          preferredLanguage: 'English',
        },
        { confirm: false },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(accountDeletionService.requestDeletion).not.toHaveBeenCalled();
  });

  it('creates a deletion request after explicit confirmation', async () => {
    const user = {
      id: 'profile-1',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      emailVerified: true,
      role: 'client' as const,
      preferredLanguage: 'English',
    };

    await expect(
      controller.deleteAccount(user, { confirm: true }),
    ).resolves.toEqual({
      requestId: 'deletion-request-1',
      status: 'pending',
    });
    expect(accountDeletionService.requestDeletion).toHaveBeenCalledWith(user);
  });
});
