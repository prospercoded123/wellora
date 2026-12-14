import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { createHmac } from 'node:crypto';

type PaystackWebhookEventType =
  | 'charge.success'
  | 'charge.failed'
  | 'charge.attEMPT'
  | 'payment_request.success'
  | 'payment_request.failed'
  | 'settlement.posted'
  | 'settlement.dropped';

type PaystackWebhookMetadata = {
  bookingId?: string;
  [key: string]: unknown;
};

type PaystackWebhookPayload = {
  event: PaystackWebhookEventType;
  data: {
    id: number;
    reference: string;
    status: 'success' | 'failed' | 'pending';
    amount: number;
    currency: string;
    gateway_response: string;
    paid_at: string;
    created_at: string;
    merchant_id: number;
    metadata: PaystackWebhookMetadata;
    provider_ref: string;
    chain: string;
    domain: string;
    channel: string;
    type: string;
    class_url: string;
    avatar_url: string;
    business_name: string;
    customer_id: number;
    customer_email: string;
    plan_id?: number;
    invoice_url?: string;
    authorization_code?: string;
    authorization_type?: string;
    authorization_method?: string;
    card_first_six?: string;
    card_last_four?: string;
    card_type?: string;
    expiry_month?: string;
    expiry_year?: string;
    used_at?: string;
    ip_address?: string;
    log?: Record<string, unknown>;
    subaccount?: Record<string, unknown>;
    [key: string]: unknown;
  };
};

@Controller({
  path: 'payments',
  version: '1',
})
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handlePaystackWebhook(
    @Body() payload: PaystackWebhookPayload,
    @Headers('x-paystack-signature') signature: string,
  ) {
    // Verify webhook signature
    const expectedSignature = this.generateSignature(
      JSON.stringify(payload),
      process.env.PAYSTACK_SECRET_KEY || '',
    );

    if (signature !== expectedSignature) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    const { event, data } = payload;

    switch (event) {
      case 'charge.success': {
        const bookingId = data.metadata.bookingId;
        if (!bookingId) {
          return { status: 'ignored', reason: 'no_booking_id' };
        }

        // Find payment by booking ID
        const payment =
          await this.paymentsService.getPaymentByBookingId(bookingId);
        if (!payment) {
          return { status: 'ignored', reason: 'payment_not_found' };
        }

        await this.paymentsService.confirmPayment(
          payment.id,
          data.provider_ref,
          data.reference,
        );

        return { status: 'processed' };
      }

      case 'charge.failed': {
        const bookingId = data.metadata.bookingId;
        if (!bookingId) {
          return { status: 'ignored', reason: 'no_booking_id' };
        }

        const payment =
          await this.paymentsService.getPaymentByBookingId(bookingId);
        if (!payment) {
          return { status: 'ignored', reason: 'payment_not_found' };
        }

        await this.paymentsService.failPayment(
          payment.id,
          data.provider_ref,
          data.gateway_response,
        );

        return { status: 'processed' };
      }

      default:
        return { status: 'ignored', reason: 'event_not_handled' };
    }
  }

  @Post('callback')
  @HttpCode(HttpStatus.OK)
  async paymentCallback(@Body() body: Record<string, unknown>) {
    // This endpoint handles the redirect from Paystack after payment
    // The client should verify the payment status with the API
    return { status: 'callback_received', data: body };
  }

  private generateSignature(payload: string, secretKey: string): string {
    const hmac = createHmac('sha256', secretKey);
    hmac.update(payload);
    return hmac.digest('base64');
  }
}
