import { describe, expect, it } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { expectCrossAccountDenied } from '../../test/cross-account/expect-cross-account-denied';
import type { AuthSession } from './auth.service';
import { OwnershipService } from './ownership.service';

describe('OwnershipService', () => {
  const service = new OwnershipService();
  const userA = createUser('user-a');
  const userB = createUser('user-b');
  const userC = createUser('user-c');

  it('allows the resource owner', () => {
    expect(() => service.assertOwner(userA, userA.id)).not.toThrow();
  });

  it('denies a different account from accessing an owned resource', async () => {
    await expectCrossAccountDenied(() => service.assertOwner(userA, userB.id));
  });

  it('allows a conversation participant', () => {
    expect(() =>
      service.assertParticipant(userA, [userA.id, userB.id]),
    ).not.toThrow();
  });

  it('denies an account that is not a participant', () => {
    expect(() =>
      service.assertParticipant(userC, [userA.id, userB.id]),
    ).toThrow(ForbiddenException);
  });
});

function createUser(id: string): AuthSession['user'] {
  return {
    id,
    name: 'Test User',
    email: `${id}@example.com`,
    emailVerified: true,
    role: 'client',
    preferredLanguage: 'English',
  };
}
