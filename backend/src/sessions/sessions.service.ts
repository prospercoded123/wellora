import {
  ConflictException,
  Injectable,
  Inject,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { and, desc, eq, gt, lt, or, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { authSchema } from '../auth/auth.schema';
import {
  clientProfile,
  practitionerProfile,
  practitionerService,
  service,
} from '../catalog/catalog.schema';
import { booking, bookingEvent } from '../bookings/booking.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { PaymentsService } from '../payments/payments.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CancelSessionDto } from './dto/cancel-session.dto';
import { JoinSessionDto } from './dto/join-session.dto';
import type { BookingStatus } from '../bookings/booking.schema';
import { DailyService } from '../video/daily.service';
import { videoRoom, attendanceEvent, sessionOutcome } from './session.schema';
import type { RecordAttendanceDto } from './dto/record-attendance.dto';
import type { RecordOutcomeDto } from './dto/record-outcome.dto';

export type NotificationType =
  | 'account_update'
  | 'verification_update'
  | 'invitation_sent'
  | 'booking_update'
  | 'booking_reminder'
  | 'payment_update'
  | 'refund_update'
  | 'recurring_payment_failed'
  | 'new_message'
  | 'licence_expiry'
  | 'test_completion'
  | 'review_prompt';

@Injectable()
export class SessionsService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly notificationsService: NotificationsService,
    private readonly paymentsService: PaymentsService,
    private readonly dailyService: DailyService,
  ) {}

  async createSession(
    clientId: string,
    dto: CreateSessionDto,
  ): Promise<{
    id: string;
    status: BookingStatus;
    startsAt: Date;
    endsAt: Date;
    practitionerId: string;
    serviceId: string;
    feeKobo: number;
    payment: {
      paymentId: string;
      clientSecret: string;
      authorizationUrl?: string;
      accessCode?: string;
    };
  }> {
    // Verify client exists and is active
    const [client] = await this.db
      .select()
      .from(authSchema.user)
      .where(eq(authSchema.user.id, clientId))
      .limit(1);

    if (!client || client.status !== 'active') {
      throw new UnauthorizedException('Client not found or not active');
    }

    // Get client profile
    const [clientProfileRecord] = await this.db
      .select()
      .from(clientProfile)
      .where(eq(clientProfile.userId, clientId))
      .limit(1);

    if (!clientProfileRecord) {
      throw new NotFoundException('Client profile not found');
    }

    // Verify practitioner exists and is approved
    const [practitioner] = await this.db
      .select()
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, dto.practitionerId))
      .limit(1);

    if (!practitioner || practitioner.status !== 'approved') {
      throw new NotFoundException('Practitioner not found or not approved');
    }

    // Get the practitioner service with fee info
    const [practitionerSvc] = await this.db
      .select()
      .from(practitionerService)
      .where(
        and(
          eq(practitionerService.practitionerId, dto.practitionerId),
          eq(practitionerService.serviceId, dto.serviceId),
          eq(practitionerService.active, true),
        ),
      )
      .limit(1);

    if (!practitionerSvc) {
      throw new NotFoundException(
        'Service not found or not active for this practitioner',
      );
    }

    // Get service details
    const [svc] = await this.db
      .select()
      .from(service)
      .where(eq(service.id, dto.serviceId))
      .limit(1);

    if (!svc) {
      throw new NotFoundException('Service not found');
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(
      startsAt.getTime() + practitionerSvc.durationMinutes * 60 * 1000,
    );

    // Check for booking conflicts with confirmed bookings
    // A conflict occurs when: same practitioner, confirmed status, and time ranges overlap
    // Time ranges overlap when: newStart < existingEnd AND newEnd > existingStart
    const conflictingBooking = await this.db
      .select()
      .from(booking)
      .where(
        and(
          eq(booking.practitionerId, dto.practitionerId),
          eq(booking.status, 'confirmed'),
          lt(booking.startsAt, endsAt),
          gt(booking.endsAt, startsAt),
        ),
      )
      .limit(1);

    if (conflictingBooking.length > 0) {
      throw new ConflictException({
        error: {
          code: 'TIME_CONFLICT',
          message: 'Session time conflicts with an existing confirmed booking',
        },
      });
    }

    // Create booking with awaiting_payment status (payment created in advance)
    const timezoneSnapshot = practitioner.timezone ?? 'Africa/Lagos';
    const priceKobo = practitionerSvc.feeKobo;

    // Create booking first with held status (requires payment confirmation)
    const bookingRecord = await this.db.transaction(async (tx) => {
      const [newBooking] = await tx
        .insert(booking)
        .values({
          id: randomUUID(),
          clientId,
          practitionerId: dto.practitionerId,
          practitionerServiceId: practitionerSvc.id,
          status: 'held' as BookingStatus,
          startsAt,
          endsAt,
          timezoneSnapshot,
          priceKobo,
          currency: 'NGN',
          holdExpiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minute hold
        })
        .returning();

      if (!newBooking) {
        throw new Error('Failed to create booking');
      }

      // Create booking event for audit
      await tx.insert(bookingEvent).values({
        id: randomUUID(),
        bookingId: newBooking.id,
        eventType: 'created',
        fromStatus: null,
        toStatus: 'held',
        metadata: {
          serviceId: dto.serviceId,
          clientNotes: dto.clientNotes ?? null,
        } as Record<string, unknown>,
      });

      return newBooking;
    });

    // Create payment intent (transitions booking from held to awaiting_payment)
    const paymentIntent = await this.paymentsService.createPaymentIntent(
      bookingRecord.id,
      clientId,
      priceKobo,
    );

    // Queue notification to practitioner
    await this.notificationsService.send({
      userId: practitioner.userId,
      type: 'booking_update',
      resourceType: 'booking',
      resourceId: bookingRecord.id,
    });

    // Return the updated booking status (awaiting_payment after payment creation)
    const updatedBooking = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingRecord.id))
      .limit(1);

    return {
      id: bookingRecord.id,
      status: updatedBooking[0]?.status ?? 'awaiting_payment',
      startsAt: bookingRecord.startsAt,
      endsAt: bookingRecord.endsAt,
      practitionerId: dto.practitionerId,
      serviceId: dto.serviceId,
      feeKobo: priceKobo,
      payment: {
        paymentId: paymentIntent.paymentId,
        clientSecret: paymentIntent.clientSecret,
        authorizationUrl: `https://paystack.com/pay/${paymentIntent.paymentId}`,
      },
    };
  }

  async listClientSessions(
    clientId: string,
    options: { status?: string; limit?: number; offset?: number },
  ): Promise<{
    data: Array<{
      id: string;
      status: string;
      startsAt: Date;
      endsAt: Date;
      practitionerName: string | null;
      serviceName: string | null;
      feeKobo: number;
      timezone: string;
    }>;
    meta: {
      page: number;
      limit: number;
      total: number;
    };
  }> {
    // Verify client exists
    const [client] = await this.db
      .select()
      .from(authSchema.user)
      .where(eq(authSchema.user.id, clientId))
      .limit(1);

    if (!client) {
      throw new NotFoundException('Client not found');
    }

    const limit = options.limit ?? 20;
    const offset = options.offset ?? 0;

    const results = await this.db
      .select({
        id: booking.id,
        status: booking.status,
        startsAt: booking.startsAt,
        endsAt: booking.endsAt,
        feeKobo: booking.priceKobo,
        timezone: booking.timezoneSnapshot,
        practitionerName: practitionerProfile.profession,
        serviceName: service.name,
      })
      .from(booking)
      .leftJoin(
        practitionerProfile,
        eq(practitionerProfile.id, booking.practitionerId),
      )
      .leftJoin(
        practitionerService,
        eq(practitionerService.id, booking.practitionerServiceId),
      )
      .leftJoin(service, eq(service.id, practitionerService.serviceId))
      .where(
        and(
          eq(booking.clientId, clientId),
          options.status
            ? sql`${booking.status} = ${options.status}`
            : undefined,
        ),
      )
      .orderBy(desc(booking.startsAt))
      .limit(limit + offset)
      .offset(offset);

    const total = results.length;
    const data = results.slice(offset);

    return {
      data,
      meta: {
        page: Math.ceil(offset / limit) + 1,
        limit,
        total,
      },
    };
  }

  async cancelSession(
    clientId: string,
    bookingId: string,
    dto: CancelSessionDto,
  ): Promise<{
    id: string;
    status: BookingStatus;
    cancelledAt: Date | null;
    cancelReasonCode: string | null;
    refund?: {
      refundRequestID: string;
      refundablePercentage: number;
      amountKobo: number;
    };
  }> {
    // Verify client owns this booking (held or awaiting_payment status)
    const [existingBooking] = await this.db
      .select()
      .from(booking)
      .where(
        and(
          eq(booking.id, bookingId),
          eq(booking.clientId, clientId),
          or(
            eq(booking.status, 'held'),
            eq(booking.status, 'awaiting_payment'),
          ),
        ),
      )
      .limit(1);

    if (!existingBooking) {
      throw new NotFoundException('Booking not found or already processed');
    }

    // Check if session has started
    if (existingBooking.startsAt <= new Date()) {
      throw new ConflictException({
        error: {
          code: 'SESSION_STARTED',
          message: 'Cannot cancel a session that has already started',
        },
      });
    }

    // Create booking event for audit before updating status
    await this.db.insert(bookingEvent).values({
      id: randomUUID(),
      bookingId: bookingId,
      actorId: clientId,
      eventType: 'cancelled',
      fromStatus: existingBooking.status,
      toStatus: 'cancelled',
      reasonCode: dto.reasonCode,
    });

    // Check if there's a payment to refund
    const payment = await this.paymentsService.getPaymentByBookingId(bookingId);

    let refundInfo:
      | {
          refundRequestID: string;
          refundablePercentage: number;
          amountKobo: number;
        }
      | undefined;

    // Process refund if payment exists and was successful
    // Only refund if payment has actually been completed
    if (payment && payment.status === 'succeeded') {
      try {
        const refundResult = await this.paymentsService.createRefundRequest(
          bookingId,
          clientId,
          dto.reasonCode ?? 'client_requested',
          dto.reasonText ?? undefined,
        );

        refundInfo = {
          refundRequestID: refundResult.refundRequestId,
          refundablePercentage: refundResult.calculation.refundablePercentage,
          amountKobo: refundResult.calculation.amountKobo,
        };
      } catch (error) {
        // Log error but don't fail the cancellation
        console.error('Refund request failed:', error);
      }
    } else if (payment && payment.status === 'pending') {
      // If payment was created but not confirmed, just cancel the booking
      // No refund needed since payment was never completed
      await this.paymentsService.updatePaymentFailureForCancelledBooking(
        payment.id,
        'booking_cancelled',
      );
    }

    // Update booking status to cancelled
    const [updatedBooking] = await this.db
      .update(booking)
      .set({
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelReasonCode: dto.reasonCode,
        cancelReasonText: dto.reasonText,
        updatedAt: new Date(),
      })
      .where(eq(booking.id, bookingId))
      .returning();

    // Queue notification to practitioner
    const [practitionerProfileRecord] = await this.db
      .select()
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, existingBooking.practitionerId))
      .limit(1);

    if (practitionerProfileRecord) {
      await this.notificationsService.send({
        userId: practitionerProfileRecord.userId,
        type: 'booking_update',
        resourceType: 'booking',
        resourceId: bookingId,
      });
    }

    return {
      id: updatedBooking.id,
      status: updatedBooking.status,
      cancelledAt: updatedBooking.cancelledAt,
      cancelReasonCode: updatedBooking.cancelReasonCode,
      refund: refundInfo,
    };
  }

  async listPractitionerSessions(
    practitionerId: string,
    options: {
      status?: BookingStatus;
      limit?: number;
      offset?: number;
    },
  ): Promise<{
    data: Array<{
      id: string;
      clientId: string;
      clientName: string | null;
      clientEmail: string | null;
      status: BookingStatus;
      startsAt: Date;
      endsAt: Date;
      serviceName: string | null;
      feeKobo: number;
      timezone: string;
    }>;
    meta: {
      page: number;
      limit: number;
      total: number;
    };
  }> {
    // Verify practitioner exists and is approved
    const [practitioner] = await this.db
      .select()
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, practitionerId))
      .limit(1);

    if (!practitioner || practitioner.status !== 'approved') {
      throw new NotFoundException('Practitioner not found or not approved');
    }

    const limit = options.limit ?? 20;
    const offset = options.offset ?? 0;

    const results = await this.db
      .select({
        id: booking.id,
        clientId: booking.clientId,
        clientName: authSchema.user.name,
        clientEmail: authSchema.user.email,
        status: booking.status,
        startsAt: booking.startsAt,
        endsAt: booking.endsAt,
        serviceName: service.name,
        feeKobo: booking.priceKobo,
        timezone: booking.timezoneSnapshot,
      })
      .from(booking)
      .leftJoin(authSchema.user, eq(authSchema.user.id, booking.clientId))
      .leftJoin(
        practitionerService,
        eq(practitionerService.id, booking.practitionerServiceId),
      )
      .leftJoin(service, eq(service.id, practitionerService.serviceId))
      .where(
        and(
          eq(booking.practitionerId, practitionerId),
          options.status ? eq(booking.status, options.status) : undefined,
        ),
      )
      .orderBy(desc(booking.startsAt))
      .limit(limit + offset)
      .offset(offset);

    const total = results.length;
    const paginatedData = results.slice(offset);

    return {
      data: paginatedData.map((row) => ({
        id: row.id,
        clientId: row.clientId ?? '',
        clientName: row.clientName,
        clientEmail: row.clientEmail,
        status: row.status ?? 'held',
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        serviceName: row.serviceName,
        feeKobo: Number(row.feeKobo),
        timezone: row.timezone,
      })),
      meta: {
        page: Math.ceil(offset / limit) + 1,
        limit,
        total,
      },
    };
  }

  // ========================================
  // M5-T2: Join flow
  // ========================================

  async joinSession(
    userId: string,
    bookingId: string,
    dto: JoinSessionDto,
  ): Promise<{
    roomName: string;
    token: string;
    expiresAt: Date | null;
    roomUrl: string;
    prejoinCheck: {
      canJoin: boolean;
      checks: {
        roomExists: boolean;
        sessionStarted: boolean;
        sessionNotEnded: boolean;
        userAuthorized: boolean;
      };
    };
  }> {
    // Verify booking exists and is confirmed
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    if (bookingRecord.status !== 'confirmed') {
      throw new ConflictException({
        error: {
          code: 'SESSION_NOT_CONFIRMED',
          message: 'Session must be confirmed before joining',
        },
      });
    }

    // Verify user authorization based on role
    let userAuthorized = false;

    if (dto.role === 'client') {
      userAuthorized = bookingRecord.clientId === userId;
    } else {
      // practitioner role - verify user is the practitioner for this booking
      const [practitionerProfileRecord] = await this.db
        .select()
        .from(practitionerProfile)
        .where(eq(practitionerProfile.id, bookingRecord.practitionerId))
        .limit(1);
      userAuthorized = practitionerProfileRecord?.userId === userId;
    }

    // Pre-join connectivity checks
    const now = new Date();
    const sessionStarted = bookingRecord.startsAt <= now;
    const sessionNotEnded = bookingRecord.endsAt > now;

    // Check if video room exists
    const [videoRoomRecord] = await this.db
      .select()
      .from(videoRoom)
      .where(eq(videoRoom.bookingId, bookingId))
      .limit(1);

    const roomExists = !!videoRoomRecord;

    const prejoinCheck = {
      canJoin:
        userAuthorized && sessionStarted && sessionNotEnded && roomExists,
      checks: {
        roomExists,
        sessionStarted,
        sessionNotEnded,
        userAuthorized,
      },
    };

    if (!userAuthorized) {
      throw new UnauthorizedException('User not authorized for this session');
    }

    if (!sessionStarted) {
      throw new ConflictException({
        error: {
          code: 'SESSION_NOT_STARTED',
          message: 'Session has not started yet',
        },
      });
    }

    if (!sessionNotEnded) {
      throw new ConflictException({
        error: {
          code: 'SESSION_ENDED',
          message: 'Session has already ended',
        },
      });
    }

    if (!roomExists || !videoRoomRecord) {
      throw new NotFoundException('Video room not found for this session');
    }

    // Generate token for the user
    const role = dto.role;
    const token = await this.dailyService.generateToken(
      videoRoomRecord.providerRoomName,
      userId,
      role,
    );

    const roomUrl = `https://wellora.daily.co/${videoRoomRecord.providerRoomName}`;

    return {
      roomName: videoRoomRecord.providerRoomName,
      token,
      expiresAt: videoRoomRecord.expiresAt,
      roomUrl,
      prejoinCheck,
    };
  }

  async getPrejoinCheck(
    userId: string,
    bookingId: string,
    role: 'client' | 'practitioner',
  ): Promise<{
    canJoin: boolean;
    checks: {
      roomExists: boolean;
      sessionStarted: boolean;
      sessionNotEnded: boolean;
      userAuthorized: boolean;
    };
    roomName?: string;
    roomUrl?: string;
  }> {
    // Verify booking exists and is confirmed
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    if (bookingRecord.status !== 'confirmed') {
      return {
        canJoin: false,
        checks: {
          roomExists: false,
          sessionStarted: false,
          sessionNotEnded: false,
          userAuthorized: false,
        },
      };
    }

    // Verify user authorization based on role
    let userAuthorized = false;

    if (role === 'client') {
      userAuthorized = bookingRecord.clientId === userId;
    } else {
      const [practitionerProfileRecord] = await this.db
        .select()
        .from(practitionerProfile)
        .where(eq(practitionerProfile.id, bookingRecord.practitionerId))
        .limit(1);
      userAuthorized = practitionerProfileRecord?.userId === userId;
    }

    // Pre-join connectivity checks
    const now = new Date();
    const sessionStarted = bookingRecord.startsAt <= now;
    const sessionNotEnded = bookingRecord.endsAt > now;

    // Check if video room exists
    const [videoRoomRecord] = await this.db
      .select()
      .from(videoRoom)
      .where(eq(videoRoom.bookingId, bookingId))
      .limit(1);

    const roomExists = !!videoRoomRecord;

    return {
      canJoin:
        userAuthorized &&
        sessionStarted &&
        sessionNotEnded &&
        roomExists &&
        bookingRecord.status === 'confirmed',
      checks: {
        roomExists,
        sessionStarted,
        sessionNotEnded,
        userAuthorized,
      },
      roomName: videoRoomRecord?.providerRoomName,
      roomUrl: videoRoomRecord
        ? `https://wellora.daily.co/${videoRoomRecord.providerRoomName}`
        : undefined,
    };
  }

  // ========================================
  // M5-T3: Attendance and outcomes
  // ========================================

  async recordAttendance(
    userId: string,
    bookingId: string,
    dto: RecordAttendanceDto,
    role: 'client' | 'practitioner',
  ): Promise<{
    success: boolean;
    attendance: {
      id: string;
      eventType: 'joined' | 'left';
      occurredAt: Date;
    };
  }> {
    // Verify booking exists and is confirmed
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    if (bookingRecord.status !== 'confirmed') {
      throw new ConflictException({
        error: {
          code: 'SESSION_NOT_CONFIRMED',
          message: 'Cannot record attendance for non-confirmed session',
        },
      });
    }

    // Verify user authorization based on role
    if (role === 'client') {
      if (bookingRecord.clientId !== userId) {
        throw new UnauthorizedException('User not authorized for this session');
      }
    } else {
      const [practitionerProfileRecord] = await this.db
        .select()
        .from(practitionerProfile)
        .where(eq(practitionerProfile.id, bookingRecord.practitionerId))
        .limit(1);

      if (practitionerProfileRecord?.userId !== userId) {
        throw new UnauthorizedException('User not authorized for this session');
      }
    }

    // Get video room record
    const [videoRoomRecord] = await this.db
      .select()
      .from(videoRoom)
      .where(eq(videoRoom.bookingId, bookingId))
      .limit(1);

    if (!videoRoomRecord) {
      throw new NotFoundException('Video room not found for this session');
    }

    // Record attendance event
    const occurredAt = dto.occurredAt ?? new Date();

    const [savedEvent] = await this.db
      .insert(attendanceEvent)
      .values({
        id: randomUUID(),
        roomId: videoRoomRecord.id,
        providerEventId: dto.providerEventId,
        participantRole: role,
        eventType: dto.eventType,
        occurredAt,
      })
      .returning();

    return {
      success: true,
      attendance: {
        id: savedEvent.id,
        eventType: savedEvent.eventType,
        occurredAt: savedEvent.occurredAt,
      },
    };
  }

  async getSessionAttendance(
    userId: string,
    bookingId: string,
    role: 'client' | 'practitioner',
  ): Promise<{
    joinedAt?: Date;
    leftAt?: Date;
    durationMinutes?: number;
    clientJoined: boolean;
    practitionerJoined: boolean;
    clientLeft: boolean;
    practitionerLeft: boolean;
  }> {
    // Verify booking exists
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    // Verify user authorization
    if (role === 'client') {
      if (bookingRecord.clientId !== userId) {
        throw new UnauthorizedException('User not authorized for this session');
      }
    } else {
      const [practitionerProfileRecord] = await this.db
        .select()
        .from(practitionerProfile)
        .where(eq(practitionerProfile.id, bookingRecord.practitionerId))
        .limit(1);

      if (practitionerProfileRecord?.userId !== userId) {
        throw new UnauthorizedException('User not authorized for this session');
      }
    }

    // Get video room record
    const [videoRoomRecord] = await this.db
      .select()
      .from(videoRoom)
      .where(eq(videoRoom.bookingId, bookingId))
      .limit(1);

    if (!videoRoomRecord) {
      throw new NotFoundException('Video room not found for this session');
    }

    // Get all attendance events for this room
    const events = await this.db
      .select()
      .from(attendanceEvent)
      .where(eq(attendanceEvent.roomId, videoRoomRecord.id))
      .orderBy(attendanceEvent.occurredAt);

    // Find client and practitioner events
    const clientJoined = events.find(
      (e) => e.participantRole === 'client' && e.eventType === 'joined',
    );
    const clientLeft = events.find(
      (e) => e.participantRole === 'client' && e.eventType === 'left',
    );
    const practitionerJoined = events.find(
      (e) => e.participantRole === 'practitioner' && e.eventType === 'joined',
    );
    const practitionerLeft = events.find(
      (e) => e.participantRole === 'practitioner' && e.eventType === 'left',
    );

    // Calculate duration (time between first join and last leave, or session end)
    let durationMinutes: number | undefined;
    const firstJoin =
      clientJoined?.occurredAt ?? practitionerJoined?.occurredAt;
    const lastEvent =
      clientLeft?.occurredAt ??
      practitionerLeft?.occurredAt ??
      bookingRecord.endsAt;

    if (firstJoin && lastEvent) {
      durationMinutes = Math.round(
        (lastEvent.getTime() - firstJoin.getTime()) / 60000,
      );
    }

    return {
      ...(clientJoined ? { joinedAt: clientJoined.occurredAt } : {}),
      ...(clientLeft ? { leftAt: clientLeft.occurredAt } : {}),
      ...(practitionerJoined
        ? { joinedAt: practitionerJoined.occurredAt }
        : {}),
      ...(practitionerLeft ? { leftAt: practitionerLeft.occurredAt } : {}),
      durationMinutes: durationMinutes,
      clientJoined: !!clientJoined,
      practitionerJoined: !!practitionerJoined,
      clientLeft: !!clientLeft,
      practitionerLeft: !!practitionerLeft,
    };
  }

  async recordOutcome(
    practitionerId: string,
    bookingId: string,
    dto: RecordOutcomeDto,
    adminUserId?: string,
  ): Promise<{
    bookingId: string;
    outcome: string;
    decidedAt: Date;
  }> {
    // Verify practitioner exists and is approved
    const [practitioner] = await this.db
      .select()
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, practitionerId))
      .limit(1);

    if (!practitioner || practitioner.status !== 'approved') {
      throw new UnauthorizedException('Practitioner not found or not approved');
    }

    // Verify booking exists and belongs to this practitioner
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    if (bookingRecord.practitionerId !== practitionerId) {
      throw new UnauthorizedException(
        'Practitioner not authorized for this booking',
      );
    }

    // Record the session outcome
    const [savedOutcome] = await this.db
      .insert(sessionOutcome)
      .values({
        bookingId,
        outcome: dto.outcome,
        decidedBy: adminUserId ? 'admin' : 'system',
        reviewedBy: adminUserId,
        reasonCode: dto.reasonCode,
        practitionerNotes: dto.notes,
      })
      .returning();

    // Update booking status based on outcome
    const newBookingStatus =
      dto.outcome === 'completed'
        ? 'completed'
        : dto.outcome === 'client_no_show'
          ? 'no_show'
          : dto.outcome === 'practitioner_no_show'
            ? 'no_show'
            : dto.outcome === 'technical_failure'
              ? 'technical_failure'
              : 'needs_review';

    await this.db
      .update(booking)
      .set({
        status: newBookingStatus,
        updatedAt: new Date(),
      })
      .where(eq(booking.id, bookingId));

    // Queue notification to client
    const clientId = bookingRecord.clientId ?? '';
    if (clientId) {
      await this.notificationsService.send({
        userId: clientId,
        type: 'booking_update',
        resourceType: 'booking',
        resourceId: bookingId,
      });
    }

    return {
      bookingId: savedOutcome.bookingId,
      outcome: savedOutcome.outcome,
      decidedAt: savedOutcome.decidedAt,
    };
  }

  async getSessionOutcome(
    userId: string,
    bookingId: string,
    role: 'client' | 'practitioner',
  ): Promise<{
    outcome?: string;
    decidedAt?: Date;
    reasonCode?: string;
    practitionerNotes?: string;
  }> {
    // Verify booking exists
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    // Verify user authorization
    if (role === 'client') {
      if (bookingRecord.clientId !== userId) {
        throw new UnauthorizedException('User not authorized for this booking');
      }
    } else {
      const [practitionerProfileRecord] = await this.db
        .select()
        .from(practitionerProfile)
        .where(eq(practitionerProfile.id, bookingRecord.practitionerId))
        .limit(1);

      if (practitionerProfileRecord?.userId !== userId) {
        throw new UnauthorizedException('User not authorized for this booking');
      }
    }

    const [outcomeRecord] = await this.db
      .select()
      .from(sessionOutcome)
      .where(eq(sessionOutcome.bookingId, bookingId))
      .limit(1);

    if (!outcomeRecord) {
      return {};
    }

    return {
      outcome: outcomeRecord.outcome,
      decidedAt: outcomeRecord.decidedAt,
      reasonCode: outcomeRecord.reasonCode ?? undefined,
      practitionerNotes: outcomeRecord.practitionerNotes ?? undefined,
    };
  }
}
