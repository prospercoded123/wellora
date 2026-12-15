import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { and, desc, eq, gt, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import {
  payment,
  paymentAllocation,
  paymentEvent,
  refund,
  refundRequest,
} from './payment.schema';
import { booking, bookingEvent } from '../bookings/booking.schema';
import { SettingsService } from '../settings/settings.service';
import { DailyService } from '../video/daily.service';
import {
  practitionerProfile,
  practitionerService,
} from '../catalog/catalog.schema';

export type CreatePaymentResult = {
  paymentId: string;
  clientSecret: string;
};

export type RefundCalculation = {
  amountKobo: number;
  refundablePercentage: number;
  merchantFeeRefundedKobo: number;
  platformFeeRefundedKobo: number;
};

@Injectable()
export class PaymentsService {
  private readonly paystackPublicKey = process.env.PAYSTACK_PUBLIC_KEY;
  private readonly paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
  private readonly paystackIntegrationUrl = 'https://api.paystack.co';
  // Default platform fee: 15% (1500 basis points)
  private readonly DEFAULT_PLATFORM_FEE_BPS = 1500;

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly settingsService: SettingsService,
    private readonly dailyService: DailyService,
  ) {}

  async createPaymentIntent(
    bookingId: string,
    clientId: string,
    amountKobo: number,
  ): Promise<CreatePaymentResult> {
    // Verify booking exists and belongs to client
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(and(eq(booking.id, bookingId), eq(booking.clientId, clientId)))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    // Allow payment creation for held or awaiting_payment bookings
    if (!['held', 'awaiting_payment'].includes(bookingRecord.status)) {
      throw new UnauthorizedException(
        'Booking is not in a valid status for payment',
      );
    }

    const idempotencyKey = randomUUID();

    // Check if payment already exists for this booking
    const existingAllocation = await this.db
      .select()
      .from(paymentAllocation)
      .where(eq(paymentAllocation.bookingId, bookingId))
      .limit(1);

    if (existingAllocation.length > 0) {
      const [existingPayment] = await this.db
        .select()
        .from(payment)
        .where(eq(payment.id, existingAllocation[0].paymentId))
        .limit(1);

      if (existingPayment) {
        return {
          paymentId: existingPayment.id,
          clientSecret: existingPayment.idempotencyKey,
        };
      }
    }

    // Get platform fee from settings (in basis points)
    const platformFeeBps =
      await this.settingsService.getCurrentPlatformFeeBps();

    // Calculate amounts with platform fee and merchant fee
    const platformFeeKobo = Math.floor(amountKobo * (platformFeeBps / 10000));
    const merchantFeeKobo = Math.floor(amountKobo * 0.015) + 100;
    const practitionerShareKobo =
      amountKobo - platformFeeKobo - merchantFeeKobo;

    // Create payment record in database first (pending status)
    const paymentRecord = await this.db.transaction(async (tx) => {
      const [newPayment] = await tx
        .insert(payment)
        .values({
          id: randomUUID(),
          clientId,
          kind: 'single_booking',
          provider: 'paystack',
          providerReference: null,
          amountKobo,
          currency: 'NGN',
          status: 'pending',
          idempotencyKey,
          verifiedAt: null,
          succeededAt: null,
          failedAt: null,
        })
        .returning();

      if (!newPayment) {
        throw new Error('Failed to create payment record');
      }

      // Create payment allocation
      await tx.insert(paymentAllocation).values({
        id: randomUUID(),
        paymentId: newPayment.id,
        bookingId,
        amountKobo,
        platformFeeKobo,
        merchantFeeKobo,
        practitionerShareKobo,
      });

      // Create payment event
      await tx.insert(paymentEvent).values({
        id: randomUUID(),
        paymentId: newPayment.id,
        eventType: 'created',
        fromStatus: null,
        toStatus: 'pending',
        providerReference: null,
        source: 'api',
        metadata: {},
      });

      // Update booking status from held to awaiting_payment
      await tx
        .update(booking)
        .set({
          status: 'awaiting_payment',
          updatedAt: new Date(),
        })
        .where(eq(booking.id, bookingId));

      // Create booking event for payment intention
      await tx.insert(bookingEvent).values({
        id: randomUUID(),
        bookingId,
        eventType: 'payment_intention_created',
        fromStatus: 'held',
        toStatus: 'awaiting_payment',
        metadata: {
          paymentId: newPayment.id,
        } as Record<string, unknown>,
      });

      return newPayment;
    });

    return {
      paymentId: paymentRecord.id,
      clientSecret: idempotencyKey,
    };
  }

  async confirmPayment(
    paymentId: string,
    providerReference: string,
    txRef: string,
  ): Promise<{ status: 'succeeded' | 'failed' }> {
    // Verify payment exists
    const [existingPayment] = await this.db
      .select()
      .from(payment)
      .where(eq(payment.id, paymentId))
      .limit(1);

    if (!existingPayment) {
      throw new NotFoundException('Payment not found');
    }

    if (existingPayment.status === 'succeeded') {
      return { status: 'succeeded' };
    }

    await this.db.transaction(async (tx) => {
      // Update payment status
      const [updatedPayment] = await tx
        .update(payment)
        .set({
          status: 'succeeded',
          providerReference,
          verifiedAt: new Date(),
          succeededAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(payment.id, paymentId))
        .returning();

      if (!updatedPayment) {
        throw new Error('Failed to update payment');
      }

      // Get associated booking
      const [allocation] = await tx
        .select()
        .from(paymentAllocation)
        .where(eq(paymentAllocation.paymentId, paymentId))
        .limit(1);

      if (allocation) {
        // Update booking status to confirmed
        await tx
          .update(booking)
          .set({
            status: 'confirmed',
            confirmedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(booking.id, allocation.bookingId));

        // Create event for booking
        await tx.insert(bookingEvent).values({
          id: randomUUID(),
          bookingId: allocation.bookingId,
          eventType: 'payment_confirmed',
          fromStatus: 'awaiting_payment',
          toStatus: 'confirmed',
          metadata: {
            paymentId,
            providerReference,
          } as Record<string, unknown>,
        });

        // Get booking details for video room creation
        const [bookingRecord] = await tx
          .select()
          .from(booking)
          .where(eq(booking.id, allocation.bookingId))
          .limit(1);

        // Create video room for the session
        if (bookingRecord) {
          const [practitionerRecord] = await tx
            .select()
            .from(practitionerProfile)
            .where(eq(practitionerProfile.id, bookingRecord.practitionerId))
            .limit(1);

          // Get service duration for room expiry calculation
          const [practitionerSvcRecord] = await tx
            .select()
            .from(practitionerService)
            .where(
              eq(practitionerService.id, bookingRecord.practitionerServiceId),
            )
            .limit(1);

          const durationMinutes = practitionerSvcRecord?.durationMinutes ?? 60;

          if (practitionerRecord?.userId && bookingRecord.clientId) {
            try {
              await this.dailyService.createRoom({
                bookingId: allocation.bookingId,
                durationMinutes,
                clientId: bookingRecord.clientId,
                practitionerUserId: practitionerRecord.userId,
              });
            } catch (videoError) {
              // Log error but don't fail the payment confirmation
              console.error('Failed to create video room', videoError);
            }
          }
        }
      }

      // Create payment event for confirmation
      await tx.insert(paymentEvent).values({
        id: randomUUID(),
        paymentId: paymentId,
        eventType: 'succeeded',
        fromStatus: 'pending',
        toStatus: 'succeeded',
        providerReference,
        source: 'webhook',
        metadata: {},
      });
    });

    return { status: 'succeeded' };
  }

  async failPayment(
    paymentId: string,
    providerReference: string,
    declineCode?: string,
  ): Promise<void> {
    const [existingPayment] = await this.db
      .select()
      .from(payment)
      .where(eq(payment.id, paymentId))
      .limit(1);

    if (!existingPayment) {
      throw new NotFoundException('Payment not found');
    }

    if (existingPayment.status === 'failed') {
      return;
    }

    await this.db.transaction(async (tx) => {
      // Update payment status
      await tx
        .update(payment)
        .set({
          status: 'failed',
          failedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(payment.id, paymentId));

      // Get associated booking
      const [allocation] = await tx
        .select()
        .from(paymentAllocation)
        .where(eq(paymentAllocation.paymentId, paymentId))
        .limit(1);

      if (allocation) {
        // Update booking status back to held (payment failed)
        await tx
          .update(booking)
          .set({
            status: 'held',
            updatedAt: new Date(),
          })
          .where(eq(booking.id, allocation.bookingId));
      }

      // Create payment event for failure
      await tx.insert(paymentEvent).values({
        id: randomUUID(),
        paymentId,
        eventType: 'failed',
        fromStatus: existingPayment.status,
        toStatus: 'failed',
        providerReference,
        source: 'webhook',
        metadata: {},
      });
    });
  }

  /**
   * Update payment status to failed when booking is cancelled before payment confirmation
   * This is used when a session is cancelled while payment is still pending/awaiting_payment
   */
  async updatePaymentFailureForCancelledBooking(
    paymentId: string,
    declineCode: string,
  ): Promise<void> {
    const [existingPayment] = await this.db
      .select()
      .from(payment)
      .where(eq(payment.id, paymentId))
      .limit(1);

    if (!existingPayment) {
      return;
    }

    if (existingPayment.status === 'failed') {
      return;
    }

    await this.db.transaction(async (tx) => {
      // Update payment status to failed
      await tx
        .update(payment)
        .set({
          status: 'failed',
          failedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(payment.id, paymentId));

      // Get associated booking
      const [allocation] = await tx
        .select()
        .from(paymentAllocation)
        .where(eq(paymentAllocation.paymentId, paymentId))
        .limit(1);

      if (allocation) {
        // Update booking status to cancelled
        await tx
          .update(booking)
          .set({
            status: 'cancelled',
            cancelledAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(booking.id, allocation.bookingId));

        // Create event for booking
        await tx.insert(bookingEvent).values({
          id: randomUUID(),
          bookingId: allocation.bookingId,
          eventType: 'cancelled',
          fromStatus: 'awaiting_payment',
          toStatus: 'cancelled',
          metadata: {
            reason: declineCode,
          } as Record<string, unknown>,
        });
      }

      // Create payment event for failure due to cancellation
      await tx.insert(paymentEvent).values({
        id: randomUUID(),
        paymentId,
        eventType: 'failed',
        fromStatus: existingPayment.status,
        toStatus: 'failed',
        metadata: {
          reason: declineCode,
        } as Record<string, unknown>,
        source: 'api',
      });
    });
  }

  async getPaymentByBookingId(
    bookingId: string,
  ): Promise<typeof payment.$inferSelect | null> {
    const [allocation] = await this.db
      .select()
      .from(paymentAllocation)
      .where(eq(paymentAllocation.bookingId, bookingId))
      .limit(1);

    if (!allocation) return null;

    const [paymentRecord] = await this.db
      .select()
      .from(payment)
      .where(eq(payment.id, allocation.paymentId))
      .limit(1);

    return paymentRecord || null;
  }

  async createRefundRequest(
    bookingId: string,
    clientId: string,
    reasonCode: string,
    reasonText?: string,
  ): Promise<{ refundRequestId: string; calculation: RefundCalculation }> {
    // Verify booking exists and belongs to client
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(and(eq(booking.id, bookingId), eq(booking.clientId, clientId)))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    if (
      !['held', 'awaiting_payment', 'cancelled'].includes(bookingRecord.status)
    ) {
      throw new UnauthorizedException('Booking cannot be cancelled');
    }

    // Get payment for this booking
    const paymentRecord = await this.getPaymentByBookingId(bookingId);
    if (!paymentRecord || paymentRecord.status !== 'succeeded') {
      throw new NotFoundException('Payment not found or not completed');
    }

    const [allocation] = await this.db
      .select()
      .from(paymentAllocation)
      .where(eq(paymentAllocation.paymentId, paymentRecord.id))
      .limit(1);

    if (!allocation) {
      throw new NotFoundException('Payment allocation not found');
    }

    // Calculate refund amount
    const calculation = this.calculateRefund(
      bookingRecord.startsAt,
      allocation.amountKobo,
      allocation.platformFeeKobo ?? 0,
      allocation.merchantFeeKobo ?? 0,
    );

    // Create refund request
    const refundRequestRecord = await this.db.transaction(async (tx) => {
      const [newRefundRequest] = await tx
        .insert(refundRequest)
        .values({
          id: randomUUID(),
          paymentId: paymentRecord.id,
          bookingId: bookingRecord.id,
          requestedBy: clientId,
          reasonCode,
          reasonText,
          status: 'requested',
        })
        .returning();

      if (!newRefundRequest) {
        throw new Error('Failed to create refund request');
      }

      return newRefundRequest;
    });

    return {
      refundRequestId: refundRequestRecord.id,
      calculation,
    };
  }

  calculateRefund(
    sessionStart: Date,
    amountKobo: number,
    platformFeeKobo: number,
    merchantFeeKobo: number,
  ): RefundCalculation {
    const now = new Date();
    const sessionStartsInHours = Math.max(
      0,
      (sessionStart.getTime() - now.getTime()) / (1000 * 60 * 60),
    );

    // Refund policy:
    // - More than 24 hours before session: 100% refund
    // - Less than 24 hours before session: No refund
    let refundablePercentage = 0;

    if (sessionStartsInHours > 24) {
      refundablePercentage = 100;
    }

    const refundAmountKobo = Math.floor(
      (amountKobo * refundablePercentage) / 100,
    );
    const platformFeeRefundedKobo = Math.floor(
      (platformFeeKobo * refundablePercentage) / 100,
    );
    const merchantFeeRefundedKobo = Math.floor(
      (merchantFeeKobo * refundablePercentage) / 100,
    );

    return {
      amountKobo: refundAmountKobo,
      refundablePercentage,
      platformFeeRefundedKobo,
      merchantFeeRefundedKobo,
    };
  }

  async processRefund(
    refundRequestId: string,
  ): Promise<{ status: 'initiated' | 'processed' | 'failed' }> {
    const [refundRequestRecord] = await this.db
      .select()
      .from(refundRequest)
      .where(eq(refundRequest.id, refundRequestId))
      .limit(1);

    if (!refundRequestRecord) {
      throw new NotFoundException('Refund request not found');
    }

    if (refundRequestRecord.status !== 'requested') {
      return { status: 'failed' as 'initiated' | 'processed' | 'failed' };
    }

    // Get payment info
    const paymentRecord = await this.getPaymentByBookingId(
      refundRequestRecord.bookingId!,
    );
    if (!paymentRecord || paymentRecord.status !== 'succeeded') {
      throw new NotFoundException('Payment not found');
    }

    const [allocation] = await this.db
      .select()
      .from(paymentAllocation)
      .where(eq(paymentAllocation.paymentId, paymentRecord.id))
      .limit(1);

    if (!allocation) {
      throw new NotFoundException('Payment allocation not found');
    }

    // Calculate refund amount based on cancellation policy
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, allocation.bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    const calculation = this.calculateRefund(
      bookingRecord.startsAt,
      allocation.amountKobo,
      allocation.platformFeeKobo ?? 0,
      allocation.merchantFeeKobo ?? 0,
    );

    if (calculation.amountKobo <= 0) {
      // Update refund request status to approved but with 0 amount
      await this.db
        .update(refundRequest)
        .set({
          status: 'approved',
          decidedAt: new Date(),
        })
        .where(eq(refundRequest.id, refundRequestId));

      return { status: 'processed' };
    }

    // Create refund record
    const refundId = randomUUID();
    const idempotencyKey = randomUUID();

    try {
      // Initiate refund via Paystack
      const refundResult = await this.initiatePaystackRefund(
        paymentRecord.providerReference!,
        calculation.amountKobo,
        idempotencyKey,
      );

      await this.db.transaction(async (tx) => {
        // Create refund record
        await tx.insert(refund).values({
          id: refundId,
          refundRequestId,
          paymentId: paymentRecord.id,
          amountKobo: calculation.amountKobo,
          providerReference: refundResult.reference,
          idempotencyKey,
          status: 'pending',
        });

        // Update refund request status
        await tx
          .update(refundRequest)
          .set({
            status: 'approved',
            decidedAt: new Date(),
          })
          .where(eq(refundRequest.id, refundRequestId));

        // Update booking status
        await tx
          .update(booking)
          .set({
            status: 'cancelled',
            cancelledAt: new Date(),
            cancelReasonCode: refundRequestRecord.reasonCode,
          })
          .where(eq(booking.id, allocation.bookingId));

        // Create event for booking
        await tx.insert(bookingEvent).values({
          id: randomUUID(),
          bookingId: allocation.bookingId,
          eventType: 'cancelled',
          fromStatus: bookingRecord.status,
          toStatus: 'cancelled',
          metadata: {
            refundId,
            refundAmount: calculation.amountKobo,
          } as Record<string, unknown>,
        });
      });

      return { status: 'initiated' };
    } catch (error) {
      await this.db
        .update(refundRequest)
        .set({
          status: 'failed',
        })
        .where(eq(refundRequest.id, refundRequestId));

      throw error;
    }
  }

  private async initiatePaystackRefund(
    providerReference: string,
    amountKobo: number,
    idempotencyKey: string,
  ): Promise<{ reference: string; status: string }> {
    try {
      const response = await fetch(
        `https://api.paystack.co/transaction/refund`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.paystackSecretKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            transaction: providerReference,
            amount: amountKobo, // Already in kobo
          }),
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new InternalServerErrorException(
          `Paystack refund failed: ${error.message}`,
        );
      }

      const data = await response.json();
      return {
        reference: data.data.reference ?? providerReference,
        status: data.data.status ?? 'pending',
      };
    } catch (error) {
      throw new InternalServerErrorException(
        `Failed to initiate refund: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
