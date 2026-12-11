import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  let service: AuditService;
  let insertValues: jest.Mock;

  beforeEach(async () => {
    insertValues = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const db = {
      insert: jest.fn().mockReturnValue({ values: insertValues }),
      select: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [AuditService, { provide: DRIZZLE_DATABASE, useValue: db }],
    }).compile();

    service = module.get(AuditService);
  });

  it('records an admin action without free-form metadata', async () => {
    const actor = createActor('admin');

    await service.recordAdminAction(
      actor,
      'practitioner.approve',
      'practitioner',
      'practitioner-1',
      'request-1',
    );

    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: actor.id,
        actorRole: 'admin',
        action: 'practitioner.approve',
        resourceType: 'practitioner',
        resourceId: 'practitioner-1',
        requestId: 'request-1',
      }),
    );
    expect(insertValues.mock.calls[0][0]).not.toHaveProperty('metadata');
  });

  it('rejects non-admin attempts to record admin actions', async () => {
    await expect(
      service.recordAdminAction(
        createActor('client'),
        'practitioner.approve',
        'practitioner',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(insertValues).not.toHaveBeenCalled();
  });

  it('records sensitive reads as an audit event', async () => {
    const actor = createActor('admin');

    await service.recordSensitiveRead(actor, 'audit_log');

    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: actor.id,
        action: 'sensitive_read',
        resourceType: 'audit_log',
      }),
    );
  });
});

function createActor(role: 'client' | 'practitioner' | 'admin') {
  return {
    id: 'user-1',
    name: 'Test User',
    email: 'user@example.com',
    emailVerified: true,
    role,
    preferredLanguage: 'English',
  };
}
