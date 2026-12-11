import { describe, expect, it, jest } from '@jest/globals';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import { AccountDeletionService } from './account-deletion.service';
import { FirebaseAdminService } from './firebase-admin.service';

describe('AccountDeletionService', () => {
  const client = {
    id: 'client-1',
    name: 'Test Client',
    email: 'client@example.test',
    emailVerified: true,
    role: 'client' as const,
    preferredLanguage: 'English',
  };

  it('allows only client accounts to request deletion', async () => {
    const transaction = jest.fn();
    const module = await Test.createTestingModule({
      providers: [
        AccountDeletionService,
        { provide: DRIZZLE_DATABASE, useValue: { transaction } },
        { provide: FirebaseAdminService, useValue: { deleteUser: jest.fn() } },
      ],
    }).compile();

    const service = module.get(AccountDeletionService);

    await expect(
      service.requestDeletion({
        id: 'practitioner-1',
        name: 'Test Practitioner',
        email: 'practitioner@example.test',
        emailVerified: true,
        role: 'practitioner',
        preferredLanguage: 'English',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(transaction).not.toHaveBeenCalled();
    await module.close();
  });

  it('refuses deletion while a booking or schedule blocker exists', async () => {
    const tx = createDeletionTransaction(
      {
        id: 'client-1',
        firebaseUid: 'firebase-client-1',
        status: 'active',
      },
      true,
    );
    const module = await createModule(tx);
    const service = module.get(AccountDeletionService);

    await expect(service.requestDeletion(client)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.insert).not.toHaveBeenCalled();
    await module.close();
  });

  it('records a durable deletion request and locks profile access', async () => {
    const insertValues = jest
      .fn<(input: unknown) => Promise<void>>()
      .mockResolvedValue(undefined);
    const updateWhere = jest
      .fn<() => Promise<void>>()
      .mockResolvedValue(undefined);
    const tx = createDeletionTransaction(
      {
        id: 'client-1',
        firebaseUid: 'firebase-client-1',
        status: 'active',
      },
      false,
      insertValues,
      updateWhere,
    );
    const module = await createModule(tx);
    const service = module.get(AccountDeletionService);

    const result = await service.requestDeletion(client);

    expect(result.status).toBe('pending');
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        id: result.requestId,
        userId: 'client-1',
        firebaseUid: 'firebase-client-1',
      }),
    );
    expect(updateWhere).toHaveBeenCalled();
    await module.close();
  });
});

async function createModule(
  transaction: ReturnType<typeof createDeletionTransaction>,
) {
  return Test.createTestingModule({
    providers: [
      AccountDeletionService,
      {
        provide: DRIZZLE_DATABASE,
        useValue: {
          transaction: (callback: (tx: unknown) => unknown) =>
            callback(transaction),
        },
      },
      { provide: FirebaseAdminService, useValue: { deleteUser: jest.fn() } },
    ],
  }).compile();
}

function createDeletionTransaction(
  profile: {
    id: string;
    firebaseUid: string;
    status: 'active' | 'deletion_pending' | 'suspended';
  },
  hasBlocker: boolean,
  insertValues = jest
    .fn<(input: unknown) => Promise<void>>()
    .mockResolvedValue(undefined),
  updateWhere = jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
) {
  const profileLimit = jest
    .fn<() => Promise<(typeof profile)[]>>()
    .mockResolvedValue([profile]);
  const blockerLimit = jest
    .fn<() => Promise<{ id: string }[]>>()
    .mockResolvedValue(hasBlocker ? [{ id: 'booking-blocker-1' }] : []);
  const profileQuery = {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        for: jest.fn().mockReturnValue({ limit: profileLimit }),
      }),
    }),
  };
  const blockerQuery = {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({ limit: blockerLimit }),
    }),
  };

  return {
    select: jest
      .fn()
      .mockReturnValueOnce(profileQuery)
      .mockReturnValueOnce(blockerQuery),
    insert: jest.fn().mockReturnValue({ values: insertValues }),
    update: jest.fn().mockReturnValue({
      set: jest.fn().mockReturnValue({ where: updateWhere }),
    }),
  };
}
