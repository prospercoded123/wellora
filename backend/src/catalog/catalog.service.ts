import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import { and, desc, eq, isNotNull, not } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { authSchema } from '../auth/auth.schema';
import { catalogSchema } from './catalog.schema';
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

// Re-export catalog schema for convenience
export const {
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
} = catalogSchema;

const PRACTITIONER_INVITATION_EXPIRY_HOURS = 72;

@Injectable()
export class CatalogService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly notificationsService: NotificationsService,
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
    const tokenHash = await this.hashToken(token);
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
    const newTokenHash = await this.hashToken(newToken);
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
    const tokenHash = await this.hashToken(token);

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
    const tokenHash = await this.hashToken(token);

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
    reviewerId: string,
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
          reviewerId,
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
  private async hashToken(token: string): Promise<string> {
    const crypto = await import('node:crypto');
    return crypto.createHash('sha256').update(token).digest('hex');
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
}
