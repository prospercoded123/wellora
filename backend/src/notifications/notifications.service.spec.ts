import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { PgDialect } from 'drizzle-orm/pg-core';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import { EmailQueueService } from '../jobs/queue/email-queue.service';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let listWhere: jest.Mock;
  let updateWhere: jest.Mock;

  beforeEach(async () => {
    listWhere = jest.fn().mockReturnValue({
      orderBy: jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnValue({
          offset: jest.fn().mockResolvedValue([]),
        }),
      }),
    });
    updateWhere = jest.fn().mockReturnValue({
      returning: jest.fn().mockResolvedValue([]),
    });

    const db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({ where: listWhere }),
      }),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({ where: updateWhere }),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: DRIZZLE_DATABASE, useValue: db },
        { provide: EmailQueueService, useValue: { enqueue: jest.fn() } },
      ],
    }).compile();

    service = module.get(NotificationsService);
  });

  it('limits notification listing to the requested user', async () => {
    await service.listForUser('user-1');

    const query = new PgDialect().sqlToQuery(listWhere.mock.calls[0][0]);
    expect(query.params).toContain('user-1');
  });

  it("does not mark another user's notification as read", async () => {
    await expect(service.markRead('user-1', 'notification-2')).rejects.toThrow(
      'Not Found',
    );

    const query = new PgDialect().sqlToQuery(updateWhere.mock.calls[0][0]);
    expect(query.params).toEqual(['notification-2', 'user-1']);
  });
});
