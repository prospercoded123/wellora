import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import type { AuthSession } from '../auth/auth.service';
import { and, desc, eq, inArray, isNotNull, not } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { authSchema } from '../auth/auth.schema';
import { catalogSchema } from './catalog.schema';
import { bookingSchema } from '../bookings/booking.schema';
import { NotificationsService } from '../notifications/notifications.service';
import type { FileStorage } from './interfaces/file-storage.interface';
import {
  isAllowedDocumentType,
  ALLOWED_DOCUMENT_TYPES,
} from './dto/upload-evidence.dto';
import { VerificationDecisionDto } from './dto/verification-decision.dto';
import {
  CreatePractitionerServiceDto,
  UpdatePractitionerServiceDto,
  LinkSpecialtyDto,
} from './dto/practitioner-service.dto';
import {
  CreateAvailabilityRuleDto,
  UpdateAvailabilityRuleDto,
  CreateAvailabilityExceptionDto,
  UpdateAvailabilityExceptionDto,
} from './dto/availability.dto';
import { UpdateClientPreferenceDto } from './dto/client-preference.dto';
import { PractitionerFilterDto } from './dto/practitioner-filter.dto';
import { UpdateContactDetailDto } from './dto/contact-detail.dto';
import { BatchUpdateNotificationPreferencesDto } from './dto/notification-preference.dto';
import type { UpdateProfileDto } from './dto/profile.dto';
import { notificationSchema } from '../notifications/notification.schema';
import { CacheService } from './services/cache.service';
import { RankingService } from './services/ranking.service';
import { AvailabilitySlotCalculatorService } from './services/availability-slot-calculator.service';
import { ReviewerRankingService } from './services/reviewer-ranking.service';

// Re-export catalog schema for convenience
export const {
  clientProfile,
  clientPreference,
  clientPreferenceService,
  practitionerProfile,
  practitionerInvitation,
  evidenceDocument,
  verificationChecklistItem,
  verificationRecord,
  verificationRecordItem,
  practitionerService,
  service,
  specialty,
  practitionerSpecialty,
  availabilityRule,
  availabilityException,
  practitionerPayoutAccount,
  practitionerLanguage,
} = catalogSchema;

// Re-export booking schema for availability slot calculation
export const {
  booking,
  bookingConsent,
  bookingEvent,
  recurringSchedule,
  recurringScheduleEvent,
  paymentMethod,
} = bookingSchema;

// Re-export notification schema
export const { notificationPreference, notification } = notificationSchema;

const PRACTITIONER_INVITATION_EXPIRY_HOURS = 72;

// Type for practitioner services with details
export type PractitionerServiceWithDetails = {
  id: string;
  practitionerId: string;
  serviceId: string;
  feeKobo: number;
  durationMinutes: number;
  serviceCode: string | null;
  serviceName: string;
  serviceType: string;
};

