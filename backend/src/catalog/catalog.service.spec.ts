import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import { CatalogService } from './catalog.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import type { AuthSession } from '../auth/auth.service';
import { CacheService } from './services/cache.service';
import { RankingService } from './services/ranking.service';
import { AvailabilitySlotCalculatorService } from './services/availability-slot-calculator.service';
import { ReviewerRankingService } from './services/reviewer-ranking.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let dbMock: {
    select: jest.Mock;
    insert: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let notificationsService: { queueEmail: jest.Mock };
  let auditService: { recordAdminAction: jest.Mock };
  let cacheService: {
    get: jest.Mock<() => Promise<unknown>>;
    set: jest.Mock;
    delPattern: jest.Mock;
  };

  beforeEach(async () => {
    dbMock = {
      select: jest.fn<() => unknown>(),
      insert: jest.fn<() => unknown>(),
      update: jest.fn<() => unknown>(),
      delete: jest.fn<() => unknown>(),
    };
    notificationsService = {
      queueEmail: jest
        .fn<(input: unknown) => Promise<string>>()
        .mockResolvedValue('email-queued'),
    };
    auditService = {
      recordAdminAction: jest
        .fn<() => Promise<void>>()
        .mockResolvedValue(undefined),
    };
    cacheService = {
      get: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
      set: jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
      delPattern: jest
        .fn<() => Promise<unknown>>()
        .mockResolvedValue(undefined),
    };

    // Reset all mocks before each test
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogService,
        { provide: DRIZZLE_DATABASE, useValue: dbMock },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: AuditService, useValue: auditService },
        { provide: CacheService, useValue: cacheService },
        {
          provide: RankingService,
          useValue: {
            calculateOverallScore: jest.fn<() => Promise<unknown>>(),
          },
        },
        {
          provide: AvailabilitySlotCalculatorService,
          useValue: {
            findNextAvailableSlot: jest.fn<() => Promise<unknown>>(),
          },
        },
        {
          provide: ReviewerRankingService,
          useValue: {
            getPractitionerRatings: jest.fn<() => Promise<unknown>>(),
          },
        },
      ],
    }).compile();

    service = module.get(CatalogService);
  });

  describe('Practitioner Invitation Management', () => {
    describe('createPractitionerInvitation', () => {
      it('throws ConflictException when active invitation exists', async () => {
        const existingInvitation = {
          id: 'inv-1',
          email: 'test@example.com',
          profession: 'psychologist',
          revokedAt: null,
          acceptedAt: null,
          expiresAt: new Date(Date.now() + 86400000),
        };

        const limit = jest
          .fn<() => Promise<[typeof existingInvitation]>>()
          .mockResolvedValue([existingInvitation]);
        const where = jest.fn<() => unknown>().mockReturnValue({ limit });
        const from = jest.fn<() => unknown>().mockReturnValue({ where });
        const select = jest.fn<() => unknown>().mockReturnValue({ from });
        dbMock.select.mockReturnValue(select());

        await expect(
          service.createPractitionerInvitation('admin-1', {
            email: 'test@example.com',
            profession: 'psychologist',
          }),
        ).rejects.toThrow(ConflictException);
      });

      it('creates invitation and queues email for new email address', async () => {
        // No existing active invitation - return empty array
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        const createdInvitation = {
          id: 'inv-2',
          email: 'new@example.com',
          profession: 'psychologist',
          expiresAt: new Date(Date.now() + 86400000),
        };

        // Mock insert(practitionerInvitation).values({...}).returning()
        // The pattern is: this.db.insert(table).values(obj).returning()
        // insert(table) is called with a table argument
        const insertReturning = jest
          .fn<() => Promise<[typeof createdInvitation]>>()
          .mockResolvedValue([createdInvitation]);
        dbMock.insert.mockReturnValue({
          values: jest
            .fn<() => unknown>()
            .mockReturnValue({ returning: insertReturning }),
        });

        const result = await service.createPractitionerInvitation('admin-1', {
          email: 'new@example.com',
          profession: 'psychologist',
        });

        expect(result).toHaveProperty('id');
        expect(result.email).toBe('new@example.com');
        expect(notificationsService.queueEmail).toHaveBeenCalledWith({
          to: 'new@example.com',
          template: 'invitation_sent',
        });
      });
    });

    describe('listPractitionerInvitations', () => {
      it('returns invitations with status derived from dates', async () => {
        const invitations = [
          {
            id: 'inv-1',
            email: 'test@example.com',
            profession: 'psychologist',
            invitedBy: 'admin-1',
            createdAt: new Date(),
            expiresAt: new Date(Date.now() + 86400000),
            acceptedAt: null,
            revokedAt: null,
          },
        ];

        // OrderBy returns a promise directly in Drizzle ORM when used with .then()
        dbMock.select.mockReturnValue({
          from: jest.fn<() => unknown>().mockReturnValue({
            orderBy: jest
              .fn<() => Promise<typeof invitations>>()
              .mockResolvedValue(invitations),
          }),
        });

        const result = await service.listPractitionerInvitations();

        expect(result).toHaveLength(1);
        expect(result[0].status).toBe('active');
      });

      it('returns expired status for expired invitations', async () => {
        const invitations = [
          {
            id: 'inv-2',
            email: 'expired@example.com',
            profession: 'psychologist',
            invitedBy: 'admin-1',
            createdAt: new Date(),
            expiresAt: new Date(Date.now() - 86400000),
            acceptedAt: null,
            revokedAt: null,
          },
        ];

        dbMock.select.mockReturnValue({
          from: jest.fn<() => unknown>().mockReturnValue({
            orderBy: jest
              .fn<() => Promise<typeof invitations>>()
              .mockResolvedValue(invitations),
          }),
        });

        const result = await service.listPractitionerInvitations();

        expect(result[0].status).toBe('expired');
      });
    });

    describe('revokePractitionerInvitation', () => {
      it('throws NotFoundException for non-existent invitation', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.revokePractitionerInvitation('admin-1', 'nonexistent'),
        ).rejects.toThrow(NotFoundException);
      });

      it('throws ConflictException for already accepted invitation', async () => {
        const selectLimit = jest
          .fn<
            () => Promise<[{ id: string; acceptedAt: Date; revokedAt: null }]>
          >()
          .mockResolvedValue([
            {
              id: 'inv-1',
              acceptedAt: new Date(),
              revokedAt: null,
            },
          ]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.revokePractitionerInvitation('admin-1', 'inv-1'),
        ).rejects.toThrow(ConflictException);
      });
    });

    describe('resendPractitionerInvitation', () => {
      it('throws NotFoundException for non-existent invitation', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.resendPractitionerInvitation('admin-1', 'nonexistent'),
        ).rejects.toThrow(NotFoundException);
      });

      it('throws ConflictException for accepted invitation', async () => {
        const selectLimit = jest
          .fn<
            () => Promise<[{ id: string; acceptedAt: Date; revokedAt: null }]>
          >()
          .mockResolvedValue([
            {
              id: 'inv-1',
              acceptedAt: new Date(),
              revokedAt: null,
            },
          ]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.resendPractitionerInvitation('admin-1', 'inv-1'),
        ).rejects.toThrow(ConflictException);
      });

      it('resends invitation with new token', async () => {
        const invitation = {
          id: 'inv-1',
          email: 'test@example.com',
          profession: 'psychologist',
          acceptedAt: null,
          revokedAt: null,
        };

        const selectLimit = jest
          .fn<() => Promise<[typeof invitation]>>()
          .mockResolvedValue([invitation]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        const updateWhere = jest
          .fn<() => Promise<void>>()
          .mockResolvedValue(undefined);
        dbMock.update.mockReturnValue({
          set: jest.fn<() => unknown>().mockReturnValue({ where: updateWhere }),
        });

        const result = await service.resendPractitionerInvitation(
          'admin-1',
          'inv-1',
        );

        expect(result).toEqual({
          email: 'test@example.com',
          profession: 'psychologist',
        });
        expect(notificationsService.queueEmail).toHaveBeenCalled();
      });
    });

    describe('verifyInviteToken', () => {
      it('returns null for invalid token hash', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        const result = await service.verifyInviteToken('invalid-token');

        expect(result).toBeNull();
      });

      it('returns null for accepted invitation', async () => {
        const selectLimit = jest
          .fn<
            () => Promise<
              [
                {
                  id: string;
                  email: string;
                  profession: string;
                  expiresAt: Date;
                  acceptedAt: Date;
                  revokedAt: null;
                },
              ]
            >
          >()
          .mockResolvedValue([
            {
              id: 'inv-1',
              email: 'test@example.com',
              profession: 'psychologist',
              expiresAt: new Date(Date.now() + 86400000),
              acceptedAt: new Date(),
              revokedAt: null,
            },
          ]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        const result = await service.verifyInviteToken('some-token');

        expect(result).toBeNull();
      });

      it('returns invitation details for valid token', async () => {
        const selectLimit = jest
          .fn<
            () => Promise<
              [
                {
                  id: string;
                  email: string;
                  profession: string;
                  expiresAt: Date;
                  acceptedAt: null;
                  revokedAt: null;
                },
              ]
            >
          >()
          .mockResolvedValue([
            {
              id: 'inv-1',
              email: 'test@example.com',
              profession: 'psychologist',
              expiresAt: new Date(Date.now() + 86400000),
              acceptedAt: null,
              revokedAt: null,
            },
          ]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        const result = await service.verifyInviteToken('valid-token');

        expect(result).toEqual({
          id: 'inv-1',
          email: 'test@example.com',
          profession: 'psychologist',
          expiresAt: expect.any(Date),
        });
      });
    });

    describe('acceptInvitation', () => {
      it('throws UnauthorizedException for invalid token', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.acceptInvitation('firebase-uid-1', 'invalid-token'),
        ).rejects.toThrow(UnauthorizedException);
      });
    });
  });

  describe('Practitioner Services Management', () => {
    describe('createPractitionerService', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.createPractitionerService('practitioner-1', {
            serviceId: 'service-1',
            feeKobo: 5000,
            durationMinutes: 60,
          }),
        ).rejects.toThrow(NotFoundException);
      });

      it('throws ConflictException when service already exists', async () => {
        // Mock getPractitionerById returning practitioner
        const practitionerLimit = jest
          .fn<() => Promise<{ id: string }[]>>()
          .mockResolvedValue([{ id: 'practitioner-1' }]);
        const practitionerWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: practitionerLimit });
        const practitionerFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: practitionerWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: practitionerFrom });
        dbMock.select.mockReturnValueOnce(selectFn());

        // Mock existing service found
        const serviceLimit = jest
          .fn<() => Promise<{ id: string }[]>>()
          .mockResolvedValue([{ id: 'existing-service' }]);
        const serviceWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: serviceLimit });
        const serviceFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: serviceWhere });
        const selectFn2 = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: serviceFrom });
        dbMock.select.mockReturnValueOnce(selectFn2());

        await expect(
          service.createPractitionerService('practitioner-1', {
            serviceId: 'service-1',
            feeKobo: 5000,
            durationMinutes: 60,
          }),
        ).rejects.toThrow(ConflictException);
      });

      it('creates practitioner service successfully', async () => {
        // Mock getPractitionerById returning practitioner
        const practitionerLimit = jest
          .fn<() => Promise<{ id: string }[]>>()
          .mockResolvedValue([{ id: 'practitioner-1' }]);
        const practitionerWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: practitionerLimit });
        const practitionerFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: practitionerWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: practitionerFrom });
        dbMock.select.mockReturnValueOnce(selectFn());

        // Mock no existing service
        const serviceLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const serviceWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: serviceLimit });
        const serviceFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: serviceWhere });
        const selectFn2 = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: serviceFrom });
        dbMock.select.mockReturnValueOnce(selectFn2());

        const createdService = {
          id: 'ps-1',
          serviceId: 'service-1',
          feeKobo: 5000,
          durationMinutes: 60,
        };

        const insertReturning = jest
          .fn<() => Promise<[typeof createdService]>>()
          .mockResolvedValue([createdService]);
        dbMock.insert.mockReturnValue({
          values: jest
            .fn<() => unknown>()
            .mockReturnValue({ returning: insertReturning }),
        });

        const result = await service.createPractitionerService(
          'practitioner-1',
          {
            serviceId: 'service-1',
            feeKobo: 5000,
            durationMinutes: 60,
          },
        );

        expect(result).toEqual({
          id: 'ps-1',
          serviceId: 'service-1',
          feeKobo: 5000,
          durationMinutes: 60,
        });
      });
    });

    describe('listPractitionerServices', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.listPractitionerServices('practitioner-1'),
        ).rejects.toThrow(NotFoundException);
      });
    });

    describe('deletePractitionerService', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.deletePractitionerService('practitioner-1', 'ps-1'),
        ).rejects.toThrow(NotFoundException);
      });
    });
  });

  describe('Specialty Management', () => {
    describe('linkSpecialty', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.linkSpecialty('practitioner-1', {
            specialtyId: 'specialty-1',
          }),
        ).rejects.toThrow(NotFoundException);
      });

      it('throws NotFoundException when specialty does not exist', async () => {
        // Mock getPractitionerById returning practitioner
        const practitionerLimit = jest
          .fn<() => Promise<{ id: string; profession: string }[]>>()
          .mockResolvedValue([
            { id: 'practitioner-1', profession: 'psychologist' },
          ]);
        const practitionerWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: practitionerLimit });
        const practitionerFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: practitionerWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: practitionerFrom });
        dbMock.select.mockReturnValueOnce(selectFn());

        // Mock specialty not found
        const specialtyLimit = jest
          .fn<() => Promise<[]>>()
          .mockResolvedValue([]);
        const specialtyWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: specialtyLimit });
        const specialtyFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: specialtyWhere });
        const selectFn2 = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: specialtyFrom });
        dbMock.select.mockReturnValueOnce(selectFn2());

        await expect(
          service.linkSpecialty('practitioner-1', {
            specialtyId: 'specialty-1',
          }),
        ).rejects.toThrow(NotFoundException);
      });

      it('links specialty successfully', async () => {
        // Mock getPractitionerById returning practitioner
        const practitionerLimit = jest
          .fn<() => Promise<{ id: string; profession: string }[]>>()
          .mockResolvedValue([
            { id: 'practitioner-1', profession: 'psychologist' },
          ]);
        const practitionerWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: practitionerLimit });
        const practitionerFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: practitionerWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: practitionerFrom });
        dbMock.select.mockReturnValueOnce(selectFn());

        // Mock specialty found
        const specialtyLimit = jest
          .fn<() => Promise<{ id: string; name: string }[]>>()
          .mockResolvedValue([{ id: 'specialty-1', name: 'Test Specialty' }]);
        const specialtyWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: specialtyLimit });
        const specialtyFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: specialtyWhere });
        const selectFn2 = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: specialtyFrom });
        dbMock.select.mockReturnValueOnce(selectFn2());

        // Mock no existing link
        const linkLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const linkWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: linkLimit });
        const linkFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: linkWhere });
        const selectFn3 = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: linkFrom });
        dbMock.select.mockReturnValueOnce(selectFn3());

        dbMock.insert.mockReturnValue({
          values: jest.fn<() => unknown>().mockReturnValue(undefined),
        });

        const result = await service.linkSpecialty('practitioner-1', {
          specialtyId: 'specialty-1',
        });

        expect(result).toEqual({
          practitionerId: 'practitioner-1',
          specialtyId: 'specialty-1',
        });
      });
    });

    describe('unlinkSpecialty', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.unlinkSpecialty('practitioner-1', 'specialty-1'),
        ).rejects.toThrow(NotFoundException);
      });
    });
  });

  describe('Availability Rules', () => {
    describe('createAvailabilityRule', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.createAvailabilityRule('practitioner-1', {
            weekday: 1,
            startLocal: '09:00',
            endLocal: '17:00',
            timezone: 'Africa/Lagos',
            effectiveFrom: '2024-01-01',
            active: true,
          }),
        ).rejects.toThrow(NotFoundException);
      });
    });

    describe('updateAvailabilityRule', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.updateAvailabilityRule('practitioner-1', 'rule-1', {
            active: true,
            startLocal: '10:00',
          }),
        ).rejects.toThrow(NotFoundException);
      });
    });

    describe('deleteAvailabilityRule', () => {
      it('throws NotFoundException for non-existent practitioner', async () => {
        const selectLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const selectWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: selectLimit });
        const selectFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: selectWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: selectFrom });
        dbMock.select.mockReturnValue(selectFn());

        await expect(
          service.deleteAvailabilityRule('practitioner-1', 'rule-1'),
        ).rejects.toThrow(NotFoundException);
      });
    });
  });

  describe('Client Preferences', () => {
    describe('getClientPreferences', () => {
      it('creates client profile if not exists', async () => {
        // Mock clientProfile not found (getOrCreateClientProfile calls getClientProfileByUserId)
        const profileLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const profileWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: profileLimit });
        const profileFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: profileWhere });
        const selectFn = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: profileFrom });
        dbMock.select.mockReturnValueOnce(selectFn());

        // Mock clientPreference not found
        const prefLimit = jest.fn<() => Promise<[]>>().mockResolvedValue([]);
        const prefWhere = jest
          .fn<() => unknown>()
          .mockReturnValue({ limit: prefLimit });
        const prefFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: prefWhere });
        const selectFn2 = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: prefFrom });
        dbMock.select.mockReturnValueOnce(selectFn2());

        // Mock clientPreferenceService query (no limit in getClientPreferences)
        const clientPrefServiceWhere = jest
          .fn<() => Promise<[]>>()
          .mockResolvedValue([]);
        const clientPrefServiceFrom = jest
          .fn<() => unknown>()
          .mockReturnValue({ where: clientPrefServiceWhere });
        const selectFn3 = jest
          .fn<() => unknown>()
          .mockReturnValue({ from: clientPrefServiceFrom });
        dbMock.select.mockReturnValueOnce(selectFn3());

        // Mock insert for client profile
        const newProfile = { id: 'profile-1', userId: 'user-1' };
        const insertReturning = jest
          .fn<() => Promise<[typeof newProfile]>>()
          .mockResolvedValue([newProfile]);
        dbMock.insert.mockReturnValue({
          values: jest
            .fn<() => unknown>()
            .mockReturnValue({ returning: insertReturning }),
        });

        const result = await service.getClientPreferences('user-1');

        expect(result).toHaveProperty('needCodes');
        expect(result).toHaveProperty('languageCodes');
        expect(result).toHaveProperty('serviceIds');
      });
    });
  });

  describe('Practitioner Search', () => {
    describe('searchPractitioners', () => {
      it('returns empty results when no practitioners match', async () => {
        cacheService.get.mockResolvedValue(null);

        // The query chain: select().from().leftJoin().leftJoin().where().limit().offset()
        // limit() returns an object that has offset() method
        dbMock.select.mockReturnValue({
          from: jest.fn<() => unknown>().mockReturnThis(),
          leftJoin: jest.fn<() => unknown>().mockReturnThis(),
          where: jest.fn<() => unknown>().mockReturnThis(),
          limit: jest
            .fn<() => { offset: () => Promise<unknown> }>()
            .mockReturnValue({
              offset: jest.fn<() => Promise<[]>>().mockResolvedValue([]),
            }),
        });

        const result = await service.searchPractitioners({
          page: 1,
          limit: 10,
          specialtyIds: [],
          languageCodes: [],
          onlyPublished: false,
        });

        expect(result.data).toHaveLength(0);
        expect(result.meta.total).toBe(0);
      });
    });
  });

  describe('Evidence Upload', () => {
    describe('listEvidenceForPractitioner', () => {
      it('returns evidence documents for practitioner', async () => {
        const evidenceList = [
          {
            id: 'evidence-1',
            documentType: 'mrtb_license',
            contentType: 'application/pdf',
            sizeBytes: 1024,
            uploadedAt: new Date(),
            deletedAt: null,
          },
        ];

        // OrderBy returns a promise directly in Drizzle ORM when used with .orderBy()
        dbMock.select.mockReturnValue({
          from: jest.fn<() => unknown>().mockReturnValue({
            where: jest.fn<() => unknown>().mockReturnValue({
              orderBy: jest
                .fn<() => Promise<typeof evidenceList>>()
                .mockResolvedValue(evidenceList),
            }),
          }),
        });

        const result = await service.listEvidenceForPractitioner(
          'admin-1',
          'practitioner-1',
        );

        expect(result).toEqual(evidenceList);
      });
    });
  });

  describe('Verification Decisions', () => {
    describe('submitVerificationDecision', () => {
      const admin: AuthSession['user'] = {
        id: 'admin-1',
        name: 'Admin User',
        email: 'admin@example.com',
        emailVerified: true,
        role: 'admin',
        preferredLanguage: 'English',
      };

      it('throws NotFoundException for non-existent practitioner', async () => {
        dbMock.select.mockReturnValue({
          from: jest.fn<() => unknown>().mockReturnValue({
            where: jest.fn<() => unknown>().mockReturnValue({
              limit: jest
                .fn<() => Promise<{ id: string }[]>>()
                .mockResolvedValue([]),
            }),
          }),
        });

        await expect(
          service.submitVerificationDecision(admin, 'non-existent-1', {
            decision: 'approved',
            reason: 'Approved',
            checklistVersion: '1.0',
            items: [],
          }),
        ).rejects.toThrow(NotFoundException);

        // Verify audit log was NOT called for failed request
        expect(auditService.recordAdminAction).not.toHaveBeenCalled();
      });
    });
  });
});
