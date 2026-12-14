import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CancelSessionDto } from './dto/cancel-session.dto';
import { JoinSessionDto } from './dto/join-session.dto';
import { RecordAttendanceDto } from './dto/record-attendance.dto';
import { RecordOutcomeDto } from './dto/record-outcome.dto';
import type { BookingStatus } from '../bookings/booking.schema';

@Controller({
  path: '',
  version: '1',
})
@UseGuards(RolesGuard)
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  // ========================================
  // M4-T1: Session Booking Creation
  // ========================================

  @Post('clients/me/sessions')
  @Roles('client')
  async createSession(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: CreateSessionDto,
  ) {
    return this.sessionsService.createSession(user.id, dto);
  }

  // ========================================
  // M4-T2: Session Management
  // ========================================

  @Get('clients/me/sessions')
  @Roles('client')
  async listClientSessions(
    @CurrentUser() user: { id: string; role: string },
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.sessionsService.listClientSessions(user.id, {
      status,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
  }

  @Patch('clients/me/sessions/:id/cancel')
  @Roles('client')
  async cancelSession(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
    @Body() dto: CancelSessionDto,
  ) {
    return this.sessionsService.cancelSession(user.id, id, dto);
  }

  // ========================================
  // M4-T3: Practitioner Session Management
  // ========================================

  @Get('practitioners/me/sessions')
  @Roles('practitioner')
  async listPractitionerSessions(
    @CurrentUser() user: { id: string; role: string },
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.sessionsService.listPractitionerSessions(user.id, {
      status: status as BookingStatus | undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
  }

  // ========================================
  // M5-T2: Join flow
  // ========================================

  @Post('clients/me/sessions/:id/join')
  @Roles('client')
  async joinSessionAsClient(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
    @Body() dto: JoinSessionDto,
  ) {
    return this.sessionsService.joinSession(user.id, id, dto);
  }

  @Post('practitioners/me/sessions/:id/join')
  @Roles('practitioner')
  async joinSessionAsPractitioner(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
    @Body() dto: JoinSessionDto,
  ) {
    return this.sessionsService.joinSession(user.id, id, dto);
  }

  @Get('clients/me/sessions/:id/prejoin-check')
  @Roles('client')
  async prejoinCheckAsClient(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.getPrejoinCheck(user.id, id, 'client');
  }

  @Get('practitioners/me/sessions/:id/prejoin-check')
  @Roles('practitioner')
  async prejoinCheckAsPractitioner(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.getPrejoinCheck(user.id, id, 'practitioner');
  }

  // ========================================
  // M5-T3: Attendance and outcomes
  // ========================================

  @Post('clients/me/sessions/:id/attendance')
  @Roles('client')
  async recordClientAttendance(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
    @Body() dto: RecordAttendanceDto,
  ) {
    return this.sessionsService.recordAttendance(user.id, id, dto, 'client');
  }

  @Post('practitioners/me/sessions/:id/attendance')
  @Roles('practitioner')
  async recordPractitionerAttendance(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
    @Body() dto: RecordAttendanceDto,
  ) {
    return this.sessionsService.recordAttendance(
      user.id,
      id,
      dto,
      'practitioner',
    );
  }

  @Get('clients/me/sessions/:id/attendance')
  @Roles('client')
  async getSessionAttendanceAsClient(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.getSessionAttendance(user.id, id, 'client');
  }

  @Get('practitioners/me/sessions/:id/attendance')
  @Roles('practitioner')
  async getSessionAttendanceAsPractitioner(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.getSessionAttendance(
      user.id,
      id,
      'practitioner',
    );
  }

  @Post('practitioners/me/sessions/:id/outcome')
  @Roles('practitioner')
  async recordSessionOutcome(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
    @Body() dto: RecordOutcomeDto,
  ) {
    return this.sessionsService.recordOutcome(user.id, id, dto);
  }

  @Post('admin/sessions/:id/outcome')
  @Roles('admin')
  async recordSessionOutcomeByAdmin(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
    @Body() dto: RecordOutcomeDto,
  ) {
    return this.sessionsService.recordOutcome(user.id, id, dto, user.id);
  }

  @Get('clients/me/sessions/:id/outcome')
  @Roles('client')
  async getSessionOutcomeAsClient(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.getSessionOutcome(user.id, id, 'client');
  }

  @Get('practitioners/me/sessions/:id/outcome')
  @Roles('practitioner')
  async getSessionOutcomeAsPractitioner(
    @CurrentUser() user: { id: string; role: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.getSessionOutcome(user.id, id, 'practitioner');
  }
}