// Type for practitioner directory search result
export type SearchPractitionersResult = {
  data: Array<{
    id: string;
    userId: string;
    name: string;
    profession: string;
    bio: string | null;
    timezone: string;
    status: string;
    languages: string[];
    specialties: string[];
    services: Array<{
      id: string;
      serviceId: string;
      serviceCode: string | null;
      serviceName: string;
      serviceType: string;
      feeKobo: number;
      durationMinutes: number;
    }>;
    nextAvailableSlot: { startsAt: string; endsAt: string } | null;
  }>;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

@Injectable()
export class CatalogService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly notificationsService: NotificationsService,
    private readonly auditService: AuditService,
    private readonly cacheService: CacheService,
    private readonly rankingService: RankingService,
    private readonly slotCalculator: AvailabilitySlotCalculatorService,
    private readonly reviewerRankingService: ReviewerRankingService,
  ) {}

  // File storage will be injected via a module-level provider
  private fileStorage?: FileStorage;

  setFileStorage(storage: FileStorage) {
    this.fileStorage = storage;
  }

  private getFileStorage(): FileStorage {
    if (!this.fileStorage) {
      throw new Error('FileStorage not configured');
    }
    return this.fileStorage;
  }

  async createPractitionerInvitation(
    requesterId: string,
    input: { email: string; profession: string },
  ): Promise<{
    id: string;
    email: string;
    profession: string;
    expiresAt: Date;
  }> {
    // Check for existing active or pending invitation
    const [existingActive] = await this.db
      .select()
      .from(practitionerInvitation)
      .where(
        and(
          eq(practitionerInvitation.email, input.email),
          isNotNull(practitionerInvitation.revokedAt),
          not(isNotNull(practitionerInvitation.acceptedAt)),
        ),
      )
      .limit(1);

    if (existingActive) {
      throw new ConflictException({
        error: {
          code: 'INVITATION_EXISTS',
          message: 'An active invitation already exists for this email',
        },
      });
    }

    const token = randomUUID();
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(
      Date.now() + PRACTITIONER_INVITATION_EXPIRY_HOURS * 60 * 60 * 1000,
    );

    const [created] = await this.db
      .insert(practitionerInvitation)
      .values({
        id: randomUUID(),
        email: input.email.toLowerCase(),
        profession: input.profession.toLowerCase(),
        tokenHash,
        invitedBy: requesterId,
        expiresAt,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create invitation');
    }

    // Queue invitation email with token
    await this.notificationsService.queueEmail({
      to: input.email.toLowerCase(),
      template: 'invitation_sent',
    });

    return {
      id: created.id,
      email: created.email,
      profession: created.profession,
      expiresAt: created.expiresAt,
    };
  }

  async listPractitionerInvitations(): Promise<
    Array<{
      id: string;
      email: string;
      profession: string;
      invitedBy: string;
      invitedAt?: Date;
      expiresAt: Date;
      acceptedAt?: Date;
      revokedAt?: Date;
      status:
        'active' | 'pending_acceptance' | 'expired' | 'revoked' | 'accepted';
    }>
  > {
    // Use select with orderBy instead of raw SQL to get proper typing
    const rows = await this.db
      .select()
      .from(practitionerInvitation)
      .orderBy(practitionerInvitation.createdAt)
      .then((results) =>
        results.map((row) => ({
          id: row.id,
          email: row.email,
          profession: row.profession,
          invitedBy: row.invitedBy,
          invitedAt: row.createdAt ?? undefined,
          expiresAt: row.expiresAt,
          acceptedAt: row.acceptedAt ?? undefined,
          revokedAt: row.revokedAt ?? undefined,
          status: this.getInvitationStatus(row),
        })),
      );

    return rows;
  }

  private getInvitationStatus(
    row: typeof practitionerInvitation.$inferSelect,
  ): 'active' | 'pending_acceptance' | 'expired' | 'revoked' | 'accepted' {
    if (row.acceptedAt) {
      return 'accepted';
    }
    if (row.revokedAt) {
      return 'revoked';
    }
    if (row.expiresAt < new Date()) {
      return 'expired';
    }
    return 'active';
  }

  async revokePractitionerInvitation(
    adminId: string,
    invitationId: string,
  ): Promise<void> {
    const [invitation] = await this.db
      .select()
      .from(practitionerInvitation)
      .where(eq(practitionerInvitation.id, invitationId))
      .limit(1);

    if (!invitation) {
      throw new NotFoundException({
        error: {
          code: 'INVITATION_NOT_FOUND',
          message: 'Invitation not found',
        },
      });
    }

    if (invitation.acceptedAt) {
      throw new ConflictException({
        error: {
          code: 'INVITATION_ACCEPTED',
          message: 'Cannot revoke an accepted invitation',
        },
      });
    }

    await this.db
      .update(practitionerInvitation)
      .set({
        revokedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(practitionerInvitation.id, invitationId));
  }

  async resendPractitionerInvitation(
    adminId: string,
    invitationId: string,
  ): Promise<{ email: string; profession: string }> {
    const [invitation] = await this.db
      .select()
      .from(practitionerInvitation)
      .where(eq(practitionerInvitation.id, invitationId))
      .limit(1);

    if (!invitation) {
      throw new NotFoundException({
        error: {
          code: 'INVITATION_NOT_FOUND',
          message: 'Invitation not found',
        },
      });
    }

    if (invitation.acceptedAt) {
      throw new ConflictException({
        error: {
          code: 'INVITATION_ACCEPTED',
          message: 'Cannot resend an accepted invitation',
        },
      });
    }

    if (invitation.revokedAt) {
      throw new ConflictException({
        error: {
          code: 'INVITATION_REVOKED',
          message: 'Cannot resend a revoked invitation',
        },
      });
    }

    // Generate a new token for security
    const newToken = randomUUID();
    const newTokenHash = this.hashToken(newToken);
    const newExpiresAt = new Date(
      Date.now() + PRACTITIONER_INVITATION_EXPIRY_HOURS * 60 * 60 * 1000,
    );

    // Update the invitation with new token and expiry
    await this.db
      .update(practitionerInvitation)
      .set({
        tokenHash: newTokenHash,
        expiresAt: newExpiresAt,
        acceptedAt: null, // Reset acceptance status
        revokedAt: null, // Reset revocation status
        updatedAt: new Date(),
      })
      .where(eq(practitionerInvitation.id, invitationId));

    // Queue a new invitation email with the new token
    await this.notificationsService.queueEmail({
      to: invitation.email.toLowerCase(),
      template: 'invitation_sent',
    });

    return {
      email: invitation.email,
      profession: invitation.profession,
    };
  }

  async verifyInviteToken(token: string): Promise<{
    id: string;
    email: string;
    profession: string;
    expiresAt: Date;
  } | null> {
    const tokenHash = this.hashToken(token);

    const [invitation] = await this.db
      .select()
      .from(practitionerInvitation)
      .where(eq(practitionerInvitation.tokenHash, tokenHash))
      .limit(1);

    if (!invitation) {
      return null;
    }

    if (invitation.acceptedAt) {
      return null;
    }

    if (invitation.revokedAt) {
      return null;
    }

    if (invitation.expiresAt < new Date()) {
      return null;
    }

    return {
      id: invitation.id,
      email: invitation.email,
      profession: invitation.profession,
      expiresAt: invitation.expiresAt,
    };
  }

  async acceptInvitation(
    firebaseUid: string,
    token: string,
  ): Promise<{ practitionerId: string; email: string; profession: string }> {
    const tokenHash = this.hashToken(token);

    // Find valid invitation first
    const [invitation] = await this.db
      .select()
      .from(practitionerInvitation)
      .where(eq(practitionerInvitation.tokenHash, tokenHash))
      .limit(1);

    if (!invitation) {
      throw new UnauthorizedException({
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired invitation token',
        },
      });
    }

    if (invitation.acceptedAt) {
      throw new UnauthorizedException({
        error: {
          code: 'TOKEN_ALREADY_USED',
          message: 'This invitation has already been accepted',
        },
      });
    }

    if (invitation.revokedAt) {
      throw new UnauthorizedException({
        error: {
          code: 'TOKEN_REVOKED',
          message: 'This invitation has been revoked',
        },
      });
    }

    if (invitation.expiresAt < new Date()) {
      throw new UnauthorizedException({
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'This invitation has expired',
        },
      });
    }

    // Run transaction for atomic acceptance
    const result = await this.db.transaction(async (tx) => {
      // Create user profile if doesn't exist or update existing
      const [user] = await tx
        .select()
        .from(authSchema.user)
        .where(eq(authSchema.user.firebaseUid, firebaseUid))
        .limit(1);

      const userId = user?.id ?? randomUUID();

      let dbUser: typeof authSchema.user.$inferSelect;

      if (user) {
        // Link Firebase UID to existing user
        if (!user.firebaseUid) {
          const [updated] = await tx
            .update(authSchema.user)
            .set({
              firebaseUid: firebaseUid,
              emailVerified: true,
              updatedAt: new Date(),
            })
            .where(eq(authSchema.user.id, user.id))
            .returning();
          dbUser = updated!;
        } else {
          dbUser = user;
        }
      } else {
        // Create new user
        const [created] = await tx
          .insert(authSchema.user)
          .values({
            id: userId,
            firebaseUid: firebaseUid,
            name: '', // Will need to be set by practitioner
            email: invitation.email,
            emailVerified: true,
            role: 'practitioner' as const,
            status: 'active' as const,
            termsAcceptedAt: new Date(),
            termsVersion: '1.0',
          })
          .returning();
        dbUser = created!;
      }

      // Create practitioner profile
      const [practitioner] = await tx
        .insert(practitionerProfile)
        .values({
          id: randomUUID(),
          userId: dbUser.id,
          profession: invitation.profession,
          status: 'pending' as const,
        })
        .returning();

      // Mark invitation as accepted
      await tx
        .update(practitionerInvitation)
        .set({
          acceptedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(practitionerInvitation.id, invitation.id));

      return { practitioner };
    });

    return {
      practitionerId: result.practitioner.id,
      email: invitation.email,
      profession: invitation.profession,
    };
  }

  async getVerificationChecklist(profession: string): Promise<
    Array<{
      id: string;
      profession: string;
      checklistVersion: string;
      itemCode: string;
      label: string;
      required: boolean;
      active: boolean;
    }>
  > {
    const items = await this.db
      .select()
      .from(verificationChecklistItem)
      .where(
        and(
          eq(verificationChecklistItem.profession, profession),
          eq(verificationChecklistItem.active, true),
        ),
      )
      .orderBy(verificationChecklistItem.itemCode);

    return items;
  }

  // ========================================
  // EVIDENCE UPLOAD
  // ========================================

  async getPresignedUploadUrl(
    practitionerId: string,
    input: { documentType: string; contentType: string; sizeBytes: number },
  ): Promise<{
    uploadUrl: string;
    headers: Record<string, string>;
    expiresAt: Date;
  }> {
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    if (!isAllowedDocumentType(practitioner.profession, input.documentType)) {
      throw new ConflictException({
        error: {
          code: 'INVALID_DOCUMENT_TYPE',
          message: `Document type '${input.documentType}' not allowed for ${practitioner.profession}`,
          allowed: ALLOWED_DOCUMENT_TYPES[practitioner.profession] ?? [],
        },
      });
    }

    const objectKey = `evidence/${practitionerId}/${randomUUID()}.${this.getExtensionFromContentType(input.contentType)}`;

    const storage = this.getFileStorage();
    const response = await storage.getPresignedUploadUrl(
      objectKey,
      input.contentType,
      input.sizeBytes,
    );

    return {
      uploadUrl: response.uploadUrl,
      headers: response.headers,
      expiresAt: response.expiresAt,
    };
  }

  async confirmEvidenceUpload(
    practitionerId: string,
    input: {
      documentType: string;
      contentType: string;
      sizeBytes: number;
      sha256: string;
    },
  ): Promise<{ id: string; documentType: string }> {
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    if (!isAllowedDocumentType(practitioner.profession, input.documentType)) {
      throw new ConflictException({
        error: {
          code: 'INVALID_DOCUMENT_TYPE',
          message: `Document type '${input.documentType}' not allowed for ${practitioner.profession}`,
        },
      });
    }

    const objectKey = `evidence/${practitionerId}/${randomUUID()}.${this.getExtensionFromContentType(input.contentType)}`;

    // Verify object exists in storage
    const storage = this.getFileStorage();
    const exists = await storage.objectExists(objectKey);
    if (!exists) {
      throw new ConflictException({
        error: {
          code: 'UPLOAD_NOT_FOUND',
          message: 'Uploaded file not found in storage',
        },
      });
    }

    // Create evidence document record
    const [created] = await this.db
      .insert(evidenceDocument)
      .values({
        id: randomUUID(),
        practitionerId,
        documentType: input.documentType,
        objectKey,
        contentType: input.contentType,
        sizeBytes: input.sizeBytes,
        sha256: input.sha256,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create evidence document record');
    }

    return { id: created.id, documentType: created.documentType };
  }

  async listEvidenceForPractitioner(
    adminId: string,
    practitionerId: string,
  ): Promise<
    Array<{
      id: string;
      documentType: string;
      contentType: string;
      sizeBytes: number;
      uploadedAt: Date;
      deletedAt: Date | null;
    }>
  > {
    const items = await this.db
      .select()
      .from(evidenceDocument)
      .where(eq(evidenceDocument.practitionerId, practitionerId))
      .orderBy(desc(evidenceDocument.uploadedAt));

    return items.map((item) => ({
      id: item.id,
      documentType: item.documentType,
      contentType: item.contentType,
      sizeBytes: item.sizeBytes,
      uploadedAt: item.uploadedAt,
      deletedAt: item.deletedAt,
    }));
  }

  async getEvidenceDownloadUrl(
    adminId: string,
    documentId: string,
  ): Promise<{ downloadUrl: string; expiresAt: Date }> {
    const [document] = await this.db
      .select()
      .from(evidenceDocument)
      .where(eq(evidenceDocument.id, documentId))
      .limit(1);

    if (!document) {
      throw new NotFoundException('Evidence document not found');
    }

    const storage = this.getFileStorage();
    const response = await storage.getPresignedDownloadUrl(document.objectKey);

    return {
      downloadUrl: response.downloadUrl,
      expiresAt: response.expiresAt,
    };
  }

  async submitVerificationDecision(
    reviewer: AuthSession['user'],
    practitionerId: string,
    dto: VerificationDecisionDto,
  ): Promise<{ id: string; decision: string }> {
    // Fetch practitioner with user info for notification later
    const [practitioner] = await this.db
      .select()
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, practitionerId))
      .limit(1);

    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Fetch user to get email for notification
    const [user] = await this.db
      .select()
      .from(authSchema.user)
      .where(eq(authSchema.user.id, practitioner.userId))
      .limit(1);

    // Determine new status based on decision
    let newStatus: typeof practitionerProfile.$inferSelect.status =
      practitioner.status;

    switch (dto.decision) {
      case 'approved':
        newStatus = 'approved';
        break;
      case 'rejected':
        newStatus = 'rejected';
        break;
      case 'suspended':
        newStatus = 'suspended';
        break;
      case 'reactivated':
        newStatus = 'approved';
        break;
      case 'more_evidence_requested':
        newStatus = 'pending';
        break;
    }

    const result = await this.db.transaction(async (tx) => {
      // Create verification record
      const [record] = await tx
        .insert(verificationRecord)
        .values({
          id: randomUUID(),
          practitionerId,
          reviewerId: reviewer.id,
          checklistVersion: dto.checklistVersion,
          decision: dto.decision,
          reason: dto.reason,
          licenceExpiresOn: dto.licenceExpiresOn,
          nextReviewOn: dto.nextReviewOn,
          decidedAt: new Date(),
        })
        .returning();

      if (!record) {
        throw new Error('Failed to create verification record');
      }

      // Create record items
      if (dto.items.length > 0) {
        await tx.insert(verificationRecordItem).values(
          dto.items.map((item) => ({
            id: randomUUID(),
            verificationRecordId: record.id,
            checklistItemId: item.checklistItemId,
            evidenceDocumentId: item.evidenceDocumentId,
            result: item.result,
            reviewNote: item.reviewNote,
          })),
        );
      }

      // Update practitioner profile status
      await tx
        .update(practitionerProfile)
        .set({
          status: newStatus,
          licenceNumber: practitioner.licenceNumber,
          licenceExpiresOn:
            dto.licenceExpiresOn ?? practitioner.licenceExpiresOn,
          approvedAt:
            dto.decision === 'approved' ? new Date() : practitioner.approvedAt,
          nextReviewOn: dto.nextReviewOn ?? practitioner.nextReviewOn,
          updatedAt: new Date(),
        })
        .where(eq(practitionerProfile.id, practitionerId));

      return record;
    });

    // Queue notification to practitioner
    if (user?.email) {
      await this.notificationsService.queueEmail({
        to: user.email,
        template: 'verification_update',
      });
    }

    // Record audit log for the verification decision
    await this.auditService.recordAdminAction(
      reviewer,
      `practitioner.${dto.decision}`,
      'practitioner',
      practitionerId,
      result.id,
    );

    return { id: result.id, decision: result.decision };
  }

  private async getPractitionerById(id: string) {
    const [practitioner] = await this.db
      .select()
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, id))
      .limit(1);
    return practitioner;
  }

  async getPractitionerByUserId(userId: string) {
    const [practitioner] = await this.db
      .select()
      .from(practitionerProfile)
      .where(eq(practitionerProfile.userId, userId))
      .limit(1);
    return practitioner;
  }

  private getExtensionFromContentType(contentType: string): string {
    switch (contentType) {
      case 'application/pdf':
        return 'pdf';
      case 'image/jpeg':
        return 'jpg';
      case 'image/png':
        return 'png';
      default:
        return 'bin';
    }
  }

  /**
   * Hash a token for storage comparison (prevents timing attacks)
   */
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  // ========================================
  // PRACTITIONER SERVICES
  // ========================================

  async createPractitionerService(
    practitionerId: string,
    dto: CreatePractitionerServiceDto,
  ): Promise<{
    id: string;
    serviceId: string;
    feeKobo: number;
    durationMinutes: number;
  }> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if service already exists for this practitioner
    const [existingService] = await this.db
      .select()
      .from(practitionerService)
      .where(
        and(
          eq(practitionerService.practitionerId, practitionerId),
          eq(practitionerService.serviceId, dto.serviceId),
        ),
      )
      .limit(1);

    if (existingService) {
      throw new ConflictException({
        error: {
          code: 'SERVICE_EXISTS',
          message: 'This service is already offered by the practitioner',
        },
      });
    }

    const [created] = await this.db
      .insert(practitionerService)
      .values({
        id: randomUUID(),
        practitionerId,
        serviceId: dto.serviceId,
        testInstrumentVersionId: dto.testInstrumentVersionId,
        feeKobo: dto.feeKobo,
        durationMinutes: dto.durationMinutes,
        active: true,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create practitioner service');
    }

    return {
      id: created.id,
      serviceId: created.serviceId,
      feeKobo: created.feeKobo,
      durationMinutes: created.durationMinutes,
    };
  }

  async listPractitionerServices(practitionerId: string): Promise<
    Array<{
      id: string;
      serviceId: string;
      serviceCode: string | null;
      serviceName: string | null;
      feeKobo: number;
      durationMinutes: number;
      active: boolean;
      createdAt: Date;
    }>
  > {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    const results = await this.db
      .select({
        id: practitionerService.id,
        serviceId: practitionerService.serviceId,
        serviceCode: service.code,
        serviceName: service.name,
        feeKobo: practitionerService.feeKobo,
        durationMinutes: practitionerService.durationMinutes,
        active: practitionerService.active,
        createdAt: practitionerService.createdAt,
      })
      .from(practitionerService)
      .leftJoin(service, eq(service.id, practitionerService.serviceId))
      .where(eq(practitionerService.practitionerId, practitionerId))
      .orderBy(practitionerService.createdAt);

    return results;
  }

  async updatePractitionerService(
    practitionerId: string,
    serviceId: string,
    dto: UpdatePractitionerServiceDto,
  ): Promise<{
    id: string;
    feeKobo: number;
    durationMinutes: number;
    active: boolean;
  }> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if service exists for this practitioner
    const [existingService] = await this.db
      .select()
      .from(practitionerService)
      .where(
        and(
          eq(practitionerService.practitionerId, practitionerId),
          eq(practitionerService.serviceId, serviceId),
        ),
      )
      .limit(1);

    if (!existingService) {
      throw new NotFoundException('Practitioner service not found');
    }

    const [updated] = await this.db
      .update(practitionerService)
      .set({
        feeKobo: dto.feeKobo ?? existingService.feeKobo,
        durationMinutes: dto.durationMinutes ?? existingService.durationMinutes,
        testInstrumentVersionId:
          dto.testInstrumentVersionId ??
          existingService.testInstrumentVersionId,
        active: dto.active ?? existingService.active,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(practitionerService.practitionerId, practitionerId),
          eq(practitionerService.serviceId, serviceId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error('Failed to update practitioner service');
    }

    return {
      id: updated.id,
      feeKobo: updated.feeKobo,
      durationMinutes: updated.durationMinutes,
      active: updated.active,
    };
  }

  async deletePractitionerService(
    practitionerId: string,
    serviceId: string,
  ): Promise<void> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if service exists for this practitioner
    const [existingService] = await this.db
      .select()
      .from(practitionerService)
      .where(
        and(
          eq(practitionerService.practitionerId, practitionerId),
          eq(practitionerService.serviceId, serviceId),
        ),
      )
      .limit(1);

    if (!existingService) {
      throw new NotFoundException('Practitioner service not found');
    }

    // Soft delete by setting active to false
    await this.db
      .update(practitionerService)
      .set({
        active: false,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(practitionerService.practitionerId, practitionerId),
          eq(practitionerService.serviceId, serviceId),
        ),
      );
  }

  // ========================================
  // PRACTITIONER SPECIALTIES
  // ========================================

  async linkSpecialty(
    practitionerId: string,
    dto: LinkSpecialtyDto,
  ): Promise<{ practitionerId: string; specialtyId: string }> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if specialty exists
    const [specialtyRecord] = await this.db
      .select()
      .from(specialty)
      .where(eq(specialty.id, dto.specialtyId))
      .limit(1);

    if (!specialtyRecord) {
      throw new NotFoundException('Specialty not found');
    }

    // Check if already linked
    const [existingLink] = await this.db
      .select()
      .from(practitionerSpecialty)
      .where(
        and(
          eq(practitionerSpecialty.practitionerId, practitionerId),
          eq(practitionerSpecialty.specialtyId, dto.specialtyId),
        ),
      )
      .limit(1);

    if (existingLink) {
      throw new ConflictException({
        error: {
          code: 'SPECIALTY_ALREADY_LINKED',
          message: 'Specialty is already linked to this practitioner',
        },
      });
    }

    await this.db.insert(practitionerSpecialty).values({
      practitionerId,
      specialtyId: dto.specialtyId,
    });

    return { practitionerId, specialtyId: dto.specialtyId };
  }

  async unlinkSpecialty(
    practitionerId: string,
    specialtyId: string,
  ): Promise<void> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if link exists
    const [existingLink] = await this.db
      .select()
      .from(practitionerSpecialty)
      .where(
        and(
          eq(practitionerSpecialty.practitionerId, practitionerId),
          eq(practitionerSpecialty.specialtyId, specialtyId),
        ),
      )
      .limit(1);

    if (!existingLink) {
      throw new NotFoundException('Specialty link not found');
    }

    await this.db
      .delete(practitionerSpecialty)
      .where(
        and(
          eq(practitionerSpecialty.practitionerId, practitionerId),
          eq(practitionerSpecialty.specialtyId, specialtyId),
        ),
      );
  }

  // ========================================
  // AVAILABILITY RULES
  // ========================================

  async createAvailabilityRule(
    practitionerId: string,
    dto: CreateAvailabilityRuleDto,
  ): Promise<{
    id: string;
    weekday: number;
    startLocal: string;
    endLocal: string;
    timezone: string;
    effectiveFrom: string;
    effectiveUntil?: string | null;
    active: boolean;
  }> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    const [created] = await this.db
      .insert(availabilityRule)
      .values({
        id: randomUUID(),
        practitionerId,
        weekday: dto.weekday,
        startLocal: dto.startLocal,
        endLocal: dto.endLocal,
        timezone: dto.timezone,
        effectiveFrom: dto.effectiveFrom,
        effectiveUntil: dto.effectiveUntil,
        active: dto.active ?? true,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create availability rule');
    }

    return {
      id: created.id,
      weekday: created.weekday,
      startLocal: created.startLocal,
      endLocal: created.endLocal,
      timezone: created.timezone,
      effectiveFrom: created.effectiveFrom,
      effectiveUntil: created.effectiveUntil,
      active: created.active,
    };
  }

  async listAvailabilityRules(practitionerId: string): Promise<
    Array<{
      id: string;
      weekday: number;
      startLocal: string;
      endLocal: string;
      timezone: string;
      effectiveFrom: string;
      effectiveUntil?: string | null;
      active: boolean;
      createdAt: Date;
    }>
  > {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    const results = await this.db
      .select()
      .from(availabilityRule)
      .where(eq(availabilityRule.practitionerId, practitionerId))
      .orderBy(availabilityRule.weekday, availabilityRule.startLocal);

    return results.map((rule) => ({
      id: rule.id,
      weekday: rule.weekday,
      startLocal: rule.startLocal,
      endLocal: rule.endLocal,
      timezone: rule.timezone,
      effectiveFrom: rule.effectiveFrom,
      effectiveUntil: rule.effectiveUntil,
      active: rule.active,
      createdAt: rule.createdAt,
    }));
  }

  async updateAvailabilityRule(
    practitionerId: string,
    ruleId: string,
    dto: UpdateAvailabilityRuleDto,
  ): Promise<{
    id: string;
    startLocal: string;
    endLocal: string;
    timezone: string;
    effectiveFrom: string;
    effectiveUntil?: string | null;
    active: boolean;
  }> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if rule exists for this practitioner
    const [existingRule] = await this.db
      .select()
      .from(availabilityRule)
      .where(
        and(
          eq(availabilityRule.practitionerId, practitionerId),
          eq(availabilityRule.id, ruleId),
        ),
      )
      .limit(1);

    if (!existingRule) {
      throw new NotFoundException('Availability rule not found');
    }

    const [updated] = await this.db
      .update(availabilityRule)
      .set({
        startLocal: dto.startLocal ?? existingRule.startLocal,
        endLocal: dto.endLocal ?? existingRule.endLocal,
        timezone: dto.timezone ?? existingRule.timezone,
        effectiveFrom: dto.effectiveFrom ?? existingRule.effectiveFrom,
        effectiveUntil: dto.effectiveUntil ?? existingRule.effectiveUntil,
        active: dto.active ?? existingRule.active,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(availabilityRule.practitionerId, practitionerId),
          eq(availabilityRule.id, ruleId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error('Failed to update availability rule');
    }

    return {
      id: updated.id,
      startLocal: updated.startLocal,
      endLocal: updated.endLocal,
      timezone: updated.timezone,
      effectiveFrom: updated.effectiveFrom,
      effectiveUntil: updated.effectiveUntil,
      active: updated.active,
    };
  }

  async deleteAvailabilityRule(
    practitionerId: string,
    ruleId: string,
  ): Promise<void> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if rule exists for this practitioner
    const [existingRule] = await this.db
      .select()
      .from(availabilityRule)
      .where(
        and(
          eq(availabilityRule.practitionerId, practitionerId),
          eq(availabilityRule.id, ruleId),
        ),
      )
      .limit(1);

    if (!existingRule) {
      throw new NotFoundException('Availability rule not found');
    }

    await this.db
      .delete(availabilityRule)
      .where(
        and(
          eq(availabilityRule.practitionerId, practitionerId),
          eq(availabilityRule.id, ruleId),
        ),
      );
  }

  // ========================================
  // AVAILABILITY EXCEPTIONS
  // ========================================

  async createAvailabilityException(
    practitionerId: string,
    createdById: string,
    dto: CreateAvailabilityExceptionDto,
  ): Promise<{
    id: string;
    kind: 'block' | 'override';
    startsAt: Date;
    endsAt: Date;
    reason?: string | null;
  }> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    const [created] = await this.db
      .insert(availabilityException)
      .values({
        id: randomUUID(),
        practitionerId,
        kind: dto.kind,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        reason: dto.reason,
        createdBy: createdById,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create availability exception');
    }

    return {
      id: created.id,
      kind: created.kind,
      startsAt: created.startsAt,
      endsAt: created.endsAt,
      reason: created.reason,
    };
  }

  async listAvailabilityExceptions(practitionerId: string): Promise<
    Array<{
      id: string;
      kind: 'block' | 'override';
      startsAt: Date;
      endsAt: Date;
      reason?: string | null;
      createdAt: Date;
    }>
  > {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    const results = await this.db
      .select()
      .from(availabilityException)
      .where(eq(availabilityException.practitionerId, practitionerId))
      .orderBy(availabilityException.startsAt);

    return results.map((exception) => ({
      id: exception.id,
      kind: exception.kind,
      startsAt: exception.startsAt,
      endsAt: exception.endsAt,
      reason: exception.reason,
      createdAt: exception.createdAt,
    }));
  }

  async updateAvailabilityException(
    practitionerId: string,
    exceptionId: string,
    dto: UpdateAvailabilityExceptionDto,
  ): Promise<{
    id: string;
    kind: 'block' | 'override';
    startsAt: Date;
    endsAt: Date;
    reason?: string | null;
  }> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if exception exists for this practitioner
    const [existingException] = await this.db
      .select()
      .from(availabilityException)
      .where(
        and(
          eq(availabilityException.practitionerId, practitionerId),
          eq(availabilityException.id, exceptionId),
        ),
      )
      .limit(1);

    if (!existingException) {
      throw new NotFoundException('Availability exception not found');
    }

    const [updated] = await this.db
      .update(availabilityException)
      .set({
        kind: dto.kind ?? existingException.kind,
        startsAt: dto.startsAt ?? existingException.startsAt,
        endsAt: dto.endsAt ?? existingException.endsAt,
        reason: dto.reason ?? existingException.reason,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(availabilityException.practitionerId, practitionerId),
          eq(availabilityException.id, exceptionId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error('Failed to update availability exception');
    }

    return {
      id: updated.id,
      kind: updated.kind,
      startsAt: updated.startsAt,
      endsAt: updated.endsAt,
      reason: updated.reason,
    };
  }

  async deleteAvailabilityException(
    practitionerId: string,
    exceptionId: string,
  ): Promise<void> {
    // Verify practitioner exists
    const practitioner = await this.getPractitionerById(practitionerId);
    if (!practitioner) {
      throw new NotFoundException('Practitioner not found');
    }

    // Check if exception exists for this practitioner
    const [existingException] = await this.db
      .select()
      .from(availabilityException)
      .where(
        and(
          eq(availabilityException.practitionerId, practitionerId),
          eq(availabilityException.id, exceptionId),
        ),
      )
      .limit(1);

    if (!existingException) {
      throw new NotFoundException('Availability exception not found');
    }

    await this.db
      .delete(availabilityException)
      .where(
        and(
          eq(availabilityException.practitionerId, practitionerId),
          eq(availabilityException.id, exceptionId),
        ),
      );
  }

  // ========================================
  // CLIENT PREFERENCES (M3-T2)
  // ========================================

  async getClientProfileByUserId(userId: string) {
    const [profile] = await this.db
      .select()
      .from(clientProfile)
      .where(eq(clientProfile.userId, userId))
      .limit(1);
    return profile;
  }

  async getOrCreateClientProfile(userId: string) {
    let profile = await this.getClientProfileByUserId(userId);
    if (!profile) {
      const [newProfile] = await this.db
        .insert(clientProfile)
        .values({
          id: randomUUID(),
          userId,
        })
        .returning();
      profile = newProfile;
    }
    return profile;
  }

  async getClientPreferences(userId: string): Promise<{
    needCodes: string[];
    languageCodes: string[];
    sessionFormats: string[];
    preferredWeekdays: number[];
    budgetMinKobo: number | null;
    budgetMaxKobo: number | null;
    serviceIds: string[];
  }> {
    const profile = await this.getOrCreateClientProfile(userId);

    const [preference] = await this.db
      .select()
      .from(clientPreference)
      .where(eq(clientPreference.clientId, profile.id))
      .limit(1);

    const services = await this.db
      .select({ serviceId: clientPreferenceService.serviceId })
      .from(clientPreferenceService)
      .where(eq(clientPreferenceService.clientId, profile.id));

    if (!preference) {
      return {
        needCodes: [],
        languageCodes: [],
        sessionFormats: [],
        preferredWeekdays: [],
        budgetMinKobo: null,
        budgetMaxKobo: null,
        serviceIds: services.map((s) => s.serviceId),
      };
    }

    return {
      needCodes: preference.needCodes ?? [],
      languageCodes: preference.languageCodes ?? [],
      sessionFormats: preference.sessionFormats ?? [],
      preferredWeekdays: preference.preferredWeekdays ?? [],
      budgetMinKobo: preference.budgetMinKobo,
      budgetMaxKobo: preference.budgetMaxKobo,
      serviceIds: services.map((s) => s.serviceId),
    };
  }

  async updateClientPreferences(
    userId: string,
    dto: UpdateClientPreferenceDto,
  ): Promise<{
    needCodes: string[];
    languageCodes: string[];
    sessionFormats: string[];
    preferredWeekdays: number[];
    budgetMinKobo: number | null;
    budgetMaxKobo: number | null;
    serviceIds: string[];
  }> {
    const profile = await this.getOrCreateClientProfile(userId);

    return await this.db.transaction(async (tx) => {
      // Upsert client_preference
      const [existing] = await tx
        .select()
        .from(clientPreference)
        .where(eq(clientPreference.clientId, profile.id))
        .limit(1);

      if (existing) {
        await tx
          .update(clientPreference)
          .set({
            needCodes: dto.needCodes ?? existing.needCodes,
            languageCodes: dto.languageCodes ?? existing.languageCodes,
            sessionFormats: dto.sessionFormats ?? existing.sessionFormats,
            preferredWeekdays:
              dto.preferredWeekdays ?? existing.preferredWeekdays,
            budgetMinKobo:
              dto.budgetMinKobo !== undefined
                ? dto.budgetMinKobo
                : existing.budgetMinKobo,
            budgetMaxKobo:
              dto.budgetMaxKobo !== undefined
                ? dto.budgetMaxKobo
                : existing.budgetMaxKobo,
            updatedAt: new Date(),
          })
          .where(eq(clientPreference.clientId, profile.id));
      } else {
        await tx.insert(clientPreference).values({
          clientId: profile.id,
          needCodes: dto.needCodes ?? [],
          languageCodes: dto.languageCodes ?? [],
          sessionFormats: dto.sessionFormats ?? [],
          preferredWeekdays: dto.preferredWeekdays ?? [],
          budgetMinKobo: dto.budgetMinKobo ?? null,
          budgetMaxKobo: dto.budgetMaxKobo ?? null,
        });
      }

      // Update services if provided
      if (dto.serviceIds !== undefined) {
        // Delete current preferences services
        await tx
          .delete(clientPreferenceService)
          .where(eq(clientPreferenceService.clientId, profile.id));

        // Insert new ones if any
        if (dto.serviceIds.length > 0) {
          await tx.insert(clientPreferenceService).values(
            dto.serviceIds.map((serviceId) => ({
              clientId: profile.id,
              serviceId,
            })),
          );
        }
      }

      // Fetch the updated preference and services
      const [updated] = await tx
        .select()
        .from(clientPreference)
        .where(eq(clientPreference.clientId, profile.id))
        .limit(1);

      const services = await tx
        .select({ serviceId: clientPreferenceService.serviceId })
        .from(clientPreferenceService)
        .where(eq(clientPreferenceService.clientId, profile.id));

      return {
        needCodes: updated?.needCodes ?? [],
        languageCodes: updated?.languageCodes ?? [],
        sessionFormats: updated?.sessionFormats ?? [],
        preferredWeekdays: updated?.preferredWeekdays ?? [],
        budgetMinKobo: updated?.budgetMinKobo ?? null,
        budgetMaxKobo: updated?.budgetMaxKobo ?? null,
        serviceIds: services.map((s) => s.serviceId),
      };
    });
  }

  // ========================================
  // M3-T4: Client Profile
  // ========================================

  async getClientProfile(userId: string): Promise<{
    bio: string | null;
    photoUrl: string | null;
    sessionLanguages: string[];
  }> {
    const profile = await this.getOrCreateClientProfile(userId);

    return {
      bio: profile.bio ?? null,
      photoUrl: profile.photoUrl ?? null,
      sessionLanguages: profile.sessionLanguages ?? [],
    };
  }

  async updateClientProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<{
    bio: string | null;
    photoUrl: string | null;
    sessionLanguages: string[];
  }> {
    // Verify user exists
    const [user] = await this.db
      .select()
      .from(authSchema.user)
      .where(eq(authSchema.user.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const profile = await this.getOrCreateClientProfile(userId);

    const [updated] = await this.db
      .update(clientProfile)
      .set({
        bio: dto.bio ?? null,
        photoUrl: dto.photoUrl ?? null,
        sessionLanguages: dto.sessionLanguages ?? [],
        updatedAt: new Date(),
      })
      .where(eq(clientProfile.id, profile.id))
      .returning();

    if (!updated) {
      throw new Error('Failed to update client profile');
    }

    return {
      bio: updated.bio ?? null,
      photoUrl: updated.photoUrl ?? null,
      sessionLanguages: updated.sessionLanguages ?? [],
    };
  }

  // ========================================
  // CLIENT: Practitioner Directory (M3-T3)
  // ========================================

  async searchPractitioners(
    dto: PractitionerFilterDto,
  ): Promise<SearchPractitionersResult> {
    const cacheKey = this.buildCacheKey(dto);
    const cached =
      await this.cacheService.get<SearchPractitionersResult>(cacheKey);

    if (cached) {
      return cached;
    }

    const { page = 1, limit = 20, ...filters } = dto;
    const offset = (page - 1) * limit;

    // Get candidate practitioner IDs based on specialty filter
    const specialtyCandidateIds = new Set<string>();
    if (filters.specialtyIds && filters.specialtyIds.length > 0) {
      const specialtyResults = await this.db
        .select({
          practitionerId: practitionerSpecialty.practitionerId,
        })
        .from(practitionerSpecialty)
        .where(
          inArray(practitionerSpecialty.specialtyId, filters.specialtyIds),
        );
      specialtyResults.forEach((r) =>
        specialtyCandidateIds.add(r.practitionerId),
      );
    }

    // Get candidate practitioner IDs based on language filter
    const languageCandidateIds = new Set<string>();
    if (filters.languageCodes && filters.languageCodes.length > 0) {
      const languageResults = await this.db
        .select({
          practitionerId: practitionerLanguage.practitionerId,
        })
        .from(practitionerLanguage)
        .where(
          inArray(practitionerLanguage.languageCode, filters.languageCodes),
        );
      languageResults.forEach((r) =>
        languageCandidateIds.add(r.practitionerId),
      );
    }

    // Get services for service type filter
    let serviceTypeFilter: Array<string> = [];
    if (filters.serviceType) {
      const servicesOfType = await this.db
        .select({ id: service.id })
        .from(service)
        .where(eq(service.serviceType, filters.serviceType));
      serviceTypeFilter = servicesOfType.map((s) => s.id);
    }

    // Build the main query conditions
    const mainQueryConditions = [
      eq(practitionerProfile.status, 'approved'),
      eq(practitionerService.active, true),
    ];
    if (serviceTypeFilter.length > 0) {
      mainQueryConditions.push(inArray(service.id, serviceTypeFilter));
    }

    // Build the main query - get approved practitioners with active services
    const practitioners = await this.db
      .select({
        id: practitionerProfile.id,
        userId: practitionerProfile.userId,
        profession: practitionerProfile.profession,
        bio: practitionerProfile.bio,
        timezone: practitionerProfile.timezone,
        status: practitionerProfile.status,
      })
      .from(practitionerProfile)
      .leftJoin(
        practitionerService,
        eq(practitionerService.practitionerId, practitionerProfile.id),
      )
      .leftJoin(service, eq(service.id, practitionerService.serviceId))
      .where(and(...mainQueryConditions))
      .limit(limit * 5) // Fetch more to account for filtering
      .offset(offset);

    if (practitioners.length === 0) {
      return {
        data: [],
        meta: { page, limit, total: 0, totalPages: 0 },
      };
    }

    // Create a map of practitioner profiles by ID
    const practitionerMap = new Map(
      practitioners.map((p) => [
        p.id,
        {
          id: p.id,
          userId: p.userId,
          profession: p.profession,
          bio: p.bio,
          timezone: p.timezone,
          status: p.status,
        },
      ]),
    );

    // Get unique practitioner IDs and user IDs
    const profileIds = [...practitionerMap.keys()];
    const userIds = [...new Set(practitioners.map((p) => p.userId))];

    // Get user info
    const users = await this.db
      .select({
        id: authSchema.user.id,
        name: authSchema.user.name,
      })
      .from(authSchema.user)
      .where(inArray(authSchema.user.id, userIds));

    const userMap = new Map(users.map((u) => [u.id, u.name]));

    // Get languages for these practitioners
    const languages = await this.db
      .select({
        practitionerId: practitionerLanguage.practitionerId,
        languageCode: practitionerLanguage.languageCode,
      })
      .from(practitionerLanguage)
      .where(inArray(practitionerLanguage.practitionerId, profileIds));

    const languagesByPractitioner = new Map<string, string[]>();
    for (const lang of languages) {
      const existing = languagesByPractitioner.get(lang.practitionerId) || [];
      existing.push(lang.languageCode);
      languagesByPractitioner.set(lang.practitionerId, existing);
    }

    // Get specialties for these practitioners
    const specialties = await this.db
      .select({
        practitionerId: practitionerSpecialty.practitionerId,
        specialtyId: practitionerSpecialty.specialtyId,
      })
      .from(practitionerSpecialty)
      .where(inArray(practitionerSpecialty.practitionerId, profileIds));

    const specialtiesByPractitioner = new Map<string, string[]>();
    for (const spec of specialties) {
      const existing = specialtiesByPractitioner.get(spec.practitionerId) || [];
      existing.push(spec.specialtyId);
      specialtiesByPractitioner.set(spec.practitionerId, existing);
    }

    // Get services for these practitioners
    const practitionerServices = await this.db
      .select({
        id: practitionerService.id,
        practitionerId: practitionerService.practitionerId,
        serviceId: practitionerService.serviceId,
        feeKobo: practitionerService.feeKobo,
        durationMinutes: practitionerService.durationMinutes,
        serviceCode: service.code,
        serviceName: service.name,
        serviceType: service.serviceType,
      })
      .from(practitionerService)
      .leftJoin(service, eq(service.id, practitionerService.serviceId))
      .where(
        and(
          eq(practitionerService.active, true),
          inArray(practitionerService.practitionerId, profileIds),
        ),
      );

    // Group services by practitioner
    const servicesByPractitioner = new Map<
      string,
      PractitionerServiceWithDetails[]
    >();
    for (const svc of practitionerServices as PractitionerServiceWithDetails[]) {
      const existing = servicesByPractitioner.get(svc.practitionerId) || [];
      existing.push({
        id: svc.id,
        practitionerId: svc.practitionerId,
        serviceId: svc.serviceId,
        serviceCode: svc.serviceCode,
        serviceName: svc.serviceName,
        serviceType: svc.serviceType,
        feeKobo: svc.feeKobo,
        durationMinutes: svc.durationMinutes,
      });
      servicesByPractitioner.set(svc.practitionerId, existing);
    }

    // Build result with filtering
    const results: Array<{
      id: string;
      userId: string;
      name: string;
      profession: string;
      bio: string | null;
      timezone: string;
      status: string;
      languages: string[];
      specialties: string[];
      services: Array<{
        id: string;
        serviceId: string;
        serviceCode: string | null;
        serviceName: string;
        serviceType: string;
        feeKobo: number;
        durationMinutes: number;
      }>;
      nextAvailableSlot: { startsAt: string; endsAt: string } | null;
      rankingScore: number;
    }> = [];

    // Get ratings for all potential practitioners
    const ratingMap =
      await this.reviewerRankingService.getPractitionerRatings(profileIds);

    // Build practitioners with all related data
    for (const [profileId, profile] of practitionerMap) {
      const userId = profile.userId;
      const practitionerLangs = languagesByPractitioner.get(profileId) || [];
      const practitionerSpecs = specialtiesByPractitioner.get(profileId) || [];
      const practitionerServicesList =
        servicesByPractitioner.get(profileId) || [];

      // Filter by specialty - only include practitioners who have all required specialties
      if (filters.specialtyIds && filters.specialtyIds.length > 0) {
        const hasAllSpecialties = filters.specialtyIds.every((specId) =>
          practitionerSpecs.includes(specId),
        );
        if (!hasAllSpecialties) continue;
      }

      // Filter by language - only include practitioners who speak all required languages
      if (filters.languageCodes && filters.languageCodes.length > 0) {
        const speaksAllLanguages = filters.languageCodes.every((langCode) =>
          practitionerLangs.includes(langCode),
        );
        if (!speaksAllLanguages) continue;
      }

      // Filter by fee range
      if (practitionerServicesList.length === 0) continue;
      const minFee = Math.min(
        ...practitionerServicesList.map((s) => s.feeKobo),
      );
      const maxFee = Math.max(
        ...practitionerServicesList.map((s) => s.feeKobo),
      );
      if (filters.feeMinKobo !== undefined && maxFee < filters.feeMinKobo)
        continue;
      if (filters.feeMaxKobo !== undefined && minFee > filters.feeMaxKobo)
        continue;

      // Calculate next available slot
      const rating = ratingMap.get(profileId);
      const ratingAvg = rating?.averageRating ?? undefined;

      // Use the first active service's duration for slot calculation
      // (In practice, we might want to sum all service durations or pick the longest)
      const durationMinutes =
        practitionerServicesList.length > 0
          ? Math.max(
              ...practitionerServicesList.map((s) => s.durationMinutes),
              30, // Default minimum duration
            )
          : 30;

      let nextAvailableSlot: { startsAt: string; endsAt: string } | null = null;
      if (practitionerServicesList.length > 0) {
        nextAvailableSlot = await this.slotCalculator.findNextAvailableSlot(
          profileId,
          durationMinutes,
        );
      }

      // Filter by availability window
      if (filters.availabilityWindowStart && filters.availabilityWindowEnd) {
        if (!nextAvailableSlot) continue; // No availability found

        const slotStart = new Date(nextAvailableSlot.startsAt);
        const slotTimeMinutes =
          slotStart.getUTCHours() * 60 + slotStart.getUTCMinutes();

        // Parse the window times as UTC from datetime strings
        const windowStartMinutes = this.parseDateTimeToUtcMinutes(
          filters.availabilityWindowStart,
        );
        const windowEndMinutes = this.parseDateTimeToUtcMinutes(
          filters.availabilityWindowEnd,
        );

        if (
          slotTimeMinutes < windowStartMinutes ||
          slotTimeMinutes >= windowEndMinutes
        ) {
          continue; // Slot is outside the preferred window
        }
      }

      // Calculate ranking score
      const rankingScore = this.rankingService.calculateOverallScore(
        profileId,
        {
          practitionerLangs,
          clientLangs: filters.languageCodes || [],
          practitionerServices: practitionerServicesList.map((s) => ({
            feeKobo: s.feeKobo,
          })),
          clientMinBudget: filters.feeMinKobo ?? null,
          clientMaxBudget: filters.feeMaxKobo ?? null,
          ratingAvg,
        },
      );

      results.push({
        id: profileId,
        userId,
        name: userMap.get(userId) || '',
        profession: profile.profession,
        bio: profile.bio,
        timezone: profile.timezone,
        status: profile.status,
        languages: practitionerLangs,
        specialties: practitionerSpecs,
        services: practitionerServicesList,
        nextAvailableSlot,
        rankingScore: rankingScore.totalScore,
      });
    }

    // Sort by ranking score (higher is better)
    results.sort((a, b) => b.rankingScore - a.rankingScore);

    // Apply pagination
    const total = results.length;
    const paginatedData = results.slice(offset, offset + limit);

    // Remove rankingScore from the final output (it's for sorting only)
    const data = paginatedData.map((r) => ({
      id: r.id,
      userId: r.userId,
      name: r.name,
      profession: r.profession,
      bio: r.bio,
      timezone: r.timezone,
      status: r.status,
      languages: r.languages,
      specialties: r.specialties,
      services: r.services,
      nextAvailableSlot: r.nextAvailableSlot,
    }));

    const result = {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.cacheService.set(cacheKey, result, 60); // 60 second TTL
    return result;
  }

  private buildCacheKey(dto: PractitionerFilterDto): string {
    const parts = [
      'practitioners',
      dto.serviceType || 'all',
      (dto.specialtyIds?.length ? dto.specialtyIds.sort().join(',') : 'none') ||
        'none',
      (dto.languageCodes?.length
        ? dto.languageCodes.sort().join(',')
        : 'none') || 'none',
      dto.availabilityWindowStart || 'any',
      dto.availabilityWindowEnd || 'any',
      dto.clientTimezone || 'none',
      dto.feeMinKobo?.toString() || 'any',
      dto.feeMaxKobo?.toString() || 'any',
      dto.onlyPublished?.toString() || 'true',
      dto.page.toString(),
      dto.limit.toString(),
    ];
    return `wellora:catalog:${parts.join(':')}`;
  }

  /**
   * Parse a datetime string to minutes since midnight UTC
   */
  private parseDateTimeToUtcMinutes(datetimeStr: string): number {
    const date = new Date(datetimeStr);
    const hours = date.getUTCHours();
    const minutes = date.getUTCMinutes();
    return hours * 60 + minutes;
  }

  async invalidatePractitionerCache(): Promise<void> {
    await this.cacheService.delPattern('wellora:catalog:practitioners:*');
  }

  // ========================================
  // M3-T1: Contact Detail Settings
  // ========================================

  async updateContactDetail(
    userId: string,
    dto: UpdateContactDetailDto,
  ): Promise<{ contactPhone: string | null }> {
    // Verify user exists
    const [user] = await this.db
      .select()
      .from(authSchema.user)
      .where(eq(authSchema.user.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get or create client profile
    const profile = await this.getOrCreateClientProfile(userId);

    const [updated] = await this.db
      .update(clientProfile)
      .set({
        contactPhone: dto.contactPhone ?? null,
        updatedAt: new Date(),
      })
      .where(eq(clientProfile.id, profile.id))
      .returning();

    if (!updated) {
      throw new Error('Failed to update contact detail');
    }

    return { contactPhone: updated.contactPhone };
  }

  // ========================================
  // M3-T11.1: Notification Preferences
  // ========================================

  async getNotificationPreferences(userId: string): Promise<
    Array<{
      type: string;
      channel: string;
      enabled: boolean;
    }>
  > {
    // Verify user exists
    const [user] = await this.db
      .select()
      .from(authSchema.user)
      .where(eq(authSchema.user.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const preferences = await this.db
      .select()
      .from(notificationPreference)
      .where(eq(notificationPreference.userId, userId))
      .orderBy(notificationPreference.type, notificationPreference.channel);

    return preferences.map((pref) => ({
      type: pref.type,
      channel: pref.channel,
      enabled: pref.enabled,
    }));
  }

  async updateNotificationPreferences(
    userId: string,
    dto: BatchUpdateNotificationPreferencesDto,
  ): Promise<
    Array<{
      type: string;
      channel: string;
      enabled: boolean;
    }>
  > {
    // Verify user exists
    const [user] = await this.db
      .select()
      .from(authSchema.user)
      .where(eq(authSchema.user.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Use transaction for atomic update
    await this.db.transaction(async (tx) => {
      for (const pref of dto.preferences) {
        const [existing] = await tx
          .select()
          .from(notificationPreference)
          .where(
            and(
              eq(notificationPreference.userId, userId),
              eq(notificationPreference.type, pref.type),
              eq(notificationPreference.channel, pref.channel),
            ),
          )
          .limit(1);

        if (existing) {
          await tx
            .update(notificationPreference)
            .set({
              enabled: pref.enabled,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(notificationPreference.userId, userId),
                eq(notificationPreference.type, pref.type),
                eq(notificationPreference.channel, pref.channel),
              ),
            );
        } else {
          await tx.insert(notificationPreference).values({
            id: randomUUID(),
            userId,
            type: pref.type,
            channel: pref.channel,
            enabled: pref.enabled,
          });
        }
      }
    });

    return this.getNotificationPreferences(userId);
  }
}
