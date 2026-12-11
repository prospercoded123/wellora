import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Patch,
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
  CreatePractitionerServiceDto,
  UpdatePractitionerServiceDto,
  LinkSpecialtyDto,
} from './dto/practitioner-service.dto';
import { UpdateContactDetailDto } from './dto/contact-detail.dto';
import { BatchUpdateNotificationPreferencesDto } from './dto/notification-preference.dto';
import { UpdateProfileDto } from './dto/profile.dto';
import type { AuthSession } from '../auth/auth.service';
import {
  CreateAvailabilityRuleDto,
  UpdateAvailabilityRuleDto,
  CreateAvailabilityExceptionDto,
  UpdateAvailabilityExceptionDto,
} from './dto/availability.dto';
import { UpdateClientPreferenceDto } from './dto/client-preference.dto';
import {
  GetPresignedUploadUrlDto,
  ConfirmUploadDto,
} from './dto/upload-evidence.dto';
import { PractitionerFilterDto } from './dto/practitioner-filter.dto';
import { CatalogService } from './catalog.service';

@Controller({
  path: '',
  version: '1',
})
@UseGuards(RolesGuard)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // ========================================
  // CLIENT: Preferences (M3-T2)
  // ========================================

  @Get('clients/me/preferences')
  @Roles('client')
  async getClientPreferences(
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.catalogService.getClientPreferences(user.id);
  }

  @Patch('clients/me/preferences')
  @Roles('client')
  async updateClientPreferences(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: UpdateClientPreferenceDto,
  ) {
    return this.catalogService.updateClientPreferences(user.id, dto);
  }

  // ========================================
  // M3-T1: Contact-detail settings
  // ========================================

  @Patch('clients/me/contact-detail')
  @Roles('client')
  async updateContactDetail(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: UpdateContactDetailDto,
  ) {
    return this.catalogService.updateContactDetail(user.id, dto);
  }

  // ========================================
  // M3-T11.1: Notification preferences
  // ========================================

  @Get('clients/me/notification-preferences')
  @Roles('client')
  async getNotificationPreferences(
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.catalogService.getNotificationPreferences(user.id);
  }

  @Patch('clients/me/notification-preferences')
  @Roles('client')
  async updateNotificationPreferences(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: BatchUpdateNotificationPreferencesDto,
  ) {
    return this.catalogService.updateNotificationPreferences(user.id, dto);
  }

  // ========================================
  // M3-T4: Client Profile
  // ========================================

  @Get('clients/me/profile')
  @Roles('client')
  async getClientProfile(@CurrentUser() user: { id: string; role: string }) {
    return this.catalogService.getClientProfile(user.id);
  }

  @Patch('clients/me/profile')
  @Roles('client')
  async updateClientProfile(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.catalogService.updateClientProfile(user.id, dto);
  }

  // ========================================
  // CLIENT: Practitioner Directory (M3-T3)
  // ========================================

  @Get('practitioners')
  @Roles('client')
  async searchPractitioners(@Query() dto: PractitionerFilterDto) {
    return this.catalogService.searchPractitioners(dto);
  }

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
  async listPractitionerInvitations() {
    return this.catalogService.listPractitionerInvitations();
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
  async getVerificationChecklist(@Query('profession') profession: string) {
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
    return this.catalogService.listEvidenceForPractitioner(
      user.id,
      practitionerId,
    );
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
    @CurrentUser() user: AuthSession['user'],
    @Param('id') practitionerId: string,
    @Body() dto: VerificationDecisionDto,
  ) {
    return this.catalogService.submitVerificationDecision(
      user,
      practitionerId,
      dto,
    );
  }

  // ========================================
  // PRACTITIONER: Profile/Services Management (M2-T6)
  // ========================================

  @Post('practitioners/me/services')
  @Roles('practitioner')
  async createPractitionerService(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: CreatePractitionerServiceDto,
  ) {
    // Get practitioner profile from user
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.createPractitionerService(practitioner.id, dto);
  }

  @Get('practitioners/me/services')
  @Roles('practitioner')
  async listPractitionerServices(
    @CurrentUser() user: { id: string; role: string },
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.listPractitionerServices(practitioner.id);
  }

  @Patch('practitioners/me/services/:serviceId')
  @Roles('practitioner')
  async updatePractitionerService(
    @CurrentUser() user: { id: string; role: string },
    @Param('serviceId') serviceId: string,
    @Body() dto: UpdatePractitionerServiceDto,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.updatePractitionerService(
      practitioner.id,
      serviceId,
      dto,
    );
  }

  @Delete('practitioners/me/services/:serviceId')
  @Roles('practitioner')
  async deletePractitionerService(
    @CurrentUser() user: { id: string; role: string },
    @Param('serviceId') serviceId: string,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    await this.catalogService.deletePractitionerService(
      practitioner.id,
      serviceId,
    );
  }

  @Post('practitioners/me/specialties')
  @Roles('practitioner')
  async linkSpecialty(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: LinkSpecialtyDto,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.linkSpecialty(practitioner.id, dto);
  }

  @Delete('practitioners/me/specialties/:specialtyId')
  @Roles('practitioner')
  async unlinkSpecialty(
    @CurrentUser() user: { id: string; role: string },
    @Param('specialtyId') specialtyId: string,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    await this.catalogService.unlinkSpecialty(practitioner.id, specialtyId);
  }

  // ========================================
  // PRACTITIONER: Availability Rules (M2-T7)
  // ========================================

  @Post('practitioners/me/availability-rules')
  @Roles('practitioner')
  async createAvailabilityRule(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: CreateAvailabilityRuleDto,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.createAvailabilityRule(practitioner.id, dto);
  }

  @Get('practitioners/me/availability-rules')
  @Roles('practitioner')
  async listAvailabilityRules(
    @CurrentUser() user: { id: string; role: string },
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.listAvailabilityRules(practitioner.id);
  }

  @Patch('practitioners/me/availability-rules/:ruleId')
  @Roles('practitioner')
  async updateAvailabilityRule(
    @CurrentUser() user: { id: string; role: string },
    @Param('ruleId') ruleId: string,
    @Body() dto: UpdateAvailabilityRuleDto,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.updateAvailabilityRule(
      practitioner.id,
      ruleId,
      dto,
    );
  }

  @Delete('practitioners/me/availability-rules/:ruleId')
  @Roles('practitioner')
  async deleteAvailabilityRule(
    @CurrentUser() user: { id: string; role: string },
    @Param('ruleId') ruleId: string,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    await this.catalogService.deleteAvailabilityRule(practitioner.id, ruleId);
  }

  @Post('practitioners/me/availability-exceptions')
  @Roles('practitioner')
  async createAvailabilityException(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: CreateAvailabilityExceptionDto,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.createAvailabilityException(
      practitioner.id,
      user.id,
      dto,
    );
  }

  @Get('practitioners/me/availability-exceptions')
  @Roles('practitioner')
  async listAvailabilityExceptions(
    @CurrentUser() user: { id: string; role: string },
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.listAvailabilityExceptions(practitioner.id);
  }

  @Patch('practitioners/me/availability-exceptions/:exceptionId')
  @Roles('practitioner')
  async updateAvailabilityException(
    @CurrentUser() user: { id: string; role: string },
    @Param('exceptionId') exceptionId: string,
    @Body() dto: UpdateAvailabilityExceptionDto,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    return this.catalogService.updateAvailabilityException(
      practitioner.id,
      exceptionId,
      dto,
    );
  }

  @Delete('practitioners/me/availability-exceptions/:exceptionId')
  @Roles('practitioner')
  async deleteAvailabilityException(
    @CurrentUser() user: { id: string; role: string },
    @Param('exceptionId') exceptionId: string,
  ) {
    const practitioner = await this.catalogService['getPractitionerByUserId'](
      user.id,
    );
    if (!practitioner) {
      throw new NotFoundException('Practitioner profile not found');
    }
    await this.catalogService.deleteAvailabilityException(
      practitioner.id,
      exceptionId,
    );
  }
}
