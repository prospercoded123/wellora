import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AuthSession } from '../auth/auth.service';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { auditLog } from './audit.schema';

export interface AuditEventInput {
  actor: AuthSession['user'] | null;
  action: string;
  resourceType: string;
  resourceId?: string;
  requestId?: string;
}

export interface AuditLogFilter {
  actorUserId?: string;
  action?: string;
  resourceType?: string;
  limit: number;
  offset: number;
}

@Injectable()
export class AuditService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
  ) {}

  async recordAdminAction(
    actor: AuthSession['user'],
    action: string,
    resourceType: string,
    resourceId?: string,
    requestId?: string,
  ): Promise<void> {
    if (actor.role !== 'admin') {
      throw new ForbiddenException({
        error: {
          code: 'FORBIDDEN',
          message: 'This account does not have permission',
        },
      });
    }

    await this.insert({
      actor,
      action,
      resourceType,
      resourceId,
      requestId,
    });
  }

  async recordSensitiveRead(
    actor: AuthSession['user'],
    resourceType: string,
    resourceId?: string,
    requestId?: string,
  ): Promise<void> {
    await this.insert({
      actor,
      action: 'sensitive_read',
      resourceType,
      resourceId,
      requestId,
    });
  }

  async list(filter: AuditLogFilter) {
    const conditions: SQL[] = [];
    if (filter.actorUserId) {
      conditions.push(eq(auditLog.actorUserId, filter.actorUserId));
    }
    if (filter.action) {
      conditions.push(eq(auditLog.action, filter.action));
    }
    if (filter.resourceType) {
      conditions.push(eq(auditLog.resourceType, filter.resourceType));
    }

    return this.db
      .select()
      .from(auditLog)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(auditLog.createdAt))
      .limit(filter.limit)
      .offset(filter.offset);
  }

  private async insert(event: AuditEventInput): Promise<void> {
    await this.db.insert(auditLog).values({
      id: randomUUID(),
      actorUserId: event.actor?.id ?? null,
      actorRole: event.actor?.role ?? 'system',
      action: event.action,
      resourceType: event.resourceType,
      resourceId: event.resourceId ?? null,
      requestId: event.requestId ?? null,
    });
  }
}
