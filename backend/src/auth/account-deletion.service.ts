import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import {
  accountDeletionBlocker,
  accountDeletionRequest,
  user,
} from './auth.schema';
import type { AuthSession } from './auth.service';
import { FirebaseAdminService } from './firebase-admin.service';

export const ACCOUNT_DELETION_SCOPE = {
  deleted: [
    'firebaseIdentity',
    'accountDetails',
    'sessions',
    'authenticationTokens',
    'inAppNotifications',
  ],
  retained: ['auditLogEntriesUpToTwoYears'],
  blockedBy: ['upcomingBookings', 'activeSchedules'],
} as const;

@Injectable()
export class AccountDeletionService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly firebaseAdmin: FirebaseAdminService,
  ) {}

  async requestDeletion(actor: AuthSession['user']): Promise<{
    requestId: string;
    status: 'pending';
  }> {
    if (actor.role !== 'client') {
      throw new ForbiddenException({
        error: {
          code: 'ACCOUNT_DELETION_UNAVAILABLE',
          message: 'This account cannot be deleted through this flow',
        },
      });
    }

    return this.db.transaction(async (tx) => {
      const [profile] = await tx
        .select()
        .from(user)
        .where(eq(user.id, actor.id))
        .for('update')
        .limit(1);

      if (!profile) {
        throw new NotFoundException();
      }
      if (profile.status === 'deletion_pending') {
        throw new ConflictException({
          error: {
            code: 'ACCOUNT_DELETION_IN_PROGRESS',
            message: 'Account deletion is already in progress',
          },
        });
      }
      if (profile.status !== 'active') {
        throw new ConflictException({
          error: {
            code: 'ACCOUNT_UNAVAILABLE',
            message: 'This account cannot be deleted through this flow',
          },
        });
      }
      if (!profile.firebaseUid) {
        throw new ConflictException({
          error: {
            code: 'FIREBASE_IDENTITY_MISSING',
            message: 'This account cannot be deleted automatically',
          },
        });
      }

      const [blocker] = await tx
        .select({ id: accountDeletionBlocker.id })
        .from(accountDeletionBlocker)
        .where(eq(accountDeletionBlocker.userId, actor.id))
        .limit(1);
      if (blocker) {
        throw new ConflictException({
          error: {
            code: 'ACTIVE_BOOKINGS_OR_SCHEDULES',
            message: 'Cancel upcoming bookings and end active schedules first',
          },
        });
      }

      const requestId = randomUUID();
      const requestedAt = new Date();
      await tx.insert(accountDeletionRequest).values({
        id: requestId,
        userId: profile.id,
        firebaseUid: profile.firebaseUid,
        requestedAt,
      });
      await tx
        .update(user)
        .set({ status: 'deletion_pending' })
        .where(eq(user.id, profile.id));

      return { requestId, status: 'pending' };
    });
  }

  async registerBlocker(
    userId: string,
    resourceType: 'booking' | 'schedule',
    resourceId: string,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [profile] = await tx
        .select({ status: user.status })
        .from(user)
        .where(eq(user.id, userId))
        .for('update')
        .limit(1);
      if (!profile || profile.status !== 'active') {
        throw new ConflictException({
          error: {
            code: 'ACCOUNT_DELETION_IN_PROGRESS',
            message: 'This account cannot create a new booking or schedule',
          },
        });
      }

      await tx
        .insert(accountDeletionBlocker)
        .values({
          id: randomUUID(),
          userId,
          resourceType,
          resourceId,
        })
        .onConflictDoNothing();
    });
  }

  async clearBlocker(
    userId: string,
    resourceType: 'booking' | 'schedule',
    resourceId: string,
  ): Promise<void> {
    await this.db
      .delete(accountDeletionBlocker)
      .where(
        and(
          eq(accountDeletionBlocker.userId, userId),
          eq(accountDeletionBlocker.resourceType, resourceType),
          eq(accountDeletionBlocker.resourceId, resourceId),
        ),
      );
  }

  async processNext(): Promise<boolean> {
    const request = await this.claimNextRequest();
    if (!request) {
      return false;
    }

    try {
      const [blocker] = await this.db
        .select({ id: accountDeletionBlocker.id })
        .from(accountDeletionBlocker)
        .where(eq(accountDeletionBlocker.userId, request.userId))
        .limit(1);
      if (blocker) {
        await this.markBlocked(request.id, request.userId);
        return true;
      }

      await this.firebaseAdmin.deleteUser(request.firebaseUid);
      await this.db.transaction(async (tx) => {
        await tx.delete(user).where(eq(user.id, request.userId));
        await tx
          .update(accountDeletionRequest)
          .set({
            status: 'completed',
            userId: null,
            firebaseUid: null,
            lockedUntil: null,
            processedAt: new Date(),
          })
          .where(eq(accountDeletionRequest.id, request.id));
      });
    } catch (error) {
      await this.retryRequest(request.id, request.attempts);
      throw error;
    }

    return true;
  }

  private async claimNextRequest() {
    const now = new Date();
    return this.db.transaction(async (tx) => {
      const [request] = await tx
        .select()
        .from(accountDeletionRequest)
        .where(
          and(
            sql`${accountDeletionRequest.userId} IS NOT NULL`,
            sql`${accountDeletionRequest.firebaseUid} IS NOT NULL`,
            sql`${accountDeletionRequest.nextAttemptAt} <= ${now}`,
            sql`(
              ${accountDeletionRequest.status} = 'pending'
              OR (
                ${accountDeletionRequest.status} = 'processing'
                AND ${accountDeletionRequest.lockedUntil} <= ${now}
              )
            )`,
          ),
        )
        .orderBy(accountDeletionRequest.requestedAt)
        .for('update', { skipLocked: true })
        .limit(1);

      const userId = request?.userId;
      const firebaseUid = request?.firebaseUid;
      if (!request || !userId || !firebaseUid) {
        return undefined;
      }

      await tx
        .update(accountDeletionRequest)
        .set({
          status: 'processing',
          attempts: sql`${accountDeletionRequest.attempts} + 1`,
          lockedUntil: new Date(now.getTime() + 5 * 60_000),
        })
        .where(eq(accountDeletionRequest.id, request.id));

      return {
        ...request,
        userId,
        firebaseUid,
        attempts: request.attempts + 1,
      };
    });
  }

  private async markBlocked(requestId: string, userId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(user)
        .set({ status: 'active' })
        .where(eq(user.id, userId));
      await tx
        .update(accountDeletionRequest)
        .set({
          status: 'blocked',
          userId: null,
          firebaseUid: null,
          lockedUntil: null,
          processedAt: new Date(),
        })
        .where(eq(accountDeletionRequest.id, requestId));
    });
  }

  private async retryRequest(
    requestId: string,
    attempts: number,
  ): Promise<void> {
    const retryDelayMs = Math.min(60 * 60_000, 30_000 * 2 ** attempts);
    await this.db
      .update(accountDeletionRequest)
      .set({
        status: 'pending',
        lockedUntil: null,
        nextAttemptAt: new Date(Date.now() + retryDelayMs),
      })
      .where(eq(accountDeletionRequest.id, requestId));
  }
}
