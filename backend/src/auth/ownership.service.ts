import { ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthSession } from './auth.service';

type AuthenticatedUser = AuthSession['user'];

@Injectable()
export class OwnershipService {
  assertOwner(requester: AuthenticatedUser, ownerId: string): void {
    this.assertParticipant(requester, [ownerId]);
  }

  assertParticipant(
    requester: AuthenticatedUser,
    participantIds: readonly string[],
  ): void {
    if (!participantIds.includes(requester.id)) {
      throw new ForbiddenException({
        error: {
          code: 'FORBIDDEN',
          message: 'This account does not have permission',
        },
      });
    }
  }
}
