import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import {
  CreatePractitionerInvitationDto,
  AcceptInvitationDto,
  VerificationDecisionDto,
} from './dto/create-practitioner-invitation.dto';
import {
  GetPresignedUploadUrlDto,
  ConfirmUploadDto,
} from './dto/upload-evidence.dto';
import { CatalogService } from './catalog.service';

@Controller({
  path: '',
  version: '1',
})
@UseGuards(RolesGuard)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // ========================================
  // ADMIN: Practitioner Invitations
  // ========================================

  @Post('admin/practitioners/invitations')
  @Roles('admin')
  async createPractitionerInvitation(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: CreatePractitionerInvitationDto,
  ) {
    return this.catalogService.createPractitionerInvitation(user.id, dto);
  }

  @Get('admin/practitioners/invitations')
  @Roles('admin')
  async listPractitionerInvitations(
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.catalogService.listPractitionerInvitations(user.id);
  }

  @Post('admin/practitioners/invitations/:id/resend')
  @Roles('admin')
  async resendInvitation(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.catalogService.resendPractitionerInvitation(user.id, id);
  }

  @Post('admin/practitioners/invitations/:id/revoke')
  @Roles('admin')
  async revokeInvitation(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.catalogService.revokePractitionerInvitation(user.id, id);
  }

  // ========================================
  // PRACTITIONER: Accept Invitation
  // ========================================

  @Get('practitioners/invitations/verify/:token')
  async verifyInvitationToken(@Param('token') token: string) {
    return this.catalogService.verifyInviteToken(token);
  }

  @Post('practitioners/invitations/accept')
  async acceptInvitation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: AcceptInvitationDto,
  ) {
    if (!req.welloraUser) {
      throw new UnauthorizedException('Authentication required');
    }

    return this.catalogService.acceptInvitation(
      req.welloraUser.id, // Firebase UID
      dto.token,
    );
  }

  // ========================================
  // PRACTITIONER & ADMIN: Verification Checklist
  // ========================================

  @Get('practitioners/checklist')
  @Roles('practitioner', 'admin')
  async getVerificationChecklist(
    @Query('profession') profession: string,
  ) {
    return this.catalogService.getVerificationChecklist(profession);
  }

  // ========================================
  // PRACTITIONER: Evidence Upload
  // ========================================

  @Post('practitioners/:id/evidence/upload-url')
  @Roles('practitioner')
  async getPresignedUploadUrl(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') practitionerId: string,
    @Body() dto: GetPresignedUploadUrlDto,
  ) {
    return this.catalogService.getPresignedUploadUrl(practitionerId, dto);
  }

  @Post('practitioners/:id/evidence/confirm')
  @Roles('practitioner')
  async confirmEvidenceUpload(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') practitionerId: string,
    @Body() dto: ConfirmUploadDto,
  ) {
    return this.catalogService.confirmEvidenceUpload(practitionerId, dto);
  }

  @Get('admin/practitioners/:id/evidence')
  @Roles('admin')
  async listEvidenceForPractitioner(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') practitionerId: string,
  ) {
    return this.catalogService.listEvidenceForPractitioner(user.id, practitionerId);
  }

  @Get('admin/evidence/:id/download-url')
  @Roles('admin')
  async getEvidenceDownloadUrl(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') documentId: string,
  ) {
    return this.catalogService.getEvidenceDownloadUrl(user.id, documentId);
  }

  // ========================================
  // ADMIN: Verification Decision
  // ========================================

  @Post('admin/practitioners/:id/verification-decision')
  @Roles('admin')
  async submitVerificationDecision(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') practitionerId: string,
    @Body() dto: VerificationDecisionDto,
  ) {
    return this.catalogService.submitVerificationDecision(user.id, practitionerId, dto);
  }
}