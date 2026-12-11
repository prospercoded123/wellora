import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import { FirebaseAdminService } from './firebase-admin.service';
import { AuthService } from './auth.service';
import { RateLimitService } from './rate-limit.service';

describe('AuthService', () => {
  let service: AuthService;
  let db: { select: jest.Mock };
  let firebaseAdmin: {
    verifyIdToken: jest.Mock;
  };
  let rateLimitService: { checkUser: jest.Mock };

  beforeEach(async () => {
    db = { select: jest.fn() };
    firebaseAdmin = {
      verifyIdToken: jest
        .fn<() => Promise<DecodedIdToken>>()
        .mockResolvedValue({
          uid: 'firebase-user-1',
          email: 'ada@example.com',
          email_verified: false,
          exp: Math.floor(Date.now() / 1000) + 3600,
        } as DecodedIdToken),
    };
    rateLimitService = {
      checkUser: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: DRIZZLE_DATABASE, useValue: db },
        { provide: FirebaseAdminService, useValue: firebaseAdmin },
        { provide: RateLimitService, useValue: rateLimitService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it('does not provision a Neon profile before Firebase email verification', async () => {
    await expect(
      service.createProfile('Bearer firebase-id-token', {
        name: 'Ada Lovelace',
        ageConfirmed: true,
        termsAcceptedAt: new Date().toISOString(),
        termsVersion: '2026-12-09',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(db.select).not.toHaveBeenCalled();
  });

  it('does not create a session for an unverified Firebase email', async () => {
    await expect(
      service.getSession('Bearer firebase-id-token'),
    ).resolves.toBeNull();

    expect(rateLimitService.checkUser).toHaveBeenCalledWith('firebase-user-1');
    expect(db.select).not.toHaveBeenCalled();
  });

  it('refuses sessions after account deletion has been requested', async () => {
    firebaseAdmin.verifyIdToken = jest
      .fn<() => Promise<DecodedIdToken>>()
      .mockResolvedValue({
        uid: 'firebase-user-1',
        email: 'ada@example.com',
        email_verified: true,
        exp: Math.floor(Date.now() / 1000) + 3600,
      } as DecodedIdToken);
    const limit = jest
      .fn<
        () => Promise<
          Array<{
            id: string;
            firebaseUid: string;
            email: string;
            emailVerified: boolean;
            status: 'deletion_pending' | 'active';
          }>
        >
      >()
      .mockResolvedValue([
        {
          id: 'profile-1',
          firebaseUid: 'firebase-user-1',
          email: 'ada@example.com',
          emailVerified: true,
          status: 'deletion_pending',
        },
      ]);
    db.select.mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({ limit }),
      }),
    });

    await expect(
      service.getSession('Bearer firebase-id-token'),
    ).resolves.toBeNull();
    expect(db.select).toHaveBeenCalledTimes(1);
  });
});
